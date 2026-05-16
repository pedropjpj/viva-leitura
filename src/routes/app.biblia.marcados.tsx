import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/app-shell";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Heart, Highlighter, Share2, Trash2 } from "lucide-react";
import { BIBLE_BOOKS_PT } from "@/lib/content";
import { toast } from "sonner";

export const Route = createFileRoute("/app/biblia/marcados")({ component: MarkedPage });

type FavRow = {
  id: string;
  reference_id: string;
  metadata: { book?: string; abbr?: string; chapter?: number; verse?: number; text?: string } | null;
};

type MarkItem = { abbr: string; bookName: string; chapter: number; verse: number };

function bookName(abbr: string) {
  return BIBLE_BOOKS_PT.find((b) => b.abbr === abbr)?.name ?? abbr;
}

function loadLocalMarks(): MarkItem[] {
  if (typeof window === "undefined") return [];
  const out: MarkItem[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key?.startsWith("bible-marks:")) continue;
    const [, abbr, ch] = key.split(":");
    try {
      const arr = JSON.parse(localStorage.getItem(key) ?? "[]") as number[];
      for (const v of arr) {
        out.push({ abbr, bookName: bookName(abbr), chapter: parseInt(ch, 10), verse: v });
      }
    } catch {}
  }
  return out.sort((a, b) => a.bookName.localeCompare(b.bookName) || a.chapter - b.chapter || a.verse - b.verse);
}

function MarkedPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [tab, setTab] = useState<"favoritos" | "marcados">("favoritos");
  const [marks, setMarks] = useState<MarkItem[]>([]);

  useEffect(() => { setMarks(loadLocalMarks()); }, []);

  const { data: favs } = useQuery({
    queryKey: ["bible-favs-all", user?.id],
    queryFn: async () => {
      if (!user) return [] as FavRow[];
      const { data, error } = await supabase
        .from("favorites")
        .select("id, reference_id, metadata")
        .eq("user_id", user.id)
        .eq("type", "verse" as any)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as FavRow[];
    },
    enabled: !!user,
  });

  const favItems = useMemo(() => {
    return (favs ?? []).map((f) => {
      const m = f.metadata ?? {};
      const [abbr, ch, v] = f.reference_id.split("-");
      return {
        id: f.id,
        abbr: m.abbr ?? abbr,
        bookName: m.book ?? bookName(m.abbr ?? abbr),
        chapter: m.chapter ?? parseInt(ch, 10),
        verse: m.verse ?? parseInt(v, 10),
        text: m.text ?? "",
      };
    });
  }, [favs]);

  async function removeFav(id: string) {
    await supabase.from("favorites").delete().eq("id", id);
    qc.invalidateQueries({ queryKey: ["bible-favs-all", user?.id] });
    toast.success("Favorito removido");
  }

  function removeMark(item: MarkItem) {
    const key = `bible-marks:${item.abbr}:${item.chapter}`;
    try {
      const arr = JSON.parse(localStorage.getItem(key) ?? "[]") as number[];
      const next = arr.filter((v) => v !== item.verse);
      localStorage.setItem(key, JSON.stringify(next));
      setMarks(loadLocalMarks());
      toast.success("Marcação removida");
    } catch {}
  }

  async function shareFav(item: typeof favItems[number]) {
    if (!item.text) return toast.error("Abra o versículo para compartilhar");
    const { shareAsImage } = await import("@/lib/share-image");
    await shareAsImage({
      kind: "Versículo",
      body: item.text,
      reference: `${item.bookName} ${item.chapter}:${item.verse}`,
      fileBase: `${item.abbr}-${item.chapter}-${item.verse}`,
    });
  }

  function open(abbr: string, chapter: number, verse: number) {
    navigate({ to: "/app/biblia/$book/$chapter", params: { book: abbr, chapter: String(chapter) }, search: { v: verse } });
  }

  type Item = { id?: string; abbr: string; bookName: string; chapter: number; verse: number; text?: string };
  const list: Item[] = tab === "favoritos" ? favItems : marks;

  return (
    <div className="container max-w-3xl mx-auto px-4 py-8">
      <Link to="/app/biblia" className="inline-flex items-center gap-2 text-sm hover:text-gold mb-3">
        <ArrowLeft size={16} /> Bíblia
      </Link>
      <PageHeader title="Meus versículos" subtitle="Favoritos e marcações" />

      <div className="flex gap-2 mb-6 border-b border-border">
        <button
          onClick={() => setTab("favoritos")}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${tab === "favoritos" ? "border-gold text-gold" : "border-transparent text-muted-foreground hover:text-foreground"}`}
        >
          <Heart size={14} className="inline mr-1.5" /> Favoritos {favItems.length > 0 && <span className="ml-1 opacity-70">({favItems.length})</span>}
        </button>
        <button
          onClick={() => setTab("marcados")}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${tab === "marcados" ? "border-gold text-gold" : "border-transparent text-muted-foreground hover:text-foreground"}`}
        >
          <Highlighter size={14} className="inline mr-1.5" /> Marcados {marks.length > 0 && <span className="ml-1 opacity-70">({marks.length})</span>}
        </button>
      </div>

      {list.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <p className="mb-2">Nenhum versículo {tab === "favoritos" ? "favoritado" : "marcado"} ainda.</p>
          <p className="text-sm">Toque no ícone {tab === "favoritos" ? "❤" : "✏"} ao lado de um versículo para salvá-lo aqui.</p>
        </div>
      )}

      <ul className="space-y-2">
        {list.map((item, i) => (
          <li key={`${item.abbr}-${item.chapter}-${item.verse}-${i}`} className="rounded-lg border border-border bg-card p-3 hover:border-gold transition-colors">
            <button onClick={() => open(item.abbr, item.chapter, item.verse)} className="block w-full text-left">
              <div className="text-xs font-semibold text-gold mb-1">{item.bookName} {item.chapter}:{item.verse}</div>
              {"text" in item && item.text && (
                <div className="text-sm font-serif leading-relaxed text-foreground/90 line-clamp-3">{item.text}</div>
              )}
            </button>
            <div className="flex justify-end gap-1 mt-2">
              {tab === "favoritos" && "text" in item && item.text && (
                <button onClick={() => shareFav(item as any)} className="p-1.5 rounded hover:bg-gold-soft" aria-label="Compartilhar">
                  <Share2 size={14} />
                </button>
              )}
              <button
                onClick={() => tab === "favoritos" ? removeFav((item as any).id) : removeMark(item as MarkItem)}
                className="p-1.5 rounded hover:bg-destructive/10 text-destructive"
                aria-label="Remover"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
