import { Link } from "@tanstack/react-router";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { MessageCircle, MoreHorizontal, Trash2, BookOpen } from "lucide-react";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import type { CommunityPost, FeedSpecialCard } from "@/lib/community";
import { ReactionBar } from "./reaction-bar";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { VideoPostBlock, parseVideoPost } from "./video-post-card";

const TYPE_LABEL: Record<CommunityPost["type"], { label: string; emoji: string; color: string }> = {
  moment: { label: "Momento com Deus", emoji: "✨", color: "text-amber-500" },
  testimony: { label: "Testemunho", emoji: "🙌", color: "text-emerald-500" },
  prayer: { label: "Pedido de oração", emoji: "🙏", color: "text-rose-500" },
  verse_share: { label: "Versículo", emoji: "📖", color: "text-blue-500" },
};

export function PostCard({ post, onDeleted }: { post: CommunityPost; onDeleted?: () => void }) {
  const { user } = useAuth();
  const [showMenu, setShowMenu] = useState(false);
  const meta = TYPE_LABEL[post.type];
  const name = post.author?.display_name || "Irmão(ã)";
  const initial = name[0]?.toUpperCase() ?? "?";
  const isOwn = user?.id === post.user_id;
  const time = (() => {
    try {
      return formatDistanceToNow(new Date(post.created_at), { addSuffix: true, locale: ptBR });
    } catch {
      return "";
    }
  })();

  async function handleDelete() {
    if (!confirm("Excluir esta publicação?")) return;
    const { error } = await supabase.from("community_posts" as any).delete().eq("id", post.id);
    if (error) return toast.error("Não foi possível excluir");
    toast.success("Publicação removida");
    onDeleted?.();
  }

  const videoParsed = parseVideoPost(post.text);
  const isVideo = !!videoParsed;

  return (
    <article
      className={`rounded-3xl border overflow-hidden transition-shadow ${
        isVideo
          ? "border-amber-300/15 bg-card/80 backdrop-blur-md shadow-[0_8px_30px_-12px_rgba(0,0,0,0.5)] hover:shadow-[0_12px_40px_-12px_rgba(245,180,80,0.25)]"
          : "border-border bg-card"
      }`}
    >
      {/* header */}
      <div className="flex items-center gap-3 p-4 pb-2">
        <Link to="/app/u/$userId" params={{ userId: post.user_id }} className="flex items-center gap-3 flex-1 min-w-0 hover:opacity-80">
          <div className="w-10 h-10 rounded-full bg-muted overflow-hidden flex items-center justify-center font-bold text-sm shrink-0">
            {post.author?.avatar_url ? (
              <img src={post.author.avatar_url} alt="" className="w-full h-full object-cover" />
            ) : (
              initial
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="font-semibold text-sm truncate">{name}</div>
            <div className="text-xs text-muted-foreground flex items-center gap-1">
              {isVideo ? (
                <>
                  <span className="text-amber-500">🎥</span>
                  <span>{videoParsed!.v.channel ?? "Vídeo"}</span>
                </>
              ) : (
                <>
                  <span className={meta.color}>{meta.emoji}</span>
                  <span>{meta.label}</span>
                </>
              )}
              {time && <span>· {time}</span>}
            </div>
          </div>
        </Link>
        {isOwn && (
          <div className="relative">
            <button onClick={() => setShowMenu((s) => !s)} className="p-2 rounded-full hover:bg-muted">
              <MoreHorizontal size={16} />
            </button>
            {showMenu && (
              <div className="absolute right-0 top-full mt-1 z-10 bg-card border border-border rounded-xl shadow-lg overflow-hidden min-w-[140px]">
                <button onClick={handleDelete} className="w-full px-3 py-2 text-sm text-left flex items-center gap-2 hover:bg-muted text-destructive">
                  <Trash2 size={14} /> Excluir
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* body — vídeo do YouTube quando detectado */}
      {isVideo ? (
        <VideoPostBlock text={post.text} fallbackImage={post.image_url} />
      ) : (
        post.text && (
          <div className="px-4 pb-3 whitespace-pre-wrap text-[15px] leading-relaxed">{post.text}</div>
        )
      )}

      {post.book ? (
        <Link
          to="/app/livro/$id"
          params={{ id: post.book.id }}
          className="mx-4 mb-3 block rounded-2xl overflow-hidden border border-border bg-gradient-to-br from-amber-50/60 to-rose-50/60 dark:from-amber-950/20 dark:to-rose-950/20 hover:scale-[1.01] transition-transform"
        >
          <div className="flex gap-3 p-3">
            {post.book.cover_url ? (
              <img src={post.book.cover_url} alt="" className="w-16 h-24 rounded-md object-cover shadow-sm shrink-0" />
            ) : (
              <div className="w-16 h-24 rounded-md bg-gradient-hero flex items-center justify-center text-2xl shrink-0">📕</div>
            )}
            <div className="min-w-0 flex-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 flex items-center gap-1">
                <BookOpen size={11} /> Trecho de ebook
              </div>
              <div className="font-serif font-bold leading-tight line-clamp-2 mt-0.5">{post.book.title}</div>
              <div className="text-xs text-muted-foreground mt-0.5">por {post.book.author}</div>
              {post.verse_ref && (
                <div className="text-xs font-semibold text-foreground/80 mt-1.5 line-clamp-1">{post.verse_ref}</div>
              )}
            </div>
          </div>
          {post.verse_text && (
            <div className="px-4 pb-3 -mt-1">
              <div className="font-serif italic text-[14px] leading-relaxed border-l-2 border-amber-400/60 pl-3">
                "{post.verse_text}"
              </div>
            </div>
          )}
          <div className="px-4 pb-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
              <BookOpen size={12} /> Ler este capítulo →
            </span>
          </div>
        </Link>
      ) : post.verse_text ? (
        <div className="mx-4 mb-3 p-4 rounded-2xl bg-gradient-to-br from-amber-50/50 to-orange-50/50 dark:from-amber-950/20 dark:to-orange-950/20 border border-amber-200/30 dark:border-amber-800/20">
          <div className="font-serif italic text-[15px] leading-relaxed">"{post.verse_text}"</div>
          {post.verse_ref && (
            <div className="text-xs font-semibold text-amber-700 dark:text-amber-400 mt-2">— {post.verse_ref}</div>
          )}
        </div>
      ) : null}

      {post.image_url && !isVideo && (
        <div className="bg-muted">
          <img src={post.image_url} alt="" className="w-full max-h-[600px] object-contain" loading="lazy" />
        </div>
      )}

      {post.audio_url && (
        <div className="px-4 pb-3">
          <audio src={post.audio_url} controls className="w-full" />
        </div>
      )}

      {/* actions */}
      <div className="px-4 py-3 border-t border-border space-y-2">
        <ReactionBar postId={post.id} initial={post.reactions ?? []} />
        <div className="flex items-center justify-between">
          <Button variant="ghost" size="sm" className="rounded-full text-xs gap-1.5 h-8 px-2.5">
            <MessageCircle size={14} />
            {post.comment_count ?? 0} comentário{post.comment_count === 1 ? "" : "s"}
          </Button>
        </div>
      </div>
    </article>
  );
}

export function SpecialCard({ card }: { card: FeedSpecialCard }) {
  if (card.kind === "verse-day") {
    return <VerseDayCard />;
  }
  if (card.kind === "ebook-rec") {
    return (
      <Link
        to="/app/livro/$id"
        params={{ id: card.book.id }}
        className="block rounded-3xl border border-border bg-gradient-to-br from-indigo-50/40 to-purple-50/40 dark:from-indigo-950/20 dark:to-purple-950/20 p-4 hover:scale-[1.01] transition-transform"
      >
        <div className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wide mb-3 flex items-center gap-1.5">
          <span>📚</span> eBook recomendado para você
        </div>
        <div className="flex gap-4">
          {card.book.cover_url ? (
            <img src={card.book.cover_url} alt="" className="w-20 h-28 rounded-lg object-cover shadow-md shrink-0" />
          ) : (
            <div className="w-20 h-28 rounded-lg bg-muted shrink-0" />
          )}
          <div className="min-w-0 flex-1">
            <div className="font-serif font-bold text-lg leading-tight">{card.book.title}</div>
            <div className="text-xs text-muted-foreground mt-1">por {card.book.author}</div>
            {card.book.synopsis && (
              <div className="text-sm text-muted-foreground line-clamp-3 mt-2">{card.book.synopsis}</div>
            )}
          </div>
        </div>
      </Link>
    );
  }
  if (card.kind === "challenge") {
    return (
      <div className={`rounded-3xl border border-border p-5 bg-gradient-to-br ${card.challenge.gradient} text-white`}>
        <div className="text-xs font-bold uppercase tracking-wide mb-2 opacity-90">✨ Desafio espiritual</div>
        <div className="flex items-center gap-3">
          <div className="text-5xl">{card.challenge.emoji}</div>
          <div className="min-w-0 flex-1">
            <div className="font-serif font-bold text-2xl leading-tight">{card.challenge.title}</div>
            <div className="text-sm opacity-90 mt-1">{card.challenge.description}</div>
          </div>
        </div>
        <JoinChallengeButton challengeId={card.challenge.id} duration={card.challenge.duration_days} />
      </div>
    );
  }
  if (card.kind === "streak-cta") {
    return (
      <div className="rounded-3xl border border-border bg-gradient-to-br from-orange-100/50 to-rose-100/50 dark:from-orange-950/30 dark:to-rose-950/30 p-5 text-center">
        <div className="text-4xl mb-2">🔥</div>
        <div className="font-serif font-bold text-lg">Mantenha sua sequência viva</div>
        <div className="text-sm text-muted-foreground mt-1">
          Leia a Palavra hoje e fortaleça seu hábito espiritual.
        </div>
        <div className="mt-3 flex gap-2 justify-center">
          <Button asChild size="sm" className="rounded-full">
            <Link to="/app/biblia">Abrir Bíblia</Link>
          </Button>
          <Button asChild size="sm" variant="outline" className="rounded-full">
            <Link to="/app/devocionais">Devocional</Link>
          </Button>
        </div>
      </div>
    );
  }
  return null;
}

function VerseDayCard() {
  // versículo "do dia" determinístico — pega um versículo aleatório por dia
  // (aqui simplificado: usa um link para a Bíblia)
  return (
    <Link
      to="/app/biblia"
      className="block rounded-3xl border border-border p-5 bg-gradient-to-br from-amber-100/40 to-yellow-100/40 dark:from-amber-950/30 dark:to-yellow-950/20"
    >
      <div className="text-xs font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wide mb-2">
        📖 Versículo do dia
      </div>
      <div className="font-serif italic text-lg leading-snug">
        "Tudo posso naquele que me fortalece."
      </div>
      <div className="text-sm font-semibold mt-2">— Filipenses 4:13</div>
    </Link>
  );
}

function JoinChallengeButton({ challengeId, duration }: { challengeId: string; duration: number }) {
  const { user } = useAuth();
  const [joining, setJoining] = useState(false);

  async function join() {
    if (!user) return toast.error("Entre para participar");
    setJoining(true);
    const { error } = await supabase
      .from("user_challenges" as any)
      .insert({ user_id: user.id, challenge_id: challengeId });
    setJoining(false);
    if (error && !error.message.includes("duplicate")) {
      toast.error("Não foi possível entrar no desafio");
    } else {
      toast.success(`Você entrou no desafio de ${duration} dias!`);
    }
  }

  return (
    <Button
      onClick={join}
      disabled={joining}
      size="sm"
      className="mt-4 w-full rounded-full bg-white/90 hover:bg-white text-foreground"
    >
      Aceitar desafio
    </Button>
  );
}
