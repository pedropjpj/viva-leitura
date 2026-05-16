import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/app-shell";
import { Search, Music2 } from "lucide-react";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/app/harpa/")({ component: HarpaIndex });

function normalize(s: string) {
  return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function HarpaIndex() {
  const [q, setQ] = useState("");
  const { data: hymns, isLoading } = useQuery({
    queryKey: ["hymns-list"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("hymns")
        .select("id, number, title, lyrics")
        .eq("is_active", true)
        .order("number", { ascending: true })
        .limit(2000);
      if (error) throw error;
      return data ?? [];
    },
  });

  const results = useMemo(() => {
    if (!hymns) return [];
    const term = q.trim();
    if (!term) return hymns.map((h) => ({ ...h, snippet: null as string | null }));
    const nq = normalize(term);
    const asNum = parseInt(term, 10);
    return hymns
      .map((h) => {
        const numMatch = Number.isFinite(asNum) && h.number === asNum;
        const nTitle = normalize(h.title);
        const nLyrics = normalize(h.lyrics);
        const titleHit = nTitle.includes(nq);
        const lyricsIdx = nLyrics.indexOf(nq);
        if (!numMatch && !titleHit && lyricsIdx < 0) return null;
        let snippet: string | null = null;
        if (lyricsIdx >= 0) {
          const start = Math.max(0, lyricsIdx - 30);
          const end = Math.min(h.lyrics.length, lyricsIdx + nq.length + 60);
          snippet = (start > 0 ? "…" : "") + h.lyrics.slice(start, end) + (end < h.lyrics.length ? "…" : "");
        }
        return { ...h, snippet };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [hymns, q]);

  return (
    <div className="container max-w-4xl mx-auto px-4 py-8">
      <PageHeader title="Harpa Cristã" subtitle="Hinos clássicos da fé" />

      <div className="sticky top-0 z-10 -mx-4 px-4 py-3 bg-background/90 backdrop-blur mb-6 border-b border-border">
        <div className="relative">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar por número, título ou palavra da letra…"
            className="pl-10 h-11"
            maxLength={120}
          />
        </div>
      </div>

      {isLoading && <div className="text-muted-foreground">Carregando hinos…</div>}
      {!isLoading && hymns && hymns.length === 0 && (
        <div className="text-center py-16 text-muted-foreground">
          <Music2 className="mx-auto mb-3 opacity-50" size={40} />
          <p>Nenhum hino cadastrado ainda.</p>
          <p className="text-sm mt-1">Peça ao administrador para importar a Harpa Cristã.</p>
        </div>
      )}

      {!isLoading && results.length === 0 && q && (
        <div className="text-center py-12 text-muted-foreground">Nenhum resultado para "{q}".</div>
      )}

      <div className="grid sm:grid-cols-2 gap-2">
        {results.map((h) => (
          <Link
            key={h.id}
            to="/app/harpa/$number"
            params={{ number: String(h.number) }}
            className="group p-4 rounded-xl bg-card border border-border hover:border-gold hover:bg-gold-soft/30 transition-all"
          >
            <div className="flex items-start gap-3">
              <div className="shrink-0 w-12 h-12 rounded-lg bg-gradient-gold text-gold-foreground flex items-center justify-center font-serif text-lg font-bold">
                {h.number}
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-serif font-semibold truncate group-hover:text-gold">{h.title}</div>
                {h.snippet && (
                  <div className="text-xs text-muted-foreground mt-1 line-clamp-2 italic">{h.snippet}</div>
                )}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
