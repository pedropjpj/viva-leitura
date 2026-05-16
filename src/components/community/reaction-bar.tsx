import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { REACTIONS, type ReactionKey } from "@/lib/community";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type ReactionAgg = { reaction: string; count: number; mine: boolean };

export function ReactionBar({
  postId,
  initial,
  onChange,
}: {
  postId: string;
  initial: ReactionAgg[];
  onChange?: (next: ReactionAgg[]) => void;
}) {
  const { user } = useAuth();
  const [aggs, setAggs] = useState<ReactionAgg[]>(initial);
  const [pulsing, setPulsing] = useState<string | null>(null);

  function getCount(key: string) {
    return aggs.find((a) => a.reaction === key)?.count ?? 0;
  }
  function isMine(key: string) {
    return aggs.find((a) => a.reaction === key)?.mine ?? false;
  }

  async function toggle(key: ReactionKey) {
    if (!user) return toast.error("Entre para reagir");
    setPulsing(key);
    setTimeout(() => setPulsing(null), 400);

    const mine = isMine(key);
    // optimistic
    const next = aggs.filter((a) => a.reaction !== key);
    const cur = aggs.find((a) => a.reaction === key);
    next.push({
      reaction: key,
      count: Math.max(0, (cur?.count ?? 0) + (mine ? -1 : 1)),
      mine: !mine,
    });
    setAggs(next);
    onChange?.(next);

    if (mine) {
      await supabase
        .from("post_reactions" as any)
        .delete()
        .eq("post_id", postId)
        .eq("user_id", user.id)
        .eq("reaction", key);
    } else {
      const { error } = await supabase
        .from("post_reactions" as any)
        .insert({ post_id: postId, user_id: user.id, reaction: key });
      if (error && !error.message.includes("duplicate")) {
        toast.error("Não foi possível reagir");
      }
    }
  }

  const total = aggs.reduce((s, a) => s + a.count, 0);

  return (
    <div className="flex items-center gap-1 flex-wrap">
      {REACTIONS.map((r) => {
        const count = getCount(r.key);
        const mine = isMine(r.key);
        const active = mine;
        return (
          <button
            key={r.key}
            onClick={() => toggle(r.key)}
            className={cn(
              "inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-sm border transition-all",
              "hover:scale-110 active:scale-95",
              active
                ? "bg-primary/10 border-primary/30 text-foreground"
                : "bg-card border-border text-muted-foreground hover:bg-muted",
              pulsing === r.key && "animate-bounce-once",
            )}
            title={r.label}
          >
            <span className="text-base leading-none">{r.emoji}</span>
            {count > 0 && <span className="text-xs font-bold tabular-nums">{count}</span>}
          </button>
        );
      })}
      {total > 0 && (
        <span className="text-xs text-muted-foreground ml-auto">
          {total} reaç{total === 1 ? "ão" : "ões"}
        </span>
      )}
    </div>
  );
}
