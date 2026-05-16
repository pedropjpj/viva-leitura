import { Link } from "@tanstack/react-router";
import { Play } from "lucide-react";
import { youtubeThumb } from "@/lib/youtube";
import type { Video } from "@/lib/video-channels";

export function VideoCard({
  video,
  channelSlug,
  size = "md",
  accentColor,
}: {
  video: Pick<Video, "id" | "title" | "preacher" | "category" | "cover_url" | "youtube_id" | "duration_minutes" | "youtube_kind">;
  channelSlug: string;
  size?: "md" | "lg";
  accentColor?: string | null;
}) {
  const thumb = video.cover_url || youtubeThumb(video.youtube_id, "hq");
  const isShort = video.youtube_kind === "short";
  const widthClass = isShort
    ? size === "lg" ? "w-[220px]" : "w-[170px]"
    : size === "lg" ? "w-[320px] sm:w-[380px]" : "w-[260px]";
  const aspectClass = isShort ? "aspect-[9/16]" : "aspect-video";

  return (
    <Link
      to="/app/canal/$slug/$id"
      params={{ slug: channelSlug, id: video.id }}
      className={`group snap-start shrink-0 ${widthClass} block`}
    >
      <div
        className={`relative ${aspectClass} rounded-2xl overflow-hidden glass-card transition-all duration-500 group-hover:glow-gold group-hover:scale-[1.02]`}
        style={accentColor ? { boxShadow: `0 0 0 1px ${accentColor}25` } : undefined}
      >
        <img
          src={thumb}
          alt={video.title}
          className="absolute inset-0 w-full h-full object-cover"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
          <div
            className="w-14 h-14 rounded-full bg-gold/95 text-gold-foreground flex items-center justify-center shadow-gold"
            style={accentColor ? { backgroundColor: accentColor, color: "#000" } : undefined}
          >
            <Play size={22} fill="currentColor" />
          </div>
        </div>
        {video.duration_minutes && (
          <span className="absolute top-2 right-2 text-[10px] font-semibold px-2 py-0.5 rounded-md bg-black/70 text-white">
            {video.duration_minutes} min
          </span>
        )}
        {isShort && (
          <span className="absolute top-2 left-2 text-[10px] font-bold tracking-widest px-2 py-0.5 rounded-md bg-destructive/90 text-white">
            SHORT
          </span>
        )}
        <div className="absolute inset-x-0 bottom-0 p-3 text-white">
          {video.category && (
            <div
              className="text-[10px] font-bold tracking-[0.2em] uppercase mb-0.5"
              style={{ color: accentColor || undefined }}
            >
              {video.category}
            </div>
          )}
          <div className="font-serif font-bold text-sm sm:text-base line-clamp-2 leading-tight">
            {video.title}
          </div>
          <div className="text-[11px] text-white/70 mt-0.5 truncate">{video.preacher}</div>
        </div>
      </div>
    </Link>
  );
}

export function VideoCarousel({
  title,
  icon,
  children,
}: {
  title: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="mb-10 animate-fade-in">
      <h2 className="flex items-center gap-2 text-white font-serif text-lg sm:text-xl font-semibold mb-3 px-1">
        {icon} {title}
      </h2>
      <div className="flex gap-4 overflow-x-auto pb-3 -mx-4 px-4 snap-x [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {children}
      </div>
    </section>
  );
}
