import { createFileRoute, Link } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth-context";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { BookCover, BookShelf } from "@/components/book-cover";
import {
  BookOpen, Heart, Sparkles, Library, Music2, BookMarked,
  HandHelping, Trophy, Ticket, Users, Share2, MoreHorizontal,
  Flame, Clock, Star, Search, Play, ArrowRight, Video,
} from "lucide-react";
import { VideoCard } from "@/components/video/video-card";
import type { VideoChannel, Video as VideoType } from "@/lib/video-channels";
import { DEVOTIONALS } from "@/lib/content";
import heroImg from "@/assets/home-hero.jpg";
import logoImg from "@/assets/viva-leitura-logo.png";
import { shareAsImage } from "@/lib/share-image";
import { useTrackActivity } from "@/lib/streak";

export const Route = createFileRoute("/app/")({
  component: Home,
});

const QUICK_LINKS = [
  { to: "/app/biblioteca", icon: Library, label: "Biblioteca" },
  { to: "/app/biblia", icon: BookOpen, label: "Bíblia" },
  { to: "/app/harpa", icon: Music2, label: "Harpa" },
  { to: "/app/devocionais", icon: Heart, label: "Devocionais" },
  { to: "/app/pregacoes", icon: BookMarked, label: "Anotações" },
  { to: "/app/streaming", icon: Video, label: "Streaming" },
  { to: "/app/intimidade", icon: Sparkles, label: "Intimidade" },
  { to: "/app/oracao", icon: HandHelping, label: "Pedido de Oração" },
  { to: "/app/conquistas", icon: Trophy, label: "Conquistas" },
  { to: "/app/rifas", icon: Ticket, label: "Rifas" },
  { to: "/app/celulas", icon: Users, label: "Células" },
] as const;

function Home() {
  useTrackActivity("open");
  const { user } = useAuth();

  const { data: profile } = useQuery({
    queryKey: ["profile", user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("profiles")
        .select("display_name, avatar_url")
        .eq("id", user!.id)
        .maybeSingle();
      return data as { display_name: string | null; avatar_url: string | null } | null;
    },
    enabled: !!user,
  });

  const { data: sub } = useQuery({
    queryKey: ["sub", user?.id],
    queryFn: async () => {
      const { data } = await supabase.from("subscriptions").select("*").eq("user_id", user!.id).maybeSingle();
      return data;
    },
    enabled: !!user,
  });

  const { data: allBooks } = useQuery({
    queryKey: ["home-books"],
    queryFn: async () => {
      const { data } = await supabase
        .from("books")
        .select("id,title,author,cover_url,is_exclusive,category,created_at")
        .eq("is_active", true)
        .order("created_at", { ascending: false });
      return data ?? [];
    },
  });

  const { data: continueReading } = useQuery({
    queryKey: ["continue-reading", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase
        .from("reading_progress")
        .select("book_id, current_position, updated_at, books!inner(id,title,author,cover_url,is_exclusive)")
        .eq("user_id", user!.id)
        .order("updated_at", { ascending: false })
        .limit(10);
      return data ?? [];
    },
  });

  const { data: topReadIds } = useQuery({
    queryKey: ["home-top-read"],
    queryFn: async () => {
      const { data } = await supabase.from("reading_progress").select("book_id");
      const m = new Map<string, number>();
      (data ?? []).forEach((r: any) => m.set(r.book_id, (m.get(r.book_id) ?? 0) + 1));
      return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([id]) => id);
    },
  });

  const { data: homeChannels } = useQuery({
    queryKey: ["home-channels"],
    queryFn: async () => {
      const { data: channels } = await supabase
        .from("video_channels" as any)
        .select("*")
        .eq("is_active", true)
        .eq("show_on_home", true)
        .order("display_order", { ascending: true });
      const list = (channels ?? []) as unknown as VideoChannel[];
      const out: { channel: VideoChannel; videos: VideoType[] }[] = [];
      for (const ch of list) {
        const { data: vids } = await supabase
          .from("sermons" as any)
          .select("id,title,preacher,category,cover_url,youtube_id,youtube_kind,duration_minutes,is_featured")
          .eq("channel_id", ch.id)
          .eq("status", "published")
          .order("is_featured", { ascending: false })
          .order("display_order", { ascending: false })
          .order("created_at", { ascending: false })
          .limit(10);
        const videos = (vids ?? []) as unknown as VideoType[];
        if (videos.length) out.push({ channel: ch, videos });
      }
      return out;
    },
  });

  const dayKey = Math.floor(Date.now() / 86400000);
  const devOfDay = DEVOTIONALS[dayKey % DEVOTIONALS.length];
  const verseOfDay = DEVOTIONALS[(dayKey * 7 + 3) % DEVOTIONALS.length];

  const trialDaysLeft = sub?.trial_ends_at
    ? Math.max(0, Math.ceil((new Date(sub.trial_ends_at).getTime() - Date.now()) / 86400000))
    : 0;

  const NEW_DAYS = 30 * 24 * 60 * 60 * 1000;
  const newBooks = (allBooks ?? []).filter((b) => Date.now() - new Date(b.created_at).getTime() < NEW_DAYS).slice(0, 12);
  const topBooks = (topReadIds ?? []).map((id) => allBooks?.find((b) => b.id === id)).filter(Boolean).slice(0, 12) as any[];

  const readCategories = new Set(
    (continueReading ?? []).map((r: any) => r.books?.category).filter(Boolean),
  );
  const recommended = (allBooks ?? [])
    .filter((b) => !((continueReading ?? []).some((r: any) => r.book_id === b.id)))
    .sort((a, b) => {
      const aMatch = readCategories.has(a.category) ? 1 : 0;
      const bMatch = readCategories.has(b.category) ? 1 : 0;
      return bMatch - aMatch;
    })
    .slice(0, 12);

  const current = (continueReading ?? [])[0] as any | undefined;
  const currentProgress = current?.current_position
    ? Math.min(100, Math.round((current.current_position ?? 0)))
    : 8;

  const firstName = (profile?.display_name ?? "leitor").split(" ")[0];
  const initial = firstName.charAt(0).toUpperCase();
  const devMinutes = Math.max(3, Math.round((devOfDay.reflection?.length ?? 600) / 250));

  return (
    <div className="cinematic-surface min-h-screen -mt-px">
      <div className="container max-w-6xl mx-auto px-4 pb-16">
        {/* 1. HERO */}
        <section className="relative -mx-4 mb-8 overflow-hidden sm:rounded-b-[36px] animate-fade-in">
          <div className="relative h-[340px] sm:h-[420px]">
            <img
              src={heroImg}
              alt="Bíblia aberta com luz dourada"
              width={1600}
              height={896}
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-black/55 to-[oklch(0.08_0.02_260)]" />
            <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-transparent to-transparent" />

            {/* Top bar */}
            <div className="relative z-10 flex items-center justify-between px-5 pt-6 sm:px-8">
              <div className="w-10" aria-hidden="true" />
              <div className="flex items-center gap-2">
                <Link
                  to="/app/biblioteca"
                  aria-label="Pesquisar"
                  className="w-10 h-10 rounded-full glass-card flex items-center justify-center text-white hover:text-gold transition-colors active:scale-95"
                >
                  <Search size={18} />
                </Link>
                <Link
                  to="/app/perfil"
                  aria-label="Meu perfil"
                  className="w-10 h-10 rounded-full overflow-hidden ring-2 ring-gold/60 shadow-gold hover:scale-105 transition-transform"
                >
                  {profile?.avatar_url ? (
                    <img src={profile.avatar_url} alt={firstName} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-gradient-gold text-gold-foreground flex items-center justify-center font-bold">
                      {initial}
                    </div>
                  )}
                </Link>
              </div>
            </div>

            {/* Logo + tagline */}
            <div className="absolute inset-x-0 bottom-0 p-6 sm:p-9 text-white text-center">
              <img
                src={logoImg}
                alt="Viva Leitura"
                width={1024}
                height={1024}
                className="mx-auto w-40 sm:w-52 h-auto drop-shadow-[0_8px_30px_rgba(212,175,55,0.45)] animate-float-soft"
              />
              <p className="mt-3 text-sm sm:text-base text-white/80 max-w-xl mx-auto">
                Que sua leitura hoje seja luz para os seus passos.
              </p>
            </div>
          </div>
        </section>

        {/* Trial banner */}
        {sub?.status === "trial" && (
          <div className="mb-8 p-4 rounded-2xl glass-card-gold flex items-center justify-between flex-wrap gap-3 animate-fade-in">
            <div className="text-sm text-white">
              <strong className="text-gold">Período de teste:</strong>
              <span> {trialDaysLeft} {trialDaysLeft === 1 ? "dia restante" : "dias restantes"}</span>
            </div>
            <Link
              to="/app/perfil"
              className="text-xs font-semibold px-4 py-2 rounded-full bg-gold text-gold-foreground hover:scale-105 active:scale-95 transition-transform"
            >
              Ativar assinatura
            </Link>
          </div>
        )}

        {/* 2. CONTINUE LENDO — card grande */}
        {current && (
          <section className="mb-10 animate-fade-in">
            <div className="flex items-center justify-between mb-3 px-1">
              <h2 className="font-serif text-lg sm:text-xl font-semibold flex items-center gap-2 text-white">
                <Clock size={18} className="text-gold" /> Continue lendo
              </h2>
            </div>
            <Link
              to="/app/livro/$id"
              params={{ id: current.books.id }}
              className="group block glass-card rounded-3xl p-4 sm:p-5 hover:glow-gold transition-all duration-500"
            >
              <div className="flex gap-4 sm:gap-6 items-stretch">
                {/* Cover */}
                <div className="relative shrink-0 w-24 sm:w-32 [perspective:1000px]">
                  <div className="aspect-[5/8] rounded-xl overflow-hidden shadow-[0_20px_40px_-15px_rgb(0_0_0/0.7)] transition-transform duration-500 group-hover:[transform:rotateY(-8deg)_rotateX(4deg)]">
                    {current.books.cover_url ? (
                      <img src={current.books.cover_url} alt={current.books.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full bg-gradient-hero flex items-center justify-center text-4xl">📕</div>
                    )}
                    <div className="pointer-events-none absolute inset-y-0 left-0 w-[3px] bg-gradient-to-r from-black/50 to-transparent" />
                  </div>
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0 flex flex-col justify-between text-white">
                  <div>
                    <div className="text-[10px] font-bold tracking-[0.25em] uppercase text-gold/90">
                      Continuando
                    </div>
                    <h3 className="font-serif text-xl sm:text-2xl font-bold mt-1 line-clamp-2">
                      {current.books.title}
                    </h3>
                    {current.books.author && (
                      <p className="text-xs sm:text-sm text-white/60 mt-0.5 line-clamp-1">
                        {current.books.author}
                      </p>
                    )}
                  </div>

                  <div className="mt-3 sm:mt-4">
                    <div className="flex items-center justify-between text-[11px] text-white/70 mb-1.5">
                      <span>Progresso</span>
                      <span className="font-semibold text-gold">{currentProgress}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full bg-gradient-gold rounded-full transition-all"
                        style={{ width: `${currentProgress}%` }}
                      />
                    </div>

                    <div className="mt-4 flex items-center justify-end">
                      <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gold text-gold-foreground text-xs sm:text-sm font-semibold shadow-gold group-hover:scale-105 transition-transform">
                        <Play size={14} fill="currentColor" /> Continuar leitura
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </Link>
          </section>
        )}

        {/* 3. VERSÍCULO DO DIA */}
        <section className="mb-10 animate-fade-in">
          <div className="relative max-w-2xl mx-auto rounded-3xl p-7 sm:p-9 glass-card animate-glow-pulse text-center">
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-gold text-gold-foreground text-[10px] font-bold tracking-[0.25em] uppercase shadow-gold">
              Versículo do dia
            </div>

            <blockquote className="font-serif italic text-xl sm:text-2xl leading-snug text-white drop-shadow mt-2">
              "{verseOfDay.verse}"
            </blockquote>
            <div className="mt-4 font-serif text-gold text-base sm:text-lg font-semibold tracking-wide">
              {verseOfDay.verse_reference}
            </div>

            <div className="mt-6 flex items-center justify-center gap-2">
              <Link
                to="/app/biblia/marcados"
                className="w-10 h-10 rounded-full glass-card flex items-center justify-center text-white hover:text-gold transition-colors"
                aria-label="Favoritar"
              >
                <Heart size={16} />
              </Link>
              <button
                type="button"
                onClick={() =>
                  shareAsImage({
                    kind: "Versículo do dia",
                    body: verseOfDay.verse,
                    reference: verseOfDay.verse_reference,
                    fileBase: `versiculo-${dayKey}`,
                  })
                }
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-gold text-gold-foreground text-xs font-semibold shadow-gold hover:scale-105 active:scale-95 transition-transform"
              >
                <Share2 size={14} /> Compartilhar
              </button>
              <Link
                to="/app/devocionais/$id"
                params={{ id: devOfDay.id }}
                className="w-10 h-10 rounded-full glass-card flex items-center justify-center text-white hover:text-gold transition-colors"
                aria-label="Mais"
              >
                <MoreHorizontal size={16} />
              </Link>
            </div>
          </div>
        </section>

        {/* 4. DEVOCIONAL DO DIA — Spotify style */}
        <section className="mb-12 animate-fade-in">
          <Link
            to="/app/devocionais/$id"
            params={{ id: devOfDay.id }}
            className="group block glass-card rounded-3xl overflow-hidden hover:glow-gold transition-all duration-500"
          >
            <div className="flex items-stretch gap-4 p-4 sm:p-5">
              {/* Art */}
              <div className="relative w-24 h-24 sm:w-28 sm:h-28 shrink-0 rounded-2xl bg-gradient-gold flex items-center justify-center shadow-gold overflow-hidden">
                <Heart size={36} className="text-gold-foreground drop-shadow" fill="currentColor" />
                <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent" />
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0 flex flex-col justify-between text-white">
                <div>
                  <div className="text-[10px] font-bold tracking-[0.25em] uppercase text-gold/90">
                    Devocional de hoje
                  </div>
                  <h3 className="font-serif text-lg sm:text-xl font-bold mt-0.5 line-clamp-1">
                    {devOfDay.theme}
                  </h3>
                  <p className="text-xs text-white/60 mt-0.5 line-clamp-1 italic">
                    {devOfDay.verse_reference}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-3 mt-2">
                  <div className="flex items-center gap-1.5 text-[11px] text-white/70">
                    <Clock size={12} /> {devMinutes} min
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gold text-gold-foreground text-xs font-semibold shadow-gold group-hover:scale-105 transition-transform">
                    <Play size={12} fill="currentColor" /> Ler agora
                  </span>
                </div>
              </div>
            </div>
            <div className="h-1 bg-white/10">
              <div className="h-full bg-gradient-gold" style={{ width: "12%" }} />
            </div>
          </Link>
        </section>

        {/* 5. SHELVES — Mais lidos / Continue / Novos / Recomendados */}
        <div className="text-white">
          {(continueReading?.length ?? 0) > 1 && (
            <BookShelf title="Continue lendo" icon={<Clock size={20} className="text-gold" />} viewAllTo="/app/biblioteca">
              {continueReading!.map((r: any) => (
                <BookCover
                  key={r.book_id}
                  id={r.books.id}
                  title={r.books.title}
                  author={r.books.author}
                  cover={r.books.cover_url}
                  size="md"
                  progress={r.current_position ? Math.min(1, (r.current_position ?? 0) / 100) : 0.1}
                  eager
                />
              ))}
            </BookShelf>
          )}

          {topBooks.length > 0 && (
            <BookShelf title="Mais lidos" icon={<Flame size={20} className="text-destructive" />} viewAllTo="/app/biblioteca">
              {topBooks.map((b) => (
                <BookCover
                  key={b.id} id={b.id} title={b.title} author={b.author} cover={b.cover_url}
                  size="md" badge="Mais lido"
                />
              ))}
            </BookShelf>
          )}

          {newBooks.length > 0 && (
            <BookShelf title="Novos ebooks" icon={<Sparkles size={20} className="text-gold" />} viewAllTo="/app/biblioteca">
              {newBooks.map((b) => (
                <BookCover
                  key={b.id} id={b.id} title={b.title} author={b.author} cover={b.cover_url}
                  size="md" badge="Novo"
                />
              ))}
            </BookShelf>
          )}

          {recommended.length > 0 && (
            <BookShelf title="Recomendados para você" icon={<Star size={20} className="text-gold" />} viewAllTo="/app/biblioteca">
              {recommended.map((b) => (
                <BookCover
                  key={b.id} id={b.id} title={b.title} author={b.author} cover={b.cover_url}
                  size="md"
                />
              ))}
            </BookShelf>
          )}
        </div>

        {/* Canais de vídeo em destaque (dinâmicos) */}
        {homeChannels?.map(({ channel, videos }) => (
          <section key={channel.id} className="mb-12 animate-fade-in">
            <div className="flex items-center justify-between mb-3 px-1">
              <h2 className="font-serif text-lg sm:text-xl font-semibold flex items-center gap-2 text-white">
                <Video size={20} style={{ color: channel.accent_color || undefined }} className={channel.accent_color ? "" : "text-gold"} />
                {channel.name} em destaque
              </h2>
              <Link to="/app/canal/$slug" params={{ slug: channel.slug }} className="text-xs text-gold hover:underline">
                Ver todos
              </Link>
            </div>
            <div className="flex gap-4 overflow-x-auto pb-3 -mx-4 px-4 snap-x [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {videos.map((v) => (
                <VideoCard key={v.id} video={v} channelSlug={channel.slug} accentColor={channel.accent_color} />
              ))}
            </div>
          </section>
        ))}

        {/* 6. COMUNIDADE CTA */}
        <section className="mb-12 animate-fade-in">
          <Link
            to="/app/comunidade"
            className="group relative block overflow-hidden rounded-3xl glass-card p-6 sm:p-8 hover:glow-gold transition-all duration-500"
          >
            <div
              aria-hidden="true"
              className="absolute -top-20 -right-16 w-72 h-72 rounded-full opacity-40 blur-3xl bg-gradient-gold pointer-events-none"
            />
            <div className="relative flex items-center gap-5">
              <div className="hidden sm:flex w-16 h-16 rounded-2xl bg-gradient-gold items-center justify-center shadow-gold shrink-0">
                <Users size={28} className="text-gold-foreground" />
              </div>
              <div className="flex-1 text-white">
                <div className="text-[10px] font-bold tracking-[0.25em] uppercase text-gold/90">
                  Comunidade
                </div>
                <h3 className="font-serif text-xl sm:text-2xl font-bold mt-1">
                  Compartilhe sua leitura
                </h3>
                <p className="text-sm text-white/70 mt-1 max-w-md">
                  Conecte-se com outros leitores, compartilhe trechos e fortaleça sua fé em comunidade.
                </p>
              </div>
              <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gold text-gold-foreground text-xs sm:text-sm font-semibold shadow-gold group-hover:scale-105 transition-transform shrink-0">
                Entrar agora <ArrowRight size={14} />
              </span>
            </div>
          </Link>
        </section>

        {/* Explorar */}
        <h2 className="font-serif text-xl font-bold mb-4 text-white">Explorar</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 mb-10">
          {QUICK_LINKS.map(({ to, icon: I, label }) => (
            <Link
              key={to}
              to={to}
              className="p-4 rounded-2xl glass-card hover:glow-gold hover:-translate-y-0.5 transition-all flex flex-col items-center text-center gap-2 text-white"
            >
              <div className="w-11 h-11 rounded-xl bg-gradient-gold text-gold-foreground flex items-center justify-center shadow-gold">
                <I size={20} />
              </div>
              <div className="font-medium text-sm">{label}</div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
