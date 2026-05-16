import { createFileRoute } from "@tanstack/react-router";
import { createHmac, timingSafeEqual } from "crypto";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

/**
 * Webhook do Mercado Pago.
 * Recebe notificações de:
 *  - preapproval (criação/atualização da assinatura)
 *  - payment (cobranças individuais)
 *  - subscription_authorized_payment (cobrança recorrente)
 *
 * Validação de assinatura: HMAC-SHA256 do header `x-signature` enviado pelo MP
 * usando MP_WEBHOOK_SECRET. Como fallback aceita um header `x-webhook-secret`
 * igual ao MP_WEBHOOK_SECRET (com comparação em tempo constante).
 */
export const Route = createFileRoute("/api/public/mp-webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const accessToken = process.env.MP_ACCESS_TOKEN;
        const webhookSecret = process.env.MP_WEBHOOK_SECRET;

        if (!accessToken) {
          return new Response("MP not configured", { status: 500 });
        }
        if (!webhookSecret) {
          // Sem secret, recusamos para evitar processar requisições não autenticadas.
          console.error("MP webhook: MP_WEBHOOK_SECRET não configurado");
          return new Response("Webhook secret not configured", { status: 500 });
        }

        const url = new URL(request.url);
        const dataIdParam =
          url.searchParams.get("data.id") || url.searchParams.get("id");

        const customSecret = request.headers.get("x-webhook-secret");
        const mpSignature = request.headers.get("x-signature");
        const mpRequestId = request.headers.get("x-request-id") ?? "";

        let authorized = false;

        // 1) Fallback simples: secret customizado em header (compare timing-safe)
        if (customSecret && safeEqual(customSecret, webhookSecret)) {
          authorized = true;
        }

        // 2) Validação oficial do Mercado Pago via HMAC-SHA256
        // Formato do header: "ts=1700000000,v1=abcdef..."
        if (!authorized && mpSignature) {
          const parts = Object.fromEntries(
            mpSignature.split(",").map((p) => {
              const [k, ...rest] = p.trim().split("=");
              return [k, rest.join("=")];
            }),
          );
          const ts = parts.ts;
          const v1 = parts.v1;
          if (ts && v1 && dataIdParam) {
            const manifest = `id:${dataIdParam};request-id:${mpRequestId};ts:${ts};`;
            const expected = createHmac("sha256", webhookSecret)
              .update(manifest)
              .digest("hex");
            if (safeEqual(v1, expected)) authorized = true;
          }
        }

        if (!authorized) {
          return new Response("Unauthorized", { status: 401 });
        }

        let payload: any = {};
        try {
          payload = await request.json();
        } catch {
          payload = {};
        }

        const topic =
          payload.type ||
          payload.topic ||
          url.searchParams.get("type") ||
          url.searchParams.get("topic");
        const dataId = payload?.data?.id || dataIdParam;

        try {
          if (topic === "preapproval" && dataId) {
            await handlePreapproval(String(dataId), accessToken);
          } else if (
            (topic === "payment" || topic === "subscription_authorized_payment") &&
            dataId
          ) {
            await handlePayment(String(dataId), accessToken);
          } else {
            console.log("MP webhook: evento ignorado", { topic, dataId });
          }
        } catch (err) {
          console.error("MP webhook error", err);
        }

        return new Response("ok", { status: 200 });
      },
      GET: async () => new Response("ok"),
    },
  },
});

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  try {
    return timingSafeEqual(ab, bb);
  } catch {
    return false;
  }
}

async function handlePreapproval(id: string, accessToken: string) {
  const res = await fetch(`https://api.mercadopago.com/preapproval/${id}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    console.error("MP preapproval fetch failed", await res.text());
    return;
  }
  const pre = await res.json();
  const userId = pre.external_reference as string | undefined;
  if (!userId) return;

  // Antes de aceitar mudanças, garante que o usuário existe e tem registro de assinatura.
  const { data: existingSub } = await supabaseAdmin
    .from("subscriptions")
    .select("user_id")
    .eq("user_id", userId)
    .maybeSingle();
  if (!existingSub) {
    console.warn("MP preapproval para usuário sem assinatura registrada", userId);
    return;
  }

  const map: Record<string, string> = {
    authorized: "active",
    pending: "pending",
    paused: "expired",
    cancelled: "cancelled",
  };
  const status = map[pre.status] ?? "pending";

  const update: {
    mp_subscription_id: string;
    mp_payer_id: string | null;
    status: "active" | "pending" | "expired" | "cancelled";
    updated_at: string;
    current_period_end?: string;
    cancelled_at?: string;
  } = {
    mp_subscription_id: pre.id,
    mp_payer_id: pre.payer_id ? String(pre.payer_id) : null,
    status: status as "active" | "pending" | "expired" | "cancelled",
    updated_at: new Date().toISOString(),
  };

  if (pre.next_payment_date) update.current_period_end = pre.next_payment_date;
  if (status === "cancelled") update.cancelled_at = new Date().toISOString();

  await supabaseAdmin.from("subscriptions").update(update).eq("user_id", userId);
}

async function handlePayment(id: string, accessToken: string) {
  const res = await fetch(`https://api.mercadopago.com/v1/payments/${id}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    console.error("MP payment fetch failed", await res.text());
    return;
  }
  const pay = await res.json();

  let userId: string | undefined = pay.external_reference;
  const preapprovalId: string | undefined =
    pay.metadata?.preapproval_id || pay.preapproval_id;

  if (!userId && preapprovalId) {
    const { data } = await supabaseAdmin
      .from("subscriptions")
      .select("user_id")
      .eq("mp_subscription_id", preapprovalId)
      .maybeSingle();
    userId = data?.user_id;
  }
  if (!userId) {
    console.warn("MP payment sem usuário identificável", id);
    return;
  }

  const { data: existingSub } = await supabaseAdmin
    .from("subscriptions")
    .select("user_id")
    .eq("user_id", userId)
    .maybeSingle();
  if (!existingSub) {
    console.warn("MP payment para usuário sem assinatura registrada", userId);
    return;
  }

  const status =
    pay.status === "approved"
      ? "approved"
      : pay.status === "rejected"
        ? "rejected"
        : pay.status === "refunded"
          ? "refunded"
          : "pending";

  await supabaseAdmin.from("payments").insert({
    user_id: userId,
    mp_payment_id: String(pay.id),
    amount: pay.transaction_amount ?? 0,
    currency: pay.currency_id ?? "BRL",
    status,
    payment_method: pay.payment_method_id ?? null,
    raw_payload: pay,
    paid_at: pay.date_approved ?? null,
  });

  if (status === "approved") {
    const { data: subRow } = await supabaseAdmin
      .from("subscriptions")
      .select("plan")
      .eq("user_id", userId)
      .maybeSingle();
    const months = subRow?.plan === "yearly" ? 12 : subRow?.plan === "quarterly" ? 3 : 1;

    const periodEnd = new Date();
    periodEnd.setMonth(periodEnd.getMonth() + months);
    await supabaseAdmin
      .from("subscriptions")
      .update({
        status: "active",
        current_period_end: periodEnd.toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", userId);
  }
}
