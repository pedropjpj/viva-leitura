import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth-context";
import { BookOpen, Home, Library, Sparkles, User, Heart, LogOut, Shield, Music2, BookMarked, HandHelping, Trophy, Ticket, Users, Zap, Church, LifeBuoy, MessageCircle, Video } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ReactNode, useEffect } from "react";
import { NotificationsBell } from "@/components/notifications-bell";
import { applyNavOverrides, type NavOverride } from "@/lib/nav-config";

const ICONS: Record<string, any> = {
  home: Home,
  users: Users,
  message: MessageCircle,
  user: User,
  library: Library,
  bible: BookOpen,
  music: Music2,
  heart: Heart,
  bookmark: BookMarked,
  video: Video,
  sparkles: Sparkles,
  hand: HandHelping,
  trophy: Trophy,
  ticket: Ticket,
  church: Church,
  support: LifeBuoy,
};

export function AppShell({ children }: { children: ReactNode }) {
  const { user, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const { data: isAdmin } = useQuery({
    queryKey: ["is-admin", user?.id],
    queryFn: async () => {
      if (!user) return false;
      const { data } = await supabase.from("user_roles").select("role").eq("user_id", user.id).eq("role", "admin").maybeSingle();
      return !!data;
    },
    enabled: !!user,
  });

  const { data: profile } = useQuery({
    queryKey: ["shell-profile", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from("profiles").select("display_name").eq("id", user!.id).maybeSingle();
      return data;
    },
  });

  const { data: navConfig } = useQuery({
    queryKey: ["nav-config"],
    queryFn: async () => {
      const { data } = await supabase.from("app_settings").select("nav_config").eq("id", 1).maybeSingle();
      return ((data?.nav_config as any)?.items ?? null) as NavOverride[] | null;
    },
    staleTime: 60_000,
  });

  // Canais de vídeo agora vivem dentro da aba Streaming — não são adicionados
  // ao menu principal. O admin organiza tudo em "Organizar Interface do App".
  const NAV = applyNavOverrides(navConfig)
    .filter((n) => !n.hidden)
    .filter((n) => !n.to.startsWith("/app/canal/")) // canais só dentro de Streaming
    .map((n) => ({ to: n.to, label: n.label, icon: ICONS[n.iconKey] ?? Home, exact: n.exact }));

  const { data: rolesInfo } = useQuery({
    queryKey: ["roles-info", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const [{ data: led }, { data: mem }, { data: roles }] = await Promise.all([
        supabase.from("cells" as any).select("id").eq("leader_id", user!.id).maybeSingle(),
        supabase.from("cell_members" as any).select("cell_id").eq("user_id", user!.id).maybeSingle(),
        supabase.from("user_roles").select("role").eq("user_id", user!.id),
      ]);
      const r = (roles ?? []).map((x) => x.role);
      const isLeader = r.includes("leader");
      const isPastor = r.includes("pastor" as any);
      return {
        hasCell: !!led || !!mem || isLeader,
        isStaff: isLeader || isPastor,
      };
    },
  });

  // Contagem de mensagens não lidas (para o ponto vermelho na aba Mensagens)
  const { data: unreadDms = 0, refetch: refetchUnread } = useQuery({
    queryKey: ["unread-dms", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { count } = await supabase
        .from("direct_messages")
        .select("id", { count: "exact", head: true })
        .eq("recipient_id", user!.id)
        .is("read_at", null);
      return count ?? 0;
    },
  });

  const onMessagesRoute = location.pathname.startsWith("/app/mensagens");

  const navItems = [
    ...NAV,
    ...(rolesInfo?.isStaff && !isAdmin ? [{ to: "/app/oracoes-recebidas", label: "Pedidos", icon: Shield, exact: false }] : []),
  ];

  // Inscrição Web Push (VAPID) — notificações de mensagem agora são entregues pelo SW (push),
  // não criamos mais Notification do navegador a partir do realtime.
  useEffect(() => {
    if (!user || typeof window === "undefined" || !("Notification" in window)) return;
    (async () => {
      const { canUseWebPush, ensurePushSubscription } = await import("@/lib/push-subscribe");
      if (!canUseWebPush()) return;
      if (Notification.permission === "default") {
        try { await Notification.requestPermission(); } catch {}
      }
      if (Notification.permission === "granted") {
        ensurePushSubscription(user.id);
      }
    })();

    // Atualiza o contador de não lidas em tempo real
    const ch = supabase
      .channel(`dm-unread-${user.id}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "direct_messages", filter: `recipient_id=eq.${user.id}` },
        () => { refetchUnread(); }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "direct_messages", filter: `recipient_id=eq.${user.id}` },
        () => { refetchUnread(); }
      )
      .subscribe();
    return () => { supabase.removeChannel(ch); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  // Ao entrar na aba de mensagens, força refetch para zerar o ponto após leitura
  useEffect(() => { if (onMessagesRoute) refetchUnread(); }, [onMessagesRoute, location.pathname, refetchUnread]);

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row">
      {/* Sidebar (desktop) */}
      <aside className="hidden md:flex w-64 bg-sidebar text-sidebar-foreground flex-col p-6 sticky top-0 h-screen">
        <div className="flex items-center justify-between gap-2 mb-10">
          <Link to="/app" className="flex items-center gap-2 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-gradient-gold flex items-center justify-center text-xl shrink-0">📖</div>
            <div className="min-w-0">
              <div className="font-serif text-xl font-bold truncate">Viva Leitura</div>
              <div className="text-xs text-sidebar-foreground/60 truncate">Biblioteca cristã</div>
            </div>
          </Link>
          <NotificationsBell />
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto -mr-2 pr-2">
          {navItems.map((item) => {
            const active = item.exact ? location.pathname === item.to : location.pathname.startsWith(item.to);
            const Icon = item.icon;
            const showDot = item.to === "/app/mensagens" && unreadDms > 0 && !onMessagesRoute;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors ${active ? "bg-sidebar-accent text-gold" : "hover:bg-sidebar-accent/60"}`}
              >
                <span className="relative inline-flex">
                  <Icon size={18} />
                  {showDot && <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-destructive ring-2 ring-sidebar" />}
                </span>
                <span className="text-sm font-medium">{item.label}</span>
              </Link>
            );
          })}
          {isAdmin && (
            <Link to="/app/admin" className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors ${location.pathname.startsWith("/app/admin") ? "bg-sidebar-accent text-gold" : "hover:bg-sidebar-accent/60"}`}>
              <Shield size={18} /> <span className="text-sm font-medium">Admin</span>
            </Link>
          )}
        </nav>
        <div className="space-y-1 pt-4 border-t border-sidebar-border">
          <Link to="/app/perfil" className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-sidebar-accent/60">
            <User size={18} /> <span className="text-sm">Meu perfil</span>
          </Link>
          <button
            onClick={async () => { await signOut(); navigate({ to: "/" }); }}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-sidebar-accent/60 text-sm"
          >
            <LogOut size={18} /> Sair
          </button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="md:hidden sticky top-0 z-40 bg-background border-b border-border px-5 pt-[calc(env(safe-area-inset-top)+12px)] pb-3">
        <div className="flex items-center gap-6 text-base mb-3">
          <Link to="/app" className={`font-bold relative pb-1.5 ${location.pathname === "/app" ? "text-foreground after:content-[''] after:absolute after:left-0 after:right-2 after:bottom-0 after:h-[3px] after:rounded-full after:bg-destructive" : "text-muted-foreground/70 font-medium"}`}>Hoje</Link>
          <Link to="/app/comunidade" className={`font-bold relative pb-1.5 ${location.pathname.startsWith("/app/comunidade") ? "text-foreground after:content-[''] after:absolute after:left-0 after:right-2 after:bottom-0 after:h-[3px] after:rounded-full after:bg-destructive" : "text-muted-foreground/70 font-medium"}`}>Comunidade</Link>
        </div>
        <div className="flex items-end justify-between gap-3">
          <Link to="/app" className="min-w-0 flex-1 flex items-center gap-2">
            <span className="text-2xl">📖</span>
            <h1 className="font-serif font-bold text-2xl tracking-tight truncate">Viva Leitura</h1>
          </Link>
          <div className="flex items-center gap-3 pb-1 shrink-0">
            <button type="button" className="flex items-center gap-1 text-foreground" aria-label="Sequência">
              <Zap size={22} strokeWidth={2.2} />
              <span className="text-xs font-semibold">1</span>
            </button>
            <NotificationsBell />
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="flex-1 pb-28 md:pb-6">{children}</main>

      {/* Bottom nav (mobile) — pill flutuante */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-50 px-3 pb-[calc(env(safe-area-inset-bottom)+10px)] pt-2 pointer-events-none">
        <div className="pointer-events-auto mx-auto max-w-md bg-card/95 backdrop-blur border border-border rounded-full shadow-elegant flex overflow-x-auto px-2 py-2 gap-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {navItems.map((item) => {
            const active = (item as any).exact ? location.pathname === item.to : location.pathname.startsWith(item.to);
            const Icon = item.icon;
            const showDot = item.to === "/app/mensagens" && unreadDms > 0 && !onMessagesRoute;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`shrink-0 flex flex-col items-center justify-center gap-1 px-3 py-2 rounded-full transition-colors min-w-[68px] ${active ? "bg-muted text-foreground" : "text-foreground/70 hover:text-foreground"}`}
              >
                <span className="relative inline-flex">
                  <Icon size={22} strokeWidth={active ? 2.4 : 2} />
                  {showDot && <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-destructive ring-2 ring-card" />}
                </span>
                <span className="text-[11px] font-medium leading-none">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-4 mb-8">
      <div>
        <h1 className="font-serif text-3xl md:text-4xl font-bold">{title}</h1>
        {subtitle && <p className="text-muted-foreground mt-1">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
