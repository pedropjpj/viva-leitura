import { createFileRoute, Link, Outlet, notFound, useLocation, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient, useQueries } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { ArrowLeft, ArrowRight, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { fetchPassage, parsePassage } from "@/lib/bible";
import { BIBLE_BOOKS_PT } from "@/lib/content";

export const Route = createFileRoute("/app/planos/$slug/dia/$day")({ component: DayRoute });

type Plan = { id: string; slug: string; title: string; gradient: string; emoji: string; cover_url: string | null; days_count: number };
type Passage = { reference: string };
type Day = { id: string; day: number; title: string; verse: string; verse_reference: string; devotional: string; prayer: string; passages: Passage[]; read_title: string; read_html: string; devotional_title: string; devotional_html: string };
type UserPlan = { current_day: number; completed_at: string | null; completed_days: number[] };

function DayRoute() {
  const location = useLocation();
  if (location.pathname.endsWith("/devocional")) return <Outlet />;
  return <DayReader />;
}

function DayReader() {
  const { slug, day: dayStr } = Route.useParams();
  const day = parseInt(dayStr, 10);
  const { user } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();

  const { data: plan } = useQuery({
    queryKey: ["plan", slug],
    queryFn: async () => {
      const { data } = await supabase.from("reading_plans" as any).select("*").eq("slug", slug).maybeSingle();
      return data as unknown as Plan | null;
    },
  });

  const { data: dayData } = useQuery({
    queryKey: ["plan-day", plan?.id, day],
    enabled: !!plan,
    queryFn: async () => {
      const { data } = await supabase.from("reading_plan_days" as any).select("*").eq("plan_id", plan!.id).eq("day", day).maybeSingle();
      return data as unknown as Day | null;
    },
  });

  const { data: up } = useQuery({
    queryKey: ["user-plan", plan?.id, user?.id],
    enabled: !!plan && !!user,
    queryFn: async () => {
      const { data } = await supabase.from("user_reading_plans" as any).select("current_day,completed_at,completed_days").eq("user_id", user!.id).eq("plan_id", plan!.id).maybeSingle();
      return data as unknown as UserPlan | null;
    },
  });

  // Lista normalizada de passagens (fallback para verse_reference único)
  const passages: Passage[] =
    dayData?.passages && Array.isArray(dayData.passages) && dayData.passages.length > 0
      ? dayData.passages
      : dayData?.verse_reference
      ? [{ reference: dayData.verse_reference }]
      : [];

  // Carrega todos os textos das passagens em paralelo (Bíblia local)
  const passageQueries = useQueries({
    queries: passages.map((p) => ({
      queryKey: ["passage", p.reference],
      queryFn: () => fetchPassage(p.reference),
      staleTime: Infinity,
    })),
  });

  if (!plan || !dayData) {
    if (plan === null || dayData === null) throw notFound();
    return <div className="p-8 text-center text-muted-foreground">Carregando...</div>;
  }

  const isLastDay = day >= plan.days_count;
  const alreadyDone = (up?.completed_days ?? []).includes(day);

  async function markDone() {
    if (!user || !plan) return;
    const completed = Array.from(new Set([...(up?.completed_days ?? []), day])).sort((a, b) => a - b);
    const nextDay = isLastDay ? day : day + 1;
    const completedAt = isLastDay && completed.length >= plan.days_count ? new Date().toISOString() : null;
    const { error } = await supabase.from("user_reading_plans" as any).upsert({
      user_id: user.id,
      plan_id: plan.id,
      saved: true,
      started_at: new Date().toISOString(),
      current_day: nextDay,
      completed_days: completed,
      completed_at: completedAt,
    }, { onConflict: "user_id,plan_id" });
    if (error) return toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["user-plan", plan.id, user.id] });
    qc.invalidateQueries({ queryKey: ["user-reading-plans", user.id] });
    if (isLastDay) {
      toast.success("Plano concluído! Que Deus continue te abençoando 🙌");
      navigate({ to: "/app/planos/$slug", params: { slug } });
    } else {
      toast.success(`Dia ${day} concluído`);
      navigate({ to: "/app/planos/$slug/dia/$day", params: { slug, day: String(day + 1) } });
    }
  }

  return (
    <div className="reading-surface min-h-screen pb-24">
      <div
        className={`relative ${plan.cover_url ? "" : `bg-gradient-to-br ${plan.gradient}`} pt-[calc(env(safe-area-inset-top)+16px)] pb-8 px-5 overflow-hidden`}
      >
        {plan.cover_url && (
          <>
            <img src={plan.cover_url} alt={plan.title} className="absolute inset-0 w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/30" />
          </>
        )}
        <div className="relative">
          <Link to="/app/planos/$slug" params={{ slug }} className="inline-flex items-center gap-1.5 text-white/90 hover:text-white text-sm font-medium mb-4">
            <ArrowLeft size={18} /> {plan.title}
          </Link>
          <div className="text-white/80 text-xs uppercase tracking-wider font-semibold">Dia {day} de {plan.days_count}</div>
          <h1 className="font-serif font-bold text-3xl text-white drop-shadow-md mt-1">{dayData.read_title || dayData.title}</h1>
        </div>
      </div>

      <div className="container max-w-2xl mx-auto px-4 py-8 space-y-10">
        {/* Conteúdo rico da Leitura (editado pelo admin) */}
        {dayData.read_html && (
          <article
            className="font-reading text-lg leading-relaxed prose prose-lg max-w-none rich-text-content"
            dangerouslySetInnerHTML={{ __html: dayData.read_html }}
          />
        )}

        {/* Devocional curto (legado) */}
        {dayData.devotional && !dayData.read_html && (
          <section>
            <div className="text-gold text-xs uppercase tracking-wider font-semibold mb-2">Devocional</div>
            <p className="font-reading text-lg leading-relaxed whitespace-pre-line">{dayData.devotional}</p>
          </section>
        )}

        {/* Passagens bíblicas com texto completo */}
        {passages.map((p, idx) => {
          const q = passageQueries[idx];
          const parsed = parsePassage(p.reference);
          const meta = parsed ? BIBLE_BOOKS_PT.find((b) => b.name === parsed.bookName) : null;
          const bibleHref = parsed && meta
            ? { to: "/app/biblia/$book/$chapter" as const, params: { book: meta.abbr, chapter: String(parsed.chapter) }, search: parsed.verseStart ? { v: parsed.verseStart } : {} }
            : null;
          return (
            <section key={`${p.reference}-${idx}`}>
              <div className="text-gold text-xs uppercase tracking-wider font-semibold mb-2">Leitura</div>
              {bibleHref ? (
                <Link {...bibleHref} className="inline-block">
                  <h2 className="font-serif font-bold text-2xl mb-3 underline-offset-4 hover:underline">{p.reference} →</h2>
                </Link>
              ) : (
                <h2 className="font-serif font-bold text-2xl mb-3">{p.reference}</h2>
              )}
              {q.isLoading ? (
                <p className="text-muted-foreground text-sm">Carregando texto...</p>
              ) : q.data?.verses?.length ? (
                <div className="font-reading text-lg leading-relaxed space-y-2">
                  {q.data.verses.map((v) => (
                    <p key={v.verse}>
                      <sup className="text-gold font-bold mr-1">{v.verse}</sup>
                      {v.text}
                    </p>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground italic">Não foi possível carregar este texto.</p>
              )}
            </section>
          );
        })}

        {/* Versículo destacado (legado, se houver) */}
        {dayData.verse && passages.length === 0 && (
          <section>
            <div className="text-gold text-xs uppercase tracking-wider font-semibold mb-2">Versículo</div>
            <blockquote className="font-reading italic text-xl border-l-4 border-gold pl-5">
              "{dayData.verse}"
              <div className="text-sm text-muted-foreground mt-2 not-italic font-sans">{dayData.verse_reference}</div>
            </blockquote>
          </section>
        )}

        {/* Oração */}
        {dayData.prayer && (
          <section>
            <div className="text-gold text-xs uppercase tracking-wider font-semibold mb-2">Oração</div>
            <p className="font-reading italic text-lg leading-relaxed whitespace-pre-line">{dayData.prayer}</p>
          </section>
        )}

        {/* Navegação */}
        <div className="flex items-center justify-between gap-3 pt-4">
          {day > 1 ? (
            <Link to="/app/planos/$slug/dia/$day" params={{ slug, day: String(day - 1) }}>
              <Button variant="outline"><ArrowLeft size={16} className="mr-2" /> Dia anterior</Button>
            </Link>
          ) : <div />}

          {user && (
            <Button onClick={markDone} className="bg-gradient-hero text-primary-foreground">
              {alreadyDone ? (isLastDay ? "Concluir plano" : <>Próximo dia <ArrowRight size={16} className="ml-2" /></>) : (
                <><CheckCircle2 size={16} className="mr-2" /> {isLastDay ? "Concluir plano" : "Marcar e avançar"}</>
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
