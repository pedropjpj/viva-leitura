import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { createClient } from "@supabase/supabase-js";
import { buildPushPayload, type PushSubscription, type VapidKeys } from "@block65/webcrypto-web-push";
import { z } from "zod";

const Input = z.object({
  recipientId: z.string().uuid(),
  title: z.string().min(1).max(120),
  body: z.string().max(500).optional(),
  url: z.string().max(500).optional(),
  tag: z.string().max(120).optional(),
  icon: z.string().max(500).optional(),
});

export const sendPushToUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => Input.parse(d))
  .handler(async ({ data }) => {
    const subject = process.env.VAPID_SUBJECT || "mailto:suporte@vivaleitura.app";
    const publicKey = process.env.VAPID_PUBLIC_KEY;
    const privateKey = process.env.VAPID_PRIVATE_KEY;
    if (!publicKey || !privateKey) return { sent: 0, error: "VAPID keys not configured" };

    const admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { persistSession: false },
    });

    const { data: subs } = await admin
      .from("push_subscriptions")
      .select("endpoint, p256dh, auth")
      .eq("user_id", data.recipientId);

    if (!subs?.length) return { sent: 0 };

    const vapid: VapidKeys = { subject, publicKey, privateKey };
    const message = {
      data: JSON.stringify({
        title: data.title,
        body: data.body ?? "",
        url: data.url ?? "/",
        tag: data.tag,
        icon: data.icon,
      }),
      options: { ttl: 60 },
    };

    let sent = 0;
    const stale: string[] = [];
    await Promise.all(
      subs.map(async (s) => {
        const sub: PushSubscription = {
          endpoint: s.endpoint,
          expirationTime: null,
          keys: { p256dh: s.p256dh, auth: s.auth },
        };
        try {
          const payload = await buildPushPayload(message, sub, vapid);
          const res = await fetch(sub.endpoint, payload as unknown as RequestInit);
          if (res.status === 201 || res.status === 200) sent++;
          else if (res.status === 404 || res.status === 410) stale.push(s.endpoint);
        } catch (e) {
          console.error("[push] send error", e);
        }
      }),
    );
    if (stale.length) {
      await admin.from("push_subscriptions").delete().in("endpoint", stale);
    }
    return { sent, removed: stale.length };
  });
