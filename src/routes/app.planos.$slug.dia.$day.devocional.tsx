import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { ArrowLeft, ArrowRight, CheckCircle2, Pencil, Save, X, MoreHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { RichTextEditor } from "@/components/admin/rich-text-editor";
import { toast } from "sonner";

export const Route = createFileRoute("/app/planos/$slug/dia/$day/devocional")({ component: DevotionalReader });

type Plan = { id: string; slug: string; title: string; gradient: string; emoji: string; cover_url: string | null; days_count: number };
type Day = { id: string; day: number; title: string; verse: string; verse_reference: string; devotional: string; prayer: string; devotional_title: string; devotional_html: string; read_title: string; read_html: string };
type UserPlan = { current_day: number; completed_at: string | null; completed_days: number[] };

function DevotionalReader() {
  const { slug, day: dayStr } = Route.useParams();
  const day = parseInt(dayStr, 10);
  const { user } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({ devotional_title: "", devotional_html: "", prayer: "" });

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

  const { data: isAdmin } = useQuery({
    queryKey: ["is-admin", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from("user_roles").select("role").eq("user_id", user!.id).eq("role", "admin").maybeSingle();
      return !!data;
    },
  });

  useEffect(() => {
    if (dayData) setDraft({
      devotional_title: dayData.devotional_title || dayData.title || "Devocional",
      devotional_html: dayData.devotional_html || (dayData.devotional ? `<p>${dayData.devotional.replace(/\n\n/g, "</p><p>")}</p>` : ""),
      prayer: dayData.prayer ?? "",
    });
  }, [dayData?.id]);

  if (!plan || !dayData) {
    if (plan === null || dayData === null) throw notFound();
    return <div className="p-8 text-center text-muted-foreground">Carregando...</div>;
  }

  const isLastDay = day >= plan.days_count;
  const alreadyDone = (up?.completed_days ?? []).includes(day);

  async function saveEdit() {
    const { error } = await supabase.from("reading_plan_days" as any).update(draft as any).eq("id", dayData!.id);
    if (error) return toast.error(error.message);
    toast.success("Devocional atualizado");
    setEditing(false);
    qc.invalidateQueries({ queryKey: ["plan-day", plan!.id, day] });
  }

  async function markDone() {
    if (!user || !plan) return;
    const completed = Array.from(new Set([...(up?.completed_days ?? []), day])).sort((a, b) => a - b);
    const nextDay = isLastDay ? day : day + 1;
    const completedAt = isLastDay && completed.length >= plan.days_count ? new Date().toISOString() : null;
    const { error } = await supabase.from("user_reading_plans" as any).upsert({
      user_id: user.id, plan_id: plan.id, saved: true, started_at: new Date().toISOString(),
      current_day: nextDay, completed_days: completed, completed_at: completedAt,
    }, { onConflict: "user_id,plan_id" });
    if (error) return toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["user-plan", plan.id, user.id] });
    qc.invalidateQueries({ queryKey: ["user-reading-plans", user.id] });
    if (isLastDay) {
      toast.success("Plano concluído! 🙌");
      navigate({ to: "/app/planos/$slug", params: { slug } });
    } else {
      toast.success(`Dia ${day} concluído`);
      navigate({ to: "/app/planos/$slug/dia/$day/devocional", params: { slug, day: String(day + 1) } });
    }
  }

  return (
    <div className="min-h-screen pb-32 bg-background">
      {/* Header minimalista estilo iOS */}
      <div className="sticky top-0 z-10 bg-background/90 backdrop-blur-md flex items-center justify-between px-4 pt-[calc(env(safe-area-inset-top)+10px)] pb-3">
        <Link
          to="/app/planos/$slug"
          params={{ slug }}
          className="w-11 h-11 rounded-full bg-card border border-border shadow-sm flex items-center justify-center"
          aria-label="Voltar"
        >
          <ArrowLeft size={20} />
        </Link>
        <div className="font-semibold text-base">Devocional</div>
        {isAdmin && !editing ? (
          <button
            onClick={() => setEditing(true)}
            className="w-11 h-11 rounded-full bg-card border border-border shadow-sm flex items-center justify-center"
            aria-label="Editar devocional"
          >
            <Pencil size={18} />
          </button>
        ) : (
          <div className="w-11 h-11 rounded-full bg-card border border-border shadow-sm flex items-center justify-center text-muted-foreground">
            <MoreHorizontal size={20} />
          </div>
        )}
      </div>

      <div className="container max-w-2xl mx-auto px-6 py-4 space-y-8">
        {/* Título / Tema do devocional (editável) */}
        {editing ? (
          <input
            value={draft.devotional_title}
            onChange={(e) => setDraft({ ...draft, devotional_title: e.target.value })}
            className="w-full bg-transparent border-b border-border font-serif font-bold text-4xl py-2 focus:outline-none focus:border-foreground"
            placeholder="Título do devocional"
          />
        ) : (
          <h1 className="font-serif font-bold text-4xl leading-tight">{dayData.devotional_title || dayData.title}</h1>
        )}

        {/* Conteúdo rico do devocional */}
        {editing ? (
          <RichTextEditor value={draft.devotional_html} onChange={(v) => setDraft({ ...draft, devotional_html: v })} />
        ) : draft.devotional_html || dayData.devotional_html || dayData.devotional ? (
          <article
            className="font-serif text-[1.35rem] leading-[1.7] prose prose-lg max-w-none rich-text-content"
            dangerouslySetInnerHTML={{
              __html:
                dayData.devotional_html ||
                (dayData.devotional ? `<p>${dayData.devotional.replace(/\n\n/g, "</p><p>")}</p>` : ""),
            }}
          />
        ) : (
          <p className="italic text-muted-foreground">Sem devocional ainda.</p>
        )}

        {/* Versículo base */}
        {dayData.verse_reference && !editing && (
          <blockquote className="font-serif italic text-xl border-l-4 border-foreground/80 pl-5 py-1">
            {dayData.verse && <>"{dayData.verse}"<br /></>}
            <span className="text-sm text-muted-foreground not-italic font-sans">— {dayData.verse_reference}</span>
          </blockquote>
        )}

        {/* Oração */}
        {(editing || dayData.prayer) && (
          <section>
            <div className="text-xs uppercase tracking-wider font-semibold text-muted-foreground mb-2">Oração</div>
            {editing ? (
              <Textarea
                value={draft.prayer}
                onChange={(e) => setDraft({ ...draft, prayer: e.target.value })}
                rows={5}
                className="font-serif text-lg italic"
                placeholder="Oração..."
              />
            ) : (
              <p className="font-serif italic text-xl leading-relaxed whitespace-pre-line">{dayData.prayer}</p>
            )}
          </section>
        )}

        {/* Link para passagens */}
        {!editing && dayData.verse_reference && (
          <Link
            to="/app/planos/$slug/dia/$day"
            params={{ slug, day: String(day) }}
            className="inline-block text-sm font-semibold text-primary underline-offset-4 hover:underline"
          >
            Ler passagens bíblicas →
          </Link>
        )}

        {editing && (
          <div className="flex gap-2 pt-2 sticky bottom-4 bg-background/90 backdrop-blur-md p-2 rounded-xl border border-border">
            <Button onClick={saveEdit} className="flex-1"><Save size={16} className="mr-2" />Salvar</Button>
            <Button variant="outline" onClick={() => { setEditing(false); setDraft({
              devotional_title: dayData.devotional_title || dayData.title || "Devocional",
              devotional_html: dayData.devotional_html || (dayData.devotional ? `<p>${dayData.devotional.replace(/\n\n/g, "</p><p>")}</p>` : ""),
              prayer: dayData.prayer ?? "",
            }); }}>
              <X size={16} className="mr-2" />Cancelar
            </Button>
          </div>
        )}

        {!editing && (
          <div className="flex items-center justify-between gap-3 pt-6">
            {day > 1 ? (
              <Link to="/app/planos/$slug/dia/$day/devocional" params={{ slug, day: String(day - 1) }}>
                <Button variant="outline" className="rounded-full"><ArrowLeft size={16} className="mr-2" /> Anterior</Button>
              </Link>
            ) : <div />}

            {user && (
              <Button onClick={markDone} className="rounded-full bg-foreground text-background hover:bg-foreground/90">
                {alreadyDone ? (isLastDay ? "Concluir plano" : <>Próximo dia <ArrowRight size={16} className="ml-2" /></>) : (
                  <><CheckCircle2 size={16} className="mr-2" /> {isLastDay ? "Concluir plano" : "Marcar e avançar"}</>
                )}
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
