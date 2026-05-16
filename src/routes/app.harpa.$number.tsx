import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { ArrowLeft, ChevronLeft, ChevronRight, Heart, Share2 } from "lucide-react";
import { toast } from "sonner";
import { HYMN_AUDIO } from "@/lib/hymn-audio";

export const Route = createFileRoute("/app/harpa/$number")({ component: HymnView });

function HymnView() {
  const { number } = Route.useParams();
  const num = parseInt(number, 10);
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data: hymn, isLoading, error } = useQuery({
    queryKey: ["hymn", num],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("hymns")
        .select("id, number, title, lyrics, stanzas")
        .eq("number", num)
        .eq("is_active", true)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const { data: neighbors } = useQuery({
    queryKey: ["hymn-neighbors", num],
    queryFn: async () => {
      const [prev, next] = await Promise.all([
        supabase.from("hymns").select("number").eq("is_active", true).lt("number", num).order("number", { ascending: false }).limit(1).maybeSingle(),
        supabase.from("hymns").select("number").eq("is_active", true).gt("number", num).order("number", { ascending: true }).limit(1).maybeSingle(),
      ]);
      return { prev: prev.data?.number ?? null, next: next.data?.number ?? null };
    },
  });

  const { data: fav } = useQuery({
    queryKey: ["hymn-fav", user?.id, hymn?.id],
    queryFn: async () => {
      if (!user || !hymn) return null;
      const { data } = await supabase
        .from("favorites")
        .select("id")
        .eq("user_id", user.id)
        .eq("type", "hymn" as any)
        .eq("reference_id", hymn.id)
        .maybeSingle();
      return data;
    },
    enabled: !!user && !!hymn,
  });

  if (isLoading) return <div className="container max-w-3xl mx-auto px-4 py-8 text-muted-foreground">Carregando…</div>;
  if (error) throw error;
  if (!hymn) throw notFound();

  const stanzas: string[][] = Array.isArray(hymn.stanzas)
    ? (hymn.stanzas as any)
    : hymn.lyrics.split(/\n\s*\n/).map((b: string) => b.split("\n").filter((l) => l.trim()));

  async function toggleFav() {
    if (!user || !hymn) return;
    if (fav) {
      await supabase.from("favorites").delete().eq("id", fav.id);
      toast.success("Removido dos favoritos");
    } else {
      const { error } = await supabase.from("favorites").insert({
        user_id: user.id,
        type: "hymn" as any,
        reference_id: hymn.id,
        metadata: { number: hymn.number, title: hymn.title },
      });
      if (error) return toast.error(error.message);
      toast.success("Adicionado aos favoritos");
    }
    qc.invalidateQueries({ queryKey: ["hymn-fav", user.id, hymn.id] });
  }

  async function share() {
    if (!hymn) return;
    // Pega a primeira estrofe (até linha em branco) para a imagem
    const firstStanza = hymn.lyrics.split(/\n\s*\n/)[0]?.trim() || hymn.lyrics.slice(0, 280);
    const { shareAsImage } = await import("@/lib/share-image");
    await shareAsImage({
      kind: "Harpa Cristã",
      body: firstStanza,
      reference: `Hino ${hymn.number} — ${hymn.title}`,
      fileBase: `harpa-${hymn.number}`,
    });
  }

  return (
    <div className="reading-surface min-h-screen">
      <div className="container max-w-2xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <Link to="/app/harpa" className="inline-flex items-center gap-2 text-sm hover:text-gold">
            <ArrowLeft size={16} /> Harpa
          </Link>
          <div className="flex items-center gap-1">
            <button onClick={toggleFav} className="p-2 rounded-lg hover:bg-gold-soft" aria-label="Favoritar">
              <Heart size={18} className={fav ? "fill-current text-gold" : ""} />
            </button>
            <button onClick={share} className="p-2 rounded-lg hover:bg-gold-soft" aria-label="Compartilhar">
              <Share2 size={18} />
            </button>
          </div>
        </div>

        <div className="text-center mb-10">
          <div className="font-serif text-7xl font-bold text-gold leading-none">{hymn.number}</div>
          <div className="mx-auto mt-3 h-px w-16 bg-gold/60" />
          <h1 className="font-serif text-3xl font-bold mt-4">{hymn.title}</h1>
        </div>

        {HYMN_AUDIO[hymn.number] && (
          <div className="mb-10 rounded-xl border border-border bg-card/60 p-3 shadow-sm">
            <audio
              key={hymn.number}
              controls
              preload="none"
              src={HYMN_AUDIO[hymn.number]}
              className="w-full"
            >
              Seu navegador não suporta áudio.
            </audio>
          </div>
        )}

        <article className="font-reading text-lg leading-relaxed space-y-7">
          {stanzas.map((stanza, i) => (
            <div key={i} className="relative pl-6">
              <span className="absolute left-0 top-1 text-xs font-semibold text-gold/70 font-sans">{i + 1}</span>
              {stanza.map((line, j) => (
                <p key={j} className="m-0">{line}</p>
              ))}
            </div>
          ))}
        </article>

        <div className="flex justify-between mt-12 pt-6 border-t border-border text-sm">
          {neighbors?.prev != null
            ? <Link to="/app/harpa/$number" params={{ number: String(neighbors.prev) }} className="inline-flex items-center gap-1 hover:text-gold"><ChevronLeft size={18}/> Anterior</Link>
            : <span />}
          {neighbors?.next != null
            ? <Link to="/app/harpa/$number" params={{ number: String(neighbors.next) }} className="inline-flex items-center gap-1 hover:text-gold">Próximo <ChevronRight size={18}/></Link>
            : <span />}
        </div>
      </div>
    </div>
  );
}
