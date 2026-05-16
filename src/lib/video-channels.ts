// Tipos e helpers para o sistema modular de canais de vídeo.

export type VideoChannel = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  icon: string;
  accent_color: string | null;
  banner_url: string | null;
  categories: string[];
  content_type: "video" | "short" | "playlist" | "mixed";
  is_active: boolean;
  show_in_nav: boolean;
  show_on_home: boolean;
  auto_post_to_feed: boolean;
  display_order: number;
};

export type Video = {
  id: string;
  channel_id: string | null;
  title: string;
  preacher: string;
  theme: string | null;
  category: string | null;
  description: string | null;
  youtube_url: string;
  youtube_id: string;
  youtube_kind: "video" | "short" | "playlist";
  cover_url: string | null;
  duration_minutes: number | null;
  preached_at: string | null;
  status: "draft" | "published";
  is_featured: boolean;
  display_order: number;
};

// Termos por canal — autor/criador (genérico). O campo continua sendo `preacher` no banco.
export function authorLabel(channel?: { slug?: string } | null) {
  switch (channel?.slug) {
    case "louvores":
    case "podcasts":
      return "Artista / Canal";
    case "filmes":
    case "desenhos":
    case "animacoes":
      return "Estúdio / Canal";
    case "testemunhos":
      return "Pessoa";
    default:
      return "Pregador / Autor";
  }
}
