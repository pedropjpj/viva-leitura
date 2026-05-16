import { createFileRoute, redirect, Link } from "@tanstack/react-router";
import { Activity } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/app-shell";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { HarpaImport } from "@/components/admin/harpa-import";
import { BooksManager } from "@/components/admin/books-manager";
import { ExclusiveBooksManager } from "@/components/admin/exclusive-books-manager";
import { DevotionalsManager } from "@/components/admin/devotionals-manager";

import { BibleImport } from "@/components/admin/bible-import";
import { IntimacyManager } from "@/components/admin/intimacy-manager";
import { PrayerRequestsManager } from "@/components/admin/prayer-requests-manager";
import { UsersManager } from "@/components/admin/users-manager";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CategoriesManager } from "@/components/admin/categories-manager";
import { PlansManager } from "@/components/admin/plans-manager";
import { NavManager } from "@/components/admin/nav-manager";
import { SermonsManager } from "@/components/admin/sermons-manager";
import { ChannelsManager } from "@/components/admin/channels-manager";

export const Route = createFileRoute("/app/admin")({
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    if (!data.session) throw redirect({ to: "/auth" });
    const { data: r } = await supabase.from("user_roles").select("role").eq("user_id", data.session.user.id).eq("role", "admin").maybeSingle();
    if (!r) throw redirect({ to: "/app" });
  },
  component: Admin,
});

function Admin() {
  const { data: settings, refetch } = useQuery({
    queryKey: ["settings"],
    queryFn: async () => (await supabase.from("app_settings").select("*").eq("id", 1).maybeSingle()).data,
  });
  const { data: users } = useQuery({
    queryKey: ["admin-users"],
    queryFn: async () => (await supabase.from("subscriptions").select("user_id, status, trial_ends_at, current_period_end").limit(100)).data ?? [],
  });
  const { data: payments } = useQuery({
    queryKey: ["admin-payments"],
    queryFn: async () => (await supabase.from("payments").select("*").order("created_at", { ascending: false }).limit(50)).data ?? [],
  });

  const [priceMonthly, setPriceMonthly] = useState("");
  const [priceQuarterly, setPriceQuarterly] = useState("");
  const [priceYearly, setPriceYearly] = useState("");
  const [trial, setTrial] = useState("");
  const [pubKey, setPubKey] = useState("");
  const [enabled, setEnabled] = useState(true);
  const [whatsapp, setWhatsapp] = useState("");

  const webhookUrl = typeof window !== "undefined" ? `${window.location.origin}/api/public/mp-webhook` : "";

  useEffect(() => {
    if (settings) {
      setPriceMonthly(String(settings.price_monthly ?? settings.subscription_price ?? "19.90"));
      setPriceQuarterly(String(settings.price_quarterly ?? "49.90"));
      setPriceYearly(String(settings.price_yearly ?? "179.90"));
      setTrial(String(settings.trial_days));
      setPubKey(settings.mp_public_key ?? "");
      setEnabled(settings.mp_enabled);
      setWhatsapp((settings as any).whatsapp_url ?? "");
    }
  }, [settings]);

  async function save() {
    const { error } = await supabase.from("app_settings").update({
      price_monthly: parseFloat(priceMonthly),
      price_quarterly: parseFloat(priceQuarterly),
      price_yearly: parseFloat(priceYearly),
      subscription_price: parseFloat(priceMonthly),
      trial_days: parseInt(trial, 10),
      mp_public_key: pubKey || null,
      mp_enabled: enabled,
      whatsapp_url: whatsapp || null,
    } as any).eq("id", 1);
    if (error) toast.error(error.message);
    else { toast.success("Configurações salvas"); refetch(); }
  }

  const totalRevenue = payments?.filter((p) => p.status === "approved").reduce((s, p) => s + Number(p.amount), 0) ?? 0;

  return (
    <div className="container max-w-5xl mx-auto px-4 py-8">
      <PageHeader title="Painel administrativo" subtitle="Gerencie assinatura, conteúdo e usuários" />

      <div className="grid md:grid-cols-3 gap-4 mb-8">
        <Stat label="Assinantes" value={users?.length ?? 0} />
        <Stat label="Pagamentos" value={payments?.length ?? 0} />
        <Stat label="Receita total" value={`R$ ${totalRevenue.toFixed(2)}`} />
      </div>

      <Tabs defaultValue="interface" className="w-full">
        <TabsList className="grid grid-cols-2 md:grid-cols-5 mb-6">
          <TabsTrigger value="interface">Interface</TabsTrigger>
          <TabsTrigger value="conteudo">Conteúdo</TabsTrigger>
          <TabsTrigger value="usuarios">Usuários</TabsTrigger>
          <TabsTrigger value="oracoes">Orações</TabsTrigger>
          <TabsTrigger value="financeiro">Financeiro</TabsTrigger>
        </TabsList>

        <TabsContent value="interface">
          <section className="bg-gradient-card rounded-2xl p-6 border-2 border-gold mb-8">
            <h2 className="font-serif text-2xl font-bold text-gold mb-1">Organizar Interface do App</h2>
            <p className="text-sm text-muted-foreground">
              Controle as abas do menu, ordene os canais da Streaming, escolha quais aparecem na Home,
              defina banners, ícones e destaques. Tudo que o usuário vê no app é organizado aqui.
            </p>
          </section>
          <NavManager />
          <ChannelsManager />
        </TabsContent>

        <TabsContent value="conteudo">
          <SermonsManager />
          <CategoriesManager />
          <PlansManager />
          <ExclusiveBooksManager />
          <BooksManager />
          <DevotionalsManager />
          <IntimacyManager />
          <HarpaImport />
          <BibleImport />
        </TabsContent>

        <TabsContent value="usuarios">
          <UsersManager />
        </TabsContent>

        <TabsContent value="oracoes">
          <PrayerRequestsManager />
        </TabsContent>

        <TabsContent value="financeiro">
          <section className="bg-gradient-card rounded-2xl p-6 border border-border mb-8">
            <h2 className="font-serif text-xl font-bold mb-4">Planos & Mercado Pago</h2>
            <div className="grid md:grid-cols-3 gap-4">
              <div><Label>Plano Mensal (R$)</Label><Input value={priceMonthly} onChange={(e) => setPriceMonthly(e.target.value)} /></div>
              <div><Label>Plano Trimestral (R$)</Label><Input value={priceQuarterly} onChange={(e) => setPriceQuarterly(e.target.value)} /></div>
              <div><Label>Plano Anual (R$)</Label><Input value={priceYearly} onChange={(e) => setPriceYearly(e.target.value)} /></div>
              <div><Label>Dias de teste grátis</Label><Input value={trial} onChange={(e) => setTrial(e.target.value)} /></div>
              <div className="md:col-span-2"><Label>Mercado Pago — Public Key</Label><Input value={pubKey} onChange={(e) => setPubKey(e.target.value)} placeholder="APP_USR-..." /></div>
              <div className="md:col-span-3 flex items-center gap-3"><Switch checked={enabled} onCheckedChange={setEnabled} /><span className="text-sm">Mercado Pago ativo</span></div>
              <div className="md:col-span-3">
                <Label>URL do Webhook</Label>
                <Input value={webhookUrl} readOnly onFocus={(e) => e.currentTarget.select()} className="font-mono text-xs" />
              </div>
              <div className="md:col-span-3">
                <Label>WhatsApp de suporte (URL completa ou número com DDI, ex: 5511999999999)</Label>
                <Input value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="5511999999999 ou https://wa.me/55..." />
              </div>
            </div>
            <Button onClick={save} className="mt-4 bg-gradient-hero text-primary-foreground">Salvar</Button>
          </section>

          <Link to="/app/admin/webhooks" className="flex items-center gap-3 p-4 rounded-2xl bg-gradient-card border-2 border-gold mb-8 hover:bg-gold-soft/30 transition-colors">
            <div className="w-11 h-11 rounded-xl bg-gradient-gold flex items-center justify-center text-gold-foreground"><Activity size={22} /></div>
            <div className="flex-1">
              <div className="font-serif font-bold">Webhooks & Assinaturas</div>
              <div className="text-xs text-muted-foreground">Eventos do Mercado Pago e status</div>
            </div>
          </Link>

          <section className="bg-card rounded-2xl p-6 border border-border">
            <h2 className="font-serif text-xl font-bold mb-4">Pagamentos recentes</h2>
            {!payments?.length ? <p className="text-muted-foreground text-sm">Nenhum pagamento ainda.</p> : (
              <div className="space-y-2 text-sm">
                {payments.map((p) => (
                  <div key={p.id} className="flex justify-between p-3 rounded-lg bg-secondary/40">
                    <span>{new Date(p.created_at).toLocaleString("pt-BR")}</span>
                    <span>R$ {Number(p.amount).toFixed(2)}</span>
                    <span className={p.status === "approved" ? "text-gold" : "text-muted-foreground"}>{p.status}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: any }) {
  return (
    <div className="p-5 rounded-xl bg-gradient-card border border-border">
      <div className="text-sm text-muted-foreground">{label}</div>
      <div className="font-serif text-3xl font-bold text-gold mt-1">{value}</div>
    </div>
  );
}
