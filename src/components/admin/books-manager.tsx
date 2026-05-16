import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Trash2, BookOpen, Pencil, FileText, Download, Plus } from "lucide-react";
import type { Database } from "@/integrations/supabase/types";
import { ChaptersManager } from "./chapters-manager";
import { CoverUploader, type ProcessedCover } from "./cover-uploader";
import jsPDF from "jspdf";

type Category = Database["public"]["Enums"]["book_category"];
const CATEGORIES: { value: Category; label: string }[] = [
  { value: "exclusivo", label: "⭐ Exclusivo (assinantes)" },
  { value: "desenvolvimento_pessoal", label: "Desenvolvimento Pessoal" },
  { value: "infantil", label: "Infantil" },
  { value: "romance", label: "Romance" },
  { value: "educacao", label: "Educação" },
  { value: "negocios", label: "Negócios" },
  { value: "jovens", label: "Jovens" },
  { value: "familia", label: "Família" },
  { value: "devocional", label: "Devocional" },
  { value: "biblia", label: "Bíblia" },
];

type Book = {
  id: string; title: string; author: string; synopsis: string | null;
  category: Category; is_exclusive: boolean; is_active: boolean;
  cover_url: string | null; display_order: number;
  available_offline: boolean; available_online: boolean;
  subcategory_slug: string | null;
};

export function BooksManager() {
  const qc = useQueryClient();
  const [newCover, setNewCover] = useState<ProcessedCover | null>(null);
  const [editCover, setEditCover] = useState<ProcessedCover | null>(null);

  const [showNew, setShowNew] = useState(false);
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [synopsis, setSynopsis] = useState("");
  const [category, setCategory] = useState<Category>("exclusivo");
  const [subcategorySlug, setSubcategorySlug] = useState<string>("");
  const [isExclusive, setIsExclusive] = useState(true);
  const [offline, setOffline] = useState(true);
  const [online, setOnline] = useState(true);
  const [busy, setBusy] = useState(false);

  const { data: subcategories } = useQuery({
    queryKey: ["admin-subcategories"],
    queryFn: async () => {
      const { data } = await supabase
        .from("book_categories")
        .select("slug,label,parent_slug")
        .not("parent_slug", "is", null)
        .order("display_order");
      return data ?? [];
    },
  });
  const subsOf = (parent: string) => subcategories?.filter((s) => s.parent_slug === parent) ?? [];

  const [editing, setEditing] = useState<Book | null>(null);
  const [chaptersOf, setChaptersOf] = useState<Book | null>(null);

  const { data: books, refetch } = useQuery({
    queryKey: ["admin-books"],
    queryFn: async () => {
      const { data, error } = await supabase.from("books").select("*").order("display_order").order("created_at", { ascending: false });
      if (error) throw error;
      return data as Book[];
    },
  });

  function reset() {
    setTitle(""); setAuthor(""); setSynopsis("");
    setCategory("exclusivo"); setSubcategorySlug(""); setIsExclusive(true);
    setOffline(true); setOnline(true);
    setNewCover(null);
  }

  async function uploadProcessedCover(bookId: string, processed: ProcessedCover) {
    const path = `${bookId}/cover.jpg`;
    const thumbPath = `${bookId}/cover_thumb.jpg`;
    const { error } = await supabase.storage.from("book-covers").upload(path, processed.file, { contentType: "image/jpeg", upsert: true });
    if (error) throw error;
    // best-effort thumbnail (don't block on failure)
    await supabase.storage.from("book-covers").upload(thumbPath, processed.thumb, { contentType: "image/jpeg", upsert: true }).catch(() => {});
    const url = supabase.storage.from("book-covers").getPublicUrl(path).data.publicUrl;
    return `${url}?v=${Date.now()}`;
  }

  async function create() {
    if (!title.trim() || !author.trim()) return toast.error("Título e autor obrigatórios");
    setBusy(true);
    try {
      const { data: row, error } = await supabase.from("books").insert({
        title: title.trim(), author: author.trim(), synopsis: synopsis.trim() || null,
        category, subcategory_slug: subcategorySlug || null,
        is_exclusive: isExclusive, is_active: true,
        available_offline: offline, available_online: online,
      }).select().single();
      if (error) throw error;
      if (newCover) {
        const url = await uploadProcessedCover(row.id, newCover);
        await supabase.from("books").update({ cover_url: url }).eq("id", row.id);
      }
      toast.success("eBook criado! Adicione capítulos.");
      reset(); setShowNew(false); refetch();
      qc.invalidateQueries({ queryKey: ["public-books"] });
      setChaptersOf(row as Book);
    } catch (e: any) { toast.error(e.message); }
    finally { setBusy(false); }
  }

  async function saveEdit() {
    if (!editing) return;
    setBusy(true);
    try {
      const updates: any = {
        title: editing.title, author: editing.author, synopsis: editing.synopsis,
        category: editing.category, subcategory_slug: editing.subcategory_slug,
        is_exclusive: editing.is_exclusive,
        is_active: editing.is_active, display_order: editing.display_order,
        available_offline: editing.available_offline, available_online: editing.available_online,
      };
      if (editCover) updates.cover_url = await uploadProcessedCover(editing.id, editCover);
      const { error } = await supabase.from("books").update(updates).eq("id", editing.id);
      if (error) throw error;
      toast.success("Atualizado!"); setEditing(null); setEditCover(null); refetch();
      qc.invalidateQueries({ queryKey: ["public-books"] });
    } catch (e: any) { toast.error(e.message); }
    finally { setBusy(false); }
  }

  async function remove(b: Book) {
    if (!confirm(`Excluir "${b.title}" e todos os capítulos?`)) return;
    if (b.cover_url) {
      const path = b.cover_url.split("/book-covers/")[1];
      if (path) await supabase.storage.from("book-covers").remove([path]);
    }
    const { error } = await supabase.from("books").delete().eq("id", b.id);
    if (error) toast.error(error.message);
    else { toast.success("Removido"); refetch(); qc.invalidateQueries({ queryKey: ["public-books"] }); }
  }

  async function toggleActive(id: string, current: boolean) {
    await supabase.from("books").update({ is_active: !current }).eq("id", id);
    refetch(); qc.invalidateQueries({ queryKey: ["public-books"] });
  }

  async function generatePdf(b: Book) {
    const { data: chapters } = await supabase
      .from("book_chapters").select("title,content_html").eq("book_id", b.id).order("display_order");
    if (!chapters?.length) return toast.error("Sem capítulos para gerar PDF");

    const doc = new jsPDF({ unit: "pt", format: "a4" });
    const W = doc.internal.pageSize.getWidth();
    const H = doc.internal.pageSize.getHeight();
    const M = 50;
    let y = M;

    doc.setFont("helvetica", "bold"); doc.setFontSize(22);
    doc.text(b.title, W / 2, y + 20, { align: "center" }); y += 50;
    doc.setFont("helvetica", "normal"); doc.setFontSize(12);
    doc.text(b.author, W / 2, y, { align: "center" }); y += 40;

    chapters.forEach((c, i) => {
      doc.addPage(); y = M;
      doc.setFont("helvetica", "bold"); doc.setFontSize(18);
      doc.text(`${i + 1}. ${c.title}`, M, y); y += 30;
      doc.setFont("helvetica", "normal"); doc.setFontSize(12);
      const text = (c.content_html || "").replace(/<[^>]+>/g, "\n").replace(/\n{2,}/g, "\n\n").trim();
      const lines = doc.splitTextToSize(text, W - M * 2);
      lines.forEach((line: string) => {
        if (y > H - M) { doc.addPage(); y = M; }
        doc.text(line, M, y); y += 16;
      });
    });

    doc.save(`${b.title}.pdf`);
    toast.success("PDF gerado");
  }

  return (
    <section className="bg-gradient-card rounded-2xl p-6 border border-border mb-8">
      <div className="flex items-center justify-between mb-1">
        <h2 className="font-serif text-xl font-bold flex items-center gap-2">
          <BookOpen size={20} /> Meus eBooks
        </h2>
        <Button onClick={() => setShowNew(true)} className="bg-gradient-hero text-primary-foreground">
          <Plus size={16} className="mr-2" /> Adicionar eBook
        </Button>
      </div>
      <p className="text-sm text-muted-foreground mb-5">Crie eBooks com capítulos em texto rico. O conteúdo fica salvo no banco.</p>

      <div className="mt-2">
        <h3 className="font-serif font-bold mb-3">Catálogo ({books?.length ?? 0})</h3>
        {!books?.length ? <p className="text-sm text-muted-foreground">Nenhum eBook ainda.</p> : (
          <div className="space-y-2">
            {books.map((b) => (
              <div key={b.id} className="flex items-center gap-3 p-3 rounded-lg bg-secondary/40">
                {b.cover_url
                  ? <img src={b.cover_url} alt="" className="w-10 h-14 object-cover rounded" />
                  : <div className="w-10 h-14 rounded bg-muted flex items-center justify-center text-xl">📕</div>}
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm truncate">{b.title}</div>
                  <div className="text-xs text-muted-foreground truncate">{b.author} · {b.category}{b.is_exclusive ? " · exclusivo" : ""}</div>
                </div>
                <Switch checked={b.is_active} onCheckedChange={() => toggleActive(b.id, b.is_active)} />
                <Button variant="ghost" size="sm" title="Capítulos" onClick={() => setChaptersOf(b)}><FileText size={16} /></Button>
                <Button variant="ghost" size="sm" title="Gerar PDF" onClick={() => generatePdf(b)}><Download size={16} /></Button>
                <Button variant="ghost" size="sm" onClick={() => setEditing(b)}><Pencil size={16} /></Button>
                <Button variant="ghost" size="sm" className="text-destructive" onClick={() => remove(b)}><Trash2 size={16} /></Button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create dialog */}
      <Dialog open={showNew} onOpenChange={setShowNew}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Adicionar eBook</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <CoverUploader value={null} onChange={setNewCover} label="Capa" />
            <div><Label>Nome do livro *</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} /></div>
            <div><Label>Nome do autor *</Label><Input value={author} onChange={(e) => setAuthor(e.target.value)} /></div>
            <div>
              <Label>Categoria</Label>
              <select className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm" value={category} onChange={(e) => { setCategory(e.target.value as Category); setSubcategorySlug(""); }}>
                {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </div>
            {subsOf(category).length > 0 && (
              <div>
                <Label>Subcategoria</Label>
                <select className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm" value={subcategorySlug} onChange={(e) => setSubcategorySlug(e.target.value)}>
                  <option value="">— Sem subcategoria —</option>
                  {subsOf(category).map((s) => <option key={s.slug} value={s.slug}>{s.label}</option>)}
                </select>
              </div>
            )}
            <div><Label>Descrição</Label><Textarea value={synopsis} onChange={(e) => setSynopsis(e.target.value)} rows={3} /></div>
            <div className="flex flex-wrap gap-4 pt-2">
              <div className="flex items-center gap-2"><Switch checked={isExclusive} onCheckedChange={setIsExclusive} /><span className="text-sm">Exclusivo (assinantes)</span></div>
              <div className="flex items-center gap-2"><Switch checked={offline} onCheckedChange={setOffline} /><span className="text-sm">Disponível Offline</span></div>
              <div className="flex items-center gap-2"><Switch checked={online} onCheckedChange={setOnline} /><span className="text-sm">Disponível Online</span></div>
            </div>
            <Button onClick={create} disabled={busy} className="w-full bg-gradient-hero text-primary-foreground">
              {busy ? "Criando..." : "Criar e adicionar capítulos"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit dialog */}
      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Editar eBook</DialogTitle></DialogHeader>
          {editing && (
            <div className="space-y-3">
              <div><Label>Título</Label><Input value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} /></div>
              <div><Label>Autor</Label><Input value={editing.author} onChange={(e) => setEditing({ ...editing, author: e.target.value })} /></div>
              <div><Label>Descrição</Label><Textarea value={editing.synopsis ?? ""} onChange={(e) => setEditing({ ...editing, synopsis: e.target.value })} rows={3} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Categoria</Label>
                  <select className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm" value={editing.category} onChange={(e) => setEditing({ ...editing, category: e.target.value as Category, subcategory_slug: null })}>
                    {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                  </select>
                </div>
                <div><Label>Ordem</Label><Input type="number" value={editing.display_order} onChange={(e) => setEditing({ ...editing, display_order: parseInt(e.target.value || "0") })} /></div>
              </div>
              {subsOf(editing.category).length > 0 && (
                <div>
                  <Label>Subcategoria</Label>
                  <select className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm" value={editing.subcategory_slug ?? ""} onChange={(e) => setEditing({ ...editing, subcategory_slug: e.target.value || null })}>
                    <option value="">— Sem subcategoria —</option>
                    {subsOf(editing.category).map((s) => <option key={s.slug} value={s.slug}>{s.label}</option>)}
                  </select>
                </div>
              )}
              <div className="flex flex-wrap gap-4">
                <div className="flex items-center gap-2"><Switch checked={editing.is_exclusive} onCheckedChange={(v) => setEditing({ ...editing, is_exclusive: v })} /><span className="text-sm">Exclusivo</span></div>
                <div className="flex items-center gap-2"><Switch checked={editing.is_active} onCheckedChange={(v) => setEditing({ ...editing, is_active: v })} /><span className="text-sm">Ativo</span></div>
                <div className="flex items-center gap-2"><Switch checked={editing.available_offline} onCheckedChange={(v) => setEditing({ ...editing, available_offline: v })} /><span className="text-sm">Offline</span></div>
                <div className="flex items-center gap-2"><Switch checked={editing.available_online} onCheckedChange={(v) => setEditing({ ...editing, available_online: v })} /><span className="text-sm">Online</span></div>
              </div>
              <CoverUploader value={editing.cover_url} onChange={setEditCover} label="Trocar capa (opcional)" />
              <Button onClick={saveEdit} disabled={busy} className="w-full bg-gradient-hero text-primary-foreground">{busy ? "Salvando..." : "Salvar alterações"}</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {chaptersOf && (
        <ChaptersManager
          bookId={chaptersOf.id}
          bookTitle={chaptersOf.title}
          open={!!chaptersOf}
          onOpenChange={(o) => !o && setChaptersOf(null)}
        />
      )}
    </section>
  );
}
