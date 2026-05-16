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
import { Plus, Pencil, Trash2, ListChecks, BookOpen } from "lucide-react";
import { RichTextEditor } from "./rich-text-editor";

type Plan = {
  id: string;
  slug: string;
  title: string;
  description: string;
  emoji: string;
  gradient: string;
  cover_url: string | null;
  category: string | null;
  days_count: number;
  display_order: number;
  is_active: boolean;
};

type Day = {
  id: string;
  plan_id: string;
  day: number;
  title: string;
  verse: string;
  verse_reference: string;
  devotional: string;
  prayer: string;
  passages: { reference: string }[];
  read_title: string;
  read_html: string;
  devotional_title: string;
  devotional_html: string;
};

const emptyPlan: Omit<Plan, "id"> = {
  slug: "", title: "", description: "", emoji: "📖",
  gradient: "from-primary to-primary", cover_url: null, category: null,
  days_count: 7, display_order: 0, is_active: true,
};

const emptyDay = (plan_id: string, day: number): Omit<Day, "id"> => ({
  plan_id, day, title: "", verse: "", verse_reference: "", devotional: "", prayer: "", passages: [],
  read_title: "Leitura", read_html: "", devotional_title: "Devocional", devotional_html: "",
});

export function PlansManager() {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Plan | null>(null);
  const [form, setForm] = useState<Omit<Plan, "id">>(emptyPlan);
  const [daysOpen, setDaysOpen] = useState<Plan | null>(null);

  const { data: plans, refetch } = useQuery({
    queryKey: ["admin-reading-plans"],
    queryFn: async () => {
      const { data, error } = await supabase.from("reading_plans" as any).select("*").order("display_order").order("created_at");
      if (error) throw error;
      return data as unknown as Plan[];
    },
  });

  function openNew() { setEditing(null); setForm(emptyPlan); setOpen(true); }
  function openEdit(p: Plan) {
    setEditing(p);
    setForm({
      slug: p.slug, title: p.title, description: p.description, emoji: p.emoji,
      gradient: p.gradient, cover_url: p.cover_url, category: p.category,
      days_count: p.days_count, display_order: p.display_order, is_active: p.is_active,
    });
    setOpen(true);
  }

  async function save() {
    if (!form.slug.trim() || !form.title.trim()) { toast.error("Slug e título são obrigatórios"); return; }
    if (editing) {
      const { error } = await (supabase.from("reading_plans" as any).update(form as any).eq("id", editing.id) as any);
      if (error) return toast.error(error.message);
    } else {
      const { error } = await (supabase.from("reading_plans" as any).insert(form as any) as any);
      if (error) return toast.error(error.message);
    }
    toast.success("Plano salvo!"); setOpen(false); refetch();
  }

  async function remove(id: string) {
    if (!confirm("Remover este plano e todos os dias?")) return;
    await supabase.from("reading_plan_days" as any).delete().eq("plan_id", id);
    const { error } = await supabase.from("reading_plans" as any).delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Removido"); refetch();
  }

  async function uploadCover(file: File) {
    const ext = file.name.split(".").pop() ?? "jpg";
    const path = `plan-covers/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from("book-covers").upload(path, file, { upsert: true });
    if (error) return toast.error(error.message);
    const { data } = supabase.storage.from("book-covers").getPublicUrl(path);
    setForm((f) => ({ ...f, cover_url: data.publicUrl }));
    toast.success("Capa enviada");
  }

  return (
    <section className="bg-gradient-card rounded-2xl p-6 border border-border mb-8">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-serif text-xl font-bold flex items-center gap-2">
          <ListChecks size={20} /> Planos de Leitura ({plans?.length ?? 0})
        </h2>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button onClick={openNew} className="bg-gradient-hero text-primary-foreground">
              <Plus size={16} className="mr-2" />Novo plano
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader><DialogTitle>{editing ? "Editar" : "Novo"} plano</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Slug *</Label><Input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="amor" /></div>
                <div><Label>Título *</Label><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
              </div>
              <div><Label>Descrição</Label><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} /></div>
              <div className="grid grid-cols-3 gap-3">
                <div><Label>Emoji</Label><Input value={form.emoji} onChange={(e) => setForm({ ...form, emoji: e.target.value })} /></div>
                <div><Label>Dias</Label><Input type="number" value={form.days_count} onChange={(e) => setForm({ ...form, days_count: parseInt(e.target.value || "7") })} /></div>
                <div><Label>Ordem</Label><Input type="number" value={form.display_order} onChange={(e) => setForm({ ...form, display_order: parseInt(e.target.value || "0") })} /></div>
              </div>
              <div><Label>Gradient (Tailwind)</Label><Input value={form.gradient} onChange={(e) => setForm({ ...form, gradient: e.target.value })} placeholder="from-rose-500 to-pink-600" /></div>
              <div>
                <Label>Capa (imagem)</Label>
                <Input value={form.cover_url ?? ""} onChange={(e) => setForm({ ...form, cover_url: e.target.value || null })} placeholder="URL da imagem" />
                <Input type="file" accept="image/*" className="mt-2" onChange={(e) => e.target.files?.[0] && uploadCover(e.target.files[0])} />
                {form.cover_url && <img src={form.cover_url} alt="" className="mt-2 w-32 h-40 object-cover rounded-lg" />}
              </div>
              <div><Label>Categoria</Label><Input value={form.category ?? ""} onChange={(e) => setForm({ ...form, category: e.target.value || null })} /></div>
              <div className="flex items-center gap-2"><Switch checked={form.is_active} onCheckedChange={(v) => setForm({ ...form, is_active: v })} /><span className="text-sm">Ativo</span></div>
              <Button onClick={save} className="w-full bg-gradient-hero text-primary-foreground">Salvar</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {!plans?.length ? <p className="text-sm text-muted-foreground">Nenhum plano.</p> : (
        <div className="space-y-2">
          {plans.map((p) => (
            <div key={p.id} className="flex items-center gap-3 p-3 rounded-lg bg-secondary/40">
              {p.cover_url ? (
                <img src={p.cover_url} alt="" className="w-10 h-12 rounded object-cover" />
              ) : (
                <div className={`w-10 h-12 rounded bg-gradient-to-br ${p.gradient} flex items-center justify-center text-lg`}>{p.emoji}</div>
              )}
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-sm truncate">{p.title}</div>
                <div className="text-xs text-muted-foreground truncate">{p.slug} · {p.days_count} dias</div>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setDaysOpen(p)}><BookOpen size={16} /></Button>
              <Button variant="ghost" size="sm" onClick={() => openEdit(p)}><Pencil size={16} /></Button>
              <Button variant="ghost" size="sm" className="text-destructive" onClick={() => remove(p.id)}><Trash2 size={16} /></Button>
            </div>
          ))}
        </div>
      )}

      {daysOpen && <DaysEditor plan={daysOpen} onClose={() => setDaysOpen(null)} />}
    </section>
  );
}

function DaysEditor({ plan, onClose }: { plan: Plan; onClose: () => void }) {
  const { data: days, refetch } = useQuery({
    queryKey: ["admin-plan-days", plan.id],
    queryFn: async () => {
      const { data, error } = await supabase.from("reading_plan_days" as any).select("*").eq("plan_id", plan.id).order("day");
      if (error) throw error;
      return data as unknown as Day[];
    },
  });

  const [editing, setEditing] = useState<Day | null>(null);
  const [form, setForm] = useState<Omit<Day, "id">>(emptyDay(plan.id, 1));
  const [formOpen, setFormOpen] = useState(false);

  function openNew() {
    const nextDay = (days?.length ?? 0) + 1;
    setEditing(null); setForm(emptyDay(plan.id, nextDay)); setFormOpen(true);
  }
  function openEdit(d: Day) {
    setEditing(d);
    setForm({
      plan_id: d.plan_id, day: d.day, title: d.title, verse: d.verse, verse_reference: d.verse_reference,
      devotional: d.devotional, prayer: d.prayer, passages: Array.isArray(d.passages) ? d.passages : [],
      read_title: d.read_title || "Leitura", read_html: d.read_html || "",
      devotional_title: d.devotional_title || d.title || "Devocional", devotional_html: d.devotional_html || "",
    });
    setFormOpen(true);
  }

  async function save() {
    if (editing) {
      const { error } = await (supabase.from("reading_plan_days" as any).update(form as any).eq("id", editing.id) as any);
      if (error) return toast.error(error.message);
    } else {
      const { error } = await (supabase.from("reading_plan_days" as any).insert(form as any) as any);
      if (error) return toast.error(error.message);
    }
    toast.success("Dia salvo"); setFormOpen(false); refetch();
  }

  async function remove(id: string) {
    if (!confirm("Remover este dia?")) return;
    const { error } = await supabase.from("reading_plan_days" as any).delete().eq("id", id);
    if (error) return toast.error(error.message);
    refetch();
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Dias de "{plan.title}"</DialogTitle></DialogHeader>

        <div className="flex justify-end mb-3">
          <Button onClick={openNew} size="sm" className="bg-gradient-hero text-primary-foreground"><Plus size={14} className="mr-1" />Novo dia</Button>
        </div>

        <div className="space-y-2 mb-4">
          {(days ?? []).map((d) => (
            <div key={d.id} className="flex items-center gap-3 p-3 rounded-lg bg-secondary/40">
              <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold">{d.day}</div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-sm truncate">{d.title || "(sem título)"}</div>
                <div className="text-xs text-muted-foreground truncate">{d.verse_reference}</div>
              </div>
              <Button variant="ghost" size="sm" onClick={() => openEdit(d)}><Pencil size={14} /></Button>
              <Button variant="ghost" size="sm" className="text-destructive" onClick={() => remove(d.id)}><Trash2 size={14} /></Button>
            </div>
          ))}
          {!days?.length && <p className="text-sm text-muted-foreground text-center py-4">Nenhum dia ainda.</p>}
        </div>

        {formOpen && (
          <div className="border-t pt-4 space-y-3">
            <h3 className="font-bold">{editing ? `Editar dia ${form.day}` : `Novo dia ${form.day}`}</h3>
            <div className="grid grid-cols-4 gap-3">
              <div><Label>Dia</Label><Input type="number" value={form.day} onChange={(e) => setForm({ ...form, day: parseInt(e.target.value || "1") })} /></div>
              <div className="col-span-3"><Label>Título</Label><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
            </div>
            <div><Label>Versículo</Label><Textarea value={form.verse} onChange={(e) => setForm({ ...form, verse: e.target.value })} rows={2} /></div>
            <div><Label>Referência (legado / fallback)</Label><Input value={form.verse_reference} onChange={(e) => setForm({ ...form, verse_reference: e.target.value })} placeholder="João 3:16" /></div>
            <div className="border rounded-lg p-3 space-y-2">
              <Label>Passagens bíblicas (uma por linha — texto carrega automático)</Label>
              <Textarea
                rows={Math.max(3, form.passages.length + 1)}
                placeholder={"1Samuel 18:6-9\n1Samuel 1:10\nMateus 6:25-34"}
                value={form.passages.map((p) => p.reference).join("\n")}
                onChange={(e) => {
                  const list = e.target.value.split("\n").map((r) => r.trim()).filter(Boolean).map((reference) => ({ reference }));
                  setForm({ ...form, passages: list });
                }}
              />
              <p className="text-xs text-muted-foreground">Use abreviações ou nomes em pt-br. Suporta intervalos (ex: João 3:16-18).</p>
            </div>

            <div className="border-2 border-primary/30 rounded-xl p-3 space-y-2 bg-primary/5">
              <div className="text-xs font-bold uppercase tracking-wider text-primary">📖 Botão "Ler" (Leitura)</div>
              <div><Label>Título</Label><Input value={form.read_title} onChange={(e) => setForm({ ...form, read_title: e.target.value })} placeholder="Leitura do dia" /></div>
              <div><Label>Texto (formatado)</Label><RichTextEditor value={form.read_html} onChange={(v) => setForm({ ...form, read_html: v })} /></div>
            </div>

            <div className="border-2 border-gold/40 rounded-xl p-3 space-y-2 bg-gold/5">
              <div className="text-xs font-bold uppercase tracking-wider text-gold">✨ Botão "Devocional"</div>
              <div><Label>Título</Label><Input value={form.devotional_title} onChange={(e) => setForm({ ...form, devotional_title: e.target.value })} placeholder="Tema do devocional" /></div>
              <div><Label>Texto (formatado)</Label><RichTextEditor value={form.devotional_html} onChange={(v) => setForm({ ...form, devotional_html: v })} /></div>
            </div>

            <div><Label>Devocional (texto simples — legado)</Label><Textarea value={form.devotional} onChange={(e) => setForm({ ...form, devotional: e.target.value })} rows={3} /></div>
            <div><Label>Oração</Label><Textarea value={form.prayer} onChange={(e) => setForm({ ...form, prayer: e.target.value })} rows={3} /></div>
            <div className="flex gap-2">
              <Button onClick={save} className="flex-1 bg-gradient-hero text-primary-foreground">Salvar dia</Button>
              <Button variant="outline" onClick={() => setFormOpen(false)}>Cancelar</Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
