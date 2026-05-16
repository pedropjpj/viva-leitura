import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader } from "@/components/app-shell";
import { DEVOTIONALS } from "@/lib/content";
import { Sparkles } from "lucide-react";

export const Route = createFileRoute("/app/devocionais/")({ component: List });

function List() {
  // Devocional do dia: rotaciona automaticamente a cada dia
  const dayKey = Math.floor(Date.now() / 86400000);
  const todayIdx = dayKey % DEVOTIONALS.length;
  const today = DEVOTIONALS[todayIdx];
  const rest = DEVOTIONALS.filter((_, i) => i !== todayIdx);

  return (
    <div className="container max-w-5xl mx-auto px-4 py-8">
      <PageHeader title="Devocionais" subtitle={`${DEVOTIONALS.length} reflexões — atualizado todos os dias`} />

      {/* Devocional do dia */}
      <Link
        to="/app/devocionais/$id"
        params={{ id: today.id }}
        className="block mb-8 p-6 rounded-2xl bg-gradient-hero text-primary-foreground shadow-glow hover:shadow-elegant transition-all"
      >
        <div className="flex items-center gap-2 text-gold text-xs uppercase tracking-wider font-semibold mb-2">
          <Sparkles size={14} /> Devocional de hoje
        </div>
        <h3 className="font-serif text-2xl md:text-3xl font-bold mb-3">{today.theme}</h3>
        <blockquote className="font-reading italic text-primary-foreground/90 mb-2 text-lg">"{today.verse}"</blockquote>
        <div className="text-sm text-primary-foreground/70">{today.verse_reference}</div>
        <div className="mt-4 inline-block text-sm font-medium text-gold">Ler reflexão completa →</div>
      </Link>

      <h2 className="font-serif text-xl font-semibold mb-3 text-gold">Outros devocionais</h2>
      <div className="grid md:grid-cols-2 gap-4">
        {rest.map((d, i) => (
          <Link key={d.id} to="/app/devocionais/$id" params={{ id: d.id }} className="p-5 rounded-xl bg-gradient-card border border-border hover:border-gold hover:shadow-elegant transition-all">
            <div className="text-gold text-xs uppercase tracking-wider font-semibold mb-1">Devocional {i + 1}</div>
            <h3 className="font-serif text-xl font-bold mb-2">{d.theme}</h3>
            <p className="font-reading italic text-sm text-muted-foreground line-clamp-2">"{d.verse}"</p>
            <div className="text-xs text-muted-foreground mt-2">{d.verse_reference}</div>
          </Link>
        ))}
      </div>
    </div>
  );
}
