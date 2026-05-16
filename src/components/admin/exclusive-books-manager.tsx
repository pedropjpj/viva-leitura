import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { EXCLUSIVE_BOOKS_META } from "@/lib/exclusive-books";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Sparkles } from "lucide-react";
import { toast } from "sonner";

type Override = {
  id: string;
  title: string | null;
  author: string | null;
  synopsis: string | null;
  cover_url: string | null;
};

export function ExclusiveBooksManager() {
  const qc = useQueryClient();
  const { data: overrides, refetch } = useQuery({
    queryKey: ["exclusive-overrides-admin"],
    queryFn: async () => {
      const { data, error } = await supabase.from("exclusive_book_overrides").select("*");
      if (error) throw error;
      return (data ?? []) as Override[];
    },
  });

  return (
    <section className="bg-gradient-card rounded-2xl p-6 border border-border mb-8">
      <h2 className="font-serif text-xl font-bold mb-1 flex items-center gap-2">
        <Sparkles size={20} /> Livros iniciais (exclusivos)
      </h2>
      <p className="text-sm text-muted-foreground mb-5">
        Personalize título, autor, sinopse e capa. O conteúdo dos capítulos/dias permanece igual.
      </p>

      <div className="space-y-6">
        {EXCLUSIVE_BOOKS_META.map((meta) => {
          const ov = overrides?.find((o) => o.id === meta.id) ?? null;
          return (
            <BookEditor
              key={meta.id}
              defaults={{
                id: meta.id,
                title: meta.title,
                author: meta.author,
                synopsis: meta.synopsis,
                cover_emoji: meta.cover_emoji,
              }}
              override={ov}
              onSaved={() => {
                refetch();
                qc.invalidateQueries({ queryKey: ["exclusive-overrides"] });
              }}
            />
          );
        })}
      </div>
    </section>
  );
}

function BookEditor({
  defaults,
  override,
  onSaved,
}: {
  defaults: { id: string; title: string; author: string; synopsis: string; cover_emoji: string };
  override: Override | null;
  onSaved: () => void;
}) {
  const [title, setTitle] = useState(override?.title ?? defaults.title);
  const [author, setAuthor] = useState(override?.author ?? defaults.author);
  const [synopsis, setSynopsis] = useState(override?.synopsis ?? defaults.synopsis);
  const [coverUrl, setCoverUrl] = useState<string | null>(override?.cover_url ?? null);
  const [busy, setBusy] = useState(false);
  const coverRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setTitle(override?.title ?? defaults.title);
    setAuthor(override?.author ?? defaults.author);
    setSynopsis(override?.synopsis ?? defaults.synopsis);
    setCoverUrl(override?.cover_url ?? null);
  }, [override, defaults]);

  async function uploadCoverIfAny(): Promise<string | null> {
    const file = coverRef.current?.files?.[0];
    if (!file) return coverUrl;
    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const path = `exclusive/${defaults.id}.${ext}`;
    const { error } = await supabase.storage
      .from("book-covers")
      .upload(path, file, { contentType: file.type, upsert: true });
    if (error) throw error;
    const url = supabase.storage.from("book-covers").getPublicUrl(path).data.publicUrl;
    return `${url}?v=${Date.now()}`;
  }

  async function save() {
    setBusy(true);
    try {
      const newCover = await uploadCoverIfAny();
      const { error } = await supabase
        .from("exclusive_book_overrides")
        .upsert({
          id: defaults.id,
          title: title.trim() || null,
          author: author.trim() || null,
          synopsis: synopsis.trim() || null,
          cover_url: newCover,
        });
      if (error) throw error;
      if (coverRef.current) coverRef.current.value = "";
      toast.success("Salvo!");
      onSaved();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function reset() {
    if (!confirm("Restaurar valores originais?")) return;
    setBusy(true);
    try {
      const { error } = await supabase
        .from("exclusive_book_overrides")
        .delete()
        .eq("id", defaults.id);
      if (error) throw error;
      toast.success("Restaurado");
      onSaved();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-xl border border-border p-4 bg-background/40">
      <div className="flex items-start gap-4 mb-4">
        {coverUrl ? (
          <img src={coverUrl} alt="" className="w-16 h-24 object-cover rounded" />
        ) : (
          <div className="w-16 h-24 rounded bg-gradient-hero flex items-center justify-center text-3xl">
            {defaults.cover_emoji}
          </div>
        )}
        <div className="flex-1 min-w-0">
          <div className="text-xs text-muted-foreground">ID: {defaults.id}</div>
          <div className="text-sm">
            Padrão: <span className="font-medium">{defaults.title}</span> — {defaults.author}
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-3">
        <div>
          <Label>Título</Label>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div>
          <Label>Autor</Label>
          <Input value={author} onChange={(e) => setAuthor(e.target.value)} />
        </div>
        <div className="md:col-span-2">
          <Label>Sinopse</Label>
          <Textarea value={synopsis} onChange={(e) => setSynopsis(e.target.value)} rows={3} />
        </div>
        <div className="md:col-span-2">
          <Label>Trocar capa (imagem)</Label>
          <Input ref={coverRef} type="file" accept="image/*" />
        </div>
      </div>

      <div className="flex gap-2 mt-4">
        <Button onClick={save} disabled={busy} className="bg-gradient-hero text-primary-foreground">
          {busy ? "Salvando..." : "Salvar"}
        </Button>
        {override && (
          <Button variant="outline" onClick={reset} disabled={busy}>
            Restaurar original
          </Button>
        )}
      </div>
    </div>
  );
}
