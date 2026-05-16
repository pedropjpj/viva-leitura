import { useMemo, useRef, useState } from "react";
import { Maximize2, Share2, Bookmark, Play, Clock, PlayCircle } from "lucide-react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { parseYouTube, youtubeEmbed, youtubeThumb, type YouTubeParse } from "@/lib/youtube";
import { getPublicVideo } from "@/lib/video-public.functions";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type ParsedVideoText = {
  channel: string | null;
  title: string | null;
  preacher: string | null;
  url: string;
  internalSlug: string | null;
  internalId: string | null;
  internalUrl: string | null;
};

const URL_RE = /(https?:\/\/[^\s]+)/gi;
const INTERNAL_RE = /\/app\/canal\/([a-z0-9-]+)\/([a-zA-Z0-9-]+)/i;
const PUBLIC_RE = /\/v\/([a-zA-Z0-9-]{10,})/i;

/** Tenta extrair título/pregador/canal/link interno do texto do post de vídeo. */
export function parseVideoPost(text: string | null): { v: ParsedVideoText & { publicUrl: string | null }; yt: YouTubeParse } | null {
  if (!text) return null;
  const urls = text.match(URL_RE) ?? [];
  let url: string | null = null;
  let yt: YouTubeParse | null = null;
  for (const raw of urls) {
    const clean = raw.replace(/[).,;]+$/, "");
    const parsed = parseYouTube(clean);
    if (parsed) {
      url = clean;
      yt = parsed;
      break;
    }
  }
  if (!url || !yt) return null;

  // Link interno do app (deep link autenticado) e link público (preview /v/<id>)
  const im = text.match(INTERNAL_RE);
  const pm = text.match(PUBLIC_RE);
  const internalSlug = im?.[1] ?? null;
  const internalId = im?.[2] ?? pm?.[1] ?? null;
  const internalMatch = im?.[0] ?? null;
  const publicMatch = pm?.[0] ?? (internalId ? `/v/${internalId}` : null);
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const internalUrl = internalMatch ? `${origin}${internalMatch}` : null;
  const publicUrl = publicMatch ? `${origin}${publicMatch}` : null;

  // Limpa linhas com URLs e marcadores
  const HAS_URL = /https?:\/\//i;
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !HAS_URL.test(l) && !l.startsWith("🔗"));

  let channel: string | null = null;
  let title: string | null = null;
  let preacher: string | null = null;
  if (lines[0]?.startsWith("🎥")) channel = lines[0].replace(/^🎥\s*/, "");
  if (channel) {
    title = lines[1] ?? null;
    preacher = lines[2] ?? null;
  } else {
    title = lines[0] ?? null;
    preacher = lines[1] ?? null;
  }
  return { v: { channel, title, preacher, url, internalSlug, internalId, internalUrl, publicUrl }, yt };
}

export function VideoPostBlock({
  text,
  fallbackImage,
}: {
  text: string | null;
  fallbackImage?: string | null;
}) {
  const parsed = useMemo(() => parseVideoPost(text), [text]);
  const [playing, setPlaying] = useState(false);
  const [saved, setSaved] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const fetchVideo = useServerFn(getPublicVideo);

  // Busca dados reais do vídeo no banco (título, categoria, duração, autor)
  // sempre que o post tiver um link interno do app.
  const internalId = parsed?.v.internalId ?? null;
  const { data: dbVideo } = useQuery({
    queryKey: ["public-video", internalId],
    queryFn: () => fetchVideo({ data: { id: internalId! } }),
    enabled: !!internalId,
    staleTime: 5 * 60 * 1000,
  });

  if (!parsed) return null;
  const { v, yt } = parsed;
  const isShort = yt.kind === "short";
  // Prioriza o que foi cadastrado no painel admin; cai para o texto do post.
  const title = dbVideo?.title || v.title || "Vídeo";
  const author = dbVideo?.preacher || v.preacher || null;
  const channelLabel = dbVideo?.channel?.name || v.channel || null;
  const channelIcon = dbVideo?.channel?.icon || "🎥";
  const category = dbVideo?.category || null;
  const duration = dbVideo?.duration_minutes || null;
  const description = dbVideo?.description || null;
  const cover = dbVideo?.cover_url || fallbackImage || (yt.kind !== "playlist" ? youtubeThumb(yt.id, "max") : null);
  const hasInternal = !!(v.internalSlug && v.internalId);
  const shareUrl = v.publicUrl || v.internalUrl || v.url;

  function openInternal() {
    if (v.internalSlug && v.internalId) {
      navigate({ to: "/app/canal/$slug/$id", params: { slug: v.internalSlug, id: v.internalId } });
    } else if (v.internalId) {
      navigate({ to: "/v/$id", params: { id: v.internalId } });
    } else {
      setPlaying(true);
    }
  }

  function handleShare() {
    const data = { title: v.title ?? "Vídeo", text: v.title ?? "", url: shareUrl };
    if (typeof navigator !== "undefined" && (navigator as any).share) {
      (navigator as any).share(data).catch(() => {});
    } else {
      navigator.clipboard?.writeText(shareUrl);
      toast.success("Link do app copiado");
    }
  }

  function handleFullscreen() {
    const el = wrapRef.current;
    if (!el) return;
    if (!playing) setPlaying(true);
    const req = (el as any).requestFullscreen || (el as any).webkitRequestFullscreen;
    req?.call(el);
  }

  function handleSave() {
    setSaved((s) => !s);
    toast.success(saved ? "Removido dos salvos" : "Salvo na sua biblioteca");
  }

  return (
    <div className="px-3 pb-3">
      <div
        ref={wrapRef}
        className={cn(
          "relative overflow-hidden rounded-2xl border border-amber-300/15 bg-black",
          "shadow-[0_10px_40px_-12px_rgba(0,0,0,0.55)]",
          "ring-1 ring-amber-400/10",
        )}
      >
        {/* Aspect ratio responsivo (sem barras pretas em desktop / mobile) */}
        <div className={cn("relative w-full bg-black", isShort ? "aspect-[9/16] max-h-[78vh] mx-auto" : "aspect-video")}>
          {playing && yt.id ? (
            <iframe
              src={youtubeEmbed(yt.id, { autoplay: true, kind: yt.kind })}
              title={title}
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
              onClick={openInternal}
              className="group absolute inset-0 w-full h-full"
              aria-label={`Assistir ${title}`}
            >
              {cover ? (
                <img
                  src={cover}
                  alt={title}
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  loading="lazy"
                />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-zinc-900 to-black" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/40" />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white/95 text-black flex items-center justify-center shadow-2xl ring-1 ring-amber-300/40 backdrop-blur transition-transform group-hover:scale-110">
                  <Play size={28} className="ml-1" fill="currentColor" />
                </div>
              </div>
              {/* Badges (canal + short) */}
              <div className="absolute top-3 left-3 right-3 flex flex-wrap gap-2">
                {channelLabel && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-black/60 text-amber-200 backdrop-blur-md ring-1 ring-amber-300/30">
                    {channelIcon} {channelLabel}
                  </span>
                )}
                {category && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white/10 text-white backdrop-blur-md ring-1 ring-white/15">
                    {category}
                  </span>
                )}
                {isShort && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-500/90 text-white backdrop-blur-md">
                    <Clock size={11} /> Short
                  </span>
                )}
                {duration && !isShort && (
                  <span className="ml-auto inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold bg-black/70 text-white backdrop-blur-md">
                    {duration} min
                  </span>
                )}
              </div>
              {/* Título sobreposto */}
              <div className="absolute left-3 right-3 bottom-3 text-left">
                <div className="text-white font-serif font-bold text-base sm:text-lg leading-tight line-clamp-2 drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]">
                  {title}
                </div>
                {author && (
                  <div className="text-white/85 text-xs sm:text-sm mt-1 line-clamp-1 font-medium">{author}</div>
                )}
              </div>
            </button>
          )}
        </div>

        {/* Glow inferior dourado sutil */}
        <div className="pointer-events-none absolute -bottom-8 left-1/2 -translate-x-1/2 w-3/4 h-10 bg-amber-400/15 blur-2xl rounded-full" />
      </div>

      {/* Meta-info abaixo da thumb (estilo YouTube/Netflix) */}
      <div className="mt-2.5 px-1">
        <h3 className="text-foreground font-semibold text-sm sm:text-base leading-snug line-clamp-2">
          {title}
        </h3>
        <div className="mt-0.5 flex items-center gap-1.5 text-[12px] text-muted-foreground flex-wrap">
          {author && <span className="truncate max-w-[60%]">{author}</span>}
          {author && (category || duration) && <span className="opacity-50">•</span>}
          {category && <span className="truncate">{category}</span>}
          {category && duration && <span className="opacity-50">•</span>}
          {duration && <span>{duration} min</span>}
        </div>
        {description && (
          <p className="mt-1 text-[12px] text-muted-foreground/90 line-clamp-2 leading-snug">
            {description}
          </p>
        )}
      </div>

      {/* Ações do vídeo (assistir / compartilhar / salvar / fullscreen) */}
      <div className="flex items-center gap-1 mt-2 px-1">
        {hasInternal ? (
          <Link
            to="/app/canal/$slug/$id"
            params={{ slug: v.internalSlug!, id: v.internalId! }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-400 hover:text-amber-300 px-3 py-1.5 rounded-full bg-amber-400/10 hover:bg-amber-400/15 transition-colors"
          >
            <PlayCircle size={14} /> Assistir
          </Link>
        ) : (
          <button
            onClick={openInternal}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-400 hover:text-amber-300 px-3 py-1.5 rounded-full bg-amber-400/10 hover:bg-amber-400/15 transition-colors"
          >
            <PlayCircle size={14} /> Assistir
          </button>
        )}
        <button
          onClick={handleShare}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground px-2.5 py-1.5 rounded-full hover:bg-muted/60 transition-colors"
        >
          <Share2 size={14} /> Compartilhar
        </button>
        <button
          onClick={handleSave}
          className={cn(
            "inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-full hover:bg-muted/60 transition-colors",
            saved ? "text-amber-500" : "text-muted-foreground hover:text-foreground",
          )}
        >
          <Bookmark size={14} fill={saved ? "currentColor" : "none"} /> {saved ? "Salvo" : "Salvar"}
        </button>
        <button
          onClick={handleFullscreen}
          className="ml-auto inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground px-2.5 py-1.5 rounded-full hover:bg-muted/60 transition-colors"
        >
          <Maximize2 size={14} /> Tela cheia
        </button>
      </div>
    </div>
  );
}
