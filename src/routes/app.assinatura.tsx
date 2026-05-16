import { createFileRoute, Link } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth-context";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { useServerFn } from "@tanstack/react-start";
import { createMpSubscription } from "@/lib/mercadopago.functions";
import { useState } from "react";
import { toast } from "sonner";
import { Check, Crown, Sparkles } from "lucide-react";

export const Route = createFileRoute("/app/assinatura")({ component: SubscriptionPage });

const BENEFITS = [
  "Biblioteca completa de ebooks cristãos",
  "Mockups 3D e capas em alta resolução",
  "Bíblia Sagrada completa (AT + NT)",
  "Marcação de versículos e favoritos",
  "Harpa Cristã com áudios dos hinos",
  "Devocionais diários exclusivos",
  "Planos de leitura guiados",
  "Área Intimidade com Deus",
  "Pregações em áudio e vídeo",
  "Comunidade cristã (feed e interações)",
  "Mensagens privadas entre membros",
  "Compartilhamento de capítulos e versículos",
  "Pedidos de oração e orações recebidas",
  "Células com mapa e localização da igreja",
  "Rifa solidária e ações da comunidade",
  "Conquistas, desafios e sequência diária",
  "Notificações push de versículos e devocionais",
  "Suporte prioritário via WhatsApp",
  "Atualizações futuras inclusas",
  "Sem anúncios — experiência limpa",
];

type PlanKey = "monthly" | "quarterly" | "yearly";

function SubscriptionPage() {
  const { user, session } = useAuth();
  const subscribe = useServerFn(createMpSubscription);
  const [loading, setLoading] = useState<PlanKey | null>(null);

  const { data: settings } = useQuery({
    queryKey: ["settings"],
    queryFn: async () => (await supabase.from("app_settings").select("*").eq("id", 1).maybeSingle()).data,
  });
  const { data: sub } = useQuery({
    queryKey: ["sub", user?.id],
    queryFn: async () => (await supabase.from("subscriptions").select("*").eq("user_id", user!.id).maybeSingle()).data,
    enabled: !!user,
  });

  const plans: Array<{
    key: PlanKey;
    title: string;
    price: number;
    period: string;
    note?: string;
    highlight?: boolean;
  }> = [
    { key: "monthly", title: "Mensal", price: Number(settings?.price_monthly ?? 15.6), period: "por mês" },
    {
      key: "quarterly",
      title: "Trimestral",
      price: Number(settings?.price_quarterly ?? 35.4),
      period: "a cada 3 meses",
      note: "Equivale a R$ 11,80 / mês",
    },
    {
      key: "yearly",
      title: "Anual",
      price: Number(settings?.price_yearly ?? 119.9),
      period: "por ano",
      note: "Equivale a R$ 9,99 / mês",
      highlight: true,
    },
  ];

  const handleSubscribe = async (plan: PlanKey) => {
    if (!session?.access_token) {
      toast.error("Faça login novamente para iniciar o pagamento.");
      return;
    }

    setLoading(plan);
    try {
      const result = await subscribe({
        data: { plan },
        headers: { Authorization: `Bearer ${session.access_token}` },
      });

      if ("error" in result) {
        toast.error(result.error);
      } else if (result.init_point) {
        window.location.assign(result.init_point);
      } else {
        toast.error("Mercado Pago não retornou o link de pagamento.");
      }
    } catch (e: any) {
      if (e instanceof Response) {
        const message = e.status === 401
          ? "Sua sessão expirou. Entre novamente para continuar."
          : await e.text().catch(() => "Erro ao iniciar assinatura.");
        toast.error(message || "Erro ao iniciar assinatura.");
      } else {
        toast.error(e?.message || "Erro ao iniciar assinatura.");
      }
    } finally {
      setLoading(null);
    }
  };

  const fmt = (v: number) =>
    v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2 });

  const isActive = sub?.status === "active" || (sub?.status === "trial" && sub?.trial_ends_at && new Date(sub.trial_ends_at) > new Date());

  return (
    <div className="container max-w-5xl mx-auto px-4 py-8">
      <PageHeader title="Viva Leitura Premium" subtitle="Escolha o plano que combina com você" />

      {isActive && (
        <div className="mb-6 p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-sm">
          <div className="font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-2">
            <Crown size={18} /> Você já tem acesso ativo
          </div>
          {sub?.plan && (
            <div className="text-muted-foreground mt-1">Plano atual: <span className="font-medium text-foreground">{sub.plan === "monthly" ? "Mensal" : sub.plan === "quarterly" ? "Trimestral" : "Anual"}</span></div>
          )}
          <div className="text-xs text-muted-foreground mt-1">Trocar de plano cria uma nova assinatura — cancele a anterior no Mercado Pago para evitar cobrança dupla.</div>
        </div>
      )}

      <div className="grid md:grid-cols-3 gap-5">
        {plans.map((p) => {
          const isCurrent = sub?.plan === p.key && sub?.status === "active";
          return (
            <div
              key={p.key}
              className={`relative rounded-2xl p-6 border-2 flex flex-col ${
                p.highlight ? "border-gold bg-gradient-card shadow-elegant" : "border-border bg-card"
              }`}
            >
              {p.highlight && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-gold text-gold-foreground text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1">
                  <Sparkles size={12} /> Mais popular
                </div>
              )}
              <div className="font-serif text-xl font-bold">{p.title}</div>
              <div className="mt-3 flex items-baseline gap-1">
                <span className="font-serif text-4xl font-bold text-gold">{fmt(p.price)}</span>
              </div>
              <div className="text-xs text-muted-foreground">{p.period}</div>
              {p.note && <div className="text-xs text-emerald-600 mt-1 font-medium">{p.note}</div>}

              <ul className="mt-5 space-y-2 flex-1">
                {BENEFITS.map((b) => (
                  <li key={b} className="flex items-start gap-2 text-sm">
                    <Check size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>

              <Button
                onClick={() => handleSubscribe(p.key)}
                disabled={loading !== null || isCurrent}
                className={`mt-6 w-full ${p.highlight ? "bg-gradient-hero text-primary-foreground" : ""}`}
                variant={p.highlight ? "default" : "outline"}
              >
                {isCurrent ? "Plano atual" : loading === p.key ? "Redirecionando..." : "Assinar agora"}
              </Button>
            </div>
          );
        })}
      </div>

      <p className="text-xs text-muted-foreground text-center mt-6">
        Pagamento seguro via Mercado Pago · Pix · Cartão · Boleto · Cancele quando quiser
      </p>

      <div className="mt-8 text-center">
        <Link to="/app/cobrancas" className="text-sm text-muted-foreground underline hover:text-foreground">
          Ver minhas cobranças
        </Link>
      </div>
    </div>
  );
}
