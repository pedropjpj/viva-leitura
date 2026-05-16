import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { ArrowDown, ArrowUp, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { DEFAULT_NAV, type NavOverride } from "@/lib/nav-config";

export function NavManager() {
  const { data: settings, refetch } = useQuery({
    queryKey: ["nav-config-admin"],
    queryFn: async () =>
      (await supabase.from("app_settings").select("nav_config").eq("id", 1).maybeSingle()).data,
  });

  const [items, setItems] = useState<NavOverride[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const stored = (settings?.nav_config as any)?.items as NavOverride[] | undefined;
    const merged: NavOverride[] = DEFAULT_NAV.map((d, i) => {
      const found = stored?.find((s) => s.to === d.to);
      return {
        to: d.to,
        label: found?.label ?? d.label,
        order: found?.order ?? i,
        hidden: found?.hidden ?? false,
      };
    });
    // Acrescenta itens salvos que não existem mais nos defaults (para não perder)
    (stored ?? []).forEach((s) => {
      if (!merged.find((m) => m.to === s.to)) merged.push(s);
    });
    merged.sort((a, b) => a.order - b.order);
    setItems(merged);
  }, [settings]);

  function move(idx: number, dir: -1 | 1) {
    const next = [...items];
    const j = idx + dir;
    if (j < 0 || j >= next.length) return;
    [next[idx], next[j]] = [next[j], next[idx]];
    setItems(next.map((it, i) => ({ ...it, order: i })));
  }

  function setLabel(idx: number, label: string) {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, label } : it)));
  }

  function setHidden(idx: number, hidden: boolean) {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, hidden } : it)));
  }

  function resetDefaults() {
    setItems(DEFAULT_NAV.map((d, i) => ({ to: d.to, label: d.label, order: i, hidden: false })));
  }

  async function save() {
    setBusy(true);
    const payload = { items: items.map((it, i) => ({ ...it, order: i })) };
    const { error } = await supabase
      .from("app_settings")
      .update({ nav_config: payload } as any)
      .eq("id", 1);
    setBusy(false);
    if (error) toast.error(error.message);
    else {
      toast.success("Navegação salva");
      refetch();
    }
  }

  return (
    <section className="bg-card rounded-2xl p-6 border border-border mb-8">
      <div className="flex items-start justify-between gap-3 mb-4 flex-wrap">
        <div>
          <h2 className="font-serif text-xl font-bold">Abas do app</h2>
          <p className="text-sm text-muted-foreground">
            Renomeie, oculte e reordene as abas que aparecem no menu lateral e no rodapé do app.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={resetDefaults}>
          <RotateCcw size={14} className="mr-1" /> Restaurar padrão
        </Button>
      </div>

      <div className="space-y-2">
        {items.map((it, idx) => (
          <div
            key={it.to}
            className="flex items-center gap-2 p-3 rounded-lg bg-secondary/40 border border-border"
          >
            <div className="flex flex-col gap-1">
              <button
                type="button"
                onClick={() => move(idx, -1)}
                disabled={idx === 0}
                className="p-1 rounded hover:bg-secondary disabled:opacity-30"
                aria-label="Mover para cima"
              >
                <ArrowUp size={14} />
              </button>
              <button
                type="button"
                onClick={() => move(idx, 1)}
                disabled={idx === items.length - 1}
                className="p-1 rounded hover:bg-secondary disabled:opacity-30"
                aria-label="Mover para baixo"
              >
                <ArrowDown size={14} />
              </button>
            </div>
            <div className="flex-1 min-w-0">
              <Input
                value={it.label}
                onChange={(e) => setLabel(idx, e.target.value)}
                className="h-9"
              />
              <div className="text-[11px] text-muted-foreground mt-1 font-mono truncate">{it.to}</div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs text-muted-foreground">{it.hidden ? "Oculta" : "Visível"}</span>
              <Switch checked={!it.hidden} onCheckedChange={(v) => setHidden(idx, !v)} />
            </div>
          </div>
        ))}
      </div>

      <Button
        onClick={save}
        disabled={busy}
        className="mt-4 bg-gradient-hero text-primary-foreground"
      >
        {busy ? "Salvando..." : "Salvar navegação"}
      </Button>
    </section>
  );
}
