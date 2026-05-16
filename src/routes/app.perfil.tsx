import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth-context";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useEffect, useMemo, useState } from "react";
import {
  Shield, LogOut, CheckCircle2, AlertCircle, Receipt, Crown, Camera, UserPlus, Church, Bookmark,
  HandHelping, Heart, Medal, BookMarked, Trophy, ChevronRight,
} from "lucide-react";
import { ACHIEVEMENTS, AchievementStats } from "@/lib/achievements";
import { BIBLE_BOOKS_PT } from "@/lib/content";
import { StreakBadge } from "@/components/community/streak-badge";
import { useStreak, spiritualLevel } from "@/lib/streak";

export const Route = createFileRoute("/app/perfil")({ component: Profile });

type TabKey = "salvos" | "favoritos" | "conquistas" | "oracoes" | "pregacoes";

function Profile() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [tab, setTab] = useState<TabKey>("salvos");

  const { data: profile } = useQuery({
    queryKey: ["profile-page", user?.id],
    enabled: !!user,
    queryFn: async () => (await supabase.from("profiles").select("display_name, avatar_url").eq("id", user!.id).maybeSingle()).data as { display_name: string | null; avatar_url: string | null } | null,
  });

  const { data: isAdmin } = useQuery({
    queryKey: ["is-admin", user?.id],
    enabled: !!user,
    queryFn: async () => !!(await supabase.from("user_roles").select("role").eq("user_id", user!.id).eq("role", "admin").maybeSingle()).data,
  });

  const { data: sub } = useQuery({
    queryKey: ["sub", user?.id],
    enabled: !!user,
    queryFn: async () => (await supabase.from("subscriptions").select("*").eq("user_id", user!.id).maybeSingle()).data,
  });

  const { data: settings } = useQuery({
    queryKey: ["settings"],
    queryFn: async () => (await supabase.from("app_settings").select("*").eq("id", 1).maybeSingle()).data,
  });

  // Stats para conquistas + medalhas
  const { data: stats } = useQuery<AchievementStats>({
    queryKey: ["achievement-stats", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const uid = user!.id;
      const [bible, prayers, favs, progress] = await Promise.all([
        supabase.from("bible_reading_history").select("id", { count: "exact", head: true }).eq("user_id", uid),
        supabase.from("prayer_requests" as any).select("id", { count: "exact", head: true }).eq("user_id", uid),
        supabase.from("favorites").select("type").eq("user_id", uid),
        supabase.from("reading_progress").select("book_id").eq("user_id", uid),
      ]);
      const favList = (favs.data ?? []) as { type: string }[];
      return {
        bibleChapters: bible.count ?? 0,
        prayerRequests: prayers.count ?? 0,
        devotionalsFav: favList.filter((f) => f.type === "devotional").length,
        hymnsFav: favList.filter((f) => f.type === "hymn").length,
        booksFav: favList.filter((f) => f.type === "book").length,
        booksReading: (progress.data ?? []).length,
        totalFavorites: favList.length,
      };
    },
  });

  const { data: unlocked } = useQuery({
    queryKey: ["achievements-unlocked", user?.id],
    enabled: !!user,
    queryFn: async () => (await supabase.from("user_achievements" as any).select("achievement_key").eq("user_id", user!.id)).data as any as { achievement_key: string }[] | null,
  });
  const unlockedKeys = useMemo(() => new Set((unlocked ?? []).map((u) => u.achievement_key)), [unlocked]);

  // Favoritos
  const { data: favorites } = useQuery({
    queryKey: ["profile-favorites", user?.id],
    enabled: !!user && tab === "favoritos",
    queryFn: async () => {
      const { data } = await supabase.from("favorites").select("id, type, reference_id, metadata, created_at").eq("user_id", user!.id).order("created_at", { ascending: false }).limit(50);
      return data ?? [];
    },
  });

  // Pedidos de oração
  const { data: prayers } = useQuery({
    queryKey: ["profile-prayers", user?.id],
    enabled: !!user && tab === "oracoes",
    queryFn: async () => {
      const { data } = await supabase.from("prayer_requests" as any).select("id, area, message, created_at").eq("user_id", user!.id).order("created_at", { ascending: false }).limit(50);
      return (data ?? []) as any as { id: string; area: string; message: string | null; created_at: string }[];
    },
  });

  // Pregações + anotações
  const { data: notes } = useQuery({
    queryKey: ["profile-notes", user?.id, tab],
    enabled: !!user && (tab === "pregacoes" || tab === "salvos"),
    queryFn: async () => {
      const q = supabase.from("notes").select("id, title, content, context, updated_at").eq("user_id", user!.id).order("updated_at", { ascending: false }).limit(50);
      const { data } = tab === "pregacoes" ? await q.eq("context", "pregacao") : await q;
      return data ?? [];
    },
  });

  // Marcações da Bíblia (localStorage) — para "Salvos"
  const [bibleMarks, setBibleMarks] = useState<{ abbr: string; chapter: number; verse: number }[]>([]);
  useEffect(() => {
    if (tab !== "salvos" || typeof window === "undefined") return;
    const out: { abbr: string; chapter: number; verse: number }[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key?.startsWith("bible-marks:")) continue;
      const [, abbr, ch] = key.split(":");
      try {
        const arr = JSON.parse(localStorage.getItem(key) ?? "[]") as number[];
        for (const v of arr) out.push({ abbr, chapter: parseInt(ch, 10), verse: v });
      } catch {}
    }
    setBibleMarks(out);
  }, [tab]);

  // Realtime sub/pagamentos
  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel(`sub-${user.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "subscriptions", filter: `user_id=eq.${user.id}` }, () => qc.invalidateQueries({ queryKey: ["sub", user.id] }))
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user, qc]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("mp") === "ok") {
      toast.success("Pagamento recebido! Liberando seu acesso…");
      window.history.replaceState({}, "", window.location.pathname);
      let tries = 0;
      const tick = () => { qc.invalidateQueries({ queryKey: ["sub", user?.id] }); tries += 1; if (tries < 12) setTimeout(tick, 2500); };
      tick();
    }
  }, [qc, user?.id]);

  // Avatar upload
  async function uploadAvatar(file: File) {
    if (!user) return;
    const ext = file.name.split(".").pop() || "jpg";
    const path = `${user.id}/${Date.now()}.${ext}`;
    const { error: upErr } = await supabase.storage.from("avatars").upload(path, file, { upsert: true });
    if (upErr) return toast.error("Falha ao enviar imagem");
    const { data } = supabase.storage.from("avatars").getPublicUrl(path);
    await supabase.from("profiles").update({ avatar_url: data.publicUrl }).eq("id", user.id);
    qc.invalidateQueries({ queryKey: ["profile-page", user.id] });
    toast.success("Foto atualizada");
  }

  // Subscription state
  const now = new Date();
  const trialEnd = sub?.trial_ends_at ? new Date(sub.trial_ends_at) : null;
  const periodEnd = sub?.current_period_end ? new Date(sub.current_period_end) : null;
  const trialValid = sub?.status === "trial" && trialEnd && trialEnd > now;
  const activeValid = sub?.status === "active" && (!periodEnd || periodEnd > now);
  const isActive = trialValid || activeValid;
  const fmtDate = (d: Date) => d.toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" });
  const expiresAt = trialValid ? trialEnd : activeValid ? periodEnd : null;
  const blockedReason = !isActive && sub
    ? sub.status === "pending" ? "Pagamento em processamento."
    : (sub.status === "trial" || sub.status === "active") && (trialEnd || periodEnd) ? "Sua assinatura venceu. Renove para continuar."
    : sub.status === "expired" ? "Assinatura vencida."
    : sub.status === "cancelled" ? "Assinatura cancelada." : null
    : null;

  const fullName = profile?.display_name || user?.email?.split("@")[0] || "Usuário";
  const initial = fullName[0]?.toUpperCase() ?? "?";
  const totalUnlocked = unlockedKeys.size;

  const counts = {
    salvos: (notes?.length ?? 0) + bibleMarks.length,
    favoritos: stats?.totalFavorites ?? 0,
    conquistas: totalUnlocked,
    oracoes: stats?.prayerRequests ?? 0,
    pregacoes: 0,
  };

  return (
    <div className="container max-w-3xl mx-auto px-5 pt-6 pb-10">
      {/* Topo: nome grande + avatar */}
      <section className="flex items-start justify-between gap-4 mb-5">
        <div className="min-w-0 flex-1">
          <h1 className="font-serif font-bold text-[40px] leading-[1.05] tracking-tight break-words">
            {fullName}
          </h1>
          <LevelChip />
        </div>
        <label className="relative shrink-0 cursor-pointer group">
          <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && uploadAvatar(e.target.files[0])} />
          <div className="w-24 h-24 rounded-full border-2 border-border flex items-center justify-center overflow-hidden bg-muted">
            {profile?.avatar_url
              ? <img src={profile.avatar_url} alt={fullName} className="w-full h-full object-cover" />
              : <span className="font-serif text-3xl text-muted-foreground">{initial}</span>}
          </div>
          <span className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-card border border-border flex items-center justify-center shadow-sm group-hover:bg-muted">
            <Camera size={15} />
          </span>
        </label>
      </section>

      {/* Chips amigos / igreja */}
      <ProfileSocial userId={user?.id} />

      {/* Atalhos: Salvo, Oração, Doar */}
      <div className="grid grid-cols-3 gap-2.5 mb-4">
        <button onClick={() => setTab("salvos")} className="flex flex-col items-center justify-center gap-1.5 py-4 rounded-2xl border border-border bg-card hover:bg-muted/40 transition-colors">
          <Bookmark size={22} />
          <span className="text-sm font-medium">Salvo</span>
        </button>
        <Link to="/app/oracao" className="flex flex-col items-center justify-center gap-1.5 py-4 rounded-2xl border border-border bg-card hover:bg-muted/40 transition-colors">
          <HandHelping size={22} />
          <span className="text-sm font-medium">Oração</span>
        </Link>
        <Link to="/app/assinatura" className="flex flex-col items-center justify-center gap-1.5 py-4 rounded-2xl border border-border bg-card hover:bg-muted/40 transition-colors">
          <Crown size={22} />
          <span className="text-sm font-medium">Assinar plano</span>
        </Link>
      </div>

      {/* Perseverança real (streak) */}
      <div className="mb-3">
        <StreakBadge />
      </div>

      {/* Medalhas */}
      <Link to="/app/conquistas" className="block rounded-2xl border border-border bg-card p-4 mb-6 hover:bg-muted/30 transition-colors">
        <div className="flex items-center gap-3 mb-3">
          <span className="font-serif text-3xl font-bold leading-none">{totalUnlocked}</span>
          <span className="text-sm text-muted-foreground flex-1">Medalhas</span>
          <Medal size={22} />
        </div>
        <div className="flex gap-3 overflow-x-auto -mx-1 px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {ACHIEVEMENTS.slice(0, 8).map((a) => {
            const v = stats ? a.value(stats) : 0;
            const pct = Math.min(100, Math.round((v / a.goal) * 100));
            const done = unlockedKeys.has(a.key);
            return (
              <div key={a.key} className="shrink-0 w-20 text-center">
                <div className={`w-20 h-20 rounded-full bg-gradient-to-br from-gold-soft to-card border border-border flex items-center justify-center text-3xl ${done ? "" : "grayscale opacity-60"}`}>
                  {a.emoji}
                </div>
                <div className="h-1 bg-muted rounded-full mt-2 overflow-hidden">
                  <div className="h-full bg-destructive" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </Link>

      {/* Atividade — Tabs */}
      <h2 className="font-serif text-2xl font-bold mb-3">Atividade</h2>
      <div className="flex gap-2 overflow-x-auto -mx-5 px-5 pb-2 mb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {([
          ["salvos", "Salvos"],
          ["favoritos", "Favoritos"],
          ["conquistas", "Conquistas"],
          ["oracoes", "Orações"],
          ["pregacoes", "Pregações"],
        ] as [TabKey, string][]).map(([key, label]) => {
          const active = tab === key;
          const c = counts[key];
          return (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`shrink-0 px-4 py-2 rounded-full text-sm font-medium border transition-colors ${active ? "bg-foreground text-background border-foreground" : "border-border text-foreground/80 hover:bg-muted"}`}
            >
              {label} {c > 0 && <span className={active ? "opacity-80" : "opacity-60"}>({c})</span>}
            </button>
          );
        })}
      </div>

      <section className="min-h-[120px]">
        {tab === "salvos" && (
          <div className="space-y-2">
            {bibleMarks.length === 0 && (notes?.length ?? 0) === 0 && <Empty text="Nada salvo ainda." />}
            {bibleMarks.map((m, i) => {
              const name = BIBLE_BOOKS_PT.find((b) => b.abbr === m.abbr)?.name ?? m.abbr;
              return (
                <Link key={`bm-${i}`} to="/app/biblia/$book/$chapter" params={{ book: m.abbr, chapter: String(m.chapter) }} search={{ v: m.verse }} className="flex items-center gap-3 p-3 rounded-xl border border-border bg-card hover:bg-muted/30">
                  <div className="w-9 h-9 rounded-lg bg-gold-soft flex items-center justify-center text-gold"><BookMarked size={16} /></div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm">{name} {m.chapter}:{m.verse}</div>
                    <div className="text-xs text-muted-foreground">Marcação na Bíblia</div>
                  </div>
                  <ChevronRight size={16} className="text-muted-foreground" />
                </Link>
              );
            })}
            {(notes ?? []).map((n) => (
              <Link key={n.id} to="/app/pregacoes" className="flex items-center gap-3 p-3 rounded-xl border border-border bg-card hover:bg-muted/30">
                <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center"><BookMarked size={16} /></div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-sm truncate">{n.title || "Anotação"}</div>
                  <div className="text-xs text-muted-foreground truncate">{(n.content || "").slice(0, 80)}</div>
                </div>
                <ChevronRight size={16} className="text-muted-foreground" />
              </Link>
            ))}
          </div>
        )}

        {tab === "favoritos" && (
          <div className="space-y-2">
            {(favorites?.length ?? 0) === 0 && <Empty text="Nenhum favorito ainda." />}
            {(favorites ?? []).map((f: any) => {
              const m = f.metadata ?? {};
              const ref = f.type === "verse" && m.book ? `${m.book} ${m.chapter}:${m.verse}` : (m.title || f.reference_id);
              return (
                <div key={f.id} className="flex items-center gap-3 p-3 rounded-xl border border-border bg-card">
                  <div className="w-9 h-9 rounded-lg bg-gold-soft flex items-center justify-center text-gold"><Heart size={16} /></div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm truncate">{ref}</div>
                    <div className="text-xs text-muted-foreground capitalize">{f.type}</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {tab === "conquistas" && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {ACHIEVEMENTS.map((a) => {
              const v = stats ? a.value(stats) : 0;
              const pct = Math.min(100, Math.round((v / a.goal) * 100));
              const done = unlockedKeys.has(a.key);
              return (
                <div key={a.key} className={`p-3 rounded-xl border ${done ? "border-gold bg-gradient-to-br from-gold-soft to-card" : "border-border bg-card"}`}>
                  <div className={`text-2xl mb-1 ${done ? "" : "grayscale opacity-60"}`}>{a.emoji}</div>
                  <div className="font-serif font-bold text-sm leading-tight">{a.title}</div>
                  <div className="h-1 bg-muted rounded-full mt-2 overflow-hidden">
                    <div className="h-full bg-destructive" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="text-[11px] text-muted-foreground mt-1 text-right">{Math.min(v, a.goal)}/{a.goal}</div>
                </div>
              );
            })}
          </div>
        )}

        {tab === "oracoes" && (
          <div className="space-y-2">
            {(prayers?.length ?? 0) === 0 && <Empty text="Você ainda não enviou pedidos de oração." />}
            {(prayers ?? []).map((p) => (
              <div key={p.id} className="p-3 rounded-xl border border-border bg-card">
                <div className="flex items-center gap-2 mb-1">
                  <HandHelping size={14} className="text-gold" />
                  <span className="text-xs font-semibold text-gold">{p.area}</span>
                  <span className="text-xs text-muted-foreground ml-auto">{new Date(p.created_at).toLocaleDateString("pt-BR")}</span>
                </div>
                {p.message && <p className="text-sm text-foreground/90 line-clamp-3">{p.message}</p>}
              </div>
            ))}
          </div>
        )}

        {tab === "pregacoes" && (
          <div className="space-y-2">
            {(notes?.length ?? 0) === 0 && <Empty text="Nenhuma pregação salva ainda." />}
            {(notes ?? []).map((n) => (
              <Link key={n.id} to="/app/pregacoes" className="block p-3 rounded-xl border border-border bg-card hover:bg-muted/30">
                <div className="font-serif font-bold text-base truncate">{n.title || "Sem título"}</div>
                <div className="text-xs text-muted-foreground truncate mt-0.5">{(n.content || "").slice(0, 100)}</div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Atalhos finais */}
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {isAdmin && (
          <Link to="/app/admin" className="flex items-center gap-3 p-4 rounded-2xl bg-gradient-card border-2 border-gold hover:bg-gold-soft/30">
            <div className="w-10 h-10 rounded-xl bg-gradient-gold flex items-center justify-center text-gold-foreground"><Shield size={20} /></div>
            <div className="flex-1">
              <div className="font-serif font-bold text-sm">Painel administrativo</div>
              <div className="text-xs text-muted-foreground">Gerenciar conteúdo</div>
            </div>
          </Link>
        )}
        <Link to="/app/cobrancas" className="flex items-center gap-3 p-4 rounded-2xl bg-card border border-border hover:bg-muted/40">
          <div className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center"><Receipt size={20} /></div>
          <div className="flex-1">
            <div className="font-serif font-bold text-sm">Minhas cobranças</div>
            <div className="text-xs text-muted-foreground">Histórico de pagamentos</div>
          </div>
        </Link>
        <Link to="/app/conquistas" className="flex items-center gap-3 p-4 rounded-2xl bg-card border border-border hover:bg-muted/40">
          <div className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center"><Trophy size={20} /></div>
          <div className="flex-1">
            <div className="font-serif font-bold text-sm">Todas as conquistas</div>
            <div className="text-xs text-muted-foreground">Veja seus troféus</div>
          </div>
        </Link>
      </div>

      <Button variant="outline" className="w-full mt-6" onClick={async () => { await signOut(); navigate({ to: "/" }); }}>
        <LogOut size={16} className="mr-2" /> Sair da conta
      </Button>

      <div className="mt-3 text-center text-xs text-muted-foreground">{user?.email}</div>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <div className="text-center text-sm text-muted-foreground py-8">{text}</div>;
}

function ProfileSocial({ userId }: { userId?: string }) {
  const { data: counts } = useQuery({
    queryKey: ["profile-social", userId],
    enabled: !!userId,
    queryFn: async () => {
      const [foll, mutuals, ch] = await Promise.all([
        supabase.from("follows" as any).select("following_id", { count: "exact", head: true }).eq("follower_id", userId!),
        supabase.from("follows" as any).select("follower_id").eq("following_id", userId!),
        supabase.from("user_church" as any).select("churches(name)").eq("user_id", userId!).maybeSingle(),
      ]);
      const followers = ((mutuals.data as any) ?? []).map((d: any) => d.follower_id);
      let friends = 0;
      if (followers.length) {
        const { data: backs } = await supabase.from("follows" as any).select("following_id").eq("follower_id", userId!).in("following_id", followers);
        friends = ((backs as any) ?? []).length;
      }
      return { following: foll.count ?? 0, friends, church: (ch.data as any)?.churches?.name as string | undefined };
    },
  });
  return (
    <>
      <div className="flex flex-wrap gap-2.5 mb-3">
        <Link to="/app/comunidade" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-border text-sm font-medium hover:bg-muted">
          <UserPlus size={15} /> Amigos <span className="font-bold">{counts?.friends ?? 0}</span>
        </Link>
        <Link to="/app/comunidade" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-border text-sm font-medium hover:bg-muted">
          Seguindo <span className="font-bold">{counts?.following ?? 0}</span>
        </Link>
      </div>
      <Link to="/app/igreja" className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-full border border-border text-sm font-medium hover:bg-muted mb-5">
        <Church size={16} /> {counts?.church ? counts.church : "Adicionar sua igreja"}
      </Link>
    </>
  );
}

function LevelChip() {
  const { data: streak } = useStreak();
  const level = spiritualLevel(streak?.longest_streak ?? 0);
  return (
    <div className={`inline-flex items-center gap-1.5 mt-2 px-3 py-1 rounded-full text-xs font-semibold text-white bg-gradient-to-r ${level.color}`}>
      <span>{level.emoji}</span>
      <span>{level.label}</span>
    </div>
  );
}

