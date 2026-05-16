import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft, Lock, Heart, Type, ChevronLeft, ChevronRight,
  Bookmark, BookmarkCheck, Share2, BookOpen, Clock, AlignJustify, Sparkles,
} from "lucide-react";
import DOMPurify from "dompurify";
import { EXCLUSIVE_BOOKS_META, EXCLUSIVE_BOOK_IDS } from "@/lib/exclusive-books";
import { getExclusiveBook } from "@/lib/exclusive-books.functions";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { ShareChapterDialog } from "@/components/community/share-chapter-dialog";

export const Route = createFileRoute("/app/livro/$id")({ component: BookReader });

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function BookReader() {
  const { id } = Route.useParams();
  if (UUID_RE.test(id)) return <DbBookReader id={id} />;
  if (!EXCLUSIVE_BOOK_IDS.includes(id)) throw notFound();

  const { session } = useAuth();
  const meta = EXCLUSIVE_BOOKS_META.find((b) => b.id === id)!;
  const fetchBook = useServerFn(getExclusiveBook);

  const { data: override } = useQuery({
    queryKey: ["exclusive-override", id],
    queryFn: async () => {
      const { data } = await supabase
        .from("exclusive_book_overrides")
        .select("title,author,synopsis,cover_url")
        .eq("id", id)
        .maybeSingle();
      return data;
    },
  });

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["exclusive-book", id, session?.user.id],
    queryFn: () =>
      fetchBook({
        data: { id },
        headers: { Authorization: `Bearer ${session!.access_token}` },
      }),
    enabled: !!session?.access_token,
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });

  useEffect(() => {
    if (data?.ok !== false || data.reason !== "no_subscription") return;
    let attempts = 0;
    const interval = window.setInterval(() => {
      attempts += 1;
      void refetch();
      if (attempts >= 12) window.clearInterval(interval);
    }, 2500);
    return () => window.clearInterval(interval);
  }, [data, refetch]);

  if (!session?.access_token || isLoading) {
    return (
      <div className="reading-surface min-h-screen flex items-center justify-center">
        <div className="text-muted-foreground">Carregando...</div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="reading-surface min-h-screen flex items-center justify-center px-4">
        <div className="text-center">
          <p className="text-destructive mb-4">Não foi possível carregar este livro.</p>
          <Link to="/app/biblioteca" className="underline text-gold">Voltar para a biblioteca</Link>
        </div>
      </div>
    );
  }

  if (!data.ok) return <LockedMessage />;

  const b = data.book;
  const title = override?.title || b.title;
  const author = override?.author || b.author;
  const synopsis = override?.synopsis || b.synopsis;

  return (
    <div className="reading-surface min-h-screen">
      <BookHero
        title={title} author={author} synopsis={synopsis}
        coverUrl={override?.cover_url} fallback={meta.cover_emoji}
        category="Exclusivo"
      />
      <div className="container max-w-3xl mx-auto px-4 pb-16">
        {b.kind === "chapters" ? (
          <div className="space-y-12">
            {b.chapters.map((c, i) => (
              <article key={i}>
                <h2 className="font-serif text-2xl font-bold mb-4 text-gold">{c.title}</h2>
                <div className="font-reading text-lg leading-relaxed whitespace-pre-line">{c.content}</div>
              </article>
            ))}
          </div>
        ) : (
          <div className="space-y-10">
            {b.days.map((d) => (
              <article key={d.day} className="border-l-4 border-gold pl-5">
                <div className="text-gold text-xs uppercase font-semibold tracking-wider mb-1">Dia {d.day}</div>
                <blockquote className="font-reading italic text-lg mb-1">"{d.verse}"</blockquote>
                <div className="text-sm text-muted-foreground mb-4">{d.reference}</div>
                <p className="mb-3"><strong>Reflexão:</strong> {d.reflection}</p>
                <p className="mb-3"><strong>Aplicação:</strong> {d.application}</p>
                <p className="italic"><strong>Oração:</strong> {d.prayer}</p>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function BookHero({
  title, author, synopsis, coverUrl, fallback, category,
}: { title: string; author: string; synopsis?: string | null; coverUrl?: string | null; fallback?: string; category?: string }) {
  return (
    <div className="relative overflow-hidden">
      {/* Backdrop */}
      <div className="absolute inset-0 -z-10">
        {coverUrl ? (
          <>
            <img src={coverUrl} alt="" aria-hidden className="w-full h-full object-cover blur-2xl scale-110 opacity-40" />
            <div className="absolute inset-0 bg-gradient-to-b from-background/60 via-background/85 to-background" />
          </>
        ) : (
          <div className="w-full h-full bg-gradient-hero opacity-90" />
        )}
      </div>

      <div className="container max-w-3xl mx-auto px-4 pt-6 pb-10">
        <Link to="/app/biblioteca" className="inline-flex items-center gap-2 text-sm mb-6 hover:text-gold">
          <ArrowLeft size={16} /> Biblioteca
        </Link>
        <div className="flex flex-col sm:flex-row gap-6 items-center sm:items-end">
          <div className="w-40 sm:w-48 aspect-[2/3] rounded-2xl overflow-hidden shadow-glow shrink-0 bg-gradient-hero flex items-center justify-center text-7xl">
            {coverUrl ? <img src={coverUrl} alt={title} className="w-full h-full object-cover" /> : fallback}
          </div>
          <div className="text-center sm:text-left flex-1">
            {category && <div className="text-xs uppercase tracking-wider text-gold font-semibold mb-1">{category}</div>}
            <h1 className="font-serif text-3xl sm:text-4xl font-bold leading-tight">{title}</h1>
            <div className="text-muted-foreground mt-1">por {author}</div>
            {synopsis && <p className="font-reading italic mt-3 text-sm sm:text-base max-w-xl">{synopsis}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

function LockedMessage() {
  return (
    <div className="reading-surface min-h-screen flex items-center justify-center px-4">
      <div className="container max-w-md text-center bg-gradient-card rounded-2xl p-8 border-2 border-gold">
        <Lock className="mx-auto mb-4 text-gold" size={40} />
        <h1 className="font-serif text-2xl font-bold mb-2">Conteúdo exclusivo</h1>
        <p className="text-muted-foreground mb-6">Este eBook está disponível apenas para assinantes ativos do Viva Leitura.</p>
        <Link to="/app/perfil" className="inline-block bg-gradient-hero text-primary-foreground px-6 py-3 rounded-lg font-semibold">Ver minha assinatura</Link>
        <div className="mt-4">
          <Link to="/app/biblioteca" className="text-sm text-muted-foreground hover:text-gold">← Voltar para a biblioteca</Link>
        </div>
      </div>
    </div>
  );
}

type Chapter = { id: string; title: string; content_html: string; display_order: number };

function DbBookReader({ id }: { id: string }) {
  const { session } = useAuth();
  const userId = session?.user.id;

  const { data: book, isLoading: bookLoading } = useQuery({
    queryKey: ["db-book", id],
    enabled: !!session?.access_token,
    queryFn: async () => {
      const { data } = await supabase.from("books").select("*").eq("id", id).eq("is_active", true).maybeSingle();
      return data;
    },
  });

  const { data: chapters, isLoading: chLoading } = useQuery({
    queryKey: ["db-book-chapters", id],
    enabled: !!book,
    queryFn: async () => {
      const { data } = await supabase.from("book_chapters").select("*").eq("book_id", id).order("display_order");
      return (data ?? []) as Chapter[];
    },
  });

  const { data: progress, refetch: refetchProgress } = useQuery({
    queryKey: ["reading-progress", id, userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data } = await supabase.from("reading_progress").select("*").eq("book_id", id).eq("user_id", userId!).maybeSingle();
      return data;
    },
  });

  const { data: favorite, refetch: refetchFav } = useQuery({
    queryKey: ["fav-book", id, userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data } = await supabase.from("favorites").select("id").eq("type", "book").eq("reference_id", id).eq("user_id", userId!).maybeSingle();
      return data;
    },
  });

  const { data: related } = useQuery({
    queryKey: ["related-books", book?.category, id],
    enabled: !!book,
    queryFn: async () => {
      const { data } = await supabase
        .from("books")
        .select("id,title,author,cover_url,category")
        .eq("is_active", true)
        .eq("category", book!.category)
        .neq("id", id)
        .limit(6);
      return data ?? [];
    },
  });

  const [chapterIdx, setChapterIdx] = useState<number | null>(null);
  const [fontSize, setFontSize] = useState<number>(18);
  const [lineHeight, setLineHeight] = useState<number>(1.7);

  useEffect(() => {
    const fs = typeof window !== "undefined" ? localStorage.getItem("reader_font_size") : null;
    const lh = typeof window !== "undefined" ? localStorage.getItem("reader_line_height") : null;
    if (fs) setFontSize(parseInt(fs));
    if (lh) setLineHeight(parseFloat(lh));
  }, []);

  async function openChapter(idx: number) {
    setChapterIdx(idx);
    if (userId) {
      if (progress) {
        await supabase.from("reading_progress").update({ current_chapter: idx, current_position: 0 }).eq("id", progress.id);
      } else {
        await supabase.from("reading_progress").insert({ user_id: userId, book_id: id, current_chapter: idx, current_position: 0 });
      }
      refetchProgress();
    }
  }

  async function toggleFavorite() {
    if (!userId) return;
    if (favorite) {
      await supabase.from("favorites").delete().eq("id", favorite.id);
    } else {
      await supabase.from("favorites").insert({ user_id: userId, type: "book" as any, reference_id: id });
    }
    refetchFav();
  }

  function changeFont(delta: number) {
    const next = Math.max(14, Math.min(28, fontSize + delta));
    setFontSize(next);
    localStorage.setItem("reader_font_size", String(next));
  }
  function changeLine(delta: number) {
    const next = Math.max(1.3, Math.min(2.2, +(lineHeight + delta).toFixed(2)));
    setLineHeight(next);
    localStorage.setItem("reader_line_height", String(next));
  }

  if (!session?.access_token || bookLoading || chLoading) {
    return <div className="reading-surface min-h-screen flex items-center justify-center"><div className="text-muted-foreground">Carregando...</div></div>;
  }

  if (!book) {
    return (
      <div className="reading-surface min-h-screen flex items-center justify-center px-4">
        <div className="text-center">
          <p className="text-destructive mb-4">Livro não encontrado.</p>
          <Link to="/app/biblioteca" className="underline text-gold">Voltar para a biblioteca</Link>
        </div>
      </div>
    );
  }

  if (!chapters?.length && book.pdf_url) return <PdfFallback book={book} />;

  // Chapter reader
  if (chapterIdx !== null && chapters?.[chapterIdx]) {
    return (
      <ChapterView
        chapter={chapters[chapterIdx]}
        idx={chapterIdx}
        total={chapters.length}
        bookId={id}
        bookTitle={book.title}
        bookCover={book.cover_url}
        userId={userId}
        progress={progress}
        refetchProgress={refetchProgress}
        fontSize={fontSize}
        lineHeight={lineHeight}
        onChangeFont={changeFont}
        onChangeLine={changeLine}
        onPrev={() => openChapter(chapterIdx - 1)}
        onNext={() => openChapter(chapterIdx + 1)}
        onClose={() => setChapterIdx(null)}
      />
    );
  }

  const continueIdx = progress?.current_chapter ?? null;
  const totalChapters = chapters?.length ?? 0;
  const progressPct = totalChapters > 0 && continueIdx !== null
    ? Math.round(((continueIdx + 1) / totalChapters) * 100) : 0;
  const minutes = totalChapters > 0 ? Math.max(5, totalChapters * 6) : 0;

  return (
    <div className="reading-surface min-h-screen">
      <BookHero
        title={book.title} author={book.author} synopsis={book.synopsis}
        coverUrl={book.cover_url} fallback="📕" category={book.category}
      />

      <div className="container max-w-3xl mx-auto px-4 -mt-2 pb-16">
        {/* Stats + actions */}
        <div className="flex flex-wrap items-center gap-3 justify-center sm:justify-start mb-6 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1"><BookOpen size={12} /> {totalChapters} capítulos</span>
          {minutes > 0 && <span className="inline-flex items-center gap-1"><Clock size={12} /> {minutes} min de leitura</span>}
        </div>

        {/* Progress bar */}
        {progressPct > 0 && (
          <div className="mb-6">
            <div className="flex items-center justify-between text-xs text-muted-foreground mb-1.5">
              <span>Seu progresso</span><span className="font-semibold text-gold">{progressPct}%</span>
            </div>
            <div className="h-2 rounded-full bg-muted overflow-hidden">
              <div className="h-full bg-gradient-gold transition-all" style={{ width: `${progressPct}%` }} />
            </div>
          </div>
        )}

        {/* Action buttons */}
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-8">
          {continueIdx !== null && chapters?.[continueIdx] ? (
            <Button size="lg" className="bg-gradient-hero text-primary-foreground shadow-elegant" onClick={() => openChapter(continueIdx)}>
              <BookOpen size={16} className="mr-2" /> Continuar lendo
            </Button>
          ) : (
            <Button size="lg" className="bg-gradient-hero text-primary-foreground shadow-elegant" onClick={() => openChapter(0)}>
              <BookOpen size={16} className="mr-2" /> Começar a ler
            </Button>
          )}
          <Button variant="outline" size="lg" onClick={toggleFavorite}>
            <Heart size={16} className={favorite ? "fill-gold text-gold mr-2" : "mr-2"} />
            {favorite ? "Favoritado" : "Favoritar"}
          </Button>
        </div>

        {/* Chapter list */}
        {chapters?.length ? (
          <div className="mb-12">
            <h2 className="font-serif text-xl font-semibold mb-4">Capítulos</h2>
            <div className="space-y-2">
              {chapters.map((c, i) => {
                const isCurrent = continueIdx === i;
                const isRead = continueIdx !== null && i < continueIdx;
                return (
                  <button
                    key={c.id}
                    onClick={() => openChapter(i)}
                    className="w-full text-left p-4 rounded-xl bg-gradient-card border border-border hover:border-gold transition-colors flex items-center gap-3 group"
                  >
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${
                      isCurrent ? "bg-gold text-gold-foreground" : isRead ? "bg-gold/20 text-gold" : "bg-muted text-muted-foreground"
                    }`}>
                      {isRead ? "✓" : i + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium truncate">{c.title}</div>
                      <div className="text-xs text-muted-foreground mt-0.5">~6 min</div>
                    </div>
                    {isCurrent && <span className="text-xs text-gold font-semibold">continuar</span>}
                    <ChevronRight size={16} className="text-muted-foreground group-hover:text-gold" />
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <p className="text-center text-muted-foreground py-8">Este livro ainda não tem capítulos.</p>
        )}

        {/* Related books */}
        {related && related.length > 0 && (
          <div className="mt-10">
            <h2 className="font-serif text-xl font-semibold mb-4">Você também pode gostar</h2>
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-4">
              {related.map((rb: any) => (
                <Link key={rb.id} to="/app/livro/$id" params={{ id: rb.id }} className="group">
                  <div className="aspect-[2/3] rounded-xl overflow-hidden shadow-elegant group-hover:shadow-glow transition-all group-hover:-translate-y-0.5 bg-gradient-hero flex items-center justify-center text-4xl">
                    {rb.cover_url ? <img src={rb.cover_url} alt={rb.title} className="w-full h-full object-cover" /> : "📕"}
                  </div>
                  <div className="mt-2 text-xs font-serif font-semibold leading-tight line-clamp-2">{rb.title}</div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ChapterView({
  chapter, idx, total, bookId, bookTitle, bookCover, userId, progress, refetchProgress,
  fontSize, lineHeight, onChangeFont, onChangeLine, onPrev, onNext, onClose,
}: {
  chapter: Chapter; idx: number; total: number; bookId: string;
  bookTitle: string; bookCover?: string | null; userId?: string;
  progress: any; refetchProgress: () => void;
  fontSize: number; lineHeight: number;
  onChangeFont: (d: number) => void; onChangeLine: (d: number) => void;
  onPrev: () => void; onNext: () => void; onClose: () => void;
}) {
  const [scrollPct, setScrollPct] = useState(0);
  const [showSettings, setShowSettings] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareExcerptText, setShareExcerptText] = useState<string>("");
  const contentRef = useRef<HTMLDivElement>(null);
  const saveTimer = useRef<number | null>(null);

  const html = useMemo(() => DOMPurify.sanitize(chapter.content_html || ""), [chapter.content_html]);
  const bookmarkKey = `bookmark:${bookId}:${chapter.id}`;

  useEffect(() => {
    setBookmarked(typeof window !== "undefined" && !!localStorage.getItem(bookmarkKey));
  }, [bookmarkKey]);

  // restore scroll if bookmarked
  useEffect(() => {
    const saved = typeof window !== "undefined" ? localStorage.getItem(`scroll:${bookId}:${chapter.id}`) : null;
    if (saved) {
      requestAnimationFrame(() => {
        window.scrollTo({ top: parseInt(saved), behavior: "instant" as any });
      });
    } else {
      window.scrollTo({ top: 0 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chapter.id]);

  // scroll progress + auto-save position (debounced)
  useEffect(() => {
    function onScroll() {
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const pct = max > 0 ? Math.min(100, Math.round((window.scrollY / max) * 100)) : 0;
      setScrollPct(pct);
      localStorage.setItem(`scroll:${bookId}:${chapter.id}`, String(window.scrollY));

      if (saveTimer.current) window.clearTimeout(saveTimer.current);
      saveTimer.current = window.setTimeout(async () => {
        if (!userId) return;
        if (progress) {
          await supabase.from("reading_progress").update({ current_position: pct }).eq("id", progress.id);
        }
      }, 1500);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (saveTimer.current) window.clearTimeout(saveTimer.current);
    };
  }, [bookId, chapter.id, userId, progress]);

  function toggleBookmark() {
    if (bookmarked) {
      localStorage.removeItem(bookmarkKey);
      setBookmarked(false);
      toast.success("Marcador removido");
    } else {
      localStorage.setItem(bookmarkKey, String(window.scrollY));
      setBookmarked(true);
      toast.success("Marcador salvo nesta página");
    }
  }

  async function shareExcerpt() {
    const sel = window.getSelection()?.toString().trim();
    const text = sel && sel.length > 0
      ? `"${sel}"\n\n— ${chapter.title}`
      : `Estou lendo "${chapter.title}" no Viva Leitura ✨`;
    try {
      if (navigator.share) {
        await navigator.share({ title: chapter.title, text });
      } else {
        await navigator.clipboard.writeText(text);
        toast.success("Trecho copiado para a área de transferência");
      }
    } catch {/* user cancelled */}
  }

  return (
    <div className="reading-surface min-h-screen">
      {/* Top scroll progress */}
      <div className="fixed top-0 inset-x-0 h-1 bg-transparent z-30 pointer-events-none">
        <div className="h-full bg-gradient-gold transition-all" style={{ width: `${scrollPct}%` }} />
      </div>

      {/* Sticky toolbar */}
      <div className="sticky top-0 z-20 backdrop-blur bg-background/80 border-b border-border">
        <div className="container max-w-3xl mx-auto px-4 py-2 flex items-center justify-between gap-2">
          <button onClick={onClose} className="inline-flex items-center gap-1.5 text-sm hover:text-gold">
            <ArrowLeft size={16} /> <span className="hidden sm:inline">Capítulos</span>
          </button>
          <div className="text-xs text-muted-foreground truncate px-2">
            Cap. {idx + 1} de {total}
          </div>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" onClick={toggleBookmark} title="Marcador">
              {bookmarked ? <BookmarkCheck size={16} className="text-gold fill-gold" /> : <Bookmark size={16} />}
            </Button>
            <Button variant="ghost" size="sm" onClick={shareExcerpt} title="Compartilhar trecho">
              <Share2 size={16} />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                const sel = window.getSelection()?.toString().trim() ?? "";
                setShareExcerptText(sel);
                setShareOpen(true);
              }}
              title="Compartilhar no feed"
            >
              <Sparkles size={16} className="text-gold" />
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setShowSettings((s) => !s)} title="Aparência">
              <Type size={16} />
            </Button>
          </div>
        </div>
        {showSettings && (
          <div className="container max-w-3xl mx-auto px-4 pb-3">
            <div className="rounded-xl border border-border bg-card p-3 flex flex-wrap items-center gap-4 text-sm">
              <div className="flex items-center gap-2">
                <Type size={14} className="text-muted-foreground" />
                <Button variant="outline" size="sm" onClick={() => onChangeFont(-2)}>A−</Button>
                <span className="w-8 text-center text-xs">{fontSize}px</span>
                <Button variant="outline" size="sm" onClick={() => onChangeFont(2)}>A+</Button>
              </div>
              <div className="flex items-center gap-2">
                <AlignJustify size={14} className="text-muted-foreground" />
                <Button variant="outline" size="sm" onClick={() => onChangeLine(-0.1)}>−</Button>
                <span className="w-8 text-center text-xs">{lineHeight.toFixed(1)}</span>
                <Button variant="outline" size="sm" onClick={() => onChangeLine(0.1)}>+</Button>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="container max-w-3xl mx-auto px-4 sm:px-8 py-8">
        <h2 className="font-serif text-3xl font-bold mb-6 text-gold">{chapter.title}</h2>
        <div
          ref={contentRef}
          className="font-reading rich-text-content prose prose-neutral dark:prose-invert max-w-none"
          style={{ fontSize: `${fontSize}px`, lineHeight }}
          dangerouslySetInnerHTML={{ __html: html }}
        />

        <div className="mt-12 pt-6 border-t border-border space-y-4">
          <Button
            onClick={() => {
              const sel = window.getSelection()?.toString().trim() ?? "";
              setShareExcerptText(sel);
              setShareOpen(true);
            }}
            className="w-full bg-gradient-to-r from-amber-500 to-rose-500 text-white rounded-full h-12 shadow-elegant"
          >
            <Sparkles size={16} className="mr-2" /> Compartilhar no Feed
          </Button>
          <div className="flex items-center justify-between">
            <Button variant="outline" disabled={idx === 0} onClick={onPrev}>
              <ChevronLeft size={16} className="mr-1" /> Anterior
            </Button>
            <div className="text-xs text-muted-foreground">{scrollPct}%</div>
            <Button className="bg-gradient-hero text-primary-foreground" disabled={idx >= total - 1} onClick={onNext}>
              Próximo <ChevronRight size={16} className="ml-1" />
            </Button>
          </div>
        </div>
      </div>

      <ShareChapterDialog
        open={shareOpen}
        onOpenChange={setShareOpen}
        bookId={bookId}
        bookTitle={bookTitle}
        bookCover={bookCover}
        chapterIndex={idx}
        chapterTitle={chapter.title}
        initialExcerpt={shareExcerptText}
      />
    </div>
  );
}

function PdfFallback({ book }: { book: any }) {
  const { data: url } = useQuery({
    queryKey: ["book-pdf-url", book.id],
    queryFn: async () => {
      const { data } = await supabase.storage.from("book-files").createSignedUrl(book.pdf_url, 3600);
      return data?.signedUrl;
    },
  });
  return (
    <div className="reading-surface min-h-screen">
      <div className="container max-w-5xl mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-4">
          <Link to="/app/biblioteca" className="inline-flex items-center gap-2 text-sm hover:text-gold">
            <ArrowLeft size={16} /> Biblioteca
          </Link>
        </div>
        <div className="text-center mb-4">
          <h1 className="font-serif text-3xl font-bold">{book.title}</h1>
          <div className="text-muted-foreground text-sm">{book.author}</div>
        </div>
        {url && (
          <iframe src={url} title={book.title} className="w-full rounded-lg border border-border bg-white" style={{ height: "calc(100vh - 200px)", minHeight: 500 }} />
        )}
      </div>
    </div>
  );
}
