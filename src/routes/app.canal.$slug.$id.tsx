import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, Bookmark, BookmarkCheck, Share2, Send, Trash2 } from "lucide-react";
import { youtubeThumb } from "@/lib/youtube";
import { VideoPlayer } from "@/components/video/video-player";
import { VideoCard, VideoCarousel } from "@/components/video/video-card";
import { WatchOnTvButton } from "@/components/video/watch-on-tv-button";
import { Tv } from "lucide-react";
import type { VideoChannel, Video } from "@/lib/video-channels";
import { toast } from "sonner";

export const Route = createFileRoute("/app/canal/$slug/$id")({
  component: VideoDetail,
});

function VideoDetail() {
  const { slug, id } = Route.useParams();
  const { user } = useAuth();

  // Continuar assistindo: registra o id em localStorage (mais recente primeiro)
  useEffect(() => {
    if (typeof window === "undefined" || !id) return;
    try {
      const key = "vl:continue-watching";
      const cur: string[] = JSON.parse(localStorage.getItem(key) ?? "[]");
      const next = [id, ...cur.filter((x) => x !== id)].slice(0, 20);
      localStorage.setItem(key, JSON.stringify(next));
    } catch {}
  }, [id]);

  const { data: channel } = useQuery({
    queryKey: ["channel", slug],
    queryFn: async () => {
      const { data } = await supabase
        .from("video_channels" as any)
        .select("*")
        .eq("slug", slug)
        .maybeSingle();
      return data as unknown as VideoChannel | null;
    },
  });

  const { data: video, isLoading } = useQuery({
    queryKey: ["video", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("sermons" as any)
        .select("*")
        .eq("id", id)
        .eq("status", "published")
        .maybeSingle();
      if (error) throw error;
      return data as unknown as Video | null;
    },
  });

  const { data: related } = useQuery({
    queryKey: ["video-related", channel?.id, id],
    enabled: !!channel,
    queryFn: async () => {
      const { data } = await supabase
        .from("sermons" as any)
        .select("id,title,preacher,category,cover_url,youtube_id,youtube_kind,duration_minutes,is_featured")
        .eq("channel_id", channel!.id)
        .eq("status", "published")
        .neq("id", id)
        .limit(10);
      return (data ?? []) as unknown as Video[];
    },
  });

  const { data: saved, refetch: refetchSaved } = useQuery({
    queryKey: ["video-saved", id, user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase
        .from("sermon_saves" as any)
        .select("id")
        .eq("user_id", user!.id)
        .eq("sermon_id", id)
        .maybeSingle();
      return !!data;
    },
  });

  const { data: comments, refetch: refetchComments } = useQuery({
    queryKey: ["video-comments", id],
    queryFn: async () => {
      const { data } = await supabase
        .from("sermon_comments" as any)
        .select("id,content,created_at,user_id")
        .eq("sermon_id", id)
        .order("created_at", { ascending: false });
      const userIds = [...new Set((data ?? []).map((c: any) => c.user_id))];
      let profiles: any[] = [];
      if (userIds.length) {
        const { data: p } = await supabase
          .from("profiles")
          .select("id,display_name,avatar_url")
          .in("id", userIds);
        profiles = p ?? [];
      }
      return (data ?? []).map((c: any) => ({
        ...c,
        author: profiles.find((p) => p.id === c.user_id) ?? null,
      }));
    },
  });

  const [text, setText] = useState("");

  async function toggleSave() {
    if (!user) return toast.error("Faça login");
    if (saved) {
      await supabase.from("sermon_saves" as any).delete().eq("user_id", user.id).eq("sermon_id", id);
      toast.success("Removido dos salvos");
    } else {
      await supabase.from("sermon_saves" as any).insert({ user_id: user.id, sermon_id: id });
      toast.success("Salvo");
    }
    refetchSaved();
  }

  async function shareToFeed() {
    if (!user || !video || !channel) return toast.error("Faça login");
    const cover = video.cover_url || youtubeThumb(video.youtube_id, "hq");
    const label = `🎥 ${channel.name}`;
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const publicUrl = `${origin}/v/${video.id}`;
    const internal = `${origin}/app/canal/${slug}/${video.id}`;
    const body = `${label}\n\n${video.title}\n${video.preacher}${video.category ? ` · ${video.category}` : ""}\n\n🔗 ${publicUrl}\n${internal}\n${video.youtube_url}`;
    const { error } = await supabase.from("community_posts").insert({
      user_id: user.id,
      type: "moment",
      text: body,
      image_url: cover,
    });
    if (error) toast.error(error.message);
    else toast.success("Compartilhado no feed");
  }

  async function shareExternal() {
    if (!video) return;
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const url = `${origin}/v/${video.id}`;
    const data = { title: video.title, text: `${video.title} · ${video.preacher}`, url };
    if (typeof navigator !== "undefined" && (navigator as any).share) {
      (navigator as any).share(data).catch(() => {});
    } else {
      navigator.clipboard?.writeText(url);
      toast.success("Link copiado");
    }
  }

  async function postComment() {
    if (!user) return toast.error("Faça login");
    if (!text.trim()) return;
    const { error } = await supabase
      .from("sermon_comments" as any)
      .insert({ user_id: user.id, sermon_id: id, content: text.trim() });
    if (error) return toast.error(error.message);
    setText("");
    refetchComments();
  }

  async function deleteComment(cid: string) {
    if (!confirm("Apagar comentário?")) return;
    await supabase.from("sermon_comments" as any).delete().eq("id", cid);
    refetchComments();
  }

  if (isLoading) {
    return <div className="container max-w-4xl mx-auto px-4 py-8 text-white/70">Carregando...</div>;
  }
  if (!video) {
    return (
      <div className="container max-w-4xl mx-auto px-4 py-8 text-center">
        <p className="text-white/70 mb-4">Vídeo não encontrado.</p>
        <Link to="/app/canal/$slug" params={{ slug }} className="text-gold underline">
          Voltar ao canal
        </Link>
      </div>
    );
  }

  const accent = channel?.accent_color || undefined;

  return (
    <div className="cinematic-surface min-h-screen">
      <div className="container max-w-4xl mx-auto px-4 py-6">
        <Link
          to="/app/canal/$slug"
          params={{ slug }}
          className="inline-flex items-center gap-2 text-white/70 hover:text-gold mb-4 text-sm"
        >
          <ArrowLeft size={16} /> {channel?.name ?? "Voltar"}
        </Link>

        <VideoPlayer video={video} />

        {video.youtube_id && (
          <div className="mb-5 flex items-start gap-2 rounded-2xl border border-amber-300/15 bg-amber-300/5 px-4 py-3 text-xs text-amber-100/90">
            <Tv size={14} className="mt-0.5 flex-none text-gold" />
            <p className="leading-relaxed">
              Para assistir na TV, abra este vídeo no YouTube e use o botão{" "}
              <span className="font-semibold text-white">Transmitir</span>. Curtidas, comentários e
              compartilhamentos continuam aqui no app.
            </p>
          </div>
        )}

        <div className="text-white mb-5">
          {video.category && (
            <div
              className="text-[10px] font-bold tracking-[0.25em] uppercase mb-1"
              style={{ color: accent || "#D4AF37" }}
            >
              {video.category}
            </div>
          )}
          <h1 className="font-serif text-2xl sm:text-3xl font-bold leading-tight">{video.title}</h1>
          <div className="text-sm text-white/70 mt-1">
            {video.preacher}
            {video.theme ? ` · ${video.theme}` : ""}
            {video.preached_at
              ? ` · ${new Date(video.preached_at).toLocaleDateString("pt-BR")}`
              : ""}
            {video.duration_minutes ? ` · ${video.duration_minutes} min` : ""}
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-6">
          <Button
            onClick={toggleSave}
            variant="outline"
            className="glass-card text-white border-white/10 hover:text-gold"
          >
            {saved ? <BookmarkCheck size={16} className="mr-1 text-gold" /> : <Bookmark size={16} className="mr-1" />}
            {saved ? "Salvo" : "Salvar"}
          </Button>
          <Button
            onClick={shareToFeed}
            className="text-gold-foreground shadow-gold"
            style={{ backgroundColor: accent || "hsl(var(--gold))" }}
          >
            <Share2 size={16} className="mr-1" /> Compartilhar no feed
          </Button>
          <Button
            onClick={shareExternal}
            variant="outline"
            className="glass-card text-white border-white/10 hover:text-gold"
          >
            <Share2 size={16} className="mr-1" /> Compartilhar link
          </Button>
          {video.youtube_id && (
            <WatchOnTvButton youtubeId={video.youtube_id} title={video.title} />
          )}
        </div>

        {video.description && (
          <div className="glass-card rounded-2xl p-5 mb-8 text-white/85 whitespace-pre-wrap leading-relaxed">
            {video.description}
          </div>
        )}

        <section className="mb-10">
          <h2 className="font-serif text-white text-lg font-semibold mb-3">Comentários</h2>
          {user && (
            <div className="glass-card rounded-2xl p-3 mb-4 flex gap-2 items-end">
              <Textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Compartilhe sua reflexão..."
                rows={2}
                className="bg-transparent border-white/10 text-white placeholder:text-white/40"
                maxLength={500}
              />
              <Button onClick={postComment} className="bg-gradient-gold text-gold-foreground">
                <Send size={14} />
              </Button>
            </div>
          )}
          <div className="space-y-2">
            {!comments?.length ? (
              <p className="text-sm text-white/50">Seja o primeiro a comentar.</p>
            ) : (
              comments.map((c: any) => (
                <div key={c.id} className="glass-card rounded-xl p-3 text-white">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      {c.author?.avatar_url ? (
                        <img src={c.author.avatar_url} alt="" className="w-7 h-7 rounded-full object-cover" />
                      ) : (
                        <div className="w-7 h-7 rounded-full bg-gradient-gold text-gold-foreground flex items-center justify-center text-xs font-bold">
                          {(c.author?.display_name ?? "U").charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">
                          {c.author?.display_name ?? "Usuário"}
                        </div>
                        <div className="text-[10px] text-white/50">
                          {new Date(c.created_at).toLocaleString("pt-BR")}
                        </div>
                      </div>
                    </div>
                    {user?.id === c.user_id && (
                      <button
                        onClick={() => deleteComment(c.id)}
                        className="text-white/40 hover:text-destructive"
                        aria-label="Apagar"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                  <p className="text-sm mt-2 whitespace-pre-wrap">{c.content}</p>
                </div>
              ))
            )}
          </div>
        </section>

        {related && related.length > 0 && (
          <VideoCarousel title="Vídeos relacionados">
            {related.map((v) => (
              <VideoCard key={v.id} video={v} channelSlug={slug} accentColor={accent} />
            ))}
          </VideoCarousel>
        )}
      </div>
    </div>
  );
}
