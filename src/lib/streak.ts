import { useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";

export type StreakKind = "bible" | "devotional" | "prayer" | "open" | "post" | "challenge";

export type Streak = {
  current_streak: number;
  longest_streak: number;
  last_activity_date: string | null;
};

export function useStreak() {
  const { user } = useAuth();
  return useQuery<Streak | null>({
    queryKey: ["user-streak", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase
        .from("user_streaks" as any)
        .select("current_streak, longest_streak, last_activity_date")
        .eq("user_id", user!.id)
        .maybeSingle();
      return (data as any) ?? null;
    },
  });
}

/**
 * Registra atividade do usuário (chama RPC register_activity).
 * Throttle local de 60s por kind para evitar floods em SPAs.
 */
const lastFired: Record<string, number> = {};
export async function registerActivity(kind: StreakKind) {
  const key = `streak:${kind}`;
  const now = Date.now();
  if (lastFired[key] && now - lastFired[key] < 60_000) return;
  lastFired[key] = now;
  try {
    await supabase.rpc("register_activity" as any, { _kind: kind });
  } catch (err) {
    console.warn("register_activity failed", err);
  }
}

/** Hook que dispara registro de atividade ao montar uma rota relevante. */
export function useTrackActivity(kind: StreakKind) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const fired = useRef(false);
  useEffect(() => {
    if (!user || fired.current) return;
    fired.current = true;
    registerActivity(kind).then(() => {
      qc.invalidateQueries({ queryKey: ["user-streak", user.id] });
    });
  }, [user, kind, qc]);
}

/** Nível espiritual derivado da maior sequência. */
export function spiritualLevel(longest: number): { label: string; emoji: string; color: string } {
  if (longest >= 100) return { label: "Embaixador", emoji: "👑", color: "from-amber-400 to-rose-500" };
  if (longest >= 30) return { label: "Discípulo", emoji: "🕊️", color: "from-purple-400 to-indigo-500" };
  if (longest >= 7) return { label: "Caminhante", emoji: "🌱", color: "from-emerald-400 to-teal-500" };
  return { label: "Iniciante", emoji: "✨", color: "from-sky-400 to-blue-500" };
}
