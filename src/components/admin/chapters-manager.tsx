import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowDown, ArrowUp, Plus, Trash2, Pencil } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { RichTextEditor } from "./rich-text-editor";

type Chapter = {
  id: string;
  book_id: string;
  title: string;
  content_html: string;
  display_order: number;
};

export function ChaptersManager({
  bookId,
  bookTitle,
  open,
  onOpenChange,
}: {
  bookId: string;
  bookTitle: string;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Chapter | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");
  const [creating, setCreating] = useState(false);

  const { data: chapters, refetch } = useQuery({
    queryKey: ["book-chapters", bookId],
    enabled: open,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("book_chapters")
        .select("*")
        .eq("book_id", bookId)
        .order("display_order");
      if (error) throw error;
      return data as Chapter[];
    },
  });

  async function addChapter() {
    if (!newTitle.trim()) return toast.error("Título obrigatório");
    const order = (chapters?.length ?? 0) + 1;
    const { error } = await supabase
      .from("book_chapters")
      .insert({ book_id: bookId, title: newTitle, content_html: newContent, display_order: order });
    if (error) return toast.error(error.message);
    toast.success("Capítulo adicionado");
    setNewTitle(""); setNewContent(""); setCreating(false);
    refetch(); qc.invalidateQueries({ queryKey: ["book-chapters", bookId] });
  }

  async function saveEdit() {
    if (!editing) return;
    const { error } = await supabase
      .from("book_chapters")
      .update({ title: editing.title, content_html: editing.content_html })
      .eq("id", editing.id);
    if (error) return toast.error(error.message);
    toast.success("Capítulo atualizado");
    setEditing(null); refetch();
  }

  async function remove(id: string) {
    if (!confirm("Excluir este capítulo?")) return;
    const { error } = await supabase.from("book_chapters").delete().eq("id", id);
    if (error) return toast.error(error.message);
    refetch();
  }

  async function move(c: Chapter, dir: -1 | 1) {
    if (!chapters) return;
    const idx = chapters.findIndex((x) => x.id === c.id);
    const swap = chapters[idx + dir];
    if (!swap) return;
    await Promise.all([
      supabase.from("book_chapters").update({ display_order: swap.display_order }).eq("id", c.id),
      supabase.from("book_chapters").update({ display_order: c.display_order }).eq("id", swap.id),
    ]);
    refetch();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Capítulos — {bookTitle}</DialogTitle>
        </DialogHeader>

        <div className="space-y-2 mb-4">
          {chapters?.map((c, i) => (
            <div key={c.id} className="flex items-center gap-2 p-3 rounded-lg bg-secondary/40">
              <div className="w-6 text-center text-xs text-muted-foreground">{i + 1}</div>
              <div className="flex-1 font-medium text-sm truncate">{c.title}</div>
              <Button variant="ghost" size="sm" disabled={i === 0} onClick={() => move(c, -1)}><ArrowUp size={14} /></Button>
              <Button variant="ghost" size="sm" disabled={i === (chapters.length - 1)} onClick={() => move(c, 1)}><ArrowDown size={14} /></Button>
              <Button variant="ghost" size="sm" onClick={() => setEditing(c)}><Pencil size={14} /></Button>
              <Button variant="ghost" size="sm" className="text-destructive" onClick={() => remove(c.id)}><Trash2 size={14} /></Button>
            </div>
          ))}
          {!chapters?.length && (
            <p className="text-sm text-muted-foreground text-center py-4">Nenhum capítulo ainda.</p>
          )}
        </div>

        {!creating && !editing && (
          <Button onClick={() => setCreating(true)} className="w-full bg-gradient-hero text-primary-foreground">
            <Plus size={16} className="mr-2" /> Adicionar Capítulo
          </Button>
        )}

        {creating && (
          <div className="space-y-3 border-t border-border pt-4">
            <div>
              <Label>Título do capítulo</Label>
              <Input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} />
            </div>
            <div>
              <Label>Conteúdo</Label>
              <RichTextEditor value={newContent} onChange={setNewContent} />
            </div>
            <div className="flex gap-2">
              <Button onClick={addChapter} className="bg-gradient-hero text-primary-foreground">Salvar capítulo</Button>
              <Button variant="ghost" onClick={() => { setCreating(false); setNewTitle(""); setNewContent(""); }}>Cancelar</Button>
            </div>
          </div>
        )}

        {editing && (
          <div className="space-y-3 border-t border-border pt-4">
            <div>
              <Label>Título do capítulo</Label>
              <Input value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} />
            </div>
            <div>
              <Label>Conteúdo</Label>
              <RichTextEditor value={editing.content_html} onChange={(v) => setEditing({ ...editing, content_html: v })} />
            </div>
            <div className="flex gap-2">
              <Button onClick={saveEdit} className="bg-gradient-hero text-primary-foreground">Salvar alterações</Button>
              <Button variant="ghost" onClick={() => setEditing(null)}>Cancelar</Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
