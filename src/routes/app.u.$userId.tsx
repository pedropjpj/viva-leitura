import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Church, MessageCircle, UserCheck, UserPlus, Users, Flame } from "lucide-react";
import { toast } from "sonner";
import { spiritualLevel } from "@/lib/streak";
import { PostCard } from "@/components/community/feed-item";
import type { CommunityPost } from "@/lib/community";

export const Route = createFileRoute("/app/u/$userId")({ component: PublicProfile });

function PublicProfile() {
  const { userId } = Route.useParams();
  const { user } = useAuth();
  const qc = useQueryClient();
  const nav = useNavigate();
  const isMe = user?.id === userId;

  const { data: profile, isLoading } = useQuery({
    queryKey: ["public-profile", userId],
    queryFn: async () => (await supabase.from("profiles").select("id, display_name, avatar_url").eq("id", userId).maybeSingle()).data,
  });

  const { data: church } = useQuery({
    queryKey: ["public-church", userId],
    queryFn: async () => {
      const { data } = await supabase.from("user_church" as any).select("churches(id,name,address,city)").eq("user_id", userId).maybeSingle();
      return (data as any)?.churches ?? null;
    },
  });

  const { data: counts } = useQuery({
    queryKey: ["public-counts", userId],
    queryFn: async () => {
      const [{ count: followers }, { count: following }] = await Promise.all([
        supabase.from("follows" as any).select("*", { count: "exact", head: true }).eq("following_id", userId),
        supabase.from("follows" as any).select("*", { count: "exact", head: true }).eq("follower_id", userId),
      ]);
      return { followers: followers ?? 0, following: following ?? 0 };
    },
  });

  const { data: amIFollowing } = useQuery({
    queryKey: ["am-i-following", user?.id, userId],
    enabled: !!user && !isMe,
    queryFn: async () => {
      const { data } = await supabase.from("follows" as any).select("follower_id").eq("follower_id", user!.id).eq("following_id", userId).maybeSingle();
      return !!data;
    },
  });

  const { data: theirFollowing } = useQuery({
    queryKey: ["their-following", userId],
    queryFn: async () => {
      const { data: rels } = await supabase.from("follows" as any).select("following_id").eq("follower_id", userId).limit(50);
      const ids = ((rels as any) ?? []).map((r: any) => r.following_id);
      if (!ids.length) return [];
      const { data } = await supabase.from("profiles").select("id, display_name, avatar_url").in("id", ids);
      return data ?? [];
    },
  });

  const { data: streak } = useQuery({
    queryKey: ["public-streak", userId],
    queryFn: async () => {
      const { data } = await supabase.from("user_streaks" as any).select("current_streak, longest_streak").eq("user_id", userId).maybeSingle();
      return (data as any) ?? { current_streak: 0, longest_streak: 0 };
    },
  });

  const { data: posts } = useQuery({
    queryKey: ["public-posts", userId],
    queryFn: async (): Promise<CommunityPost[]> => {
      const { data } = await supabase
        .from("community_posts" as any)
        .select("id, user_id, type, text, image_url, audio_url, verse_ref, verse_text, book_id, is_active, created_at")
        .eq("user_id", userId).eq("is_active", true)
        .order("created_at", { ascending: false }).limit(10);
      const list = ((data as any) ?? []) as CommunityPost[];
      if (!list.length) return [];
      const ids = list.map((p) => p.id);
      const [{ data: reactions }, { data: comments }] = await Promise.all([
        supabase.from("post_reactions" as any).select("post_id, reaction, user_id").in("post_id", ids),
        supabase.from("post_comments" as any).select("post_id").in("post_id", ids),
      ]);
      const reactsByPost = new Map<string, any[]>();
      for (const r of (reactions as any[]) ?? []) {
        const arr = reactsByPost.get(r.post_id) ?? [];
        arr.push(r); reactsByPost.set(r.post_id, arr);
      }
      const commentCount = new Map<string, number>();
      for (const c of (comments as any[]) ?? []) commentCount.set(c.post_id, (commentCount.get(c.post_id) ?? 0) + 1);
      return list.map((p) => {
        const rs = reactsByPost.get(p.id) ?? [];
        const groups: Record<string, { count: number; mine: boolean }> = {};
        for (const r of rs) {
          const g = (groups[r.reaction] ??= { count: 0, mine: false });
          g.count += 1;
          if (r.user_id === user?.id) g.mine = true;
        }
        return {
          ...p,
          author: { display_name: profile?.display_name ?? null, avatar_url: profile?.avatar_url ?? null },
          reactions: Object.entries(groups).map(([reaction, v]) => ({ reaction, ...v })),
          comment_count: commentCount.get(p.id) ?? 0,
        };
      });
    },
    enabled: !!profile,
  });

  async function toggleFollow() {
    if (!user) return;
    if (amIFollowing) {
      await supabase.from("follows" as any).delete().eq("follower_id", user.id).eq("following_id", userId);
    } else {
      const { error } = await supabase.from("follows" as any).insert({ follower_id: user.id, following_id: userId });
      if (error) return toast.error(error.message);
      toast.success("Seguindo");
    }
    qc.invalidateQueries({ queryKey: ["am-i-following", user.id, userId] });
    qc.invalidateQueries({ queryKey: ["public-counts", userId] });
    qc.invalidateQueries({ queryKey: ["my-following", user.id] });
  }

  if (isLoading) return <div className="container max-w-2xl mx-auto px-5 pt-10 text-center text-muted-foreground">Carregando…</div>;
  if (!profile) return <div className="container max-w-2xl mx-auto px-5 pt-10 text-center">Perfil não encontrado.</div>;

  const name = profile.display_name || "Sem nome";

  return (
    <div className="container max-w-2xl mx-auto px-5 pt-4 pb-10">
      <div className="flex items-center gap-3 mb-4">
        <Link to="/app/comunidade" className="w-9 h-9 rounded-full border border-border flex items-center justify-center hover:bg-muted"><ArrowLeft size={16} /></Link>
        <h1 className="font-serif text-xl font-bold truncate">Perfil</h1>
      </div>

      {/* header */}
      <div className="rounded-3xl bg-card border border-border p-6 mb-4">
        <div className="flex items-center gap-4">
          <div className="w-20 h-20 rounded-full bg-muted overflow-hidden flex items-center justify-center font-bold text-2xl">
            {profile.avatar_url ? <img src={profile.avatar_url} alt={name} className="w-full h-full object-cover" /> : name[0]?.toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-serif font-bold text-2xl truncate">{name}</div>
            {(() => {
              const lvl = spiritualLevel(streak?.longest_streak ?? 0);
              return (
                <div className={`inline-flex items-center gap-1.5 mt-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold text-white bg-gradient-to-r ${lvl.color}`}>
                  <span>{lvl.emoji}</span><span>{lvl.label}</span>
                </div>
              );
            })()}
            {church && (
              <div className="text-xs text-muted-foreground flex items-center gap-1 mt-1 truncate">
                <Church size={12} /> {church.name}
              </div>
            )}
            <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs">
              <span><b>{counts?.followers ?? 0}</b> seguidores</span>
              <span><b>{counts?.following ?? 0}</b> seguindo</span>
              <span className="inline-flex items-center gap-1"><Flame size={12} className="text-orange-500" /><b>{streak?.current_streak ?? 0}</b> dias</span>
            </div>
          </div>
        </div>

        {!isMe && (
          <div className="flex gap-2 mt-4">
            <Button onClick={toggleFollow} className="flex-1 rounded-full" variant={amIFollowing ? "outline" : "default"}>
              {amIFollowing ? <><UserCheck size={16} className="mr-2" /> Seguindo</> : <><UserPlus size={16} className="mr-2" /> Seguir</>}
            </Button>
            <Button onClick={() => nav({ to: "/app/mensagens/$userId", params: { userId } })} variant="outline" className="flex-1 rounded-full">
              <MessageCircle size={16} className="mr-2" /> Mensagem
            </Button>
          </div>
        )}
      </div>

      {/* publicações */}
      <h2 className="font-serif font-bold text-lg mb-2 mt-6">Publicações</h2>
      {!posts?.length && <p className="text-sm text-muted-foreground mb-4">Sem publicações ainda.</p>}
      <div className="space-y-3 mb-6">
        {(posts ?? []).map((p) => (
          <PostCard key={p.id} post={p} />
        ))}
      </div>

      {/* quem ele segue */}
      <h2 className="font-serif font-bold text-lg mb-2 flex items-center gap-2"><Users size={18} /> Seguindo</h2>
      {!theirFollowing?.length && <p className="text-sm text-muted-foreground">Ainda não segue ninguém.</p>}
      <div className="space-y-2">
        {(theirFollowing ?? []).map((p: any) => (
          <Link key={p.id} to="/app/u/$userId" params={{ userId: p.id }} className="flex items-center gap-3 p-3 rounded-2xl border border-border bg-card hover:bg-muted/30">
            <div className="w-10 h-10 rounded-full bg-muted overflow-hidden flex items-center justify-center font-bold text-sm">
              {p.avatar_url ? <img src={p.avatar_url} alt="" className="w-full h-full object-cover" /> : (p.display_name || "?")[0]?.toUpperCase()}
            </div>
            <div className="flex-1 text-sm font-medium truncate">{p.display_name || "Sem nome"}</div>
            <FollowMiniBtn targetId={p.id} />
          </Link>
        ))}
      </div>
    </div>
  );
}

function FollowMiniBtn({ targetId }: { targetId: string }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data: isFollowing } = useQuery({
    queryKey: ["am-i-following", user?.id, targetId],
    enabled: !!user && user.id !== targetId,
    queryFn: async () => {
      const { data } = await supabase.from("follows" as any).select("follower_id").eq("follower_id", user!.id).eq("following_id", targetId).maybeSingle();
      return !!data;
    },
  });
  if (!user || user.id === targetId) return null;
  return (
    <button
      onClick={async (e) => {
        e.preventDefault(); e.stopPropagation();
        if (isFollowing) await supabase.from("follows" as any).delete().eq("follower_id", user.id).eq("following_id", targetId);
        else {
          const { error } = await supabase.from("follows" as any).insert({ follower_id: user.id, following_id: targetId });
          if (error) return toast.error(error.message);
        }
        qc.invalidateQueries({ queryKey: ["am-i-following", user.id, targetId] });
        qc.invalidateQueries({ queryKey: ["my-following", user.id] });
      }}
      className={`text-xs px-3 py-1.5 rounded-full border ${isFollowing ? "border-border" : "border-foreground bg-foreground text-background"}`}
    >
      {isFollowing ? "Seguindo" : "Seguir"}
    </button>
  );
}
