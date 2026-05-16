import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { VideoCard, VideoCarousel } from "@/components/video/video-card";
import { youtubeThumb } from "@/lib/youtube";
import type { VideoChannel, Video } from "@/lib/video-channels";
import { Play, Search, Star, Clock, Sparkles, Bookmark, Tv, ArrowRight } from "lucide-react";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/app/streaming")({
  head: () => ({
    meta: [
      { title: "Streaming — Central de vídeos cristãos" },
      {
        name: "description",
        content:
          "Pregações, filmes, desenhos, louvores e estudos bíblicos em um só lugar. Visual premium, organizado por canais.",
      },
    ],
  }),
  component: StreamingHub,
});

type ChannelWithVideos = VideoChannel & { videos: Video[] };

function StreamingHub() {
  const { user } = useAuth();
  const [search, setSearch] = useState("");

  const { data: channels } = useQuery({
    queryKey: ["streaming-channels"],
    queryFn: async () => {
      const { data } = await supabase
        .from("video_channels" as any)
        .select("*")
        .eq("is_active", true)
        .order("display_order", { ascending: true })
        .order("name", { ascending: true });
      return (data ?? []) as unknown as VideoChannel[];
    },
  });

  const { data: videos } = useQuery({
    queryKey: ["streaming-videos"],
    queryFn: async () => {
      const { data } = await supabase
        .from("sermons" as any)
        .select(
          "id,channel_id,title,preacher,category,cover_url,youtube_id,youtube_kind,duration_minutes,is_featured,created_at",
        )
        .eq("status", "published")
        .order("display_order", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(500);
      return (data ?? []) as unknown as (Video & { created_at: string })[];
    },
  });

  const { data: favIds } = useQuery({
    queryKey: ["streaming-saves", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase
        .from("sermon_saves" as any)
        .select("sermon_id,created_at")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false });
      return (data ?? []) as unknown as { sermon_id: string; created_at: string }[];
    },
  });

  const channelBySlug = useMemo(() => {
    const m = new Map<string, VideoChannel>();
    (channels ?? []).forEach((c) => m.set(c.id, c));
    return m;
  }, [channels]);

  const all = videos ?? [];
  const term = search.trim().toLowerCase();
  const filtered = term
    ? all.filter(
        (v) =>
          v.title.toLowerCase().includes(term) ||
          v.preacher?.toLowerCase().includes(term) ||
          v.category?.toLowerCase().includes(term),
      )
    : all;

  const featured = all.filter((v) => v.is_featured).slice(0, 12);
  const recent = all.slice(0, 14);
  const heroVideo = featured[0] || recent[0];
  const heroChannel = heroVideo ? channelBySlug.get(heroVideo.channel_id || "") : null;
  const heroThumb = heroVideo
    ? heroVideo.cover_url || youtubeThumb(heroVideo.youtube_id, "max")
    : null;

  const favSet = new Set((favIds ?? []).map((f) => f.sermon_id));
  const favoriteVideos = (favIds ?? [])
    .map((f) => all.find((v) => v.id === f.sermon_id))
    .filter(Boolean) as Video[];

  // Continuar assistindo via localStorage
  const continueIds: string[] =
    typeof window !== "undefined"
      ? JSON.parse(localStorage.getItem("vl:continue-watching") ?? "[]")
      : [];
  const continueVideos = continueIds
    .map((id) => all.find((v) => v.id === id))
    .filter(Boolean)
    .slice(0, 10) as Video[];

  // Categorias agregadas
  const byCategory = new Map<string, Video[]>();
  all.forEach((v) => {
    if (!v.category) return;
    const arr = byCategory.get(v.category) ?? [];
    arr.push(v);
    byCategory.set(v.category, arr);
  });

  function channelSlugOf(v: Video): string {
    const ch = channelBySlug.get(v.channel_id || "");
    return ch?.slug ?? "pregacoes";
  }

  return (
    <div className="cinematic-surface min-h-screen">
      {/* HERO */}
      {heroThumb && heroVideo && (
        <section className="relative -mt-px overflow-hidden">
          <div className="relative h-[300px] sm:h-[440px]">
            <img
              src={heroThumb}
              alt={heroVideo.title}
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[oklch(0.08_0.02_260)] via-black/60 to-black/30" />
            <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/20 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-6 sm:p-10 container max-w-6xl mx-auto text-white">
              <div className="inline-flex items-center gap-2 text-[10px] font-bold tracking-[0.3em] uppercase mb-2 text-gold">
                <Tv size={12} /> Streaming Cristão
              </div>
              <h1 className="font-serif text-3xl sm:text-5xl font-bold leading-tight max-w-2xl drop-shadow-lg">
                {heroVideo.title}
              </h1>
              {heroChannel && (
                <p className="mt-1 text-sm text-white/80">
                  {heroChannel.name}
                  {heroVideo.preacher ? ` · ${heroVideo.preacher}` : ""}
                </p>
              )}
              <div className="mt-5 flex items-center gap-3">
                <Link
                  to="/app/canal/$slug/$id"
                  params={{ slug: channelSlugOf(heroVideo), id: heroVideo.id }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold shadow-gold hover:scale-105 active:scale-95 transition-transform bg-gradient-gold text-gold-foreground"
                >
                  <Play size={16} fill="currentColor" /> Assistir agora
                </Link>
                {heroVideo.duration_minutes && (
                  <span className="inline-flex items-center gap-1 text-xs text-white/80">
                    <Clock size={12} /> {heroVideo.duration_minutes} min
                  </span>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      <div className="container max-w-6xl mx-auto px-4 py-8">
        {/* BUSCA */}
        <div className="relative mb-8 max-w-xl">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40"
          />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar vídeos, pregadores, categorias..."
            className="pl-9 bg-white/5 border-white/10 text-white placeholder:text-white/40"
          />
        </div>

        {/* CANAIS */}
        {channels && channels.length > 0 && (
          <section className="mb-10 animate-fade-in">
            <h2 className="flex items-center gap-2 text-white font-serif text-lg sm:text-xl font-semibold mb-3 px-1">
              <Sparkles size={18} className="text-gold" /> Canais
            </h2>
            <div className="flex gap-3 overflow-x-auto pb-3 -mx-4 px-4 snap-x [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {channels.map((c) => (
                <Link
                  key={c.id}
                  to="/app/canal/$slug"
                  params={{ slug: c.slug }}
                  className="snap-start shrink-0 w-[180px] sm:w-[220px] group"
                >
                  <div
                    className="relative aspect-[16/10] rounded-2xl overflow-hidden glass-card transition-all duration-500 group-hover:scale-[1.03] group-hover:glow-gold"
                    style={{
                      boxShadow: c.accent_color ? `0 0 0 1px ${c.accent_color}30` : undefined,
                    }}
                  >
                    {c.banner_url ? (
                      <img
                        src={c.banner_url}
                        alt={c.name}
                        className="absolute inset-0 w-full h-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <div
                        className="absolute inset-0"
                        style={{
                          background: `linear-gradient(135deg, ${c.accent_color || "#D4AF37"}40, transparent)`,
                        }}
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-3 text-white">
                      <div className="font-serif font-bold text-base leading-tight line-clamp-1">
                        {c.name}
                      </div>
                      {c.description && (
                        <div className="text-[11px] text-white/70 line-clamp-1 mt-0.5">
                          {c.description}
                        </div>
                      )}
                    </div>
                    <ArrowRight
                      size={16}
                      className="absolute top-2 right-2 text-white/80 opacity-0 group-hover:opacity-100 transition-opacity"
                    />
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* RESULTADO DE BUSCA */}
        {term && (
          <VideoCarousel
            title={`Resultados para "${search}" (${filtered.length})`}
            icon={<Search size={18} className="text-gold" />}
          >
            {filtered.slice(0, 30).map((v) => (
              <VideoCard key={v.id} video={v} channelSlug={channelSlugOf(v)} />
            ))}
          </VideoCarousel>
        )}

        {/* CONTINUAR ASSISTINDO */}
        {!term && continueVideos.length > 0 && (
          <VideoCarousel
            title="Continuar assistindo"
            icon={<Clock size={18} className="text-gold" />}
          >
            {continueVideos.map((v) => (
              <VideoCard key={v.id} video={v} channelSlug={channelSlugOf(v)} />
            ))}
          </VideoCarousel>
        )}

        {/* FAVORITOS */}
        {!term && favoriteVideos.length > 0 && (
          <VideoCarousel
            title="Seus favoritos"
            icon={<Bookmark size={18} className="text-gold" fill="currentColor" />}
          >
            {favoriteVideos.map((v) => (
              <VideoCard key={v.id} video={v} channelSlug={channelSlugOf(v)} />
            ))}
          </VideoCarousel>
        )}

        {/* DESTAQUES */}
        {!term && featured.length > 0 && (
          <VideoCarousel
            title="Em destaque"
            icon={<Star size={18} className="text-gold" fill="currentColor" />}
          >
            {featured.map((v) => (
              <VideoCard
                key={v.id}
                video={v}
                channelSlug={channelSlugOf(v)}
                size="lg"
              />
            ))}
          </VideoCarousel>
        )}

        {/* RECENTES */}
        {!term && recent.length > 0 && (
          <VideoCarousel title="Adicionados recentemente">
            {recent.map((v) => (
              <VideoCard key={v.id} video={v} channelSlug={channelSlugOf(v)} />
            ))}
          </VideoCarousel>
        )}

        {/* POR CATEGORIA */}
        {!term &&
          [...byCategory.entries()].map(([cat, items]) => (
            <VideoCarousel key={cat} title={cat}>
              {items.slice(0, 16).map((v) => (
                <VideoCard key={v.id} video={v} channelSlug={channelSlugOf(v)} />
              ))}
            </VideoCarousel>
          ))}

        {!all.length && (
          <div className="glass-card rounded-3xl p-10 text-center text-white/70">
            <Tv className="mx-auto mb-3 text-gold" size={36} />
            Nenhum vídeo publicado ainda. Volte em breve!
          </div>
        )}

        {/* Marca favSet usado para evitar warning de variável */}
        <span className="hidden">{favSet.size}</span>
      </div>
    </div>
  );
}
