// Configuração padrão da navegação. O admin pode renomear, ocultar e reordenar
// as abas; as customizações ficam em app_settings.nav_config (JSONB).

export type NavDefault = {
  to: string;
  label: string;
  iconKey: string;
  exact?: boolean;
};

export type NavOverride = {
  to: string;
  label: string;
  order: number;
  hidden?: boolean;
};

export const DEFAULT_NAV: NavDefault[] = [
  { to: "/app", label: "Início", iconKey: "home", exact: true },
  { to: "/app/streaming", label: "Streaming", iconKey: "video" },
  { to: "/app/comunidade", label: "Comunidade", iconKey: "users" },
  { to: "/app/mensagens", label: "Mensagens", iconKey: "message" },
  { to: "/app/perfil", label: "Perfil", iconKey: "user" },
  { to: "/app/biblioteca", label: "Biblioteca", iconKey: "library" },
  { to: "/app/biblia", label: "Bíblia", iconKey: "bible" },
  { to: "/app/harpa", label: "Harpa", iconKey: "music" },
  { to: "/app/devocionais", label: "Devocionais", iconKey: "heart" },
  { to: "/app/pregacoes", label: "Anotações", iconKey: "bookmark" },
  { to: "/app/intimidade", label: "Intimidade", iconKey: "sparkles" },
  { to: "/app/oracao", label: "Oração", iconKey: "hand" },
  { to: "/app/conquistas", label: "Conquistas", iconKey: "trophy" },
  { to: "/app/rifas", label: "Rifas", iconKey: "ticket" },
  { to: "/app/celulas", label: "Células", iconKey: "users" },
  { to: "/app/igreja", label: "Igreja", iconKey: "church" },
  { to: "/app/suporte", label: "Suporte", iconKey: "support" },
];

export function applyNavOverrides(
  overrides: NavOverride[] | null | undefined,
): (NavDefault & { hidden?: boolean; order: number })[] {
  const map = new Map(DEFAULT_NAV.map((d, i) => [d.to, { ...d, order: i, hidden: false as boolean }]));
  (overrides ?? []).forEach((o) => {
    const cur = map.get(o.to);
    if (cur) map.set(o.to, { ...cur, label: o.label || cur.label, order: o.order, hidden: !!o.hidden });
  });
  return [...map.values()].sort((a, b) => a.order - b.order);
}
