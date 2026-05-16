import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { buildPushPayload, type PushSubscription, type VapidKeys } from "@block65/webcrypto-web-push";

// Daily engagement hook — fires 3x/day via pg_cron.
// ?slot=morning  → versículo do dia (delegado para daily-verse, mas aqui mandamos um lembrete leve)
// ?slot=midday   → lembrete suave de devocional
// ?slot=evening  → "sua sequência está em risco" para quem não abriu hoje
export const Route = createFileRoute("/api/public/hooks/daily-engagement")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authHeader = request.headers.get("Authorization") ?? "";
        const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
        const expected = process.env.CRON_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;
        if (!expected || token !== expected) {
          return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
        }

        const url = new URL(request.url);
        const slot = (url.searchParams.get("slot") ?? "morning") as "morning" | "midday" | "evening";

        try {
          const today = new Date();
          today.setUTCHours(0, 0, 0, 0);
          const todayStr = today.toISOString().slice(0, 10);

          let title = "";
          let body = "";
          let link = "/app";
          let userIds: string[] = [];

          if (slot === "morning") {
            title = "Bom dia 🌅";
            body = "Reserve um momento com Deus hoje. A Palavra te espera.";
            link = "/app/biblia";
            const { data } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1000 });
            userIds = (data?.users ?? []).map((u) => u.id);
          } else if (slot === "midday") {
            title = "Devocional do dia 💛";
            body = "5 minutos com Deus podem mudar o seu dia.";
            link = "/app/devocionais";
            const { data } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1000 });
            userIds = (data?.users ?? []).map((u) => u.id);
          } else {
            // evening: streak at risk
            title = "Sua sequência está em risco 🔥";
            body = "Não deixe a chama apagar — leia, ore ou abra o app por 1 minuto.";
            link = "/app/comunidade";
            const { data: streaks } = await supabaseAdmin
              .from("user_streaks" as any)
              .select("user_id, current_streak, last_activity_date")
              .gte("current_streak", 2);
            userIds = ((streaks as any[]) ?? [])
              .filter((s) => s.last_activity_date && s.last_activity_date < todayStr)
              .map((s) => s.user_id as string);
          }

          if (!userIds.length) {
            return new Response(JSON.stringify({ ok: true, sent: 0, slot }), { status: 200 });
          }

          // Idempotência: não reenviar a mesma notificação no mesmo dia
          const { data: alreadySent } = await supabaseAdmin
            .from("notifications")
            .select("user_id")
            .eq("title", title)
            .gte("created_at", today.toISOString());
          const skip = new Set((alreadySent ?? []).map((r) => r.user_id));
          const targets = userIds.filter((id) => !skip.has(id));

          if (!targets.length) {
            return new Response(JSON.stringify({ ok: true, sent: 0, reason: "already_sent", slot }), { status: 200 });
          }

          // Cria notificações in-app
          const rows = targets.map((user_id) => ({ user_id, title, body, link }));
          for (let i = 0; i < rows.length; i += 500) {
            const chunk = rows.slice(i, i + 500);
            const { error } = await supabaseAdmin.from("notifications").insert(chunk);
            if (error) {
              return new Response(JSON.stringify({ ok: false, error: error.message }), { status: 500 });
            }
          }

          // Envia push (web) para quem tem subscrição ativa
          let pushed = 0;
          const publicKey = process.env.VAPID_PUBLIC_KEY;
          const privateKey = process.env.VAPID_PRIVATE_KEY;
          const subject = process.env.VAPID_SUBJECT || "mailto:suporte@vivaleitura.app";
          if (publicKey && privateKey) {
            const vapid: VapidKeys = { subject, publicKey, privateKey };
            const { data: subs } = await supabaseAdmin
              .from("push_subscriptions")
              .select("endpoint, p256dh, auth, user_id")
              .in("user_id", targets);
            const stale: string[] = [];
            await Promise.all(
              ((subs as any[]) ?? []).map(async (s) => {
                const sub: PushSubscription = {
                  endpoint: s.endpoint,
                  expirationTime: null,
                  keys: { p256dh: s.p256dh, auth: s.auth },
                };
                try {
                  const payload = await buildPushPayload(
                    { data: JSON.stringify({ title, body, url: link }), options: { ttl: 60 } },
                    sub,
                    vapid,
                  );
                  const res = await fetch(sub.endpoint, payload as unknown as RequestInit);
                  if (res.status === 200 || res.status === 201) pushed++;
                  else if (res.status === 404 || res.status === 410) stale.push(s.endpoint);
                } catch (e) {
                  console.error("[daily-engagement] push", e);
                }
              }),
            );
            if (stale.length) {
              await supabaseAdmin.from("push_subscriptions").delete().in("endpoint", stale);
            }
          }

          return new Response(
            JSON.stringify({ ok: true, slot, notified: targets.length, pushed }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          );
        } catch (e: any) {
          return new Response(JSON.stringify({ ok: false, error: e?.message ?? String(e) }), { status: 500 });
        }
      },
    },
  },
});
