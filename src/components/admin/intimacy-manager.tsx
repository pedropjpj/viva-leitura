import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Heart, Plus, Pencil, Trash2 } from "lucide-react";

type Section = { heading: string; body: string };
type Topic = {
  id: string; slug: string; title: string;
  sections: Section[]; is_active: boolean; display_order: number;
};

export function IntimacyManager() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Topic | null>(null);
  const [busy, setBusy] = useState(false);

  const { data: topics, refetch } = useQuery({
    queryKey: ["admin-intimacy"],
    queryFn: async () => {
      const { data, error } = await supabase.from("intimacy_topics" as any)
        .select("*").order("display_order");
      if (error) throw error;
      return data as unknown as Topic[];
    },
  });

  function openNew() {
    setEditing({
      id: "", slug: "", title: "", sections: [{ heading: "", body: "" }],
      is_active: true, display_order: (topics?.length ?? 0) + 1,
    });
  }

  async function save() {
    if (!editing) return;
    if (!editing.title.trim() || !editing.slug.trim()) return toast.error("Slug e título obrigatórios");
    setBusy(true);
    try {
      const payload = {
        slug: editing.slug.trim(), title: editing.title.trim(),
        sections: editing.sections, is_active: editing.is_active,
        display_order: editing.display_order,
      };
      const { error } = editing.id
        ? await supabase.from("intimacy_topics" as any).update(payload).eq("id", editing.id)
        : await supabase.from("intimacy_topics" as any).insert(payload);
      if (error) throw error;
      toast.success("Salvo!"); setEditing(null); refetch();
      qc.invalidateQueries({ queryKey: ["intimacy-topics"] });
    } catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  }

  async function remove(id: string) {
    if (!confirm("Excluir este tópico?")) return;
    const { error } = await supabase.from("intimacy_topics" as any).delete().eq("id", id);
    if (error) toast.error(error.message);
    else { toast.success("Removido"); refetch(); qc.invalidateQueries({ queryKey: ["intimacy-topics"] }); }
  }

  async function toggleActive(t: Topic) {
    await supabase.from("intimacy_topics" as any).update({ is_active: !t.is_active }).eq("id", t.id);
    refetch(); qc.invalidateQueries({ queryKey: ["intimacy-topics"] });
  }

  function updateSection(i: number, field: keyof Section, val: string) {
    if (!editing) return;
    const next = [...editing.sections];
    next[i] = { ...next[i], [field]: val };
    setEditing({ ...editing, sections: next });
  }
  function addSection() {
    if (!editing) return;
    setEditing({ ...editing, sections: [...editing.sections, { heading: "", body: "" }] });
  }
  function removeSection(i: number) {
    if (!editing) return;
    setEditing({ ...editing, sections: editing.sections.filter((_, idx) => idx !== i) });
  }

  return (
    <section className="bg-gradient-card rounded-2xl p-6 border border-border mb-8">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-serif text-xl font-bold flex items-center gap-2">
          <Heart size={20} /> Intimidade com Deus ({topics?.length ?? 0})
        </h2>
        <Button onClick={openNew} size="sm" className="bg-gradient-hero text-primary-foreground">
          <Plus size={14} className="mr-1" /> Novo tópico
        </Button>
      </div>

      {!topics?.length ? <p className="text-sm text-muted-foreground">Nenhum tópico.</p> : (
        <div className="space-y-2">
          {topics.map((t) => (
            <div key={t.id} className="flex items-center gap-3 p-3 rounded-lg bg-secondary/40">
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-sm truncate">{t.title}</div>
                <div className="text-xs text-muted-foreground">{t.sections.length} seções · ordem {t.display_order}</div>
              </div>
              <Switch checked={t.is_active} onCheckedChange={() => toggleActive(t)} />
              <Button variant="ghost" size="sm" onClick={() => setEditing(t)}><Pencil size={16} /></Button>
              <Button variant="ghost" size="sm" className="text-destructive" onClick={() => remove(t.id)}><Trash2 size={16} /></Button>
            </div>
          ))}
        </div>
      )}

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing?.id ? "Editar tópico" : "Novo tópico"}</DialogTitle></DialogHeader>
          {editing && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Título</Label><Input value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} /></div>
                <div><Label>Slug</Label><Input value={editing.slug} onChange={(e) => setEditing({ ...editing, slug: e.target.value })} placeholder="como-orar" /></div>
                <div><Label>Ordem</Label><Input type="number" value={editing.display_order} onChange={(e) => setEditing({ ...editing, display_order: parseInt(e.target.value || "0") })} /></div>
                <div className="flex items-end gap-2"><Switch checked={editing.is_active} onCheckedChange={(v) => setEditing({ ...editing, is_active: v })} /><span className="text-sm">Ativo</span></div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label>Seções</Label>
                  <Button type="button" size="sm" variant="outline" onClick={addSection}><Plus size={14} className="mr-1" />Seção</Button>
                </div>
                <div className="space-y-3">
                  {editing.sections.map((s, i) => (
                    <div key={i} className="p-3 rounded-lg border border-border space-y-2">
                      <div className="flex gap-2">
                        <Input placeholder="Título da seção" value={s.heading} onChange={(e) => updateSection(i, "heading", e.target.value)} />
                        <Button type="button" variant="ghost" size="sm" className="text-destructive" onClick={() => removeSection(i)}><Trash2 size={16} /></Button>
                      </div>
                      <Textarea placeholder="Conteúdo (use **negrito** e quebras de linha)" rows={5} value={s.body} onChange={(e) => updateSection(i, "body", e.target.value)} />
                    </div>
                  ))}
                </div>
              </div>
              <Button onClick={save} disabled={busy} className="w-full bg-gradient-hero text-primary-foreground">{busy ? "Salvando..." : "Salvar"}</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
