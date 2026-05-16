import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { getPublicVideo } from "@/lib/video-public.functions";
import { youtubeEmbed, youtubeThumb } from "@/lib/youtube";
import { PUBLIC_APP_URL, publicVideoUrl } from "@/lib/share-links";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState } from "react";
import { Play, ArrowRight, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export const Route = createFileRoute("/v/$id")({
  loader: async ({ params }) => {
    const video = await getPublicVideo({ data: { id: params.id } });
    if (!video) throw redirect({ to: "/" });
    return { video };
  },
  head: ({ params, loaderData }) => {
    const v = loaderData?.video;
    if (!v) return { meta: [{ title: "Vídeo — Viva Leitura" }] };
    const title = `${v.title} · ${v.preacher}`;
    const desc =
      (v.description && v.description.slice(0, 180)) ||
      `${v.channel?.name ?? "Vídeo cristão"} — assista no app Viva Leitura.`;
    const image = v.cover_url || youtubeThumb(v.youtube_id, "max");
    const url = publicVideoUrl(params.id, PUBLIC_APP_URL);
    return {
      meta: [
        { title },
        { name: "description", content: desc },
        { property: "og:title", content: title },
        { property: "og:description", content: desc },
        { property: "og:type", content: "video.other" },
        { property: "og:url", content: url },
        { property: "og:image", content: image },
        { property: "og:image:width", content: "1280" },
        { property: "og:image:height", content: "720" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: desc },
        { name: "twitter:image", content: image },
      ],
      links: [{ rel: "canonical", href: url }],
    };
  },
  component: PublicVideoPage,
});

function PublicVideoPage() {
  const { video } = Route.useLoaderData();
  const [playing, setPlaying] = useState(false);
  const [authed, setAuthed] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active) setAuthed(!!data.session);
    });
    return () => {
      active = false;
    };
  }, []);

  const inAppPath = video.channel
    ? `/app/canal/${video.channel.slug}/${video.id}`
    : null;
  const accent = video.channel?.accent_color || "#D4AF37";
  const isShort = video.youtube_kind === "short";
  const cover = video.cover_url || youtubeThumb(video.youtube_id, "max");

  function share() {
    const url = publicVideoUrl(video.id, PUBLIC_APP_URL);
    const data = { title: video.title, text: `${video.title} · ${video.preacher}`, url };
    if (typeof navigator !== "undefined" && (navigator as any).share) {
      (navigator as any).share(data).catch(() => {});
    } else {
      navigator.clipboard?.writeText(url);
      toast.success("Link copiado");
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-950 via-black to-zinc-950 text-white">
      <div className="container max-w-4xl mx-auto px-4 py-6 sm:py-10">
        <div className="flex items-center justify-between mb-6">
          <Link to="/" className="font-serif text-lg font-bold text-amber-300">
            ✦ Viva Leitura
          </Link>
          {inAppPath && authed ? (
            <Link
              to="/app/canal/$slug/$id"
              params={{ slug: video.channel!.slug, id: video.id }}
              className="inline-flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-full bg-amber-400/10 text-amber-300 hover:bg-amber-400/20"
            >
              Abrir no app <ArrowRight size={14} />
            </Link>
          ) : (
            <Link
              to="/auth"
              search={{ mode: "login" } as any}
              className="inline-flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-full bg-amber-400 text-black font-semibold hover:bg-amber-300"
            >
              Abrir no app <ArrowRight size={14} />
            </Link>
          )}
        </div>

        <div
          className={`relative w-full overflow-hidden rounded-3xl border border-amber-300/15 bg-black shadow-[0_20px_60px_-20px_rgba(0,0,0,0.7)] ring-1 ring-amber-400/10 ${
            isShort ? "aspect-[9/16] max-h-[80vh] mx-auto" : "aspect-video"
          }`}
        >
          {playing ? (
            <iframe
              src={youtubeEmbed(video.youtube_id, { autoplay: true, kind: video.youtube_kind })}
              title={video.title}
              className="absolute inset-0 w-full h-full"
              loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              frameBorder={0}
            />
          ) : (
            <button
              type="button"
              onClick={() => setPlaying(true)}
              className="group absolute inset-0 w-full h-full"
              aria-label="Assistir"
            >
              <img src={cover} alt="" className="absolute inset-0 w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/40" />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-20 h-20 rounded-full bg-white/95 text-black flex items-center justify-center shadow-2xl ring-1 ring-amber-300/40 transition-transform group-hover:scale-110">
                  <Play size={32} className="ml-1" fill="currentColor" />
                </div>
              </div>
            </button>
          )}
        </div>

        <div className="mt-6">
          {video.channel && (
            <div
              className="text-[11px] font-bold tracking-[0.25em] uppercase mb-2"
              style={{ color: accent }}
            >
              {video.channel.icon} {video.channel.name}
              {video.category ? ` · ${video.category}` : ""}
            </div>
          )}
          <h1 className="font-serif text-2xl sm:text-4xl font-bold leading-tight">
            {video.title}
          </h1>
          <div className="text-sm text-white/70 mt-2">
            {video.preacher}
            {video.duration_minutes ? ` · ${video.duration_minutes} min` : ""}
          </div>
          {video.description && (
            <p className="mt-5 text-white/80 whitespace-pre-wrap leading-relaxed text-sm sm:text-base">
              {video.description}
            </p>
          )}
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          {inAppPath ? (
            authed ? (
              <Link
                to="/app/canal/$slug/$id"
                params={{ slug: video.channel!.slug, id: video.id }}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-amber-400 text-black font-semibold shadow-lg hover:bg-amber-300"
              >
                Abrir no aplicativo <ArrowRight size={16} />
              </Link>
            ) : (
              <Link
                to="/auth"
                search={{ mode: "login" } as any}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-amber-400 text-black font-semibold shadow-lg hover:bg-amber-300"
              >
                Entrar e assistir no app <ArrowRight size={16} />
              </Link>
            )
          ) : null}
          <Button
            onClick={share}
            variant="outline"
            className="rounded-full border-white/15 bg-white/5 text-white hover:bg-white/10"
          >
            <Share2 size={16} className="mr-2" /> Compartilhar
          </Button>
        </div>

        <p className="mt-10 text-xs text-white/40 text-center">
          Conteúdo disponibilizado pelo aplicativo Viva Leitura.
        </p>
      </div>
    </div>
  );
}
