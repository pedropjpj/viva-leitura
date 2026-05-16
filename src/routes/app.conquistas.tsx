import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { PageHeader } from "@/components/app-shell";
import { ACHIEVEMENTS, AchievementStats } from "@/lib/achievements";
import { Trophy, Lock, Check } from "lucide-react";
import { Progress } from "@/components/ui/progress";

export const Route = createFileRoute("/app/conquistas")({ component: Conquistas });

function Conquistas() {
  const { user } = useAuth();

  const { data: stats } = useQuery<AchievementStats>({
    queryKey: ["achievement-stats", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const uid = user!.id;
      const [bible, prayers, favs, progress] = await Promise.all([
        supabase.from("bible_reading_history").select("id", { count: "exact", head: true }).eq("user_id", uid),
        supabase.from("prayer_requests" as any).select("id", { count: "exact", head: true }).eq("user_id", uid),
        supabase.from("favorites").select("type").eq("user_id", uid),
        supabase.from("reading_progress").select("book_id").eq("user_id", uid),
      ]);
      const favList = (favs.data ?? []) as { type: string }[];
      return {
        bibleChapters: bible.count ?? 0,
        prayerRequests: prayers.count ?? 0,
        devotionalsFav: favList.filter((f) => f.type === "devotional").length,
        hymnsFav: favList.filter((f) => f.type === "hymn").length,
        booksFav: favList.filter((f) => f.type === "book").length,
        booksReading: (progress.data ?? []).length,
        totalFavorites: favList.length,
      };
    },
  });

  const { data: unlocked, refetch: refetchUnlocked } = useQuery({
    queryKey: ["achievements-unlocked", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from("user_achievements" as any).select("achievement_key, unlocked_at").eq("user_id", user!.id);
      return (data ?? []) as unknown as { achievement_key: string; unlocked_at: string }[];
    },
  });

  const unlockedKeys = useMemo(() => new Set((unlocked ?? []).map((u) => u.achievement_key)), [unlocked]);

  // Auto-unlock achievements that reached the goal (server-validated)
  useEffect(() => {
    if (!user || !stats) return;
    const candidateKeys = ACHIEVEMENTS
      .filter((a) => !unlockedKeys.has(a.key) && a.value(stats) >= a.goal)
      .map((a) => a.key);
    if (!candidateKeys.length) return;
    (supabase as any).rpc("try_unlock_achievements", { _keys: candidateKeys }).then(({ error }: any) => {
      if (!error) refetchUnlocked();
    });
  }, [user, stats, unlockedKeys, refetchUnlocked]);

  const totalUnlocked = unlockedKeys.size;
  const totalAvailable = ACHIEVEMENTS.length;

  return (
    <div className="container max-w-5xl mx-auto px-4 py-8">
      <PageHeader title="Metas e Conquistas" subtitle="Acompanhe seu progresso espiritual e desbloqueie troféus" />

      <section className="mb-8 p-6 rounded-2xl bg-gradient-hero text-primary-foreground shadow-glow">
        <div className="flex items-center gap-4">
          <Trophy size={48} className="text-gold" />
          <div className="flex-1">
            <div className="text-sm text-primary-foreground/80">Troféus desbloqueados</div>
            <div className="font-serif text-4xl font-bold">{totalUnlocked} / {totalAvailable}</div>
          </div>
        </div>
        <Progress value={(totalUnlocked / totalAvailable) * 100} className="mt-4 bg-primary-foreground/20" />
      </section>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {ACHIEVEMENTS.map((a) => {
          const value = stats ? a.value(stats) : 0;
          const isUnlocked = unlockedKeys.has(a.key);
          const pct = Math.min(100, Math.round((value / a.goal) * 100));
          return (
            <div
              key={a.key}
              className={`p-4 rounded-xl border transition-all ${
                isUnlocked
                  ? "border-gold bg-gradient-to-br from-gold-soft to-card shadow-elegant"
                  : "border-border bg-card opacity-90"
              }`}
            >
              <div className="flex items-start gap-3">
                <div className={`text-3xl ${isUnlocked ? "" : "grayscale opacity-60"}`}>{a.emoji}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-serif font-bold text-base">{a.title}</h3>
                    {isUnlocked ? (
                      <Check size={14} className="text-gold shrink-0" />
                    ) : (
                      <Lock size={12} className="text-muted-foreground shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">{a.description}</p>
                </div>
              </div>
              <div className="mt-3">
                <Progress value={pct} className="h-1.5" />
                <div className="text-[11px] text-muted-foreground mt-1 text-right">
                  {Math.min(value, a.goal)} / {a.goal}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
