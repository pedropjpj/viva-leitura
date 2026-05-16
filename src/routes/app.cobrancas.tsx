import { createFileRoute, Link } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth-context";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/app-shell";
import { Receipt, ExternalLink, CheckCircle2, Clock, XCircle, RotateCcw, Wifi } from "lucide-react";
import { useEffect, useState } from "react";

export const Route = createFileRoute("/app/cobrancas")({ component: Cobrancas });

const statusMeta: Record<string, { label: string; tone: string; Icon: typeof CheckCircle2 }> = {
  approved: { label: "Aprovado", tone: "bg-emerald-500/15 text-emerald-600 border-emerald-500/30", Icon: CheckCircle2 },
  pending: { label: "Pendente", tone: "bg-amber-500/15 text-amber-600 border-amber-500/30", Icon: Clock },
  rejected: { label: "Recusado", tone: "bg-red-500/15 text-red-600 border-red-500/30", Icon: XCircle },
  refunded: { label: "Reembolsado", tone: "bg-muted text-muted-foreground border-border", Icon: RotateCcw },
};

const methodLabel: Record<string, string> = {
  pix: "Pix",
  bolbradesco: "Boleto",
  boleto: "Boleto",
  master: "Mastercard",
  visa: "Visa",
  amex: "Amex",
  elo: "Elo",
  hipercard: "Hipercard",
  account_money: "Saldo Mercado Pago",
};

function fmtBRL(v: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);
}

function fmtDateTime(d: string) {
  return new Date(d).toLocaleString("pt-BR", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

function Cobrancas() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [liveOn, setLiveOn] = useState(false);
  const [pulse, setPulse] = useState(false);

  const { data: payments, isLoading } = useQuery({
    queryKey: ["payments", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("payments")
        .select("*")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!user,
  });

  // Realtime: refetch ao receber INSERT/UPDATE em payments ou subscriptions do usuário
  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel(`user-billing-${user.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "payments", filter: `user_id=eq.${user.id}` },
        () => {
          setPulse(true);
          setTimeout(() => setPulse(false), 1200);
          queryClient.invalidateQueries({ queryKey: ["payments", user.id] });
          queryClient.invalidateQueries({ queryKey: ["sub", user.id] });
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "subscriptions", filter: `user_id=eq.${user.id}` },
        () => {
          queryClient.invalidateQueries({ queryKey: ["sub", user.id] });
        }
      )
      .subscribe((status) => {
        setLiveOn(status === "SUBSCRIBED");
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, queryClient]);

  return (
    <div className="container max-w-2xl mx-auto px-4 py-8">
      <PageHeader title="Minhas cobranças" subtitle="Histórico de pagamentos da assinatura via Mercado Pago" />

      <div className={`flex items-center gap-2 text-xs mb-4 transition-colors ${liveOn ? "text-emerald-600" : "text-muted-foreground"}`}>
        <span className={`relative flex h-2 w-2`}>
          {liveOn && <span className={`absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75 ${pulse ? "animate-ping" : ""}`} />}
          <span className={`relative inline-flex rounded-full h-2 w-2 ${liveOn ? "bg-emerald-500" : "bg-muted-foreground/40"}`} />
        </span>
        <Wifi size={12} />
        {liveOn ? "Atualização ao vivo ativa" : "Conectando atualizações…"}
      </div>


      {isLoading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-24 rounded-2xl bg-muted/40 animate-pulse" />
          ))}
        </div>
      ) : !payments || payments.length === 0 ? (
        <div className="bg-card rounded-2xl border border-border p-10 text-center">
          <div className="w-14 h-14 rounded-full bg-muted/60 flex items-center justify-center mx-auto mb-4">
            <Receipt size={26} className="text-muted-foreground" />
          </div>
          <h3 className="font-serif text-lg font-bold mb-1">Nenhuma cobrança ainda</h3>
          <p className="text-sm text-muted-foreground mb-5">
            Quando você fizer um pagamento, ele aparecerá aqui com o comprovante.
          </p>
          <Link
            to="/app/perfil"
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-gradient-hero text-primary-foreground font-medium text-sm"
          >
            Ir para assinatura
          </Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {payments.map((p) => {
            const meta = statusMeta[p.status] ?? statusMeta.pending;
            const method = p.payment_method ? methodLabel[p.payment_method] ?? p.payment_method : "—";
            const receiptUrl = p.mp_payment_id
              ? `https://www.mercadopago.com.br/payments/${p.mp_payment_id}/ticket`
              : null;
            return (
              <li
                key={p.id}
                className="bg-card rounded-2xl border border-border p-4 sm:p-5 flex items-start gap-4"
              >
                <div className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${meta.tone}`}>
                  <meta.Icon size={20} />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-3 mb-1">
                    <div className="font-semibold">{fmtBRL(Number(p.amount))}</div>
                    <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border whitespace-nowrap ${meta.tone}`}>
                      {meta.label}
                    </span>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {method} · {fmtDateTime(p.paid_at ?? p.created_at)}
                  </div>
                  {p.mp_payment_id && (
                    <div className="text-[11px] text-muted-foreground mt-1 truncate">
                      ID: {p.mp_payment_id}
                    </div>
                  )}

                  {receiptUrl && p.status === "approved" && (
                    <a
                      href={receiptUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 mt-3 text-xs font-medium text-gold hover:underline"
                    >
                      Ver comprovante <ExternalLink size={12} />
                    </a>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
