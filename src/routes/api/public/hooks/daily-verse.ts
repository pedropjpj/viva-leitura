import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

// Daily verse notification — fan out to every user once per day.
// Triggered by pg_cron. Idempotent: skips users who already received today's verse.
export const Route = createFileRoute("/api/public/hooks/daily-verse")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        // Require service-role bearer token (matches pg_cron setup pattern)
        const authHeader = request.headers.get("Authorization") ?? "";
        const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
        const expected = process.env.CRON_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;
        if (!expected || token !== expected) {
          return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
        }
        try {
          // Pick deterministic verse for the day so all users get the same one
          const { count } = await supabaseAdmin
            .from("bible_verses")
            .select("*", { count: "exact", head: true });
          if (!count || count === 0) {
            return new Response(JSON.stringify({ ok: false, reason: "no_verses" }), { status: 200 });
          }
          const dayKey = Math.floor(Date.now() / 86400000); // days since epoch
          const offset = dayKey % count;

          const { data: verseRows, error: vErr } = await supabaseAdmin
            .from("bible_verses")
            .select("book_abbr, book_name, chapter, verse, text")
            .order("id", { ascending: true })
            .range(offset, offset);
          if (vErr || !verseRows || verseRows.length === 0) {
            return new Response(JSON.stringify({ ok: false, reason: "verse_fetch", error: vErr?.message }), { status: 500 });
          }
          const v = verseRows[0];
          const reference = `${v.book_name} ${v.chapter}:${v.verse}`;
          const title = `Versículo do dia · ${reference}`;
          const body = `"${v.text.trim()}"`;
          const link = `/app/biblia/${v.book_abbr}/${v.chapter}?v=${v.verse}`;

          // Fetch all users (paginate)
          const userIds: string[] = [];
          let page = 1;
          for (;;) {
            const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage: 1000 });
            if (error) {
              return new Response(JSON.stringify({ ok: false, reason: "list_users", error: error.message }), { status: 500 });
            }
            const users = data?.users ?? [];
            if (users.length === 0) break;
            for (const u of users) userIds.push(u.id);
            if (users.length < 1000) break;
            page += 1;
          }

          if (userIds.length === 0) {
            return new Response(JSON.stringify({ ok: true, sent: 0 }), { status: 200 });
          }

          // Skip users who already got today's verse
          const startOfDay = new Date();
          startOfDay.setUTCHours(0, 0, 0, 0);
          const { data: alreadySent } = await supabaseAdmin
            .from("notifications")
            .select("user_id")
            .eq("title", title)
            .gte("created_at", startOfDay.toISOString());
          const skip = new Set((alreadySent ?? []).map((r) => r.user_id));

          const rows = userIds
            .filter((id) => !skip.has(id))
            .map((user_id) => ({ user_id, title, body, link }));

          if (rows.length === 0) {
            return new Response(JSON.stringify({ ok: true, sent: 0, reason: "already_sent" }), { status: 200 });
          }

          // Insert in chunks to avoid huge payloads
          let sent = 0;
          for (let i = 0; i < rows.length; i += 500) {
            const chunk = rows.slice(i, i + 500);
            const { error } = await supabaseAdmin.from("notifications").insert(chunk);
            if (error) {
              return new Response(JSON.stringify({ ok: false, reason: "insert", error: error.message, sent }), { status: 500 });
            }
            sent += chunk.length;
          }

          return new Response(JSON.stringify({ ok: true, sent, reference }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          });
        } catch (e: any) {
          return new Response(JSON.stringify({ ok: false, error: e?.message ?? String(e) }), { status: 500 });
        }
      },
    },
  },
});
