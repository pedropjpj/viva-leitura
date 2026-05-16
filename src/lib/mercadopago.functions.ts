import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { getRequestHost } from "@tanstack/react-start/server";
import { z } from "zod";

const PLAN_META = {
  monthly: { months: 1, label: "Mensal" },
  quarterly: { months: 3, label: "Trimestral" },
  yearly: { months: 12, label: "Anual" },
} as const;

type PlanKey = keyof typeof PLAN_META;

/**
 * Cria uma assinatura recorrente (preapproval) no Mercado Pago.
 * O webhook /api/public/mp-webhook ativa/atualiza a assinatura quando autorizada.
 */
export const createMpSubscription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({ plan: z.enum(["monthly", "quarterly", "yearly"]) }).parse(input),
  )
  .handler(async ({ context, data }) => {
    const { userId, supabase } = context;
    const accessToken = process.env.MP_ACCESS_TOKEN;
    if (!accessToken) return { error: "Mercado Pago não está configurado." as const };

    const { data: userRes } = await supabase.auth.getUser();
    const email = userRes?.user?.email;
    if (!email) return { error: "Usuário sem e-mail." as const };

    const { data: settings } = await supabaseAdmin
      .from("app_settings")
      .select("price_monthly, price_quarterly, price_yearly")
      .eq("id", 1)
      .maybeSingle();

    const plan: PlanKey = data.plan;
    const meta = PLAN_META[plan];
    const priceField =
      plan === "monthly" ? "price_monthly" : plan === "quarterly" ? "price_quarterly" : "price_yearly";
    const price = Number(settings?.[priceField] ?? (plan === "monthly" ? 15.6 : plan === "quarterly" ? 35.4 : 119.9));

    const host = getRequestHost();
    const proto = host.includes("localhost") ? "http" : "https";
    const baseUrl = `${proto}://${host}`;

    const body = {
      reason: `Viva Leitura — Plano ${meta.label}`,
      external_reference: userId,
      payer_email: email,
      back_url: `${baseUrl}/app/perfil?mp=ok`,
      status: "pending",
      auto_recurring: {
        frequency: meta.months,
        frequency_type: "months",
        transaction_amount: price,
        currency_id: "BRL",
      },
      notification_url: `${baseUrl}/api/public/mp-webhook`,
    };

    const res = await fetch("https://api.mercadopago.com/preapproval", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    const json = await res.json();
    if (!res.ok) {
      console.error("MP preapproval error", json);
      return { error: (json?.message as string) || "Falha ao iniciar assinatura." };
    }

    await supabaseAdmin
      .from("subscriptions")
      .update({
        status: "pending",
        plan,
        mp_preapproval_id: json.id,
        mp_subscription_id: json.id,
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", userId);

    return { init_point: (json.init_point || json.sandbox_init_point) as string };
  });
