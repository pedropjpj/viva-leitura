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
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import { Users, Plus, Calendar, MapPin, Clock, LogIn, Crown } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/app/celulas/")({ component: CelulasIndex });

type Cell = {
  id: string;
  name: string;
  description: string | null;
  leader_id: string;
  day_of_week: string | null;
  meeting_time: string | null;
  location: string | null;
  invite_code: string | null;
};

const DAYS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

function genCode() {
  return Array.from({ length: 8 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 32)]).join("");
}

function CelulasIndex() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [day, setDay] = useState("");
  const [time, setTime] = useState("");
  const [location, setLocation] = useState("");
  const [joinCode, setJoinCode] = useState("");

  const { data: cells } = useQuery({
    queryKey: ["my-cells", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data: led } = await supabase.from("cells" as any).select("*").eq("leader_id", user!.id);
      const { data: memberships } = await supabase.from("cell_members" as any).select("cell_id").eq("user_id", user!.id);
      const ids = (memberships ?? []).map((m: any) => m.cell_id);
      let memberCells: any[] = [];
      if (ids.length) {
        const { data } = await supabase.from("cells" as any).select("*").in("id", ids);
        memberCells = data ?? [];
      }
      const all = [...(led ?? []), ...memberCells];
      const seen = new Set<string>();
      return all.filter((c: any) => (seen.has(c.id) ? false : (seen.add(c.id), true))) as Cell[];
    },
  });

  const create = useMutation({
    mutationFn: async () => {
      if (!name.trim()) throw new Error("Nome obrigatório");
      const code = genCode();
      const { data, error } = await supabase.from("cells" as any).insert({
        name: name.trim(),
        description: description.trim() || null,
        leader_id: user!.id,
        day_of_week: day || null,
        meeting_time: time || null,
        location: location.trim() || null,
        invite_code: code,
      } as any).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      toast.success("Célula criada!");
      setCreateOpen(false);
      setName(""); setDescription(""); setDay(""); setTime(""); setLocation("");
      qc.invalidateQueries({ queryKey: ["my-cells"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const join = useMutation({
    mutationFn: async () => {
      const code = joinCode.trim().toUpperCase();
      if (!code) throw new Error("Informe o código");
      const { data: cell, error } = await (supabase as any).rpc("find_cell_by_invite", { _code: code }).maybeSingle();
      if (error) throw error;
      if (!cell) throw new Error("Código não encontrado");
      if ((cell as any).leader_id === user!.id) throw new Error("Você já é o líder dessa célula");
      const { error: e2 } = await supabase.from("cell_members" as any).insert({ cell_id: (cell as any).id, user_id: user!.id } as any);
      if (e2 && !String(e2.message).includes("duplicate")) throw e2;
      return cell;
    },
    onSuccess: () => {
      toast.success("Você entrou na célula!");
      setJoinOpen(false); setJoinCode("");
      qc.invalidateQueries({ queryKey: ["my-cells"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div className="container max-w-4xl mx-auto px-4 py-6 md:py-8">
      <PageHeader
        title="Células"
        subtitle="Crie ou participe de uma célula da sua igreja"
        action={
          <div className="flex gap-2">
            <Dialog open={joinOpen} onOpenChange={setJoinOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm"><LogIn size={16} className="mr-1" /> Entrar</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Entrar com código</DialogTitle>
                  <DialogDescription>Digite o código de convite recebido do líder.</DialogDescription>
                </DialogHeader>
                <Input value={joinCode} onChange={(e) => setJoinCode(e.target.value.toUpperCase())} placeholder="EX: AB12CD34" className="uppercase tracking-widest text-center font-mono" />
                <DialogFooter>
                  <Button onClick={() => join.mutate()} disabled={join.isPending}>Entrar</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
              <DialogTrigger asChild>
                <Button size="sm"><Plus size={16} className="mr-1" /> Criar</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Nova célula</DialogTitle></DialogHeader>
                <div className="space-y-3">
                  <div><Label>Nome *</Label><Input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} /></div>
                  <div><Label>Descrição</Label><Textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={500} /></div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label>Dia da semana</Label>
                      <select className="w-full h-9 rounded-md border border-input bg-background px-2 text-sm" value={day} onChange={(e) => setDay(e.target.value)}>
                        <option value="">—</option>
                        {DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
                      </select>
                    </div>
                    <div><Label>Horário</Label><Input type="time" value={time} onChange={(e) => setTime(e.target.value)} /></div>
                  </div>
                  <div><Label>Local</Label><Input value={location} onChange={(e) => setLocation(e.target.value)} maxLength={200} placeholder="Endereço ou referência" /></div>
                </div>
                <DialogFooter><Button onClick={() => create.mutate()} disabled={create.isPending}>Criar</Button></DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        }
      />

      {!cells?.length ? (
        <div className="text-center py-16 text-muted-foreground">
          <Users className="mx-auto mb-3 opacity-40" size={48} />
          <p>Você ainda não participa de nenhuma célula.</p>
          <p className="text-sm mt-1">Crie a sua ou entre com um código de convite.</p>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {cells.map((c) => {
            const isLeader = c.leader_id === user?.id;
            return (
              <Link key={c.id} to="/app/celulas/$id" params={{ id: c.id }} className="block">
                <div className="rounded-xl border bg-card p-4 hover:shadow-md transition-shadow flex gap-3">
                  <div className="w-14 h-14 rounded-xl bg-secondary overflow-hidden shrink-0 flex items-center justify-center font-bold text-muted-foreground">
                    {(c as any).logo_url ? <img src={(c as any).logo_url} alt="" className="w-full h-full object-cover" /> : c.name.slice(0, 1).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <h3 className="font-serif text-lg font-semibold truncate">{c.name}</h3>
                      {isLeader && <Badge variant="secondary" className="gap-1 shrink-0"><Crown size={12} /> Líder</Badge>}
                    </div>
                    {c.description && <p className="text-sm text-muted-foreground line-clamp-2 mb-2">{c.description}</p>}
                    <div className="text-xs text-muted-foreground space-y-1">
                      {c.day_of_week && <div className="flex items-center gap-1"><Calendar size={12} /> {c.day_of_week} {c.meeting_time && <><Clock size={12} className="ml-1" /> {c.meeting_time}</>}</div>}
                      {c.location && <div className="flex items-center gap-1"><MapPin size={12} /> {c.location}</div>}
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
