import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Send, BookOpen } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { toast } from "sonner";
import { registerActivity } from "@/lib/streak";

type Props = {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  bookId: string;
  bookTitle: string;
  bookCover?: string | null;
  chapterIndex: number;
  chapterTitle: string;
  initialExcerpt?: string;
  onPosted?: () => void;
};

export function ShareChapterDialog({
  open, onOpenChange, bookId, bookTitle, bookCover,
  chapterIndex, chapterTitle, initialExcerpt, onPosted,
}: Props) {
  const { user } = useAuth();
  const [reflection, setReflection] = useState("");
  const [excerpt, setExcerpt] = useState(initialExcerpt ?? "");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setReflection("");
      setExcerpt(initialExcerpt ?? "");
    }
  }, [open, initialExcerpt]);

  async function publish() {
    if (!user) return toast.error("Entre para publicar");
    if (!reflection.trim() && !excerpt.trim()) {
      return toast.error("Escreva uma reflexão ou selecione um trecho");
    }
    setSubmitting(true);
    try {
      const text =
        reflection.trim() ||
        `Acabei de ler o capítulo ${chapterIndex + 1} de "${bookTitle}". Vale muito a pena!`;

      const { error } = await supabase.from("community_posts" as any).insert({
        user_id: user.id,
        type: "verse_share",
        text,
        book_id: bookId,
        verse_text: excerpt.trim() || null,
        verse_ref: `Capítulo ${chapterIndex + 1} — ${chapterTitle}`,
      });
      if (error) throw error;

      toast.success("Compartilhado no feed!");
      registerActivity("post");
      onOpenChange(false);
      onPosted?.();
    } catch (err: any) {
      console.error(err);
      toast.error(err?.message || "Falha ao compartilhar");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <BookOpen size={18} className="text-gold" /> Compartilhar no feed
          </DialogTitle>
          <DialogDescription>
            Conte à comunidade como esse capítulo tocou seu coração.
          </DialogDescription>
        </DialogHeader>

        {/* Preview do livro */}
        <div className="flex gap-3 p-3 rounded-2xl border border-border bg-muted/30">
          {bookCover ? (
            <img src={bookCover} alt="" className="w-14 h-20 rounded-md object-cover shadow-sm shrink-0" />
          ) : (
            <div className="w-14 h-20 rounded-md bg-gradient-hero flex items-center justify-center text-2xl shrink-0">📕</div>
          )}
          <div className="min-w-0">
            <div className="font-serif font-bold leading-tight line-clamp-2">{bookTitle}</div>
            <div className="text-xs text-muted-foreground mt-1">
              Capítulo {chapterIndex + 1} — {chapterTitle}
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Trecho (opcional)
            </label>
            <Textarea
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value.slice(0, 500))}
              placeholder="Cole ou edite um trecho que marcou você"
              rows={3}
              className="mt-1.5 resize-none rounded-2xl"
            />
            <div className="text-[10px] text-muted-foreground text-right mt-0.5">{excerpt.length}/500</div>
          </div>

          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Sua reflexão
            </label>
            <Textarea
              value={reflection}
              onChange={(e) => setReflection(e.target.value.slice(0, 800))}
              placeholder={`Acabei de ler o capítulo ${chapterIndex + 1} de "${bookTitle}". Essa parte falou muito comigo...`}
              rows={4}
              className="mt-1.5 resize-none rounded-2xl"
            />
            <div className="text-[10px] text-muted-foreground text-right mt-0.5">{reflection.length}/800</div>
          </div>
        </div>

        <div className="flex gap-2 pt-2">
          <Button variant="outline" className="rounded-full flex-1" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={publish} disabled={submitting} className="rounded-full flex-[2]">
            {submitting ? <Loader2 size={16} className="animate-spin mr-2" /> : <Send size={16} className="mr-2" />}
            Publicar no feed
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
