import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { DEVOTIONALS } from "@/lib/content";
import { ArrowLeft, Share2 } from "lucide-react";
import { shareAsImage } from "@/lib/share-image";
import { useTrackActivity } from "@/lib/streak";

export const Route = createFileRoute("/app/devocionais/$id")({ component: DevView });

function DevView() {
  useTrackActivity("devotional");
  const { id } = Route.useParams();
  const d = DEVOTIONALS.find((x) => x.id === id);
  if (!d) throw notFound();

  async function shareDevotional() {
    await shareAsImage({
      kind: "Devocional",
      body: d!.verse,
      reference: d!.verse_reference,
      fileBase: `devocional-${d!.id}`,
      caption: `📖 ${d!.theme}\n\n"${d!.verse}"\n— ${d!.verse_reference}\n\nLeia o devocional completo no Viva Leitura.`,
    });
  }

  return (
    <div className="reading-surface min-h-screen">
      <div className="container max-w-2xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <Link to="/app/devocionais" className="inline-flex items-center gap-2 text-sm hover:text-gold"><ArrowLeft size={16}/> Devocionais</Link>
          <button onClick={shareDevotional} className="p-2 rounded-lg hover:bg-gold-soft" aria-label="Compartilhar devocional">
            <Share2 size={18} />
          </button>
        </div>
        <div className="text-gold text-xs uppercase tracking-wider font-semibold mb-2">Devocional</div>
        <h1 className="font-serif text-4xl font-bold mb-6">{d.theme}</h1>
        <blockquote className="font-reading italic text-xl border-l-4 border-gold pl-5 my-8">"{d.verse}"<div className="text-sm text-muted-foreground mt-2 not-italic">{d.verse_reference}</div></blockquote>
        <section className="mb-6"><h2 className="font-serif text-xl font-semibold mb-2 text-gold">Reflexão</h2><p className="font-reading text-lg leading-relaxed">{d.reflection}</p></section>
        <section className="mb-6"><h2 className="font-serif text-xl font-semibold mb-2 text-gold">Aplicação prática</h2><p className="font-reading text-lg leading-relaxed">{d.application}</p></section>
        <section className="mb-6"><h2 className="font-serif text-xl font-semibold mb-2 text-gold">Oração</h2><p className="font-reading italic text-lg leading-relaxed">{d.prayer}</p></section>
      </div>
    </div>
  );
}
