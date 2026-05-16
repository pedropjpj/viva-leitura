import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Sparkles } from "lucide-react";

type Devo = {
  id: string;
  theme: string;
  verse: string;
  verse_reference: string;
  reflection: string;
  application: string;
  prayer: string;
  is_active: boolean;
  display_order: number;
};

const empty: Omit<Devo, "id"> = {
  theme: "", verse: "", verse_reference: "",
  reflection: "", application: "", prayer: "",
  is_active: true, display_order: 0,
};

export function DevotionalsManager() {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Devo | null>(null);
  const [form, setForm] = useState(empty);

  const { data: items, refetch } = useQuery({
    queryKey: ["admin-devotionals"],
    queryFn: async () => {
      const { data, error } = await supabase.from("devotionals").select("*").order("display_order").order("created_at");
      if (error) throw error;
      return data as Devo[];
    },
  });

  function openNew() { setEditing(null); setForm(empty); setOpen(true); }
  function openEdit(d: Devo) { setEditing(d); setForm(d); setOpen(true); }

  async function save() {
    if (!form.theme.trim() || !form.verse.trim()) { toast.error("Tema e versículo são obrigatórios"); return; }
    if (editing) {
      const { error } = await supabase.from("devotionals").update(form).eq("id", editing.id);
      if (error) return toast.error(error.message);
    } else {
      const { error } = await supabase.from("devotionals").insert(form);
      if (error) return toast.error(error.message);
    }
    toast.success("Salvo!"); setOpen(false); refetch();
  }

  async function remove(id: string) {
    if (!confirm("Remover este devocional?")) return;
    const { error } = await supabase.from("devotionals").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Removido"); refetch();
  }

  async function toggle(d: Devo) {
    await supabase.from("devotionals").update({ is_active: !d.is_active }).eq("id", d.id);
    refetch();
  }

  return (
    <section className="bg-gradient-card rounded-2xl p-6 border border-border mb-8">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-serif text-xl font-bold flex items-center gap-2">
          <Sparkles size={20} /> Devocionais ({items?.length ?? 0})
        </h2>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button onClick={openNew} className="bg-gradient-hero text-primary-foreground">
              <Plus size={16} className="mr-2" />Novo
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader><DialogTitle>{editing ? "Editar" : "Novo"} devocional</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label>Tema *</Label><Input value={form.theme} onChange={(e) => setForm({ ...form, theme: e.target.value })} /></div>
              <div><Label>Versículo *</Label><Textarea value={form.verse} onChange={(e) => setForm({ ...form, verse: e.target.value })} rows={2} /></div>
              <div><Label>Referência</Label><Input value={form.verse_reference} onChange={(e) => setForm({ ...form, verse_reference: e.target.value })} placeholder="João 3:16" /></div>
              <div><Label>Reflexão</Label><Textarea value={form.reflection} onChange={(e) => setForm({ ...form, reflection: e.target.value })} rows={4} /></div>
              <div><Label>Aplicação</Label><Textarea value={form.application} onChange={(e) => setForm({ ...form, application: e.target.value })} rows={3} /></div>
              <div><Label>Oração</Label><Textarea value={form.prayer} onChange={(e) => setForm({ ...form, prayer: e.target.value })} rows={3} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Ordem</Label><Input type="number" value={form.display_order} onChange={(e) => setForm({ ...form, display_order: parseInt(e.target.value || "0") })} /></div>
                <div className="flex items-center gap-2 mt-6"><Switch checked={form.is_active} onCheckedChange={(v) => setForm({ ...form, is_active: v })} /><span className="text-sm">Ativo</span></div>
              </div>
              <Button onClick={save} className="w-full bg-gradient-hero text-primary-foreground">Salvar</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {!items?.length ? <p className="text-sm text-muted-foreground">Nenhum devocional.</p> : (
        <div className="space-y-2">
          {items.map((d) => (
            <div key={d.id} className="flex items-center gap-3 p-3 rounded-lg bg-secondary/40">
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-sm truncate">{d.theme}</div>
                <div className="text-xs text-muted-foreground truncate">{d.verse_reference}</div>
              </div>
              <Switch checked={d.is_active} onCheckedChange={() => toggle(d)} />
              <Button variant="ghost" size="sm" onClick={() => openEdit(d)}><Pencil size={16} /></Button>
              <Button variant="ghost" size="sm" className="text-destructive" onClick={() => remove(d.id)}><Trash2 size={16} /></Button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
