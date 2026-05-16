import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { HandHelping, Check, Trash2, Mail, MailOpen, Send, MessageCircle } from "lucide-react";

type PrayerRequest = {
  id: string;
  user_id: string;
  area: string;
  message: string | null;
  read_at: string | null;
  admin_reply: string | null;
  replied_at: string | null;
  replied_by: string | null;
  created_at: string;
};

type ProfileLite = { id: string; display_name: string | null };

export function PrayerRequestsManager() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const [replyDraft, setReplyDraft] = useState<Record<string, string>>({});
  const [openReply, setOpenReply] = useState<string | null>(null);

  const { data: requests, isLoading } = useQuery({
    queryKey: ["admin-prayer-requests"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("prayer_requests" as any)
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) throw error;
      return (data ?? []) as unknown as PrayerRequest[];
    },
  });

  const userIds = Array.from(new Set((requests ?? []).map((r) => r.user_id)));
  const { data: profiles } = useQuery({
    queryKey: ["admin-prayer-profiles", userIds.join(",")],
    enabled: userIds.length > 0,
    queryFn: async () => {
      const { data } = await supabase.from("profiles").select("id, display_name").in("id", userIds);
      return (data ?? []) as ProfileLite[];
    },
  });
  const nameOf = (uid: string) =>
    profiles?.find((p) => p.id === uid)?.display_name ?? "Usuário";

  async function markRead(r: PrayerRequest) {
    const { error } = await supabase
      .from("prayer_requests" as any)
      .update({ read_at: r.read_at ? null : new Date().toISOString() })
      .eq("id", r.id);
    if (error) toast.error(error.message);
    else qc.invalidateQueries({ queryKey: ["admin-prayer-requests"] });
  }

  async function remove(id: string) {
    if (!confirm("Excluir este pedido de oração?")) return;
    const { error } = await supabase.from("prayer_requests" as any).delete().eq("id", id);
    if (error) toast.error(error.message);
    else {
      toast.success("Pedido removido");
      qc.invalidateQueries({ queryKey: ["admin-prayer-requests"] });
    }
  }

  async function sendReply(r: PrayerRequest) {
    const text = (replyDraft[r.id] ?? "").trim();
    if (!text) { toast.error("Escreva uma mensagem"); return; }
    if (!user) return;

    const { error: updErr } = await supabase
      .from("prayer_requests" as any)
      .update({
        admin_reply: text,
        replied_at: new Date().toISOString(),
        replied_by: user.id,
        read_at: r.read_at ?? new Date().toISOString(),
      })
      .eq("id", r.id);
    if (updErr) { toast.error(updErr.message); return; }

    const { error: notifErr } = await supabase.from("notifications").insert({
      user_id: r.user_id,
      title: "Resposta ao seu pedido de oração 🙏",
      body: text.slice(0, 280),
      link: "/app/oracao",
    });
    if (notifErr) toast.error("Resposta salva, mas falhou ao notificar: " + notifErr.message);
    else toast.success("Mensagem enviada e notificada ao usuário");

    setReplyDraft((d) => ({ ...d, [r.id]: "" }));
    setOpenReply(null);
    qc.invalidateQueries({ queryKey: ["admin-prayer-requests"] });
  }

  const unread = requests?.filter((r) => !r.read_at).length ?? 0;

  return (
    <section className="bg-gradient-card rounded-2xl p-6 border border-border mb-8">
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <h2 className="font-serif text-xl font-bold flex items-center gap-2">
          <HandHelping size={20} /> Pedidos de Oração
          {unread > 0 && <Badge className="bg-gold text-gold-foreground">{unread} novos</Badge>}
        </h2>
        <span className="text-sm text-muted-foreground">{requests?.length ?? 0} no total</span>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Carregando...</p>
      ) : !requests?.length ? (
        <p className="text-sm text-muted-foreground">Nenhum pedido recebido ainda.</p>
      ) : (
        <div className="space-y-3">
          {requests.map((r) => (
            <div
              key={r.id}
              className={`p-4 rounded-xl border ${r.read_at ? "bg-secondary/30 border-border" : "bg-gold-soft/40 border-gold"}`}
            >
              <div className="flex items-start justify-between gap-3 mb-2 flex-wrap">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="outline" className="border-gold text-gold">{r.area}</Badge>
                    <span className="font-semibold text-sm">{nameOf(r.user_id)}</span>
                    {!r.read_at && <Badge className="bg-gold text-gold-foreground text-[10px]">Novo</Badge>}
                    {r.admin_reply && <Badge variant="secondary" className="text-[10px]">Respondido</Badge>}
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {new Date(r.created_at).toLocaleString("pt-BR")}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Button variant="ghost" size="sm" onClick={() => setOpenReply(openReply === r.id ? null : r.id)} title="Responder">
                    <MessageCircle size={16} />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => markRead(r)} title={r.read_at ? "Marcar como não lido" : "Marcar como lido"}>
                    {r.read_at ? <MailOpen size={16} /> : <Mail size={16} />}
                  </Button>
                  <Button variant="ghost" size="sm" className="text-destructive" onClick={() => remove(r.id)}>
                    <Trash2 size={16} />
                  </Button>
                </div>
              </div>
              {r.message ? (
                <p className="text-sm whitespace-pre-line leading-relaxed">{r.message}</p>
              ) : (
                <p className="text-xs italic text-muted-foreground flex items-center gap-1">
                  <Check size={12} /> Apenas a área foi indicada (sem texto)
                </p>
              )}

              {r.admin_reply && (
                <div className="mt-3 p-3 rounded-lg bg-gold-soft/60 border border-gold/40">
                  <div className="text-[11px] uppercase tracking-wider text-gold font-semibold mb-1">
                    Sua resposta — {r.replied_at ? new Date(r.replied_at).toLocaleString("pt-BR") : ""}
                  </div>
                  <p className="text-sm whitespace-pre-line">{r.admin_reply}</p>
                </div>
              )}

              {openReply === r.id && (
                <div className="mt-3 space-y-2">
                  <Textarea
                    rows={3}
                    placeholder="Escreva uma mensagem de oração e encorajamento..."
                    value={replyDraft[r.id] ?? ""}
                    onChange={(e) => setReplyDraft((d) => ({ ...d, [r.id]: e.target.value.slice(0, 1000) }))}
                  />
                  <div className="flex gap-2 justify-end">
                    <Button size="sm" variant="ghost" onClick={() => setOpenReply(null)}>Cancelar</Button>
                    <Button size="sm" onClick={() => sendReply(r)} className="bg-gradient-hero text-primary-foreground">
                      <Send size={14} className="mr-1" /> Enviar e notificar
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
