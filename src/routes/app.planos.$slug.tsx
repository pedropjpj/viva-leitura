import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { ArrowLeft, Bookmark, BookmarkCheck, Check, ChevronRight, MoreHorizontal, RotateCcw, BookOpen, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { parsePassage } from "@/lib/bible";
import { BIBLE_BOOKS_PT } from "@/lib/content";

export const Route = createFileRoute("/app/planos/$slug")({ component: PlanDetail });

type Plan = { id: string; slug: string; title: string; description: string; emoji: string; gradient: string; cover_url: string | null; days_count: number };
type Passage = { reference: string };
type Day = { id: string; day: number; title: string; verse_reference: string; passages: Passage[] };
type UserPlan = { id?: string; plan_id: string; saved: boolean; started_at: string | null; completed_at: string | null; current_day: number; completed_days: number[] };

function formatDayLabel(start: Date, dayIdx: number) {
  const d = new Date(start);
  d.setDate(d.getDate() + dayIdx);
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }).replace(".", "");
}

function PlanDetail() {
  const { slug } = Route.useParams();
  const { user } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [selectedDay, setSelectedDay] = useState<number>(1);

  const { data: plan, isLoading } = useQuery({
    queryKey: ["plan", slug],
    queryFn: async () => {
      const { data, error } = await supabase.from("reading_plans" as any).select("*").eq("slug", slug).maybeSingle();
      if (error) throw error;
      return data as unknown as Plan | null;
    },
  });

  const { data: days } = useQuery({
    queryKey: ["plan-days-full", plan?.id],
    enabled: !!plan,
    queryFn: async () => {
      const { data, error } = await supabase.from("reading_plan_days" as any).select("id,day,title,verse_reference,passages").eq("plan_id", plan!.id).order("day");
      if (error) throw error;
      return data as unknown as Day[];
    },
  });

  const { data: up } = useQuery({
    queryKey: ["user-plan", plan?.id, user?.id],
    enabled: !!plan && !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("user_reading_plans" as any).select("*").eq("user_id", user!.id).eq("plan_id", plan!.id).maybeSingle();
      if (error) throw error;
      return data as unknown as UserPlan | null;
    },
  });

  const { data: isAdmin } = useQuery({
    queryKey: ["is-admin", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from("user_roles").select("role").eq("user_id", user!.id).eq("role", "admin").maybeSingle();
      return !!data;
    },
  });

  // Sincroniza dia selecionado com progresso do usuário
  useEffect(() => {
    if (up?.current_day) setSelectedDay(up.current_day);
  }, [up?.current_day]);

  if (isLoading) return <div className="p-8 text-center text-muted-foreground">Carregando...</div>;
  if (!plan) throw notFound();

  async function upsert(patch: Partial<UserPlan>) {
    if (!user || !plan) return;
    const payload: any = { user_id: user.id, plan_id: plan.id, ...patch };
    const { error } = await supabase.from("user_reading_plans" as any).upsert(payload, { onConflict: "user_id,plan_id" });
    if (error) return toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["user-plan", plan.id, user.id] });
    qc.invalidateQueries({ queryKey: ["user-reading-plans", user.id] });
  }

  async function toggleSave() {
    if (!user) return navigate({ to: "/auth" });
    await upsert({ saved: !up?.saved });
    toast.success(up?.saved ? "Removido dos salvos" : "Plano salvo");
  }
  async function restart() {
    if (!user) return;
    await upsert({ started_at: new Date().toISOString(), current_day: 1, completed_at: null, completed_days: [] });
    setSelectedDay(1);
  }
  function openDevotional() {
    navigate({ to: "/app/planos/$slug/dia/$day/devocional", params: { slug, day: String(selectedDay) } });
  }
  function startReading() {
    if (user && !up?.started_at) upsert({ saved: true, started_at: new Date().toISOString(), current_day: selectedDay });
    navigate({ to: "/app/planos/$slug/dia/$day/devocional", params: { slug, day: String(selectedDay) } });
  }

  const completed = up?.completed_days ?? [];
  const startDate = up?.started_at ? new Date(up.started_at) : new Date();
  const currentDayData = days?.find((d) => d.day === selectedDay);
  const currentPassages: Passage[] =
    currentDayData?.passages && Array.isArray(currentDayData.passages) && currentDayData.passages.length > 0
      ? currentDayData.passages
      : currentDayData?.verse_reference
      ? [{ reference: currentDayData.verse_reference }]
      : [];
  const isDayDone = completed.includes(selectedDay);
  const upToDate = up?.started_at ? selectedDay <= (up.current_day ?? 1) : true;

  return (
    <div className="min-h-screen pb-24 bg-background">
      {/* Header com botão voltar e menu */}
      <div className="flex items-center justify-between px-4 pt-[calc(env(safe-area-inset-top)+12px)] pb-3">
        <Link to="/app/planos" className="w-10 h-10 rounded-full bg-card border border-border flex items-center justify-center shadow-sm">
          <ArrowLeft size={20} />
        </Link>
        <div className="font-serif font-bold text-base truncate max-w-[55%]">{plan.title}</div>
        <div className="flex items-center gap-2">
          {isAdmin && (
            <Link to="/app/admin" className="w-10 h-10 rounded-full bg-card border border-border flex items-center justify-center shadow-sm" aria-label="Editar no admin" title="Editar no admin">
              <Pencil size={16} />
            </Link>
          )}
          <button onClick={toggleSave} className="w-10 h-10 rounded-full bg-card border border-border flex items-center justify-center shadow-sm" aria-label="Salvar">
            {up?.saved ? <BookmarkCheck size={18} className="text-primary" /> : <MoreHorizontal size={18} />}
          </button>
        </div>
      </div>

      <div className="container max-w-2xl mx-auto px-4">
        {/* Capa */}
        <div className={`relative aspect-[16/9] rounded-2xl overflow-hidden shadow-elegant mb-5 ${plan.cover_url ? "" : `bg-gradient-to-br ${plan.gradient}`}`}>
          {plan.cover_url ? (
            <img src={plan.cover_url} alt={plan.title} className="absolute inset-0 w-full h-full object-cover" />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-white p-6 text-center">
              <div className="text-6xl mb-2 drop-shadow">{plan.emoji}</div>
              <div className="font-serif font-bold text-3xl drop-shadow leading-tight">{plan.title}</div>
            </div>
          )}
        </div>

        {/* Abas de dias horizontais */}
        <div className="flex gap-2 overflow-x-auto pb-3 mb-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden -mx-4 px-4">
          {Array.from({ length: plan.days_count }, (_, i) => i + 1).map((dayNum) => {
            const active = dayNum === selectedDay;
            const done = completed.includes(dayNum);
            return (
              <button
                key={dayNum}
                onClick={() => setSelectedDay(dayNum)}
                className={`shrink-0 w-[72px] py-2.5 rounded-2xl border-2 transition-all flex flex-col items-center ${
                  active
                    ? "border-foreground bg-card"
                    : done
                    ? "border-transparent bg-emerald-500/10"
                    : "border-transparent bg-muted/60"
                }`}
              >
                <div className={`text-lg font-bold leading-none ${done && !active ? "text-emerald-600" : ""}`}>{dayNum}</div>
                <div className="text-[10px] mt-0.5 text-muted-foreground">{formatDayLabel(startDate, dayNum - 1)}</div>
                {active && (
                  <div className="mt-1 px-2 py-0.5 rounded-full bg-foreground text-background text-[10px] font-semibold">
                    {formatDayLabel(startDate, dayNum - 1)}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Dia X de Y + status */}
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-serif font-bold text-2xl">Dia {selectedDay} de {plan.days_count}</h2>
          {up?.completed_at ? (
            <span className="text-xs px-3 py-1.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 font-semibold">Concluído</span>
          ) : isDayDone ? (
            <span className="text-xs px-3 py-1.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 font-semibold">Lido</span>
          ) : upToDate ? (
            <span className="text-xs px-3 py-1.5 rounded-full border border-border font-semibold">Em dia!</span>
          ) : (
            <span className="text-xs px-3 py-1.5 rounded-full bg-muted text-muted-foreground font-semibold">Pendente</span>
          )}
        </div>

        {/* Lista de seções */}
        <div className="space-y-1 mb-8">
          <button
            onClick={openDevotional}
            className="w-full flex items-center gap-3 py-4 border-b border-border text-left hover:bg-muted/30 transition-colors"
          >
            <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 ${isDayDone ? "border-emerald-500 bg-emerald-500" : "border-muted-foreground/40"}`}>
              {isDayDone && <Check size={14} className="text-white" />}
            </div>
            <span className="flex-1 text-base">Devocional</span>
            <ChevronRight size={20} className="text-muted-foreground" />
          </button>

          {currentPassages.map((p, idx) => {
            const parsed = parsePassage(p.reference);
            const meta = parsed ? BIBLE_BOOKS_PT.find((b) => b.name === parsed.bookName) : null;
            const goBible = () => {
              if (!parsed || !meta) return startReading();
              navigate({
                to: "/app/biblia/$book/$chapter",
                params: { book: meta.abbr, chapter: String(parsed.chapter) },
                search: parsed.verseStart ? { v: parsed.verseStart } : {},
              });
            };
            return (
              <button
                key={`${p.reference}-${idx}`}
                onClick={goBible}
                className="w-full flex items-center gap-3 py-4 border-b border-border text-left hover:bg-muted/30 transition-colors"
              >
                <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 ${isDayDone ? "border-emerald-500 bg-emerald-500" : "border-muted-foreground/40"}`}>
                  {isDayDone ? <Check size={14} className="text-white" /> : <BookOpen size={12} className="text-muted-foreground" />}
                </div>
                <span className="flex-1 text-base">{p.reference}</span>
                <ChevronRight size={20} className="text-muted-foreground" />
              </button>
            );
          })}
        </div>

        {/* CTA principal */}
        {up?.completed_at ? (
          <Button onClick={restart} variant="outline" className="w-full h-14 rounded-full text-base">
            <RotateCcw size={18} className="mr-2" /> Refazer plano
          </Button>
        ) : (
          <Button onClick={startReading} className="w-full h-14 rounded-full text-base font-bold bg-foreground text-background hover:bg-foreground/90">
            {isDayDone ? "Reler dia" : up?.started_at ? "Continuar leitura" : "Começar a leitura"}
          </Button>
        )}
      </div>
    </div>
  );
}
