import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { BIBLE_BOOKS_PT } from "@/lib/content";
import { fetchChapter, type BibleVerse } from "@/lib/bible";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ChevronLeft, ChevronRight, Heart, Share2, Copy, Search as SearchIcon, X, Highlighter, Volume2, Square, CheckSquare } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { z } from "zod";
import { useTrackActivity } from "@/lib/streak";

const searchSchema = z.object({
  v: z.coerce.number().int().positive().optional(),
  q: z.string().max(120).optional(),
});

export const Route = createFileRoute("/app/biblia/$book/$chapter")({
  component: BibleChapter,
  validateSearch: (s) => searchSchema.parse(s),
});

function normalize(s: string) {
  return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function highlight(text: string, term: string) {
  if (!term) return text;
  const nText = normalize(text);
  const nTerm = normalize(term);
  const idx = nText.indexOf(nTerm);
  if (idx < 0) return text;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="bg-gold/40 rounded px-0.5">{text.slice(idx, idx + term.length)}</mark>
      {text.slice(idx + term.length)}
    </>
  );
}

function BibleChapter() {
  useTrackActivity("bible");
  const { book, chapter } = Route.useParams();
  const { v: targetVerse, q: incomingQ } = Route.useSearch();
  const meta = BIBLE_BOOKS_PT.find((b) => b.abbr === book);
  if (!meta) throw notFound();
  const ch = parseInt(chapter, 10);
  const { user } = useAuth();
  const qc = useQueryClient();

  const [search, setSearch] = useState(incomingQ ?? "");
  const [showSearch, setShowSearch] = useState(false);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  function toggleSelect(verse: number) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(verse)) next.delete(verse); else next.add(verse);
      return next;
    });
  }
  function clearSelection() { setSelected(new Set()); }

  // Marcações (destaque amarelo) salvas localmente
  const marksKey = `bible-marks:${book}:${ch}`;
  const [marks, setMarks] = useState<Set<number>>(new Set());
  useEffect(() => {
    try {
      const raw = localStorage.getItem(marksKey);
      setMarks(new Set(raw ? (JSON.parse(raw) as number[]) : []));
    } catch { setMarks(new Set()); }
  }, [marksKey]);
  function toggleMark(verse: number) {
    setMarks((prev) => {
      const next = new Set(prev);
      if (next.has(verse)) { next.delete(verse); toast.success("Marcação removida"); }
      else { next.add(verse); toast.success("Versículo marcado"); }
      try { localStorage.setItem(marksKey, JSON.stringify([...next])); } catch {}
      return next;
    });
  }

  // Áudio (síntese de voz do navegador) — leitura do capítulo inteiro com voz masculina pt-BR
  const [isReadingChapter, setIsReadingChapter] = useState(false);
  const [readingVerse, setReadingVerse] = useState<number | null>(null);
  useEffect(() => () => { try { window.speechSynthesis?.cancel(); } catch {} }, []);

  function pickMalePtBrVoice(): SpeechSynthesisVoice | null {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
    const voices = window.speechSynthesis.getVoices();
    if (!voices?.length) return null;
    const ptBR = voices.filter((v) => /pt[-_]?BR/i.test(v.lang));
    const ptAny = voices.filter((v) => /^pt/i.test(v.lang));
    const pool = ptBR.length ? ptBR : ptAny;
    // Heurística: nomes de voz tipicamente masculinos disponíveis em navegadores
    const malePatterns = /(daniel|ricardo|felipe|fabio|fábio|paulo|luciano|google.*portug.*brasil|microsoft.*(daniel|ricardo|antonio|joão))/i;
    const male = pool.find((v) => malePatterns.test(v.name));
    if (male) return male;
    // Caso contrário, evita vozes obviamente femininas
    const femalePatterns = /(maria|ana|luciana|francisca|joana|helo[ií]sa|camila|female|woman)/i;
    const notFemale = pool.find((v) => !femalePatterns.test(v.name));
    return notFemale ?? pool[0] ?? null;
  }

  function stopReading() {
    try { window.speechSynthesis?.cancel(); } catch {}
    setIsReadingChapter(false);
    setReadingVerse(null);
  }

  function readChapterFrom(startVerse = 1) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      toast.error("Áudio não suportado neste navegador");
      return;
    }
    if (!data) return;
    window.speechSynthesis.cancel();
    const list = data.verses.filter((v) => v.verse >= startVerse);
    if (!list.length) return;

    // Algumas plataformas só populam getVoices() depois do evento voiceschanged
    const startNow = () => {
      const voice = pickMalePtBrVoice();
      setIsReadingChapter(true);
      list.forEach((v, idx) => {
        const u = new SpeechSynthesisUtterance(`Versículo ${v.verse}. ${v.text}`);
        u.lang = "pt-BR";
        u.rate = 0.95;
        u.pitch = 0.9;
        if (voice) u.voice = voice;
        u.onstart = () => setReadingVerse(v.verse);
        if (idx === list.length - 1) {
          u.onend = () => { setIsReadingChapter(false); setReadingVerse(null); };
        }
        u.onerror = () => { if (idx === list.length - 1) { setIsReadingChapter(false); setReadingVerse(null); } };
        window.speechSynthesis.speak(u);
      });
    };

    const voicesNow = window.speechSynthesis.getVoices();
    if (voicesNow?.length) {
      startNow();
    } else {
      const handler = () => {
        window.speechSynthesis.removeEventListener("voiceschanged", handler);
        startNow();
      };
      window.speechSynthesis.addEventListener("voiceschanged", handler);
      // fallback se o evento não disparar
      setTimeout(() => { if (!isReadingChapter) startNow(); }, 800);
    }
  }


  const { data, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: ["bible", "acf-v2", meta.name, ch],
    queryFn: () => fetchChapter(meta.name, ch),
    retry: 2,
    retryDelay: (i) => 600 * (i + 1),
    staleTime: 1000 * 60 * 60,
  });

  // Save reading history (resume later)
  useEffect(() => {
    if (!user || !meta) return;
    supabase
      .from("bible_reading_history")
      .upsert(
        { user_id: user.id, book_abbr: book, book_name: meta.name, chapter: ch, last_read_at: new Date().toISOString() },
        { onConflict: "user_id,book_abbr" }
      )
      .then(() => qc.invalidateQueries({ queryKey: ["bible-history", user.id] }));
  }, [user, book, ch, meta, qc]);

  const { data: favs } = useQuery({
    queryKey: ["bible-favs", user?.id, book, ch],
    queryFn: async () => {
      if (!user) return new Set<number>();
      const prefix = `${book}-${ch}-`;
      const { data } = await supabase
        .from("favorites")
        .select("reference_id")
        .eq("user_id", user.id)
        .eq("type", "verse" as any)
        .like("reference_id", `${prefix}%`);
      return new Set((data ?? []).map((r) => parseInt(r.reference_id.slice(prefix.length), 10)));
    },
    enabled: !!user,
  });

  const prev = ch > 1 ? ch - 1 : null;
  const next = ch < meta.chapters ? ch + 1 : null;

  // Scroll to target verse
  useEffect(() => {
    if (!data || !targetVerse) return;
    const el = document.getElementById(`v-${targetVerse}`);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [data, targetVerse]);

  // When arriving from global search (?q=), show full chapter and just highlight.
  // When user toggles local search, filter to matching verses.
  const verses = useMemo(() => {
    if (!data) return [] as BibleVerse[];
    if (!showSearch || !search.trim()) return data.verses;
    const nq = normalize(search.trim());
    return data.verses.filter((v) => normalize(v.text).includes(nq));
  }, [data, search, showSearch]);

  async function toggleFav(verse: BibleVerse) {
    if (!user) return toast.error("Faça login para favoritar");
    const refId = `${book}-${ch}-${verse.verse}`;
    const isFav = favs?.has(verse.verse);
    if (isFav) {
      await supabase
        .from("favorites")
        .delete()
        .eq("user_id", user.id)
        .eq("type", "verse" as any)
        .eq("reference_id", refId);
      toast.success("Removido dos favoritos");
    } else {
      const { error } = await supabase.from("favorites").insert({
        user_id: user.id,
        type: "verse" as any,
        reference_id: refId,
        metadata: { book: meta!.name, abbr: book, chapter: ch, verse: verse.verse, text: verse.text },
      });
      if (error) return toast.error(error.message);
      toast.success("Versículo favoritado");
    }
    qc.invalidateQueries({ queryKey: ["bible-favs", user.id, book, ch] });
  }

  async function shareVerse(verse: BibleVerse) {
    const { shareAsImage } = await import("@/lib/share-image");
    await shareAsImage({
      kind: "Versículo",
      body: verse.text,
      reference: `${meta!.name} ${ch}:${verse.verse}`,
      fileBase: `${book}-${ch}-${verse.verse}`,
    });
  }

  async function shareSelection() {
    if (!data || selected.size === 0) return;
    const sorted = [...selected].sort((a, b) => a - b);
    const picked = data.verses.filter((v) => selected.has(v.verse));
    const body = picked.map((v) => `${v.verse}. ${v.text.trim()}`).join("\n\n");
    // Referência: "João 3:16-18" se contíguos, senão "João 3:16,18,20"
    let refTail: string;
    const isContiguous = sorted.every((n, i) => i === 0 || n === sorted[i - 1] + 1);
    if (isContiguous && sorted.length > 1) refTail = `${sorted[0]}-${sorted[sorted.length - 1]}`;
    else refTail = sorted.join(",");
    const { shareAsImage } = await import("@/lib/share-image");
    await shareAsImage({
      kind: `${picked.length} Versículos`,
      body,
      reference: `${meta!.name} ${ch}:${refTail}`,
      fileBase: `${book}-${ch}-${sorted.join("_")}`,
    });
    clearSelection();
  }

  async function copyVerse(verse: BibleVerse) {
    const text = `"${verse.text.trim()}" — ${meta!.name} ${ch}:${verse.verse}`;
    await navigator.clipboard.writeText(text);
    toast.success("Versículo copiado");
  }

  return (
    <div className="reading-surface min-h-screen">
      <div className="container max-w-3xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-4">
          <Link to="/app/biblia" className="inline-flex items-center gap-2 text-sm hover:text-gold">
            <ArrowLeft size={16} /> Bíblia
          </Link>
          <button
            onClick={() => { setShowSearch((s) => !s); if (showSearch) setSearch(""); }}
            className="p-2 rounded-lg hover:bg-gold-soft"
            aria-label="Buscar no capítulo"
          >
            {showSearch ? <X size={18} /> : <SearchIcon size={18} />}
          </button>
        </div>

        {showSearch && (
          <div className="mb-6">
            <div className="relative">
              <SearchIcon size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                autoFocus
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar palavra neste capítulo…"
                className="pl-9 h-10"
                maxLength={80}
              />
            </div>
          </div>
        )}

        <div className="text-center mb-8 animate-in fade-in duration-500">
          <h1 className="font-serif text-3xl font-bold">{meta.name}</h1>
          <div className="font-serif text-6xl font-bold text-gold mt-2 leading-none">{ch}</div>
          <div className="mx-auto mt-3 h-px w-16 bg-gold/60" />
          {data && (
            <button
              onClick={() => (isReadingChapter ? stopReading() : readChapterFrom(1))}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gold text-background text-sm font-semibold hover:opacity-90"
            >
              {isReadingChapter ? (<><Square size={14} /> Parar leitura</>) : (<><Volume2 size={14} /> Ouvir capítulo</>)}
            </button>
          )}
        </div>

        {isLoading && <div className="text-muted-foreground text-center py-8">Carregando…</div>}
        {error && !isFetching && (
          <div className="text-center py-8">
            <p className="text-destructive mb-3">Não foi possível carregar este capítulo.</p>
            <button onClick={() => refetch()} className="px-4 py-2 rounded-lg bg-gold text-background font-semibold hover:opacity-90">
              Tentar novamente
            </button>
          </div>
        )}

        {data && (
          <article className="font-reading text-lg leading-relaxed space-y-3">
            {verses.length === 0 && search && (
              <div className="text-center text-muted-foreground py-8">Nenhum versículo contém "{search}".</div>
            )}
            {verses.map((v) => {
              const isTarget = targetVerse === v.verse;
              const isFav = favs?.has(v.verse);
              const isMarked = marks.has(v.verse);
              const isSpeaking = readingVerse === v.verse;
              const isSelected = selected.has(v.verse);
              return (
                <p
                  key={v.verse}
                  id={`v-${v.verse}`}
                  className={`group relative scroll-mt-24 rounded-lg px-2 py-1 transition-colors ${
                    isSelected ? "bg-gold/20 ring-1 ring-gold/60" :
                    isTarget ? "bg-gold/15 ring-1 ring-gold/40" : isMarked ? "bg-yellow-200/40 dark:bg-yellow-300/10" : "hover:bg-gold-soft/30"
                  }`}
                >
                  <sup
                    onClick={() => toggleSelect(v.verse)}
                    className={`cursor-pointer select-none mr-1.5 text-sm font-semibold ${isSelected ? "text-gold" : "text-gold"}`}
                    title="Tocar para selecionar"
                  >
                    {v.verse}
                  </sup>
                  {highlight(v.text, search)}
                  <span className="inline-flex items-center gap-1 ml-2 align-middle md:opacity-0 md:group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                    <button onClick={() => toggleSelect(v.verse)} className="p-1 rounded hover:bg-gold-soft" aria-label="Selecionar para compartilhar">
                      <CheckSquare size={14} className={isSelected ? "text-gold" : ""} />
                    </button>
                    <button onClick={() => toggleMark(v.verse)} className="p-1 rounded hover:bg-gold-soft" aria-label="Marcar versículo">
                      <Highlighter size={14} className={isMarked ? "text-yellow-600" : ""} />
                    </button>
                    <button onClick={() => toggleFav(v)} className="p-1 rounded hover:bg-gold-soft" aria-label="Favoritar">
                      <Heart size={14} className={isFav ? "fill-current text-gold" : ""} />
                    </button>
                    <button onClick={() => readChapterFrom(v.verse)} className="p-1 rounded hover:bg-gold-soft" aria-label="Ouvir a partir deste versículo">
                      <Volume2 size={14} className={isSpeaking ? "text-gold" : ""} />
                    </button>
                    <button onClick={() => shareVerse(v)} className="p-1 rounded hover:bg-gold-soft" aria-label="Compartilhar">
                      <Share2 size={14} />
                    </button>
                    <button onClick={() => copyVerse(v)} className="p-1 rounded hover:bg-gold-soft" aria-label="Copiar">
                      <Copy size={14} />
                    </button>
                  </span>
                </p>
              );
            })}
          </article>
        )}

        {selected.size > 0 && (
          <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-4 py-2.5 rounded-full bg-card border border-gold shadow-lg animate-in slide-in-from-bottom-4">
            <span className="text-sm font-medium">{selected.size} selecionado{selected.size > 1 ? "s" : ""}</span>
            <button onClick={shareSelection} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gold text-background text-sm font-semibold hover:opacity-90">
              <Share2 size={14} /> Compartilhar
            </button>
            <button onClick={clearSelection} className="p-1.5 rounded-full hover:bg-muted" aria-label="Limpar seleção">
              <X size={14} />
            </button>
          </div>
        )}

        <div className="flex justify-between mt-12 pt-6 border-t border-gold/30 text-sm">
          {prev
            ? <Link to="/app/biblia/$book/$chapter" params={{ book, chapter: String(prev) }} className="inline-flex items-center gap-1 hover:text-gold"><ChevronLeft size={18}/> Capítulo {prev}</Link>
            : <span/>}
          {next
            ? <Link to="/app/biblia/$book/$chapter" params={{ book, chapter: String(next) }} className="inline-flex items-center gap-1 hover:text-gold">Capítulo {next} <ChevronRight size={18}/></Link>
            : <span/>}
        </div>
      </div>
    </div>
  );
}
