import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Tags, Pencil, Trash2, Plus, BookOpen } from "lucide-react";

type Category = {
  slug: string;
  label: string;
  icon: string;
  display_order: number;
  is_active: boolean;
  parent_slug: string | null;
};

type BookLite = {
  id: string;
  title: string;
  author: string;
  cover_url: string | null;
  category: string;
  subcategory_slug: string | null;
};

export function CategoriesManager() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Category | null>(null);
  const [showNew, setShowNew] = useState<{ parent: string | null } | null>(null);
  const [form, setForm] = useState({ slug: "", label: "", icon: "📚", display_order: 0 });

  const [managingBooks, setManagingBooks] = useState<Category | null>(null);

  const { data: cats, refetch } = useQuery({
    queryKey: ["admin-book-categories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("book_categories")
        .select("*")
        .order("display_order");
      if (error) throw error;
      return (data ?? []) as Category[];
    },
  });

  const roots = cats?.filter((c) => !c.parent_slug) ?? [];
  const childrenOf = (slug: string) => cats?.filter((c) => c.parent_slug === slug) ?? [];

  function invalidateAll() {
    refetch();
    qc.invalidateQueries({ queryKey: ["public-book-categories"] });
    qc.invalidateQueries({ queryKey: ["public-books"] });
  }

  async function saveEdit() {
    if (!editing) return;
    const { error } = await supabase
      .from("book_categories")
      .update({
        label: editing.label,
        icon: editing.icon,
        display_order: editing.display_order,
        is_active: editing.is_active,
      })
      .eq("slug", editing.slug);
    if (error) return toast.error(error.message);
    toast.success("Categoria atualizada");
    setEditing(null);
    invalidateAll();
  }

  async function remove(c: Category) {
    if (!confirm(`Excluir categoria "${c.label}"?${childrenOf(c.slug).length ? " Subcategorias também serão removidas." : ""}`))
      return;
    const { error } = await supabase.from("book_categories").delete().eq("slug", c.slug);
    if (error) return toast.error(error.message);
    toast.success("Removida");
    invalidateAll();
  }

  async function create() {
    const slug = form.slug.trim().toLowerCase().replace(/[^a-z0-9_]/g, "_");
    if (!slug || !form.label.trim()) return toast.error("Preencha slug e nome");
    const { error } = await supabase.from("book_categories").insert({
      slug,
      label: form.label.trim(),
      icon: form.icon || "📚",
      display_order: form.display_order || 0,
      parent_slug: showNew?.parent ?? null,
    });
    if (error) return toast.error(error.message);
    toast.success("Criada");
    setShowNew(null);
    setForm({ slug: "", label: "", icon: "📚", display_order: 0 });
    invalidateAll();
  }

  return (
    <section className="bg-gradient-card rounded-2xl p-6 border border-border mb-8">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-serif text-xl font-bold flex items-center gap-2">
          <Tags size={20} /> Categorias
        </h2>
        <Button
          onClick={() => setShowNew({ parent: null })}
          className="bg-gradient-hero text-primary-foreground"
        >
          <Plus size={16} className="mr-2" /> Nova categoria
        </Button>
      </div>

      <div className="space-y-2">
        {roots.map((c) => (
          <div key={c.slug} className="rounded-lg border border-border bg-secondary/30">
            <Row cat={c} onEdit={setEditing} onRemove={remove} onManageBooks={setManagingBooks} />
            <div className="pl-8 pr-3 pb-3 space-y-1.5">
              {childrenOf(c.slug).map((sub) => (
                <Row key={sub.slug} cat={sub} onEdit={setEditing} onRemove={remove} onManageBooks={setManagingBooks} compact />
              ))}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowNew({ parent: c.slug })}
                className="text-xs"
              >
                <Plus size={12} className="mr-1" /> Adicionar subcategoria
              </Button>
            </div>
          </div>
        ))}
      </div>

      {managingBooks && (
        <ManageBooksDialog
          category={managingBooks}
          parentSlug={managingBooks.parent_slug}
          onClose={() => setManagingBooks(null)}
        />
      )}

      {/* Edit */}
      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Editar categoria</DialogTitle></DialogHeader>
          {editing && (
            <div className="space-y-3">
              <div><Label>Slug</Label><Input value={editing.slug} disabled /></div>
              <div className="grid grid-cols-[80px_1fr] gap-3">
                <div><Label>Ícone</Label><Input value={editing.icon} onChange={(e) => setEditing({ ...editing, icon: e.target.value })} /></div>
                <div><Label>Nome</Label><Input value={editing.label} onChange={(e) => setEditing({ ...editing, label: e.target.value })} /></div>
              </div>
              <div><Label>Ordem</Label><Input type="number" value={editing.display_order} onChange={(e) => setEditing({ ...editing, display_order: parseInt(e.target.value || "0") })} /></div>
              <div className="flex items-center gap-2"><Switch checked={editing.is_active} onCheckedChange={(v) => setEditing({ ...editing, is_active: v })} /><span className="text-sm">Ativa</span></div>
              <Button onClick={saveEdit} className="w-full bg-gradient-hero text-primary-foreground">Salvar</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Create */}
      <Dialog open={!!showNew} onOpenChange={(o) => !o && setShowNew(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {showNew?.parent ? `Nova subcategoria de ${cats?.find((c) => c.slug === showNew.parent)?.label}` : "Nova categoria"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div><Label>Slug (sem espaços, ex: literatura_infantil)</Label><Input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} /></div>
            <div className="grid grid-cols-[80px_1fr] gap-3">
              <div><Label>Ícone</Label><Input value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })} /></div>
              <div><Label>Nome</Label><Input value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} /></div>
            </div>
            <div><Label>Ordem</Label><Input type="number" value={form.display_order} onChange={(e) => setForm({ ...form, display_order: parseInt(e.target.value || "0") })} /></div>
            <Button onClick={create} className="w-full bg-gradient-hero text-primary-foreground">Criar</Button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}

function Row({ cat, onEdit, onRemove, onManageBooks, compact }: { cat: Category; onEdit: (c: Category) => void; onRemove: (c: Category) => void; onManageBooks: (c: Category) => void; compact?: boolean }) {
  return (
    <div className={`flex items-center gap-3 ${compact ? "p-2" : "p-3"}`}>
      <span className="text-xl">{cat.icon}</span>
      <div className="flex-1 min-w-0">
        <div className={`font-semibold ${compact ? "text-xs" : "text-sm"} truncate`}>{cat.label}</div>
        <div className="text-xs text-muted-foreground truncate">{cat.slug} · ordem {cat.display_order}{!cat.is_active ? " · inativa" : ""}</div>
      </div>
      <Button variant="ghost" size="sm" title="Gerenciar eBooks" onClick={() => onManageBooks(cat)}><BookOpen size={14} /></Button>
      <Button variant="ghost" size="sm" onClick={() => onEdit(cat)}><Pencil size={14} /></Button>
      <Button variant="ghost" size="sm" className="text-destructive" onClick={() => onRemove(cat)}><Trash2 size={14} /></Button>
    </div>
  );
}

function ManageBooksDialog({ category, parentSlug, onClose }: { category: Category; parentSlug: string | null; onClose: () => void }) {
  const qc = useQueryClient();
  const isSub = !!parentSlug;
  const targetCategory = isSub ? parentSlug! : category.slug;
  const targetSubSlug = isSub ? category.slug : null;

  const { data: books, refetch } = useQuery({
    queryKey: ["admin-books-for-cat"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("books")
        .select("id,title,author,cover_url,category,subcategory_slug")
        .order("title");
      if (error) throw error;
      return (data ?? []) as BookLite[];
    },
  });

  const isAssigned = (b: BookLite) =>
    b.category === targetCategory && (b.subcategory_slug ?? null) === targetSubSlug;

  async function toggle(b: BookLite) {
    const updates = isAssigned(b)
      ? { subcategory_slug: null }
      : { category: targetCategory as never, subcategory_slug: targetSubSlug };
    const { error } = await supabase.from("books").update(updates).eq("id", b.id);
    if (error) return toast.error(error.message);
    refetch();
    qc.invalidateQueries({ queryKey: ["public-books"] });
    qc.invalidateQueries({ queryKey: ["admin-books"] });
  }

  const assigned = books?.filter(isAssigned) ?? [];
  const others = books?.filter((b) => !isAssigned(b)) ?? [];

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{category.icon} eBooks em "{category.label}"</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <h4 className="font-semibold text-sm mb-2">Nesta {isSub ? "subcategoria" : "categoria"} ({assigned.length})</h4>
            {assigned.length === 0 ? (
              <p className="text-xs text-muted-foreground">Nenhum eBook ainda. Selecione abaixo.</p>
            ) : (
              <div className="space-y-1.5">
                {assigned.map((b) => <BookRow key={b.id} book={b} assigned onToggle={toggle} />)}
              </div>
            )}
          </div>
          <div>
            <h4 className="font-semibold text-sm mb-2">Outros eBooks ({others.length})</h4>
            <div className="space-y-1.5">
              {others.map((b) => <BookRow key={b.id} book={b} assigned={false} onToggle={toggle} />)}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function BookRow({ book, assigned, onToggle }: { book: BookLite; assigned: boolean; onToggle: (b: BookLite) => void }) {
  return (
    <div className="flex items-center gap-3 p-2 rounded-lg bg-secondary/40">
      {book.cover_url
        ? <img src={book.cover_url} alt="" className="w-8 h-11 object-cover rounded" />
        : <div className="w-8 h-11 rounded bg-muted flex items-center justify-center text-sm">📕</div>}
      <div className="flex-1 min-w-0">
        <div className="text-sm font-semibold truncate">{book.title}</div>
        <div className="text-xs text-muted-foreground truncate">{book.author}</div>
      </div>
      <Button size="sm" variant={assigned ? "outline" : "default"} onClick={() => onToggle(book)}>
        {assigned ? "Remover" : "Adicionar"}
      </Button>
    </div>
  );
}

