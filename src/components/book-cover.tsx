import { Link } from "@tanstack/react-router";
import { BookOpen, Clock, Bookmark, BookmarkCheck, Flame } from "lucide-react";
import { cn } from "@/lib/utils";

export type BookCoverProps = {
  id: string;
  title: string;
  author?: string;
  cover: string | null;
  fallback?: string;
  category?: string;
  minutes?: number;
  badge?: string | null;
  favored?: boolean;
  onFav?: () => void;
  /** show metadata block under the cover */
  showMeta?: boolean;
  /** width preset for horizontal shelves */
  size?: "sm" | "md" | "lg";
  progress?: number; // 0-1
  eager?: boolean;
};

const SIZE = {
  sm: "w-28 sm:w-32",
  md: "w-36 sm:w-40",
  lg: "w-full",
};

/**
 * Premium ebook cover (Kindle/Netflix style).
 * - 1600x2560 vertical aspect (5/8)
 * - soft layered shadow + 3D tilt on hover
 * - press-down animation on tap
 * - rounded corners, gradient fallback, lazy load
 */
export function BookCover({
  id, title, author, cover, fallback = "📕", category, minutes, badge,
  favored, onFav, showMeta = true, size = "lg", progress, eager,
}: BookCoverProps) {
  return (
    <div className={cn("group relative shrink-0", SIZE[size])}>
      <Link to="/app/livro/$id" params={{ id }} className="block [perspective:1000px]">
        <div
          className={cn(
            "relative aspect-[5/8] rounded-xl overflow-hidden bg-muted",
            "shadow-[0_10px_30px_-10px_rgb(0_0_0/0.45),0_4px_10px_-4px_rgb(0_0_0/0.25)]",
            "transition-all duration-300 ease-out will-change-transform",
            "group-hover:-translate-y-1.5 group-hover:shadow-[0_22px_45px_-15px_rgb(0_0_0/0.55),0_8px_18px_-6px_rgb(0_0_0/0.35)]",
            "group-hover:[transform:translateY(-6px)_rotateX(4deg)_rotateY(-4deg)]",
            "active:scale-[0.97] active:transition-transform active:duration-100",
          )}
        >
          {cover ? (
            <img
              src={cover}
              alt={title}
              loading={eager ? "eager" : "lazy"}
              decoding="async"
              className="absolute inset-0 w-full h-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-hero flex items-center justify-center text-6xl">{fallback}</div>
          )}

          {/* glossy edge highlight */}
          <div className="pointer-events-none absolute inset-y-0 left-0 w-[3px] bg-gradient-to-r from-black/40 to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-b from-white/25 to-transparent" />

          {/* hover shine */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/5 to-white/15 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

          {/* dark gradient on hover for action button */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

          {badge && (
            <span className={cn(
              "absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider shadow-md backdrop-blur",
              badge === "Mais lido" ? "bg-destructive/90 text-destructive-foreground" :
              badge === "Novo" ? "bg-gold text-gold-foreground" :
              "bg-primary/90 text-primary-foreground"
            )}>
              {badge === "Mais lido" ? <span className="inline-flex items-center gap-1"><Flame size={10} /> {badge}</span> : badge}
            </span>
          )}

          {/* progress bar */}
          {typeof progress === "number" && progress > 0 && (
            <div className="absolute bottom-0 inset-x-0 h-1 bg-black/40">
              <div className="h-full bg-gold" style={{ width: `${Math.min(100, progress * 100)}%` }} />
            </div>
          )}

          {/* hover CTA */}
          <div className="absolute bottom-0 inset-x-0 p-2 opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all">
            <span className="block text-center bg-gold text-gold-foreground rounded-lg py-1.5 text-xs font-semibold inline-flex items-center justify-center gap-1 w-full">
              <BookOpen size={12} /> Ler agora
            </span>
          </div>
        </div>
      </Link>

      {onFav && (
        <button
          onClick={onFav}
          aria-label={favored ? "Remover dos favoritos" : "Salvar"}
          className="absolute top-2 right-2 w-8 h-8 rounded-full bg-background/85 backdrop-blur flex items-center justify-center shadow-md hover:scale-110 active:scale-95 transition-transform"
        >
          {favored ? <BookmarkCheck size={14} className="text-gold fill-gold" /> : <Bookmark size={14} />}
        </button>
      )}

      {showMeta && (
        <div className="mt-3 px-0.5">
          <div className="font-serif font-semibold text-sm leading-tight line-clamp-2">{title}</div>
          {author && <div className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{author}</div>}
          {(category || !!minutes) && (
            <div className="flex items-center gap-2 mt-1.5 text-[10px] text-muted-foreground">
              {category && <span className="px-1.5 py-0.5 rounded bg-muted">{category}</span>}
              {!!minutes && minutes > 0 && (
                <span className="inline-flex items-center gap-1"><Clock size={10} /> {minutes} min</span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** Horizontal scrolling shelf, Netflix-style. */
export function BookShelf({
  title, icon, children, viewAllTo,
}: {
  title: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  viewAllTo?: string;
}) {
  return (
    <section className="mb-10">
      <div className="flex items-center justify-between mb-4 px-1">
        <h2 className="font-serif text-xl sm:text-2xl font-semibold flex items-center gap-2">
          {icon}{title}
        </h2>
        {viewAllTo && (
          <Link to={viewAllTo} className="text-xs font-medium text-muted-foreground hover:text-foreground">
            Ver tudo →
          </Link>
        )}
      </div>
      <div className="flex gap-4 overflow-x-auto pb-4 -mx-4 px-4 snap-x snap-mandatory scrollbar-hide [perspective:1200px]">
        {children}
      </div>
    </section>
  );
}
