import { createFileRoute, redirect, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/app-shell";
import { ArrowLeft, RefreshCw, CheckCircle2, XCircle, Clock, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/app/admin/webhooks")({
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    if (!data.session) throw redirect({ to: "/auth" });
    const { data: r } = await supabase.from("user_roles").select("role").eq("user_id", data.session.user.id).eq("role", "admin").maybeSingle();
    if (!r) throw redirect({ to: "/app" });
  },
  component: WebhooksPage,
});

const statusColor: Record<string, string> = {
  approved: "text-emerald-600 bg-emerald-500/10",
  active: "text-emerald-600 bg-emerald-500/10",
  pending: "text-amber-600 bg-amber-500/10",
  trial: "text-sky-600 bg-sky-500/10",
  rejected: "text-destructive bg-destructive/10",
  refunded: "text-muted-foreground bg-secondary",
  cancelled: "text-destructive bg-destructive/10",
  expired: "text-muted-foreground bg-secondary",
};

const statusIcon = (s: string) => {
  if (s === "approved" || s === "active") return <CheckCircle2 size={14} />;
  if (s === "pending" || s === "trial") return <Clock size={14} />;
  if (s === "rejected" || s === "cancelled") return <XCircle size={14} />;
  return <AlertCircle size={14} />;
};

function WebhooksPage() {
  const { data: payments, refetch: refetchPayments, isFetching: f1 } = useQuery({
    queryKey: ["admin-webhooks-payments"],
    queryFn: async () => (await supabase.from("payments").select("*").order("created_at", { ascending: false }).limit(30)).data ?? [],
  });
  const { data: subs, refetch: refetchSubs, isFetching: f2 } = useQuery({
    queryKey: ["admin-webhooks-subs"],
    queryFn: async () => (await supabase.from("subscriptions").select("*").order("updated_at", { ascending: false }).limit(50)).data ?? [],
  });

  const counts = (subs ?? []).reduce<Record<string, number>>((acc, s) => {
    acc[s.status] = (acc[s.status] ?? 0) + 1;
    return acc;
  }, {});

  const refresh = () => { refetchPayments(); refetchSubs(); };

  return (
    <div className="container max-w-5xl mx-auto px-4 py-8">
      <Link to="/app/admin" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-3">
        <ArrowLeft size={16} /> Voltar ao painel
      </Link>
      <div className="flex items-start justify-between gap-3 mb-6">
        <PageHeader title="Webhooks & Assinaturas" subtitle="Resumo dos últimos eventos do Mercado Pago e status das assinaturas" />
        <Button onClick={refresh} variant="outline" size="sm" disabled={f1 || f2}>
          <RefreshCw size={14} className={`mr-2 ${(f1 || f2) ? "animate-spin" : ""}`} /> Atualizar
        </Button>
      </div>

      <section className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-8">
        {(["active", "trial", "pending", "cancelled", "expired"] as const).map((s) => (
          <div key={s} className="p-4 rounded-xl bg-gradient-card border border-border">
            <div className="text-xs uppercase tracking-wide text-muted-foreground">{s}</div>
            <div className="font-serif text-2xl font-bold text-gold mt-1">{counts[s] ?? 0}</div>
          </div>
        ))}
      </section>

      <section className="bg-gradient-card rounded-2xl p-6 border border-border mb-8">
        <h2 className="font-serif text-xl font-bold mb-4">Últimos webhooks (pagamentos)</h2>
        {!payments?.length ? (
          <p className="text-muted-foreground text-sm">Nenhum webhook recebido ainda.</p>
        ) : (
          <div className="space-y-2">
            {payments.map((p) => {
              const raw = p.raw_payload as Record<string, unknown> | null;
              const method = p.payment_method ?? (raw?.payment_type_id as string | undefined) ?? "—";
              return (
                <details key={p.id} className="group rounded-lg bg-secondary/40 border border-border/50">
                  <summary className="cursor-pointer p-3 flex flex-wrap items-center gap-3 text-sm">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${statusColor[p.status] ?? "bg-secondary"}`}>
                      {statusIcon(p.status)} {p.status}
                    </span>
                    <span className="font-medium">R$ {Number(p.amount).toFixed(2)}</span>
                    <span className="text-muted-foreground">{method}</span>
                    <span className="text-muted-foreground ml-auto">{new Date(p.created_at).toLocaleString("pt-BR")}</span>
                  </summary>
                  <div className="px-3 pb-3 text-xs space-y-1 text-muted-foreground">
                    <div><strong>MP ID:</strong> {p.mp_payment_id ?? "—"}</div>
                    <div><strong>Usuário:</strong> {p.user_id}</div>
                    {p.paid_at && <div><strong>Pago em:</strong> {new Date(p.paid_at).toLocaleString("pt-BR")}</div>}
                    {raw && (
                      <pre className="mt-2 p-2 bg-background/60 rounded overflow-auto max-h-64">{JSON.stringify(raw, null, 2)}</pre>
                    )}
                  </div>
                </details>
              );
            })}
          </div>
        )}
      </section>

      <section className="bg-card rounded-2xl p-6 border border-border">
        <h2 className="font-serif text-xl font-bold mb-4">Assinaturas recentes</h2>
        {!subs?.length ? (
          <p className="text-muted-foreground text-sm">Nenhuma assinatura registrada.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase text-muted-foreground">
                <tr><th className="py-2 pr-3">Status</th><th className="py-2 pr-3">Usuário</th><th className="py-2 pr-3">MP Sub</th><th className="py-2 pr-3">Trial até</th><th className="py-2 pr-3">Período até</th><th className="py-2">Atualizada</th></tr>
              </thead>
              <tbody>
                {subs.map((s) => (
                  <tr key={s.id} className="border-t border-border/50">
                    <td className="py-2 pr-3">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${statusColor[s.status] ?? "bg-secondary"}`}>
                        {statusIcon(s.status)} {s.status}
                      </span>
                    </td>
                    <td className="py-2 pr-3 font-mono text-xs">{s.user_id.slice(0, 8)}…</td>
                    <td className="py-2 pr-3 font-mono text-xs">{s.mp_subscription_id ?? "—"}</td>
                    <td className="py-2 pr-3">{s.trial_ends_at ? new Date(s.trial_ends_at).toLocaleDateString("pt-BR") : "—"}</td>
                    <td className="py-2 pr-3">{s.current_period_end ? new Date(s.current_period_end).toLocaleDateString("pt-BR") : "—"}</td>
                    <td className="py-2 text-muted-foreground">{new Date(s.updated_at).toLocaleString("pt-BR")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
