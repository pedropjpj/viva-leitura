import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, useMemo, useEffect } from "react";
import { PageHeader } from "@/components/app-shell";
import { BIBLE_BOOKS_PT } from "@/lib/content";
import { parseReference } from "@/lib/bible";
import { Input } from "@/components/ui/input";
import { Search, BookOpen, Loader2, Clock, X, Bookmark } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth-context";

export const Route = createFileRoute("/app/biblia/")({ component: BibleIndex });

interface HistoryRow {
  id: string;
  book_abbr: string;
  book_name: string;
  chapter: number;
  last_read_at: string;
}

function normalize(s: string) {
  return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

interface VerseHit {
  book_abbr: string;
  book_name: string;
  book_order: number;
  testament: string;
  chapter: number;
  verse: number;
  text: string;
}

function highlight(text: string, term: string) {
  if (!term) return text;
  const nText = normalize(text);
  const nTerm = normalize(term);
  const out: React.ReactNode[] = [];
  let i = 0;
  let cursor = 0;
  while (cursor < text.length) {
    const idx = nText.indexOf(nTerm, cursor);
    if (idx < 0) {
      out.push(text.slice(cursor));
      break;
    }
    out.push(text.slice(cursor, idx));
    out.push(
      <mark key={i++} className="bg-gold/40 rounded px-0.5">
        {text.slice(idx, idx + term.length)}
      </mark>
    );
    cursor = idx + term.length;
  }
  return <>{out}</>;
}

function BibleIndex() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 300);
    return () => clearTimeout(t);
  }, [q]);

  const ref = useMemo(() => parseReference(q), [q]);
  const bookMatches = useMemo(() => {
    const term = normalize(q.trim());
    if (!term || ref) return [];
    return BIBLE_BOOKS_PT.filter((b) => normalize(b.name).includes(term)).slice(0, 8);
  }, [q, ref]);

  // Trigger global verse search only when query is text (not reference) and ≥ 3 chars
  const shouldSearch = !ref && debounced.length >= 3;
  const { data: hits, isFetching } = useQuery({
    queryKey: ["bible-search", debounced],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("search_bible", { q: debounced, lim: 200 });
      if (error) throw error;
      return (data ?? []) as VerseHit[];
    },
    enabled: shouldSearch,
    staleTime: 60_000,
  });

  // Group hits by book
  const grouped = useMemo(() => {
    if (!hits) return [];
    const map = new Map<string, { name: string; order: number; abbr: string; verses: VerseHit[] }>();
    for (const h of hits) {
      const k = h.book_abbr;
      if (!map.has(k)) map.set(k, { name: h.book_name, order: h.book_order, abbr: h.book_abbr, verses: [] });
      map.get(k)!.verses.push(h);
    }
    return Array.from(map.values()).sort((a, b) => a.order - b.order);
  }, [hits]);

  function go(abbr: string, chapter: number, verse?: number, highlightTerm?: string) {
    navigate({
      to: "/app/biblia/$book/$chapter",
      params: { book: abbr, chapter: String(chapter) },
      search: { ...(verse ? { v: verse } : {}), ...(highlightTerm ? { q: highlightTerm } : {}) },
    });
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (ref) go(ref.abbr, ref.chapter, ref.verse);
    else if (bookMatches.length === 1) go(bookMatches[0].abbr, 1);
  }

  const at = BIBLE_BOOKS_PT.filter((b) => b.testament === "AT");
  const nt = BIBLE_BOOKS_PT.filter((b) => b.testament === "NT");

  const { data: history } = useQuery({
    queryKey: ["bible-history", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bible_reading_history")
        .select("id, book_abbr, book_name, chapter, last_read_at")
        .order("last_read_at", { ascending: false })
        .limit(6);
      if (error) throw error;
      return (data ?? []) as HistoryRow[];
    },
    enabled: !!user,
  });

  async function removeHistory(id: string) {
    await supabase.from("bible_reading_history").delete().eq("id", id);
    qc.invalidateQueries({ queryKey: ["bible-history", user?.id] });
  }

  const resume = history?.[0];
  const recent = history?.slice(1) ?? [];

  return (
    <div className="container max-w-5xl mx-auto px-4 py-8">
      <PageHeader title="Bíblia Sagrada" subtitle="Almeida — Antigo e Novo Testamento" />

      <div className="mb-4">
        <Link
          to="/app/biblia/marcados"
          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-card border border-border hover:border-gold hover:bg-gold-soft/40 text-sm transition-all"
        >
          <Bookmark size={16} className="text-gold" /> Meus versículos
        </Link>
      </div>

      <form onSubmit={onSubmit} className="sticky top-0 z-10 -mx-4 px-4 py-3 bg-background/90 backdrop-blur mb-6 border-b border-border">
        <div className="relative">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar palavra, frase ou referência: João 3:16, “amor”, “porque Deus amou”…"
            className="pl-10 h-11"
            maxLength={120}
          />
          {isFetching && shouldSearch && (
            <Loader2 size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground animate-spin" />
          )}
        </div>

        {(ref || bookMatches.length > 0) && (
          <div className="mt-2 rounded-lg border border-border bg-card overflow-hidden">
            {ref && (
              <button
                type="button"
                onClick={() => go(ref.abbr, ref.chapter, ref.verse)}
                className="w-full text-left px-4 py-2.5 hover:bg-gold-soft/40 flex items-center gap-2"
              >
                <BookOpen size={16} className="text-gold" />
                <span className="font-serif">
                  {ref.bookName} {ref.chapter}{ref.verse ? `:${ref.verse}` : ""}
                </span>
                <span className="text-xs text-muted-foreground ml-auto">Abrir</span>
              </button>
            )}
            {!ref && bookMatches.map((b) => (
              <button
                key={b.abbr}
                type="button"
                onClick={() => go(b.abbr, 1)}
                className="w-full text-left px-4 py-2 hover:bg-gold-soft/40 text-sm border-t first:border-t-0 border-border"
              >
                {b.name}
              </button>
            ))}
          </div>
        )}
      </form>

      {shouldSearch ? (
        <section className="mb-10">
          <h2 className="font-serif text-xl font-semibold mb-3 text-gold">
            Resultados {hits ? `(${hits.length}${hits.length === 200 ? "+" : ""})` : ""}
          </h2>
          {!hits && isFetching && (
            <p className="text-sm text-muted-foreground">Buscando em toda a Bíblia…</p>
          )}
          {hits && hits.length === 0 && !isFetching && (
            <p className="text-sm text-muted-foreground">Nenhum versículo encontrado para “{debounced}”.</p>
          )}
          <div className="space-y-6">
            {grouped.map((g) => (
              <div key={g.abbr}>
                <h3 className="font-serif font-semibold text-base mb-2 text-foreground/90">
                  {g.name} <span className="text-muted-foreground font-normal text-sm">({g.verses.length})</span>
                </h3>
                <ul className="space-y-1.5">
                  {g.verses.map((v) => (
                    <li key={`${v.book_abbr}-${v.chapter}-${v.verse}`}>
                      <button
                        type="button"
                        onClick={() => go(v.book_abbr, v.chapter, v.verse, debounced)}
                        className="w-full text-left px-3 py-2 rounded-lg bg-card border border-border hover:bg-gold-soft/40 hover:border-gold transition-all"
                      >
                        <div className="text-xs font-semibold text-gold mb-0.5">
                          {v.book_name} {v.chapter}:{v.verse}
                        </div>
                        <div className="text-sm font-serif leading-relaxed text-foreground/90">
                          {highlight(v.text, debounced)}
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      ) : (
        <>
          {resume && (
            <section className="mb-8 animate-in fade-in duration-500">
              <h2 className="font-serif text-xl font-semibold mb-3 text-gold flex items-center gap-2">
                <Clock size={18} /> Continuar leitura
              </h2>
              <button
                type="button"
                onClick={() => go(resume.book_abbr, resume.chapter)}
                className="w-full text-left p-4 rounded-xl bg-gradient-to-br from-gold-soft/60 to-card border border-gold/40 hover:border-gold transition-all group"
              >
                <div className="flex items-center gap-4">
                  <div className="flex-none w-14 h-14 rounded-lg bg-gold/15 border border-gold/30 flex flex-col items-center justify-center">
                    <BookOpen size={18} className="text-gold" />
                    <div className="text-[10px] uppercase tracking-wider text-muted-foreground mt-0.5">Cap.</div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-serif text-lg font-semibold truncate">{resume.book_name}</div>
                    <div className="text-sm text-muted-foreground">Capítulo {resume.chapter}</div>
                  </div>
                  <div className="text-sm text-gold font-medium opacity-80 group-hover:opacity-100">Continuar →</div>
                </div>
              </button>

              {recent.length > 0 && (
                <div className="mt-3 grid grid-cols-2 md:grid-cols-3 gap-2">
                  {recent.map((h) => (
                    <div key={h.id} className="relative group">
                      <button
                        type="button"
                        onClick={() => go(h.book_abbr, h.chapter)}
                        className="w-full text-left px-3 py-2 rounded-lg bg-card border border-border hover:border-gold hover:bg-gold-soft/40 transition-all"
                      >
                        <div className="text-sm font-serif font-medium truncate">{h.book_name}</div>
                        <div className="text-xs text-muted-foreground">Capítulo {h.chapter}</div>
                      </button>
                      <button
                        type="button"
                        onClick={() => removeHistory(h.id)}
                        className="absolute top-1 right-1 p-1 rounded opacity-0 group-hover:opacity-100 hover:bg-background transition-opacity"
                        aria-label="Remover do histórico"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {[{ title: "Antigo Testamento", books: at }, { title: "Novo Testamento", books: nt }].map((s) => (
            <section key={s.title} className="mb-10">
              <h2 className="font-serif text-2xl font-semibold mb-4 text-gold">{s.title}</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2">
                {s.books.map((b) => (
                  <Link key={b.abbr} to="/app/biblia/$book/$chapter" params={{ book: b.abbr, chapter: "1" }} className="px-3 py-2.5 rounded-lg bg-card border border-border text-sm hover:bg-gold-soft hover:border-gold transition-all text-center">{b.name}</Link>
                ))}
              </div>
            </section>
          ))}
        </>
      )}
    </div>
  );
}
