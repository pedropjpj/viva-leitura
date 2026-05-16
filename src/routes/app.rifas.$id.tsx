import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { ArrowLeft, Trophy, Trash2, Sparkles, Ticket, MessageCircle } from "lucide-react";

function waLink(phone: string | null | undefined, text: string) {
  const digits = (phone ?? "").replace(/\D/g, "");
  if (!digits) return null;
  const normalized = digits.length <= 11 ? `55${digits}` : digits;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
}
import { toast } from "sonner";

export const Route = createFileRoute("/app/rifas/$id")({ component: RifaDetail });

type Raffle = {
  id: string; owner_id: string; title: string; description: string | null;
  prize: string | null; total_numbers: number; price: number; status: string;
  winner_number: number | null; winner_name: string | null;
  draw_date: string | null; drawn_at: string | null; created_at: string;
};
type RNumber = { id: string; raffle_id: string; number: number; buyer_name: string; buyer_phone: string | null; notes: string | null };

function RifaDetail() {
  const { id } = Route.useParams();
  const { user } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [selectedNum, setSelectedNum] = useState<number | null>(null);
  const [buyerName, setBuyerName] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");

  const { data: raffle } = useQuery({
    queryKey: ["raffle", id],
    queryFn: async () => {
      const { data } = await supabase.from("raffles" as any).select("*").eq("id", id).maybeSingle();
      return (data ?? null) as unknown as Raffle | null;
    },
  });

  const isOwner = !!user && raffle?.owner_id === user.id;

  const { data: numbers } = useQuery({
    queryKey: ["raffle-numbers", id, isOwner],
    enabled: !!raffle,
    queryFn: async () => {
      if (isOwner) {
        const { data } = await supabase.from("raffle_numbers" as any).select("*").eq("raffle_id", id).order("number");
        return (data ?? []) as unknown as RNumber[];
      }
      // Non-owners: only sold-number list (no PII)
      const { data } = await (supabase as any).rpc("raffle_sold_numbers", { _raffle_id: id });
      return ((data ?? []) as { number: number }[]).map((r) => ({
        id: String(r.number), raffle_id: id, number: r.number, buyer_name: "", buyer_phone: null, notes: null, created_at: "",
      })) as unknown as RNumber[];
    },
  });

  const sold = useMemo(() => new Map((numbers ?? []).map((n) => [n.number, n] as const)), [numbers]);

  const sell = useMutation({
    mutationFn: async () => {
      if (selectedNum == null) throw new Error("Escolha um número");
      if (!buyerName.trim()) throw new Error("Informe o nome do comprador");
      const { error } = await supabase.from("raffle_numbers" as any).insert({
        raffle_id: id,
        number: selectedNum,
        buyer_name: buyerName.trim(),
        buyer_phone: buyerPhone.trim() || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success(`Nº ${selectedNum} vendido!`);
      setSelectedNum(null); setBuyerName(""); setBuyerPhone("");
      qc.invalidateQueries({ queryKey: ["raffle-numbers", id] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const removeNum = useMutation({
    mutationFn: async (numberId: string) => {
      const { error } = await supabase.from("raffle_numbers" as any).delete().eq("id", numberId);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["raffle-numbers", id] }),
    onError: (e: any) => toast.error(e.message),
  });

  const draw = useMutation({
    mutationFn: async () => {
      if (!numbers?.length) throw new Error("Nenhum número vendido");
      const winnerEntry = numbers[Math.floor(Math.random() * numbers.length)];
      const { error } = await supabase.from("raffles" as any).update({
        winner_number: winnerEntry.number,
        winner_name: winnerEntry.buyer_name,
        drawn_at: new Date().toISOString(),
        status: "drawn",
      }).eq("id", id);
      if (error) throw error;
      return winnerEntry;
    },
    onSuccess: (w) => {
      toast.success(`🎉 Ganhador: nº ${w.number} — ${w.buyer_name}`);
      qc.invalidateQueries({ queryKey: ["raffle", id] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const deleteRaffle = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("raffles" as any).delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Rifa excluída"); navigate({ to: "/app/rifas" }); },
    onError: (e: any) => toast.error(e.message),
  });

  if (!raffle) {
    return <div className="container max-w-3xl mx-auto px-4 py-8">Carregando...</div>;
  }

  const grid = Array.from({ length: raffle.total_numbers }, (_, i) => i + 1);

  return (
    <div className="container max-w-4xl mx-auto px-4 py-8">
      <Link to="/app/rifas" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4">
        <ArrowLeft size={14} /> Voltar
      </Link>

      <div className="bg-gradient-card rounded-2xl p-6 border border-border shadow-elegant mb-6">
        <div className="flex items-start gap-3 flex-wrap">
          <div className="w-12 h-12 rounded-lg bg-gradient-gold flex items-center justify-center text-gold-foreground">
            <Ticket size={24} />
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="font-serif text-2xl md:text-3xl font-bold">{raffle.title}</h1>
            {raffle.prize && <p className="text-sm text-muted-foreground mt-1 flex items-center gap-1"><Trophy size={14} /> {raffle.prize}</p>}
            {raffle.description && <p className="text-sm mt-2">{raffle.description}</p>}
            <div className="flex gap-3 text-xs text-muted-foreground mt-2 flex-wrap">
              <span>{numbers?.length ?? 0} de {raffle.total_numbers} vendidos</span>
              {Number(raffle.price) > 0 && <span>R$ {Number(raffle.price).toFixed(2)} cada</span>}
              {raffle.draw_date && <span>Sorteio: {new Date(raffle.draw_date).toLocaleDateString("pt-BR")}</span>}
            </div>
          </div>
        </div>

        {raffle.winner_number != null && (() => {
          const winnerEntry = numbers?.find((x) => x.number === raffle.winner_number);
          const winnerWa = waLink(
            winnerEntry?.buyer_phone,
            `🎉 Parabéns ${raffle.winner_name}! Você ganhou a rifa "${raffle.title}" com o número ${raffle.winner_number}.${raffle.prize ? ` Prêmio: ${raffle.prize}.` : ""} Em breve entraremos em contato para entregar.`
          );
          return (
            <div className="mt-4 p-4 rounded-xl bg-gradient-hero text-primary-foreground">
              <div className="text-xs uppercase tracking-wider text-gold font-semibold">Ganhador</div>
              <div className="font-serif text-2xl font-bold">Nº {raffle.winner_number} — {raffle.winner_name}</div>
              {raffle.drawn_at && <div className="text-xs text-primary-foreground/80 mt-1">Sorteado em {new Date(raffle.drawn_at).toLocaleString("pt-BR")}</div>}
              {winnerWa && (
                <a href={winnerWa} target="_blank" rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#25D366] text-white text-sm font-semibold hover:opacity-90">
                  <MessageCircle size={16} /> Avisar ganhador no WhatsApp
                </a>
              )}
            </div>
          );
        })()}

        {isOwner && raffle.status !== "drawn" && (numbers?.length ?? 0) > 0 && (
          <Button onClick={() => draw.mutate()} disabled={draw.isPending} className="mt-4 bg-gradient-hero text-primary-foreground">
            <Sparkles size={16} className="mr-1" /> Sortear ganhador
          </Button>
        )}

        {isOwner && (
          <Button variant="ghost" size="sm" onClick={() => confirm("Excluir a rifa e todos os números?") && deleteRaffle.mutate()} className="mt-4 ml-2 text-destructive">
            <Trash2 size={14} className="mr-1" /> Excluir rifa
          </Button>
        )}
      </div>

      <h2 className="font-serif text-xl font-bold mb-3">Números</h2>
      <p className="text-xs text-muted-foreground mb-3">
        {isOwner ? "Toque em um número livre para registrar o comprador. Toque em um número vendido para ver os detalhes." : "Apenas o dono da rifa pode marcar vendas."}
      </p>

      <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 gap-2 mb-8">
        {grid.map((n) => {
          const s = sold.get(n);
          const isSold = !!s;
          const isWinner = raffle.winner_number === n;
          return (
            <button
              key={n}
              type="button"
              disabled={!isOwner && !isSold}
              onClick={() => {
                if (isSold) {
                  if (isOwner && confirm(`Liberar nº ${n} (comprador: ${s!.buyer_name})?`)) {
                    removeNum.mutate(s!.id);
                  }
                } else if (isOwner) {
                  setSelectedNum(n);
                }
              }}
              className={`aspect-square rounded-lg border text-sm font-bold flex items-center justify-center transition-all
                ${isWinner ? "bg-gradient-hero text-primary-foreground border-gold ring-2 ring-gold animate-pulse" :
                  isSold ? "bg-gold-soft border-gold text-gold-foreground" :
                  "bg-card border-border hover:border-gold hover:bg-gold-soft/30"}`}
              title={isSold ? `${s!.buyer_name}${s!.buyer_phone ? " — " + s!.buyer_phone : ""}` : `Número ${n} livre`}
            >
              {n}
            </button>
          );
        })}
      </div>

      {isOwner && numbers && numbers.length > 0 && (
        <>
          <h2 className="font-serif text-xl font-bold mb-3">Compradores</h2>
          <div className="space-y-2 mb-6">
            {numbers.map((n) => {
              const wa = waLink(
                n.buyer_phone,
                `Olá ${n.buyer_name}! Confirmando sua participação na rifa "${raffle.title}" com o número ${n.number}.${raffle.draw_date ? ` Sorteio em ${new Date(raffle.draw_date).toLocaleDateString("pt-BR")}.` : ""} Boa sorte! 🍀`
              );
              return (
                <div key={n.id} className="p-3 rounded-lg bg-card border border-border flex items-center gap-3">
                  <Badge className="bg-gold text-gold-foreground">{n.number}</Badge>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm truncate">{n.buyer_name}</div>
                    {n.buyer_phone && <div className="text-xs text-muted-foreground">{n.buyer_phone}</div>}
                  </div>
                  {wa && (
                    <a href={wa} target="_blank" rel="noopener noreferrer"
                      className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-[#25D366] text-white hover:opacity-90"
                      title="Enviar WhatsApp">
                      <MessageCircle size={16} />
                    </a>
                  )}
                  {isOwner && (
                    <Button variant="ghost" size="sm" className="text-destructive" onClick={() => removeNum.mutate(n.id)}>
                      <Trash2 size={14} />
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      <Dialog open={selectedNum != null} onOpenChange={(o) => { if (!o) setSelectedNum(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Vender número {selectedNum}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label>Nome do comprador *</Label><Input value={buyerName} onChange={(e) => setBuyerName(e.target.value)} autoFocus /></div>
            <div><Label>Telefone (opcional)</Label><Input value={buyerPhone} onChange={(e) => setBuyerPhone(e.target.value)} placeholder="(11) 99999-9999" /></div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setSelectedNum(null)}>Cancelar</Button>
            <Button onClick={() => sell.mutate()} disabled={sell.isPending} className="bg-gradient-hero text-primary-foreground">
              {sell.isPending ? "Salvando..." : "Confirmar venda"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
