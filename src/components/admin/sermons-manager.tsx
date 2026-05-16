import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus, Pencil, Trash2, Youtube, Star, Video as VideoIcon } from "lucide-react";
import { toast } from "sonner";
import { extractYouTubeId, parseYouTube, youtubeThumb } from "@/lib/youtube";
import type { Video, VideoChannel } from "@/lib/video-channels";
import { authorLabel } from "@/lib/video-channels";

const EMPTY: Partial<Video> = {
  title: "",
  preacher: "",
  theme: "",
  category: "",
  description: "",
  youtube_url: "",
  cover_url: "",
  duration_minutes: null,
  preached_at: null,
  status: "published",
  is_featured: false,
  display_order: 0,
  youtube_kind: "video",
};

export function SermonsManager() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Partial<Video> | null>(null);
  const [activeChannelId, setActiveChannelId] = useState<string | null>(null);

  const { data: channels } = useQuery({
    queryKey: ["admin-channels-list"],
    queryFn: async () => {
      const { data } = await supabase
        .from("video_channels" as any)
        .select("id,slug,name,accent_color")
        .order("display_order", { ascending: true });
      return (data ?? []) as unknown as Pick<VideoChannel, "id" | "slug" | "name" | "accent_color">[];
    },
  });

  useEffect(() => {
    if (!activeChannelId && channels?.length) setActiveChannelId(channels[0].id);
  }, [channels, activeChannelId]);

  const { data: videos } = useQuery({
    queryKey: ["admin-videos", activeChannelId],
    enabled: !!activeChannelId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("sermons" as any)
        .select("*")
        .eq("channel_id", activeChannelId!)
        .order("display_order", { ascending: false })
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as Video[];
    },
  });

  const activeChannel = channels?.find((c) => c.id === activeChannelId);

  async function remove(id: string) {
    if (!confirm("Remover este vídeo?")) return;
    const { error } = await supabase.from("sermons" as any).delete().eq("id", id);
    if (error) toast.error(error.message);
    else {
      toast.success("Removido");
      qc.invalidateQueries({ queryKey: ["admin-videos"] });
    }
  }

  return (
    <section className="bg-card rounded-2xl p-6 border border-border mb-8">
      <div className="flex items-start justify-between gap-3 mb-4 flex-wrap">
        <div>
          <h2 className="font-serif text-xl font-bold flex items-center gap-2">
            <VideoIcon size={20} className="text-gold" /> Vídeos por canal
          </h2>
          <p className="text-sm text-muted-foreground">
            Cadastre vídeos do YouTube em cada canal. Suporta vídeos, shorts e playlists.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing(EMPTY);
            setOpen(true);
          }}
          disabled={!activeChannelId}
          className="bg-gradient-hero text-primary-foreground"
        >
          <Plus size={16} className="mr-1" /> Novo vídeo
        </Button>
      </div>

      {/* Tabs de canais */}
      <div className="flex gap-2 overflow-x-auto pb-3 mb-4 -mx-1 px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {(channels ?? []).map((c) => (
          <button
            key={c.id}
            onClick={() => setActiveChannelId(c.id)}
            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
              c.id === activeChannelId
                ? "bg-foreground text-background border-foreground"
                : "border-border hover:border-foreground/40"
            }`}
            style={c.id === activeChannelId && c.accent_color ? { backgroundColor: c.accent_color, borderColor: c.accent_color, color: "#000" } : undefined}
          >
            {c.name}
          </button>
        ))}
      </div>

      {!activeChannelId ? (
        <p className="text-sm text-muted-foreground">Crie um canal primeiro em "Canais de vídeo".</p>
      ) : !videos?.length ? (
        <p className="text-sm text-muted-foreground">Nenhum vídeo neste canal ainda.</p>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {videos.map((s) => {
            const thumb = s.cover_url || (s.youtube_id ? youtubeThumb(s.youtube_id, "hq") : null);
            return (
              <div key={s.id} className="rounded-xl overflow-hidden bg-secondary/40 border border-border">
                <div className="relative aspect-video bg-black">
                  {thumb && <img src={thumb} alt={s.title} className="w-full h-full object-cover" />}
                  <div className="absolute top-2 left-2 flex gap-1 flex-wrap">
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                        s.status === "published"
                          ? "bg-emerald-500/90 text-white"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {s.status === "published" ? "Publicado" : "Rascunho"}
                    </span>
                    {s.is_featured && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-gold text-gold-foreground inline-flex items-center gap-1">
                        <Star size={10} fill="currentColor" /> Destaque
                      </span>
                    )}
                    {s.youtube_kind && s.youtube_kind !== "video" && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-destructive text-white uppercase">
                        {s.youtube_kind}
                      </span>
                    )}
                  </div>
                </div>
                <div className="p-3">
                  <div className="font-serif font-bold text-sm line-clamp-2">{s.title}</div>
                  <div className="text-xs text-muted-foreground mt-0.5 truncate">
                    {s.preacher}
                    {s.category ? ` · ${s.category}` : ""}
                  </div>
                  <div className="flex items-center justify-end gap-1 mt-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setEditing(s);
                        setOpen(true);
                      }}
                    >
                      <Pencil size={14} />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => remove(s.id)}>
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <VideoDialog
        open={open}
        onOpenChange={setOpen}
        video={editing}
        channelId={activeChannelId}
        channelSlug={activeChannel?.slug ?? null}
        onSaved={() => {
          setOpen(false);
          qc.invalidateQueries({ queryKey: ["admin-videos"] });
          qc.invalidateQueries({ queryKey: ["channel-videos"] });
          qc.invalidateQueries({ queryKey: ["home-channels"] });
        }}
      />
    </section>
  );
}

function VideoDialog({
  open,
  onOpenChange,
  video,
  channelId,
  channelSlug,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  video: Partial<Video> | null;
  channelId: string | null;
  channelSlug: string | null;
  onSaved: () => void;
}) {
  const [s, setS] = useState<Partial<Video>>(EMPTY);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) setS({ ...EMPTY, ...(video ?? {}) });
  }, [open, video]);

  const parsed = parseYouTube(s.youtube_url || "");
  const ytId = parsed?.id ?? extractYouTubeId(s.youtube_url || "");
  const ytKind = parsed?.kind ?? "video";
  const previewThumb = s.cover_url || (ytId && ytKind !== "playlist" ? youtubeThumb(ytId, "hq") : null);

  async function save() {
    if (!channelId) return toast.error("Selecione um canal");
    if (!s.title?.trim()) return toast.error("Informe o título");
    if (!s.preacher?.trim()) return toast.error("Informe o autor");
    if (!ytId) return toast.error("Link do YouTube inválido");

    setBusy(true);
    const payload: any = {
      channel_id: channelId,
      title: s.title!.trim(),
      preacher: s.preacher!.trim(),
      theme: s.theme?.trim() || null,
      category: s.category?.trim() || null,
      description: s.description?.trim() || null,
      youtube_url: s.youtube_url!.trim(),
      youtube_id: ytId,
      youtube_kind: ytKind,
      cover_url: s.cover_url?.trim() || null,
      duration_minutes: s.duration_minutes ?? null,
      preached_at: s.preached_at || null,
      status: s.status || "published",
      is_featured: !!s.is_featured,
      display_order: Number(s.display_order ?? 0),
    };

    const res = s.id
      ? await supabase.from("sermons" as any).update(payload).eq("id", s.id)
      : await supabase.from("sermons" as any).insert(payload).select("id").maybeSingle();
    setBusy(false);
    if (res.error) return toast.error(res.error.message);

    const newId = !s.id ? (res as any).data?.id : null;

    // Auto-post no feed (somente em criação publicada, se canal pedir)
    if (!s.id && newId && payload.status === "published" && channelSlug) {
      try {
        const { data: ch } = await supabase
          .from("video_channels" as any)
          .select("auto_post_to_feed,name")
          .eq("id", channelId)
          .maybeSingle();
        const cfg = ch as any;
        if (cfg?.auto_post_to_feed) {
          const { data: ud } = await supabase.auth.getUser();
          const uid = ud?.user?.id;
          if (uid) {
            const cover = payload.cover_url || (ytKind !== "playlist" ? youtubeThumb(ytId, "hq") : null);
            const origin = typeof window !== "undefined" ? window.location.origin : "";
            const publicUrl = `${origin}/v/${newId}`;
            const internal = `${origin}/app/canal/${channelSlug}/${newId}`;
            await supabase.from("community_posts").insert({
              user_id: uid,
              type: "moment",
              // Inclui o link público (preview com OG) e o link interno (deep link in-app).
              // O YouTube URL é mantido apenas para que o card do feed consiga embedar o player.
              text: `🎥 ${cfg.name}\n\n${payload.title}\n${payload.preacher}\n\n🔗 ${publicUrl}\n${internal}\n${payload.youtube_url}`,
              image_url: cover,
            });
          }
        }
      } catch {
        /* não bloqueia salvamento */
      }
    }

    toast.success("Vídeo salvo");
    onSaved();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Youtube size={18} className="text-destructive" />
            {s.id ? "Editar vídeo" : "Novo vídeo"}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <Label>Título *</Label>
              <Input value={s.title ?? ""} onChange={(e) => setS({ ...s, title: e.target.value })} />
            </div>
            <div>
              <Label>{authorLabel({ slug: channelSlug ?? undefined })} *</Label>
              <Input value={s.preacher ?? ""} onChange={(e) => setS({ ...s, preacher: e.target.value })} />
            </div>
            <div>
              <Label>Tema</Label>
              <Input value={s.theme ?? ""} onChange={(e) => setS({ ...s, theme: e.target.value })} />
            </div>
            <div>
              <Label>Categoria</Label>
              <Input
                value={s.category ?? ""}
                onChange={(e) => setS({ ...s, category: e.target.value })}
                placeholder="Ex: Família, Fé, Jovens..."
              />
            </div>
            <div className="sm:col-span-2">
              <Label>Link do YouTube * (vídeo, short ou playlist)</Label>
              <Input
                value={s.youtube_url ?? ""}
                onChange={(e) => setS({ ...s, youtube_url: e.target.value })}
                placeholder="https://youtube.com/watch?v=... · /shorts/... · /playlist?list=..."
              />
              {s.youtube_url && !ytId && (
                <p className="text-xs text-destructive mt-1">Link inválido</p>
              )}
              {ytId && (
                <p className="text-xs text-muted-foreground mt-1">
                  Detectado: <strong className="uppercase">{ytKind}</strong>
                </p>
              )}
            </div>
            <div className="sm:col-span-2">
              <Label>Capa personalizada (URL) — opcional</Label>
              <Input
                value={s.cover_url ?? ""}
                onChange={(e) => setS({ ...s, cover_url: e.target.value })}
                placeholder="Cole a URL da imagem ou deixe em branco para usar a thumb do YouTube"
              />
            </div>
            <div>
              <Label>Duração (minutos)</Label>
              <Input
                type="number"
                value={s.duration_minutes ?? ""}
                onChange={(e) =>
                  setS({ ...s, duration_minutes: e.target.value ? parseInt(e.target.value, 10) : null })
                }
              />
            </div>
            <div>
              <Label>Data</Label>
              <Input
                type="date"
                value={s.preached_at ?? ""}
                onChange={(e) => setS({ ...s, preached_at: e.target.value || null })}
              />
            </div>
            <div className="sm:col-span-2">
              <Label>Descrição</Label>
              <Textarea
                rows={4}
                value={s.description ?? ""}
                onChange={(e) => setS({ ...s, description: e.target.value })}
              />
            </div>
            <div className="flex items-center gap-3">
              <Switch
                checked={s.status === "published"}
                onCheckedChange={(v) => setS({ ...s, status: v ? "published" : "draft" })}
              />
              <span className="text-sm">{s.status === "published" ? "Publicado" : "Rascunho"}</span>
            </div>
            <div className="flex items-center gap-3">
              <Switch
                checked={!!s.is_featured}
                onCheckedChange={(v) => setS({ ...s, is_featured: v })}
              />
              <span className="text-sm">Destaque</span>
            </div>
            <div>
              <Label>Ordem de exibição</Label>
              <Input
                type="number"
                value={s.display_order ?? 0}
                onChange={(e) => setS({ ...s, display_order: parseInt(e.target.value, 10) || 0 })}
              />
            </div>
          </div>

          {previewThumb && (
            <div className="rounded-lg overflow-hidden border border-border">
              <img src={previewThumb} alt="prévia" className="w-full aspect-video object-cover" />
            </div>
          )}

          <Button
            onClick={save}
            disabled={busy}
            className="w-full bg-gradient-hero text-primary-foreground"
          >
            {busy ? "Salvando..." : "Salvar vídeo"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
