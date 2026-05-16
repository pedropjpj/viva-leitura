import { youtubeEmbed } from "@/lib/youtube";
import type { Video } from "@/lib/video-channels";

export function VideoPlayer({ video }: { video: Pick<Video, "youtube_id" | "youtube_kind" | "title"> }) {
  const isShort = video.youtube_kind === "short";
  return (
    <div className="rounded-3xl overflow-hidden glass-card mb-5 shadow-elegant">
      <div className={`relative ${isShort ? "aspect-[9/16] max-h-[80vh] mx-auto" : "aspect-video"} bg-black`}>
        {video.youtube_id ? (
          <iframe
            src={youtubeEmbed(video.youtube_id, { autoplay: false, kind: video.youtube_kind })}
            title={video.title}
            className="absolute inset-0 w-full h-full"
            loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            frameBorder={0}
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-white/60 text-sm">
            Vídeo indisponível — link do YouTube inválido.
          </div>
        )}
      </div>
    </div>
  );
}
