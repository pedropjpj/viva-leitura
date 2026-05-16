import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { PageHeader } from "@/components/app-shell";
import { Search, CheckCircle2, Bookmark, Compass, BookOpen } from "lucide-react";

export const Route = createFileRoute("/app/planos/")({ component: PlansList });

type Plan = { id: string; slug: string; title: string; description: string; emoji: string; gradient: string; cover_url: string | null; days_count: number };
type UserPlan = { plan_id: string; saved: boolean; started_at: string | null; completed_at: string | null; current_day: number };

const TABS = [
  { key: "meus", label: "Meus Planos", icon: BookOpen },
  { key: "encontrar", label: "Encontrar", icon: Compass },
  { key: "salvos", label: "Salvos", icon: Bookmark },
  { key: "concluidos", label: "Concluídos", icon: CheckCircle2 },
] as const;

function PlansList() {
  const { user } = useAuth();
  const [tab, setTab] = useState<typeof TABS[number]["key"]>("encontrar");
  const [q, setQ] = useState("");

  const { data: plans } = useQuery({
    queryKey: ["reading-plans"],
    queryFn: async () => {
      const { data, error } = await supabase.from("reading_plans" as any).select("*").eq("is_active", true).order("display_order");
      if (error) throw error;
      return data as unknown as Plan[];
    },
  });

  const { data: userPlans } = useQuery({
    queryKey: ["user-reading-plans", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("user_reading_plans" as any).select("plan_id,saved,started_at,completed_at,current_day").eq("user_id", user!.id);
      if (error) throw error;
      return data as unknown as UserPlan[];
    },
  });

  const upMap = new Map<string, UserPlan>((userPlans ?? []).map((u) => [u.plan_id, u]));

  const filtered = (plans ?? []).filter((p) => {
    const up = upMap.get(p.id);
    if (tab === "meus") return up?.started_at && !up?.completed_at;
    if (tab === "salvos") return up?.saved && !up?.started_at;
    if (tab === "concluidos") return !!up?.completed_at;
    return true; // encontrar
  }).filter((p) => !q.trim() || p.title.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="container max-w-5xl mx-auto px-4 py-8">
      <PageHeader title="Planos" subtitle="Devocionais temáticos de 7 dias para sua jornada com Deus." />

      {/* Busca */}
      <div className="relative mb-4">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar plano..."
          className="w-full pl-10 pr-4 py-2.5 rounded-full bg-muted border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary"
        />
      </div>

      {/* Abas */}
      <div className="flex gap-2 overflow-x-auto pb-2 mb-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {TABS.map((t) => {
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`shrink-0 px-4 py-2 rounded-full text-sm font-semibold transition-colors ${active ? "bg-foreground text-background" : "bg-muted text-foreground/80 hover:bg-muted/80"}`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Lista */}
      {!filtered.length ? (
        <div className="text-center py-12 text-muted-foreground">
          {tab === "meus" && "Você ainda não começou nenhum plano."}
          {tab === "salvos" && "Nenhum plano salvo ainda."}
          {tab === "concluidos" && "Nenhum plano concluído ainda."}
          {tab === "encontrar" && "Nenhum plano encontrado."}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filtered.map((p) => {
            const up = upMap.get(p.id);
            const progress = up ? Math.round(((up.completed_at ? p.days_count : Math.max(0, up.current_day - 1)) / p.days_count) * 100) : 0;
            return (
              <Link
                key={p.id}
                to="/app/planos/$slug"
                params={{ slug: p.slug }}
                className="group block rounded-2xl overflow-hidden shadow-elegant hover:shadow-glow transition-all"
              >
                <div className={`relative aspect-[4/5] ${p.cover_url ? "" : `bg-gradient-to-br ${p.gradient}`} p-4 flex flex-col justify-between overflow-hidden`}>
                  {p.cover_url && (
                    <>
                      <img src={p.cover_url} alt={p.title} className="absolute inset-0 w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                    </>
                  )}
                  <div className="relative text-3xl">{!p.cover_url && p.emoji}</div>
                  <div className="relative">
                    <h3 className="text-white font-serif font-bold text-2xl leading-tight drop-shadow-md">{p.title}</h3>
                    <p className="text-white/80 text-xs mt-1">{p.days_count} dias</p>
                  </div>
                  {up?.completed_at && (
                    <div className="absolute top-3 right-3 bg-white/90 text-emerald-600 rounded-full p-1">
                      <CheckCircle2 size={16} />
                    </div>
                  )}
                  {up?.saved && !up?.started_at && (
                    <div className="absolute top-3 right-3 bg-white/90 text-foreground rounded-full p-1">
                      <Bookmark size={14} fill="currentColor" />
                    </div>
                  )}
                  {up?.started_at && !up?.completed_at && (
                    <div className="absolute bottom-0 inset-x-0 h-1.5 bg-black/20">
                      <div className="h-full bg-white" style={{ width: `${progress}%` }} />
                    </div>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
