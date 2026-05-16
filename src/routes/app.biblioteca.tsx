import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Sparkles } from "lucide-react";
import { PageHeader } from "@/components/app-shell";
import { BookCover } from "@/components/book-cover";
import { DEVOTIONALS } from "@/lib/content";
import { EXCLUSIVE_BOOKS_META } from "@/lib/exclusive-books";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";

export const Route = createFileRoute("/app/biblioteca")({ component: Biblioteca });

type DbBook = {
  id: string; title: string; author: string;
  cover_url: string | null; is_exclusive: boolean;
  category: string; subcategory_slug: string | null;
  created_at: string;
};
type Cat = { slug: string; label: string; icon: string; display_order: number; parent_slug: string | null };

function Biblioteca() {
  const { user } = useAuth();
  const userId = user?.id;

  const { data: overrides } = useQuery({
    queryKey: ["exclusive-overrides"],
    queryFn: async () => {
      const { data } = await supabase
        .from("exclusive_book_overrides")
        .select("id,title,author,cover_url");
      return data ?? [];
    },
  });
  const exclusivos = EXCLUSIVE_BOOKS_META.map((b) => {
    const o = overrides?.find((x) => x.id === b.id);
    return { ...b, title: o?.title || b.title, author: o?.author || b.author, cover_url: o?.cover_url || null };
  });

  const { data: dbBooks } = useQuery({
    queryKey: ["public-books"],
    queryFn: async () => {
      const { data } = await supabase
        .from("books")
        .select("id,title,author,cover_url,is_exclusive,category,subcategory_slug,created_at")
        .eq("is_active", true)
        .order("display_order", { ascending: true })
        .order("created_at", { ascending: false });
      return (data ?? []) as DbBook[];
    },
  });

  const { data: cats } = useQuery({
    queryKey: ["public-book-categories"],
    queryFn: async () => {
      const { data } = await supabase
        .from("book_categories")
        .select("slug,label,icon,display_order,parent_slug")
        .eq("is_active", true)
        .order("display_order");
      return (data ?? []) as Cat[];
    },
  });

  // chapter counts per book (for tempo de leitura)
  const { data: chapterCounts } = useQuery({
    queryKey: ["public-book-chapter-counts"],
    queryFn: async () => {
      const { data } = await supabase.from("book_chapters").select("book_id");
      const m = new Map<string, number>();
      (data ?? []).forEach((r: any) => m.set(r.book_id, (m.get(r.book_id) ?? 0) + 1));
      return m;
    },
  });

  // "mais lido" — top 5 book_ids
  const { data: topRead } = useQuery({
    queryKey: ["popular-books"],
    queryFn: async () => {
      const { data } = await supabase.from("reading_progress").select("book_id");
      const m = new Map<string, number>();
      (data ?? []).forEach((r: any) => m.set(r.book_id, (m.get(r.book_id) ?? 0) + 1));
      return new Set([...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id]) => id));
    },
  });

  // user favorites
  const { data: favIds, refetch: refetchFavs } = useQuery({
    queryKey: ["my-book-favs", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data } = await supabase
        .from("favorites")
        .select("reference_id")
        .eq("type", "book")
        .eq("user_id", userId!);
      return new Set((data ?? []).map((r: any) => r.reference_id));
    },
  });

  async function toggleFav(bookId: string) {
    if (!userId) return;
    const has = favIds?.has(bookId);
    if (has) {
      await supabase.from("favorites").delete().eq("user_id", userId).eq("type", "book" as any).eq("reference_id", bookId);
    } else {
      await supabase.from("favorites").insert({ user_id: userId, type: "book" as any, reference_id: bookId });
    }
    refetchFavs();
  }

  const roots = cats?.filter((c) => !c.parent_slug && c.slug !== "exclusivo") ?? [];
  const subsOf = (slug: string) => cats?.filter((c) => c.parent_slug === slug) ?? [];
  const booksOf = (slug: string, sub?: string | null) =>
    dbBooks?.filter((b) => b.category === slug && (sub === undefined ? true : (b.subcategory_slug ?? null) === (sub ?? null))) ?? [];

  const labelOf = (slug: string) => cats?.find((c) => c.slug === slug)?.label ?? slug;

  const renderCard = (b: DbBook) => {
    const isNew = (Date.now() - new Date(b.created_at).getTime()) < 30 * 24 * 60 * 60 * 1000;
    const isHot = topRead?.has(b.id);
    const chCount = chapterCounts?.get(b.id) ?? 0;
    const minutes = chCount > 0 ? Math.max(5, chCount * 6) : 0;
    return (
      <BookCover
        key={b.id}
        id={b.id}
        title={b.title}
        author={b.author}
        cover={b.cover_url}
        fallback="📕"
        category={labelOf(b.category)}
        minutes={minutes}
        badge={b.is_exclusive ? "Exclusivo" : isHot ? "Mais lido" : isNew ? "Novo" : null}
        favored={!!favIds?.has(b.id)}
        onFav={() => toggleFav(b.id)}
      />
    );
  };

  return (
    <div className="container max-w-6xl mx-auto px-4 py-8">
      <PageHeader title="Biblioteca" subtitle="Explore por categoria" />

      <section className="mb-12">
        <h2 className="font-serif text-2xl font-semibold mb-5 flex items-center gap-2">
          <Sparkles size={22} className="text-gold" /> Exclusivos Viva Leitura
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
          {dbBooks?.filter((b) => b.is_exclusive).map(renderCard)}
          {exclusivos.map((b) => (
            <BookCover
              key={b.id} id={b.id} title={b.title} author={b.author} cover={b.cover_url} fallback={b.cover_emoji}
              category="Exclusivo" minutes={b.kind === "days" ? 21 * 5 : 60} badge="Exclusivo"
              favored={!!favIds?.has(b.id)} onFav={() => toggleFav(b.id)}
            />
          ))}
          <Link to="/app/devocionais" className="group block">
            <div className="relative aspect-[2/3] rounded-2xl overflow-hidden bg-gradient-gold flex items-center justify-center text-7xl shadow-gold transition-transform group-hover:-translate-y-1">
              <span className="drop-shadow-md">🕊️</span>
            </div>
            <div className="mt-3">
              <div className="font-serif font-semibold text-sm leading-tight">20 Devocionais</div>
              <div className="text-xs text-muted-foreground mt-0.5">{DEVOTIONALS.length} reflexões</div>
            </div>
          </Link>
        </div>
      </section>

      {roots.map((cat) => {
        const subs = subsOf(cat.slug);
        const direct = booksOf(cat.slug, null);
        const total = booksOf(cat.slug).length;
        if (total === 0 && subs.length === 0) {
          return (
            <section key={cat.slug} className="mb-8">
              <h2 className="font-serif text-2xl font-semibold mb-4">{cat.icon} {cat.label}</h2>
              <div className="p-8 rounded-2xl bg-gradient-card border border-border text-center text-sm text-muted-foreground">Em breve</div>
            </section>
          );
        }
        return (
          <section key={cat.slug} className="mb-12">
            <h2 className="font-serif text-2xl font-semibold mb-5">{cat.icon} {cat.label}</h2>
            {direct.length > 0 && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-5 mb-6">
                {direct.map(renderCard)}
              </div>
            )}
            {subs.map((sub) => {
              const sb = booksOf(cat.slug, sub.slug);
              if (sb.length === 0) return null;
              return (
                <div key={sub.slug} className="mb-6">
                  <h3 className="font-serif text-lg font-semibold mb-3 text-muted-foreground">{sub.icon} {sub.label}</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
                    {sb.map(renderCard)}
                  </div>
                </div>
              );
            })}
          </section>
        );
      })}
    </div>
  );
}
