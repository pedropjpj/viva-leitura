import { useStreak, spiritualLevel } from "@/lib/streak";
import { Flame } from "lucide-react";

export function StreakBadge({ compact = false }: { compact?: boolean }) {
  const { data: streak } = useStreak();
  const current = streak?.current_streak ?? 0;
  const longest = streak?.longest_streak ?? 0;
  const level = spiritualLevel(longest);

  if (compact) {
    return (
      <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r from-orange-500/15 to-rose-500/15 border border-orange-500/20">
        <Flame size={14} className="text-orange-500" />
        <span className="text-sm font-bold tabular-nums">{current}</span>
        <span className="text-xs text-muted-foreground">dias</span>
      </div>
    );
  }

  return (
    <div className="rounded-3xl border border-border bg-card p-4 flex items-center gap-4 overflow-hidden relative">
      <div className={`shrink-0 w-16 h-16 rounded-2xl bg-gradient-to-br ${level.color} flex items-center justify-center shadow-lg`}>
        <Flame size={28} className="text-white drop-shadow" strokeWidth={2.5} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-2">
          <span className="font-serif text-3xl font-bold tabular-nums leading-none">{current}</span>
          <span className="text-sm text-muted-foreground">{current === 1 ? "dia" : "dias"} seguidos</span>
        </div>
        <div className="text-xs text-muted-foreground mt-1.5 flex items-center gap-1.5">
          <span>{level.emoji}</span>
          <span className="font-medium">{level.label}</span>
          {longest > current && <span>· recorde {longest}</span>}
        </div>
      </div>
    </div>
  );
}
