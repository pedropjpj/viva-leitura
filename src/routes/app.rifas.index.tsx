import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { PageHeader } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Ticket, Plus, Trophy, Calendar } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/app/rifas/")({ component: RifasIndex });

type Raffle = {
  id: string;
  owner_id: string;
  title: string;
  description: string | null;
  prize: string | null;
  total_numbers: number;
  price: number;
  status: string;
  winner_number: number | null;
  winner_name: string | null;
  draw_date: string | null;
  drawn_at: string | null;
  created_at: string;
};

function RifasIndex() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [prize, setPrize] = useState("");
  const [total, setTotal] = useState("100");
  const [price, setPrice] = useState("0");
  const [drawDate, setDrawDate] = useState("");

  const { data: raffles } = useQuery({
    queryKey: ["raffles"],
    queryFn: async () => {
      const { data } = await supabase.from("raffles" as any).select("*").order("created_at", { ascending: false });
      return (data ?? []) as unknown as Raffle[];
    },
  });

  const create = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Faça login");
      if (!title.trim()) throw new Error("Informe o título");
      const totalNum = Math.max(1, Math.min(1000, parseInt(total) || 100));
      const { error } = await supabase.from("raffles" as any).insert({
        owner_id: user.id,
        title: title.trim(),
        description: description.trim() || null,
        prize: prize.trim() || null,
        total_numbers: totalNum,
        price: parseFloat(price) || 0,
        draw_date: drawDate || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Rifa criada!");
      setOpen(false);
      setTitle(""); setDescription(""); setPrize(""); setTotal("100"); setPrice("0"); setDrawDate("");
      qc.invalidateQueries({ queryKey: ["raffles"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const myRaffles = (raffles ?? []).filter((r) => r.owner_id === user?.id);
  const otherRaffles = (raffles ?? []).filter((r) => r.owner_id !== user?.id);

  return (
    <div className="container max-w-5xl mx-auto px-4 py-8">
      <PageHeader
        title="Rifas Solidárias"
        subtitle="Crie sua própria rifa, registre quem comprou cada número e sorteie o ganhador."
        action={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="bg-gradient-hero text-primary-foreground">
                <Plus size={16} className="mr-1" /> Nova rifa
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Criar nova rifa</DialogTitle></DialogHeader>
              <div className="space-y-3">
                <div><Label>Título *</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex: Rifa para a obra da igreja" /></div>
                <div><Label>Descrição</Label><Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} /></div>
                <div><Label>Prêmio</Label><Input value={prize} onChange={(e) => setPrize(e.target.value)} placeholder="Ex: Cesta básica + Bíblia" /></div>
                <div className="grid grid-cols-3 gap-2">
                  <div><Label>Nº de bilhetes</Label><Input type="number" min={1} max={1000} value={total} onChange={(e) => setTotal(e.target.value)} /></div>
                  <div><Label>Valor (R$)</Label><Input type="number" step="0.01" min={0} value={price} onChange={(e) => setPrice(e.target.value)} /></div>
                  <div><Label>Data sorteio</Label><Input type="date" value={drawDate} onChange={(e) => setDrawDate(e.target.value)} /></div>
                </div>
              </div>
              <DialogFooter>
                <Button variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button>
                <Button onClick={() => create.mutate()} disabled={create.isPending} className="bg-gradient-hero text-primary-foreground">
                  {create.isPending ? "Criando..." : "Criar rifa"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        }
      />

      <h2 className="font-serif text-xl font-bold mb-3">Minhas rifas</h2>
      {!myRaffles.length ? (
        <p className="text-sm text-muted-foreground mb-8">Você ainda não criou nenhuma rifa.</p>
      ) : (
        <div className="grid sm:grid-cols-2 gap-3 mb-8">
          {myRaffles.map((r) => <RaffleCard key={r.id} r={r} />)}
        </div>
      )}

      {otherRaffles.length > 0 && (
        <>
          <h2 className="font-serif text-xl font-bold mb-3">Rifas da comunidade</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            {otherRaffles.map((r) => <RaffleCard key={r.id} r={r} />)}
          </div>
        </>
      )}
    </div>
  );
}

function RaffleCard({ r }: { r: Raffle }) {
  return (
    <Link
      to="/app/rifas/$id"
      params={{ id: r.id }}
      className="p-4 rounded-xl border border-border bg-gradient-card hover:shadow-elegant hover:-translate-y-0.5 transition-all"
    >
      <div className="flex items-start gap-3">
        <div className="w-11 h-11 rounded-lg bg-gradient-gold flex items-center justify-center text-gold-foreground shrink-0">
          <Ticket size={20} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-serif font-bold truncate">{r.title}</h3>
            {r.status === "drawn" && <Badge className="bg-gold text-gold-foreground text-[10px]">Sorteada</Badge>}
            {r.status === "closed" && <Badge variant="secondary" className="text-[10px]">Encerrada</Badge>}
          </div>
          {r.prize && <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1"><Trophy size={11} /> {r.prize}</p>}
          <div className="text-xs text-muted-foreground mt-1 flex items-center gap-3 flex-wrap">
            <span>{r.total_numbers} bilhetes</span>
            {Number(r.price) > 0 && <span>R$ {Number(r.price).toFixed(2)}</span>}
            {r.draw_date && <span className="flex items-center gap-1"><Calendar size={11} /> {new Date(r.draw_date).toLocaleDateString("pt-BR")}</span>}
          </div>
          {r.winner_number != null && (
            <div className="mt-2 text-sm text-gold font-semibold">
              🎉 Ganhador: nº {r.winner_number} — {r.winner_name ?? "?"}
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}
