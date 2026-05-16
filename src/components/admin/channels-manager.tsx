import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus, Pencil, Trash2, Layers, Copy, UploadCloud, ImageIcon, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { VideoChannel } from "@/lib/video-channels";

const ACCEPTED_IMG = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

function BannerUploader({
  value,
  onChange,
}: {
  value?: string | null;
  onChange: (url: string | null) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);

  async function handleFile(file: File) {
    if (!ACCEPTED_IMG.includes(file.type)) {
      toast.error("Formato inválido", { description: "Use JPG, PNG ou WEBP." });
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error("Imagem muito grande", { description: "Tamanho máximo: 10 MB." });
      return;
    }
    setBusy(true);
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = `banners/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error } = await supabase.storage
        .from("channel-banners")
        .upload(path, file, { cacheControl: "3600", upsert: false, contentType: file.type });
      if (error) throw error;
      const { data } = supabase.storage.from("channel-banners").getPublicUrl(path);
      onChange(data.publicUrl);
      toast.success("Banner enviado");
    } catch (e: any) {
      toast.error(e.message || "Falha ao enviar imagem");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          const f = e.dataTransfer.files?.[0];
          if (f) handleFile(f);
        }}
        onClick={() => !busy && inputRef.current?.click()}
        className={cn(
          "relative rounded-xl border-2 border-dashed cursor-pointer transition-colors overflow-hidden",
          drag ? "border-primary bg-primary/5" : "border-border hover:border-primary/50 bg-secondary/30",
          busy && "pointer-events-none opacity-70",
        )}
      >
        {value ? (
          <div className="relative">
            <img src={value} alt="Banner" className="w-full aspect-video object-cover" />
            <div className="absolute inset-0 bg-black/40 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center text-white text-sm font-semibold">
              <UploadCloud size={18} className="mr-2" /> Trocar imagem
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onChange(null);
              }}
              className="absolute top-2 right-2 w-8 h-8 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-destructive"
              aria-label="Remover banner"
            >
              <X size={16} />
            </button>
          </div>
        ) : (
          <div className="aspect-video flex flex-col items-center justify-center gap-2 text-muted-foreground p-4 text-center">
            {busy ? (
              <>
                <Loader2 size={28} className="animate-spin" />
                <span className="text-sm">Enviando...</span>
              </>
            ) : (
              <>
                <ImageIcon size={28} />
                <span className="text-sm font-semibold text-foreground">
                  Arraste uma imagem ou clique para enviar
                </span>
                <span className="text-xs">JPG, PNG ou WEBP · até 10 MB</span>
              </>
            )}
          </div>
        )}
      </div>
      <Input
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value || null)}
        placeholder="https://... (opcional — preenchido automaticamente)"
        className="text-xs font-mono"
      />
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_IMG.join(",")}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFile(f);
          if (inputRef.current) inputRef.current.value = "";
        }}
      />
    </div>
  );
}

// Lista de ícones disponíveis (mesmas chaves de ICONS no app-shell)
const ICON_OPTIONS = [
  "video", "music", "heart", "sparkles", "library", "bible",
  "bookmark", "users", "trophy", "ticket", "church", "support",
  "home", "user", "message", "hand",
];

const COLOR_PRESETS = [
  "#D4AF37", "#E50914", "#1DB954", "#7C3AED", "#06B6D4",
  "#F59E0B", "#EF4444", "#3B82F6", "#EC4899", "#10B981",
];

const EMPTY: Partial<VideoChannel> = {
  slug: "",
  name: "",
  description: "",
  icon: "video",
  accent_color: "#D4AF37",
  banner_url: "",
  categories: [],
  content_type: "mixed",
  is_active: true,
  show_in_nav: true,
  show_on_home: true,
  auto_post_to_feed: false,
  display_order: 0,
};

function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function ChannelsManager() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Partial<VideoChannel> | null>(null);

  const { data: channels } = useQuery({
    queryKey: ["admin-channels"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("video_channels" as any)
        .select("*")
        .order("display_order", { ascending: true });
      if (error) throw error;
      return (data ?? []) as unknown as VideoChannel[];
    },
  });

  function refresh() {
    qc.invalidateQueries({ queryKey: ["admin-channels"] });
    qc.invalidateQueries({ queryKey: ["admin-channels-list"] });
    qc.invalidateQueries({ queryKey: ["nav-channels"] });
    qc.invalidateQueries({ queryKey: ["home-channels"] });
  }

  async function remove(c: VideoChannel) {
    if (!confirm(`Remover o canal "${c.name}" e todos os seus vídeos?`)) return;
    const { error } = await supabase.from("video_channels" as any).delete().eq("id", c.id);
    if (error) toast.error(error.message);
    else {
      toast.success("Canal removido");
      refresh();
    }
  }

  async function duplicate(c: VideoChannel) {
    const newSlug = `${c.slug}-copia-${Date.now().toString(36).slice(-4)}`;
    const { error } = await supabase.from("video_channels" as any).insert({
      slug: newSlug,
      name: `${c.name} (cópia)`,
      description: c.description,
      icon: c.icon,
      accent_color: c.accent_color,
      banner_url: c.banner_url,
      categories: c.categories,
      content_type: c.content_type,
      is_active: false,
      show_in_nav: false,
      show_on_home: false,
      auto_post_to_feed: c.auto_post_to_feed,
      display_order: (c.display_order ?? 0) + 1,
    });
    if (error) toast.error(error.message);
    else {
      toast.success("Canal duplicado");
      refresh();
    }
  }

  return (
    <section className="bg-card rounded-2xl p-6 border border-border mb-8">
      <div className="flex items-start justify-between gap-3 mb-4 flex-wrap">
        <div>
          <h2 className="font-serif text-xl font-bold flex items-center gap-2">
            <Layers size={20} className="text-gold" /> Canais de vídeo (abas dinâmicas)
          </h2>
          <p className="text-sm text-muted-foreground">
            Crie novas abas como Filmes, Louvores, Desenhos, etc. Cada canal vira automaticamente uma aba no app.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing(EMPTY);
            setOpen(true);
          }}
          className="bg-gradient-hero text-primary-foreground"
        >
          <Plus size={16} className="mr-1" /> Novo canal
        </Button>
      </div>

      {!channels?.length ? (
        <p className="text-sm text-muted-foreground">Nenhum canal cadastrado ainda.</p>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {channels.map((c) => (
            <div
              key={c.id}
              className="rounded-xl overflow-hidden bg-secondary/40 border border-border"
              style={c.accent_color ? { borderColor: `${c.accent_color}55` } : undefined}
            >
              {c.banner_url ? (
                <img src={c.banner_url} alt="" className="w-full aspect-video object-cover" />
              ) : (
                <div
                  className="w-full aspect-video flex items-center justify-center text-3xl"
                  style={{ backgroundColor: c.accent_color || "#222", color: "#000" }}
                >
                  📺
                </div>
              )}
              <div className="p-3">
                <div className="flex items-center gap-2">
                  <div className="font-serif font-bold text-sm">{c.name}</div>
                  {!c.is_active && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                      inativo
                    </span>
                  )}
                </div>
                <div className="text-xs text-muted-foreground mt-0.5 font-mono truncate">/{c.slug}</div>
                <div className="flex items-center justify-between gap-1 mt-2">
                  <div className="flex flex-wrap gap-1 text-[10px]">
                    {c.show_in_nav && <span className="px-1.5 py-0.5 rounded bg-foreground/10">menu</span>}
                    {c.show_on_home && <span className="px-1.5 py-0.5 rounded bg-foreground/10">home</span>}
                    {c.auto_post_to_feed && <span className="px-1.5 py-0.5 rounded bg-foreground/10">feed</span>}
                  </div>
                  <div className="flex items-center gap-0">
                    <Button variant="ghost" size="sm" onClick={() => duplicate(c)} title="Duplicar">
                      <Copy size={14} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setEditing(c);
                        setOpen(true);
                      }}
                    >
                      <Pencil size={14} />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => remove(c)}>
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ChannelDialog
        open={open}
        onOpenChange={setOpen}
        channel={editing}
        onSaved={() => {
          setOpen(false);
          refresh();
        }}
      />
    </section>
  );
}

function ChannelDialog({
  open,
  onOpenChange,
  channel,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  channel: Partial<VideoChannel> | null;
  onSaved: () => void;
}) {
  const [c, setC] = useState<Partial<VideoChannel>>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [categoriesText, setCategoriesText] = useState("");

  useEffect(() => {
    if (open) {
      const next = { ...EMPTY, ...(channel ?? {}) };
      setC(next);
      setCategoriesText((next.categories ?? []).join(", "));
    }
  }, [open, channel]);

  async function save() {
    if (!c.name?.trim()) return toast.error("Informe o nome");
    const slug = (c.slug?.trim() || slugify(c.name!)).toLowerCase();
    if (!slug) return toast.error("Slug inválido");

    setBusy(true);
    const cats = categoriesText
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);
    const payload: any = {
      slug,
      name: c.name!.trim(),
      description: c.description?.trim() || null,
      icon: c.icon || "video",
      accent_color: c.accent_color || null,
      banner_url: c.banner_url?.trim() || null,
      categories: cats,
      content_type: c.content_type || "mixed",
      is_active: !!c.is_active,
      show_in_nav: !!c.show_in_nav,
      show_on_home: !!c.show_on_home,
      auto_post_to_feed: !!c.auto_post_to_feed,
      display_order: Number(c.display_order ?? 0),
    };

    const res = c.id
      ? await supabase.from("video_channels" as any).update(payload).eq("id", c.id)
      : await supabase.from("video_channels" as any).insert(payload);
    setBusy(false);
    if (res.error) toast.error(res.error.message);
    else {
      toast.success("Canal salvo");
      onSaved();
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{c.id ? "Editar canal" : "Novo canal"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <Label>Nome *</Label>
              <Input
                value={c.name ?? ""}
                onChange={(e) =>
                  setC({
                    ...c,
                    name: e.target.value,
                    slug: c.id ? c.slug : slugify(e.target.value),
                  })
                }
                placeholder="Ex: Filmes Cristãos"
              />
            </div>
            <div>
              <Label>Slug (URL)</Label>
              <Input
                value={c.slug ?? ""}
                onChange={(e) => setC({ ...c, slug: slugify(e.target.value) })}
                placeholder="filmes-cristaos"
              />
              <p className="text-xs text-muted-foreground mt-1">
                /app/canal/<strong>{c.slug || "..."}</strong>
              </p>
            </div>
            <div className="sm:col-span-2">
              <Label>Descrição</Label>
              <Textarea
                rows={2}
                value={c.description ?? ""}
                onChange={(e) => setC({ ...c, description: e.target.value })}
              />
            </div>
            <div>
              <Label>Ícone</Label>
              <select
                value={c.icon ?? "video"}
                onChange={(e) => setC({ ...c, icon: e.target.value })}
                className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
              >
                {ICON_OPTIONS.map((i) => (
                  <option key={i} value={i}>{i}</option>
                ))}
              </select>
            </div>
            <div>
              <Label>Tipo de conteúdo</Label>
              <select
                value={c.content_type ?? "mixed"}
                onChange={(e) => setC({ ...c, content_type: e.target.value as any })}
                className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="mixed">Misto</option>
                <option value="video">Vídeos longos</option>
                <option value="short">Shorts</option>
                <option value="playlist">Playlists</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <Label>Cor de destaque</Label>
              <div className="flex items-center gap-2 flex-wrap">
                <Input
                  value={c.accent_color ?? ""}
                  onChange={(e) => setC({ ...c, accent_color: e.target.value })}
                  placeholder="#D4AF37"
                  className="w-32 font-mono"
                />
                <div className="flex gap-1.5 flex-wrap">
                  {COLOR_PRESETS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setC({ ...c, accent_color: p })}
                      className="w-7 h-7 rounded-full border-2 transition-transform hover:scale-110"
                      style={{
                        backgroundColor: p,
                        borderColor: c.accent_color === p ? "#fff" : "transparent",
                      }}
                      aria-label={p}
                    />
                  ))}
                </div>
              </div>
            </div>
            <div className="sm:col-span-2">
              <Label>Banner do canal</Label>
              <BannerUploader
                value={c.banner_url}
                onChange={(url) => setC({ ...c, banner_url: url ?? "" })}
              />
            </div>
            <div className="sm:col-span-2">
              <Label>Categorias (separadas por vírgula)</Label>
              <Input
                value={categoriesText}
                onChange={(e) => setCategoriesText(e.target.value)}
                placeholder="Família, Fé, Jovens, Adoração"
              />
            </div>
            <div>
              <Label>Ordem</Label>
              <Input
                type="number"
                value={c.display_order ?? 0}
                onChange={(e) => setC({ ...c, display_order: parseInt(e.target.value, 10) || 0 })}
              />
            </div>
            <div className="flex items-center gap-3">
              <Switch checked={!!c.is_active} onCheckedChange={(v) => setC({ ...c, is_active: v })} />
              <span className="text-sm">Ativo</span>
            </div>
            <div className="flex items-center gap-3">
              <Switch checked={!!c.show_in_nav} onCheckedChange={(v) => setC({ ...c, show_in_nav: v })} />
              <span className="text-sm">Mostrar no menu</span>
            </div>
            <div className="flex items-center gap-3">
              <Switch checked={!!c.show_on_home} onCheckedChange={(v) => setC({ ...c, show_on_home: v })} />
              <span className="text-sm">Mostrar na home</span>
            </div>
            <div className="flex items-center gap-3 sm:col-span-2">
              <Switch checked={!!c.auto_post_to_feed} onCheckedChange={(v) => setC({ ...c, auto_post_to_feed: v })} />
              <span className="text-sm">Postar automaticamente no feed quando publicar vídeo</span>
            </div>
          </div>

          <Button
            onClick={save}
            disabled={busy}
            className="w-full bg-gradient-hero text-primary-foreground"
          >
            {busy ? "Salvando..." : "Salvar canal"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
