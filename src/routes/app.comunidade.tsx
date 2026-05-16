import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Sparkles, Users, Search, UserPlus, UserCheck, MessageCircle, Church } from "lucide-react";
import { toast } from "sonner";
import { useTrackActivity } from "@/lib/streak";
import { StreakBadge } from "@/components/community/streak-badge";
import { Composer } from "@/components/community/composer";
import { PostCard, SpecialCard } from "@/components/community/feed-item";
import { interleaveFeed, type CommunityPost, type FeedSpecialCard } from "@/lib/community";

export const Route = createFileRoute("/app/comunidade")({ component: Community });

const PAGE_SIZE = 8;

function Community() {
  useTrackActivity("open");
  const { user } = useAuth();
  const qc = useQueryClient();
  const [tab, setTab] = useState<"feed" | "pessoas">("feed");
  const [composerOpen, setComposerOpen] = useState(false);

  // FEED — infinite query
  const feed = useInfiniteQuery({
    queryKey: ["community-feed"],
    enabled: !!user,
    initialPageParam: null as string | null,
    queryFn: async ({ pageParam }) => {
      let q = supabase
        .from("community_posts" as any)
        .select("id, user_id, type, text, image_url, audio_url, verse_ref, verse_text, book_id, is_active, created_at")
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(PAGE_SIZE);
      if (pageParam) q = q.lt("created_at", pageParam);
      const { data, error } = await q;
      if (error) throw error;
      const posts = (data ?? []) as any as CommunityPost[];
      if (!posts.length) return { posts: [] as CommunityPost[], nextCursor: null as string | null };

      const ids = posts.map((p) => p.id);
      const userIds = Array.from(new Set(posts.map((p) => p.user_id)));
      const bookIds = Array.from(new Set(posts.map((p) => p.book_id).filter(Boolean) as string[]));
      const [{ data: authors }, { data: reactions }, { data: comments }, booksRes] = await Promise.all([
        supabase.from("profiles").select("id, display_name, avatar_url").in("id", userIds),
        supabase.from("post_reactions" as any).select("post_id, reaction, user_id").in("post_id", ids),
        supabase.from("post_comments" as any).select("post_id").in("post_id", ids),
        bookIds.length
          ? supabase.from("books").select("id, title, author, cover_url").in("id", bookIds)
          : Promise.resolve({ data: [] as any[] }),
      ]);
      const authorMap = new Map((authors ?? []).map((a: any) => [a.id, a]));
      const bookMap = new Map(((booksRes as any).data ?? []).map((b: any) => [b.id, b]));
      const reactsByPost = new Map<string, any[]>();
      for (const r of (reactions as any[]) ?? []) {
        const arr = reactsByPost.get(r.post_id) ?? [];
        arr.push(r);
        reactsByPost.set(r.post_id, arr);
      }
      const commentCount = new Map<string, number>();
      for (const c of (comments as any[]) ?? []) {
        commentCount.set(c.post_id, (commentCount.get(c.post_id) ?? 0) + 1);
      }
      const enriched = posts.map((p) => {
        const rs = reactsByPost.get(p.id) ?? [];
        const groups: Record<string, { count: number; mine: boolean }> = {};
        for (const r of rs) {
          const g = (groups[r.reaction] ??= { count: 0, mine: false });
          g.count += 1;
          if (r.user_id === user?.id) g.mine = true;
        }
        return {
          ...p,
          author: authorMap.get(p.user_id) as any,
          book: p.book_id ? (bookMap.get(p.book_id) as any) ?? null : null,
          reactions: Object.entries(groups).map(([reaction, v]) => ({ reaction, ...v })),
          comment_count: commentCount.get(p.id) ?? 0,
        };
      });
      return { posts: enriched, nextCursor: posts.length === PAGE_SIZE ? posts[posts.length - 1].created_at : null };
    },
    getNextPageParam: (last) => last.nextCursor,
  });

  // CARDS especiais para intercalar
  const { data: cards } = useQuery({
    queryKey: ["feed-special-cards", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<FeedSpecialCard[]> => {
      const [{ data: books }, { data: challenges }] = await Promise.all([
        supabase.from("books").select("id, title, author, cover_url, synopsis").eq("is_active", true).order("created_at", { ascending: false }).limit(3),
        supabase.from("spiritual_challenges" as any).select("id, slug, title, description, emoji, gradient, duration_days").eq("is_active", true).order("display_order").limit(3),
      ]);
      const out: FeedSpecialCard[] = [];
      out.push({ kind: "verse-day", id: "vd" });
      for (const b of (books ?? []) as any[]) {
        out.push({ kind: "ebook-rec", id: `eb-${b.id}`, book: b });
      }
      for (const c of (challenges ?? []) as any[]) {
        out.push({ kind: "challenge", id: `ch-${c.id}`, challenge: c });
      }
      out.push({ kind: "streak-cta", id: "sc" });
      return out;
    },
  });

  // Realtime — recarrega ao surgir post novo
  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel("community-feed")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "community_posts" }, () => {
        qc.invalidateQueries({ queryKey: ["community-feed"] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "post_reactions" }, () => {
        qc.invalidateQueries({ queryKey: ["community-feed"] });
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user, qc]);

  const allPosts = useMemo(() => (feed.data?.pages ?? []).flatMap((p) => p.posts), [feed.data]);
  const items = useMemo(() => interleaveFeed(allPosts, cards ?? []), [allPosts, cards]);

  // Sentinel scroll para infinite
  useEffect(() => {
    if (tab !== "feed") return;
    const el = document.getElementById("feed-sentinel");
    if (!el) return;
    const obs = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && feed.hasNextPage && !feed.isFetchingNextPage) {
        feed.fetchNextPage();
      }
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, [tab, feed]);

  return (
    <div className="container max-w-2xl mx-auto px-4 pt-4 pb-24">
      {/* Streak no topo */}
      <div className="mb-4">
        <StreakBadge />
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-4">
        <button
          onClick={() => setTab("feed")}
          className={`flex-1 px-4 py-2.5 rounded-full text-sm font-semibold border transition-colors ${
            tab === "feed" ? "bg-foreground text-background border-foreground" : "border-border hover:bg-muted"
          }`}
        >
          ✨ Feed
        </button>
        <button
          onClick={() => setTab("pessoas")}
          className={`flex-1 px-4 py-2.5 rounded-full text-sm font-semibold border transition-colors ${
            tab === "pessoas" ? "bg-foreground text-background border-foreground" : "border-border hover:bg-muted"
          }`}
        >
          <Users size={14} className="inline mr-1.5 -mt-0.5" />
          Pessoas
        </button>
      </div>

      {tab === "feed" && (
        <>
          {/* Trigger composer card */}
          <button
            onClick={() => setComposerOpen(true)}
            className="w-full mb-4 p-4 rounded-3xl border border-dashed border-border bg-card hover:bg-muted/30 transition-colors text-left flex items-center gap-3 group"
          >
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-400 to-rose-500 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Sparkles size={18} className="text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-semibold text-sm">Compartilhar momento com Deus</div>
              <div className="text-xs text-muted-foreground">Texto, foto, áudio ou versículo</div>
            </div>
          </button>

          {/* Lista do feed */}
          {feed.isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="rounded-3xl border border-border bg-card p-4 animate-pulse">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-full bg-muted" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3 bg-muted rounded w-1/3" />
                      <div className="h-2 bg-muted rounded w-1/4" />
                    </div>
                  </div>
                  <div className="h-3 bg-muted rounded w-full mb-2" />
                  <div className="h-3 bg-muted rounded w-4/5" />
                </div>
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="text-center py-16">
              <Sparkles size={40} className="mx-auto text-muted-foreground/40 mb-3" />
              <div className="font-serif text-lg font-bold">Seja o primeiro a publicar</div>
              <div className="text-sm text-muted-foreground mt-1">
                Compartilhe um momento, testemunho ou versículo que tocou seu coração.
              </div>
              <Button onClick={() => setComposerOpen(true)} className="rounded-full mt-4">
                <Sparkles size={16} className="mr-2" /> Publicar agora
              </Button>
            </div>
          ) : (
            <div className="space-y-5 sm:space-y-6">
              {items.map((it, i) =>
                it.type === "post" ? (
                  <PostCard key={`p-${it.data.id}`} post={it.data} onDeleted={() => feed.refetch()} />
                ) : (
                  <SpecialCard key={`c-${it.data.id}-${i}`} card={it.data} />
                ),
              )}
              <div id="feed-sentinel" className="h-10 flex items-center justify-center text-xs text-muted-foreground">
                {feed.isFetchingNextPage ? "Carregando…" : feed.hasNextPage ? "Role para ver mais" : "Você chegou ao fim ✨"}
              </div>
            </div>
          )}

          {/* FAB */}
          <button
            onClick={() => setComposerOpen(true)}
            className="fixed bottom-24 right-5 z-30 w-14 h-14 rounded-full bg-gradient-to-br from-amber-400 to-rose-500 text-white shadow-2xl flex items-center justify-center hover:scale-110 active:scale-95 transition-transform"
            aria-label="Compartilhar momento"
          >
            <Sparkles size={22} />
          </button>
        </>
      )}

      {tab === "pessoas" && <PeoplePanel />}

      <Composer open={composerOpen} onOpenChange={setComposerOpen} onPosted={() => feed.refetch()} />
    </div>
  );
}

function PeoplePanel() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");

  const { data: people } = useQuery({
    queryKey: ["app-users", search],
    enabled: !!user,
    queryFn: async () => {
      let q = supabase.from("profiles").select("id, display_name, avatar_url").neq("id", user!.id).limit(40);
      if (search.trim()) q = q.ilike("display_name", `%${search.trim()}%`);
      const { data } = await q;
      return data ?? [];
    },
  });

  const { data: following } = useQuery({
    queryKey: ["my-following", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from("follows" as any).select("following_id").eq("follower_id", user!.id);
      return ((data as any) ?? []).map((r: any) => r.following_id as string);
    },
  });
  const followingIds = new Set(following ?? []);

  async function follow(id: string) {
    const { error } = await supabase.from("follows" as any).insert({ follower_id: user!.id, following_id: id });
    if (error) return toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["my-following", user!.id] });
  }
  async function unfollow(id: string) {
    await supabase.from("follows" as any).delete().eq("follower_id", user!.id).eq("following_id", id);
    qc.invalidateQueries({ queryKey: ["my-following", user!.id] });
  }

  return (
    <div>
      <Link to="/app/igreja" className="block rounded-2xl border border-border bg-card p-4 mb-4 hover:bg-muted/30">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-full bg-gold-soft text-gold flex items-center justify-center"><Church size={20} /></div>
          <div className="flex-1 min-w-0">
            <div className="font-semibold">Encontrar minha igreja no mapa</div>
            <div className="text-xs text-muted-foreground">Mostre onde você congrega</div>
          </div>
        </div>
      </Link>

      <div className="relative mb-3">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar pessoas no app"
          className="w-full pl-9 pr-3 py-2.5 rounded-full border border-border bg-card text-sm"
        />
      </div>

      {!people?.length ? (
        <div className="text-center text-sm text-muted-foreground py-10 flex flex-col items-center gap-2">
          <Users size={28} className="opacity-40" /> Ninguém por aqui ainda.
        </div>
      ) : (
        <div className="space-y-2">
          {people.map((p) => {
            const fol = followingIds.has(p.id);
            const name = p.display_name || "Sem nome";
            return (
              <div key={p.id} className="flex items-center gap-3 p-3 rounded-2xl border border-border bg-card">
                <Link to="/app/u/$userId" params={{ userId: p.id }} className="flex items-center gap-3 flex-1 min-w-0 hover:opacity-80">
                  <div className="w-11 h-11 rounded-full bg-muted overflow-hidden flex items-center justify-center font-bold text-sm">
                    {p.avatar_url ? <img src={p.avatar_url} alt="" className="w-full h-full object-cover" /> : name[0]?.toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-medium text-sm truncate">{name}</div>
                  </div>
                </Link>
                <Link to="/app/mensagens/$userId" params={{ userId: p.id }} className="w-9 h-9 rounded-full border border-border flex items-center justify-center hover:bg-muted">
                  <MessageCircle size={15} />
                </Link>
                {fol ? (
                  <Button size="sm" variant="outline" className="rounded-full" onClick={() => unfollow(p.id)}>
                    <UserCheck size={14} className="mr-1" /> Seguindo
                  </Button>
                ) : (
                  <Button size="sm" className="rounded-full" onClick={() => follow(p.id)}>
                    <UserPlus size={14} className="mr-1" /> Seguir
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
