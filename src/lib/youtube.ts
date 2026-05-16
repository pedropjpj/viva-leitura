// Helpers para extrair ID, tipo e thumbnail de URLs do YouTube.

export type YouTubeKind = "video" | "short" | "playlist";

export type YouTubeParse = {
  kind: YouTubeKind;
  id: string; // videoId ou playlistId
};

export function extractYouTubeId(input: string): string | null {
  const p = parseYouTube(input);
  return p?.id ?? null;
}

export function parseYouTube(input: string): YouTubeParse | null {
  if (!input) return null;
  const s = input.trim();
  // ID puro (11 chars) — assume vídeo
  if (/^[a-zA-Z0-9_-]{11}$/.test(s)) return { kind: "video", id: s };
  try {
    const url = new URL(s);
    const host = url.hostname.replace(/^www\./, "");
    if (host === "youtu.be") {
      const id = url.pathname.slice(1);
      if (/^[a-zA-Z0-9_-]{11}$/.test(id)) return { kind: "video", id };
      return null;
    }
    if (host === "youtube.com" || host === "m.youtube.com" || host === "music.youtube.com") {
      // Playlist
      if (url.pathname === "/playlist") {
        const list = url.searchParams.get("list");
        if (list) return { kind: "playlist", id: list };
      }
      // Watch
      if (url.pathname === "/watch") {
        const v = url.searchParams.get("v");
        if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return { kind: "video", id: v };
      }
      // /shorts/ID, /embed/ID, /live/ID, /v/ID
      const m = url.pathname.match(/^\/(embed|shorts|live|v)\/([a-zA-Z0-9_-]{11})/);
      if (m) return { kind: m[1] === "shorts" ? "short" : "video", id: m[2] };
    }
  } catch {
    // not a URL
  }
  return null;
}

export function youtubeThumb(id: string, quality: "default" | "hq" | "mq" | "sd" | "max" = "hq") {
  const map = {
    default: "default",
    mq: "mqdefault",
    hq: "hqdefault",
    sd: "sddefault",
    max: "maxresdefault",
  } as const;
  return `https://i.ytimg.com/vi/${id}/${map[quality]}.jpg`;
}

export function youtubeEmbed(
  id: string,
  opts?: { autoplay?: boolean; kind?: YouTubeKind },
) {
  const params = new URLSearchParams({
    rel: "0",
    modestbranding: "1",
    playsinline: "1",
  });
  if (opts?.autoplay) params.set("autoplay", "1");
  if (opts?.kind === "playlist") {
    params.set("list", id);
    return `https://www.youtube-nocookie.com/embed/videoseries?${params.toString()}`;
  }
  return `https://www.youtube-nocookie.com/embed/${id}?${params.toString()}`;
}
