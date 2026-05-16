export type CommunityPost = {
  id: string;
  user_id: string;
  type: "moment" | "testimony" | "prayer" | "verse_share";
  text: string | null;
  image_url: string | null;
  audio_url: string | null;
  verse_ref: string | null;
  verse_text: string | null;
  book_id: string | null;
  is_active: boolean;
  created_at: string;
  author?: { display_name: string | null; avatar_url: string | null };
  book?: { id: string; title: string; author: string; cover_url: string | null } | null;
  reactions?: { reaction: string; count: number; mine: boolean }[];
  comment_count?: number;
};

export type FeedSpecialCard =
  | { kind: "verse-day"; id: string }
  | { kind: "ebook-rec"; id: string; book: { id: string; title: string; author: string; cover_url: string | null; synopsis: string | null } }
  | { kind: "challenge"; id: string; challenge: { id: string; slug: string; title: string; description: string; emoji: string; gradient: string; duration_days: number } }
  | { kind: "streak-cta"; id: string };

export type FeedItem =
  | { type: "post"; data: CommunityPost }
  | { type: "card"; data: FeedSpecialCard };

/**
 * Intercala posts do usuário com cards especiais (versículo, ebook, desafio).
 * A cada `every` posts reais, injeta um card especial em rotação determinística.
 */
export function interleaveFeed(
  posts: CommunityPost[],
  cards: FeedSpecialCard[],
  every = 4,
): FeedItem[] {
  if (cards.length === 0) return posts.map((p) => ({ type: "post" as const, data: p }));
  const out: FeedItem[] = [];
  let cardIdx = 0;
  posts.forEach((p, i) => {
    out.push({ type: "post", data: p });
    if ((i + 1) % every === 0) {
      out.push({ type: "card", data: cards[cardIdx % cards.length] });
      cardIdx += 1;
    }
  });
  return out;
}

export const REACTIONS = [
  { key: "amem", emoji: "🙏", label: "Amém" },
  { key: "forte", emoji: "🔥", label: "Forte" },
  { key: "tocou", emoji: "❤️", label: "Tocou meu coração" },
  { key: "palavra", emoji: "📖", label: "Palavra poderosa" },
] as const;

export type ReactionKey = (typeof REACTIONS)[number]["key"];
