import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { ArrowLeft, CheckCircle2, Sparkles, Trophy, Flame } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { registerActivity } from "@/lib/streak";

export const Route = createFileRoute("/app/desafios")({ component: ChallengesPage });

type Challenge = {
  id: string;
  slug: string;
  title: string;
  description: string;
  emoji: string;
  gradient: string;
  duration_days: number;
};

type UserChallenge = {
  id: string;
  challenge_id: string;
  started_at: string;
  completed_days: number[];
  completed_at: string | null;
};

function ChallengesPage() {
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data: challenges } = useQuery({
    queryKey: ["challenges-active"],
    queryFn: async (): Promise<Challenge[]> => {
      const { data } = await supabase
        .from("spiritual_challenges" as any)
        .select("id, slug, title, description, emoji, gradient, duration_days")
        .eq("is_active", true)
        .order("display_order");
      return ((data as any) ?? []) as Challenge[];
    },
  });

  const { data: mine } = useQuery({
    queryKey: ["my-challenges", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<UserChallenge[]> => {
      const { data } = await supabase
        .from("user_challenges" as any)
        .select("id, challenge_id, started_at, completed_days, completed_at")
        .eq("user_id", user!.id);
      return ((data as any) ?? []) as UserChallenge[];
    },
  });

  const mineMap = new Map((mine ?? []).map((m) => [m.challenge_id, m]));
  const inProgress = (mine ?? []).filter((m) => !m.completed_at);
  const completed = (mine ?? []).filter((m) => !!m.completed_at);

  const join = useMutation({
    mutationFn: async (c: Challenge) => {
      if (!user) throw new Error("Faça login");
      const { error } = await supabase.from("user_challenges" as any).insert({
        user_id: user.id,
        challenge_id: c.id,
        completed_days: [],
      });
      if (error && !error.message.includes("duplicate")) throw error;
    },
    onSuccess: () => {
      toast.success("Desafio iniciado! 🔥");
      qc.invalidateQueries({ queryKey: ["my-challenges", user?.id] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const checkInToday = useMutation({
    mutationFn: async ({ uc, c }: { uc: UserChallenge; c: Challenge }) => {
      const start = new Date(uc.started_at);
      const today = new Date();
      const dayNum = Math.floor((today.getTime() - start.getTime()) / 86_400_000) + 1;
      if (dayNum < 1 || dayNum > c.duration_days) throw new Error("Fora do período do desafio");
      if (uc.completed_days.includes(dayNum)) throw new Error("Você já marcou hoje ✨");
      const newDays = [...uc.completed_days, dayNum].sort((a, b) => a - b);
      const finished = newDays.length >= c.duration_days;
      const { error } = await supabase
        .from("user_challenges" as any)
        .update({ completed_days: newDays, completed_at: finished ? new Date().toISOString() : null })
        .eq("id", uc.id);
      if (error) throw error;
      await registerActivity("challenge");
      return finished;
    },
    onSuccess: (finished) => {
      toast.success(finished ? "Desafio concluído! 👑" : "Dia marcado 🔥");
      qc.invalidateQueries({ queryKey: ["my-challenges", user?.id] });
      qc.invalidateQueries({ queryKey: ["user-streak", user?.id] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div className="container max-w-2xl mx-auto px-4 pt-4 pb-24">
      <div className="flex items-center gap-3 mb-5">
        <Link to="/app/comunidade" className="w-9 h-9 rounded-full border border-border flex items-center justify-center hover:bg-muted">
          <ArrowLeft size={16} />
        </Link>
        <div>
          <h1 className="font-serif text-2xl font-bold">Desafios espirituais</h1>
          <p className="text-xs text-muted-foreground">Constância gera intimidade.</p>
        </div>
      </div>

      {/* Em andamento */}
      {!!inProgress.length && (
        <section className="mb-6">
          <h2 className="font-serif font-bold text-lg mb-3 flex items-center gap-2">
            <Flame size={18} className="text-orange-500" /> Em andamento
          </h2>
          <div className="space-y-3">
            {inProgress.map((uc) => {
              const c = challenges?.find((x) => x.id === uc.challenge_id);
              if (!c) return null;
              const done = uc.completed_days.length;
              const pct = Math.round((done / c.duration_days) * 100);
              return (
                <div key={uc.id} className={`rounded-3xl p-5 text-white bg-gradient-to-br ${c.gradient}`}>
                  <div className="flex items-start gap-3">
                    <div className="text-4xl">{c.emoji}</div>
                    <div className="flex-1">
                      <div className="font-serif font-bold text-lg">{c.title}</div>
                      <div className="text-xs text-white/80 mt-0.5">Dia {done} de {c.duration_days}</div>
                    </div>
                  </div>
                  <div className="h-2 bg-white/20 rounded-full mt-4 overflow-hidden">
                    <div className="h-full bg-white" style={{ width: `${pct}%` }} />
                  </div>
                  <Button
                    variant="secondary"
                    className="w-full rounded-full mt-4"
                    onClick={() => checkInToday.mutate({ uc, c })}
                    disabled={checkInToday.isPending}
                  >
                    <CheckCircle2 size={16} className="mr-2" /> Marcar dia de hoje
                  </Button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Disponíveis */}
      <section className="mb-6">
        <h2 className="font-serif font-bold text-lg mb-3 flex items-center gap-2">
          <Sparkles size={18} /> Disponíveis
        </h2>
        {!challenges?.length && <p className="text-sm text-muted-foreground">Nenhum desafio ativo no momento.</p>}
        <div className="space-y-3">
          {(challenges ?? []).filter((c) => !mineMap.has(c.id)).map((c) => (
            <div key={c.id} className="rounded-3xl border border-border bg-card p-5">
              <div className="flex items-start gap-3 mb-3">
                <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${c.gradient} flex items-center justify-center text-2xl`}>
                  {c.emoji}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-serif font-bold text-lg">{c.title}</div>
                  <div className="text-xs text-muted-foreground">{c.duration_days} dias</div>
                </div>
              </div>
              <p className="text-sm text-muted-foreground mb-4">{c.description}</p>
              <Button className="w-full rounded-full" onClick={() => join.mutate(c)} disabled={join.isPending}>
                Participar
              </Button>
            </div>
          ))}
        </div>
      </section>

      {/* Concluídos */}
      {!!completed.length && (
        <section>
          <h2 className="font-serif font-bold text-lg mb-3 flex items-center gap-2">
            <Trophy size={18} className="text-amber-500" /> Concluídos
          </h2>
          <div className="space-y-2">
            {completed.map((uc) => {
              const c = challenges?.find((x) => x.id === uc.challenge_id);
              if (!c) return null;
              return (
                <div key={uc.id} className="flex items-center gap-3 p-4 rounded-2xl border border-border bg-card">
                  <div className="text-2xl">{c.emoji}</div>
                  <div className="flex-1">
                    <div className="font-medium text-sm">{c.title}</div>
                    <div className="text-xs text-muted-foreground">
                      Concluído em {new Date(uc.completed_at!).toLocaleDateString("pt-BR")}
                    </div>
                  </div>
                  <CheckCircle2 size={18} className="text-emerald-500" />
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
