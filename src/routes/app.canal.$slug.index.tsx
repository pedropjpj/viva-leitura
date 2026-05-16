import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/app-shell";
import { Star, Video as VideoIcon, Play, Clock } from "lucide-react";
import { VideoCard, VideoCarousel } from "@/components/video/video-card";
import type { VideoChannel, Video } from "@/lib/video-channels";
import { youtubeThumb } from "@/lib/youtube";

export const Route = createFileRoute("/app/canal/$slug/")({
  component: ChannelPage,
});

function ChannelPage() {
  const { slug } = Route.useParams();

  const { data: channel } = useQuery({
    queryKey: ["channel", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("video_channels" as any)
        .select("*")
        .eq("slug", slug)
        .eq("is_active", true)
        .maybeSingle();
      if (error) throw error;
      return data as unknown as VideoChannel | null;
    },
  });

  const { data: videos } = useQuery({
    queryKey: ["channel-videos", slug],
    enabled: !!channel,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("sermons" as any)
        .select("id,title,preacher,category,cover_url,youtube_id,youtube_kind,duration_minutes,is_featured,created_at")
        .eq("channel_id", channel!.id)
        .eq("status", "published")
        .order("display_order", { ascending: false })
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as (Video & { created_at: string })[];
    },
  });

  if (!channel) {
    return (
      <div className="cinematic-surface min-h-screen">
        <div className="container max-w-6xl mx-auto px-4 py-16 text-center text-white/70">
          <VideoIcon className="mx-auto mb-3 text-gold" size={36} />
          Canal não encontrado.
          <div className="mt-4">
            <Link to="/app" className="text-gold underline">Voltar ao início</Link>
          </div>
        </div>
      </div>
    );
  }

  const all = videos ?? [];
  const featured = all.filter((v) => v.is_featured);
  const recent = [...all].slice(0, 12);
  const accent = channel.accent_color || undefined;

  // Agrupa por categoria
  const byCategory = new Map<string, Video[]>();
  all.forEach((v) => {
    const k = v.category || "Outras";
    const arr = byCategory.get(k) ?? [];
    arr.push(v);
    byCategory.set(k, arr);
  });

  const heroVideo = featured[0] || all[0];
  const heroThumb = channel.banner_url || (heroVideo ? (heroVideo.cover_url || youtubeThumb(heroVideo.youtube_id, "max")) : null);

  return (
    <div className="cinematic-surface min-h-screen">
      {/* Banner principal */}
      {heroThumb && (
        <section className="relative -mt-px mb-8 overflow-hidden">
          <div className="relative h-[280px] sm:h-[380px]">
            <img src={heroThumb} alt={channel.name} className="absolute inset-0 w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-[oklch(0.08_0.02_260)] via-black/55 to-black/30" />
            <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-transparent to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-6 sm:p-10 text-white container max-w-6xl mx-auto">
              <div
                className="text-[10px] font-bold tracking-[0.3em] uppercase mb-2"
                style={{ color: accent || "#D4AF37" }}
              >
                {channel.name}
              </div>
              <h1 className="font-serif text-3xl sm:text-5xl font-bold leading-tight max-w-2xl drop-shadow-lg">
                {heroVideo?.title || channel.description || channel.name}
              </h1>
              {heroVideo && (
                <div className="mt-4 flex items-center gap-3">
                  <Link
                    to="/app/canal/$slug/$id"
                    params={{ slug: channel.slug, id: heroVideo.id }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold shadow-gold hover:scale-105 active:scale-95 transition-transform"
                    style={{ backgroundColor: accent || "#D4AF37", color: "#000" }}
                  >
                    <Play size={16} fill="currentColor" /> Assistir agora
                  </Link>
                  {heroVideo.duration_minutes && (
                    <span className="inline-flex items-center gap-1 text-xs text-white/80">
                      <Clock size={12} /> {heroVideo.duration_minutes} min
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      <div className="container max-w-6xl mx-auto px-4 pb-16">
        {!heroThumb && (
          <PageHeader title={channel.name} subtitle={channel.description ?? undefined} />
        )}

        {!all.length ? (
          <div className="glass-card rounded-3xl p-10 text-center text-white/70">
            <VideoIcon className="mx-auto mb-3 text-gold" size={36} />
            Nenhum vídeo publicado ainda neste canal.
          </div>
        ) : (
          <>
            {featured.length > 0 && (
              <VideoCarousel
                title="Em destaque"
                icon={<Star size={18} className="text-gold" fill="currentColor" />}
              >
                {featured.map((v) => (
                  <VideoCard key={v.id} video={v} channelSlug={channel.slug} accentColor={accent} size="lg" />
                ))}
              </VideoCarousel>
            )}

            {recent.length > 0 && (
              <VideoCarousel title="Adicionados recentemente">
                {recent.map((v) => (
                  <VideoCard key={v.id} video={v} channelSlug={channel.slug} accentColor={accent} />
                ))}
              </VideoCarousel>
            )}

            {[...byCategory.entries()].map(([cat, items]) => (
              <VideoCarousel key={cat} title={cat}>
                {items.map((v) => (
                  <VideoCard key={v.id} video={v} channelSlug={channel.slug} accentColor={accent} />
                ))}
              </VideoCarousel>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
