import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { PageHeader } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { Sheet, SheetContent } from "@/components/ui/sheet";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  BookMarked, Plus, Trash2, Star, Share2, MessageCircle,
  Search, Save, Link2, X, Check, ArrowLeft, Download,
} from "lucide-react";
import { toast } from "sonner";
import { NoteRichEditor } from "@/components/notes/note-rich-editor";

function htmlToText(html: string): string {
  if (!html) return "";
  if (typeof window === "undefined") return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  const d = document.createElement("div");
  d.innerHTML = html;
  return (d.textContent || d.innerText || "").trim();
}

export const Route = createFileRoute("/app/pregacoes")({ component: PregacoesPage });

type Note = {
  id: string;
  title: string | null;
  content: string;
  context: string | null;
  category: string | null;
  is_favorite: boolean;
  link_type: string | null;
  link_id: string | null;
  link_label: string | null;
  created_at: string;
  updated_at: string;
};

const CONTEXT = "pregacao";
const CATEGORIES = ["Palavra", "Estudo", "Reflexão", "Oração", "Sermão", "Devocional", "Outro"];

function PregacoesPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Note | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "favorites">("all");

  const { data: notes } = useQuery({
    queryKey: ["pregacoes", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("notes")
        .select("*")
        .eq("user_id", user!.id)
        .eq("context", CONTEXT)
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Note[];
    },
    enabled: !!user,
  });

  const filtered = useMemo(() => {
    let arr = notes ?? [];
    if (filter === "favorites") arr = arr.filter((n) => n.is_favorite);
    if (search.trim()) {
      const q = search.toLowerCase();
      arr = arr.filter(
        (n) =>
          (n.title ?? "").toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q) ||
          (n.category ?? "").toLowerCase().includes(q),
      );
    }
    return arr;
  }, [notes, filter, search]);

  function newNote() {
    setEditing({
      id: "", title: "", content: "", context: CONTEXT,
      category: null, is_favorite: false,
      link_type: null, link_id: null, link_label: null,
      created_at: "", updated_at: "",
    });
    setOpen(true);
  }

  async function remove(id: string) {
    if (!confirm("Apagar esta anotação?")) return;
    const { error } = await supabase.from("notes").delete().eq("id", id);
    if (error) toast.error(error.message);
    else { toast.success("Anotação apagada"); qc.invalidateQueries({ queryKey: ["pregacoes"] }); }
  }

  async function toggleFavorite(n: Note) {
    const { error } = await supabase
      .from("notes")
      .update({ is_favorite: !n.is_favorite })
      .eq("id", n.id);
    if (error) toast.error(error.message);
    else qc.invalidateQueries({ queryKey: ["pregacoes"] });
  }

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6">
      <PageHeader
        title="Anotações"
        subtitle="Editor completo para palavras, estudos, reflexões e mensagens"
        action={
          <Button onClick={newNote} className="bg-gradient-hero text-primary-foreground shadow-lg">
            <Plus size={16} className="mr-1" /> Nova anotação
          </Button>
        }
      />

      <div className="flex flex-col sm:flex-row gap-2 mb-5">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar por título, conteúdo ou categoria..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-background/50 border-border/60"
          />
        </div>
        <div className="flex gap-2">
          <Button
            variant={filter === "all" ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter("all")}
          >
            Todas
          </Button>
          <Button
            variant={filter === "favorites" ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter("favorites")}
          >
            <Star size={14} className="mr-1" /> Favoritas
          </Button>
        </div>
      </div>

      {!filtered.length ? (
        <div className="bg-gradient-card rounded-2xl p-10 text-center border border-border/60">
          <BookMarked className="mx-auto mb-3 text-primary/70" size={40} />
          <p className="text-muted-foreground mb-4">
            {search || filter === "favorites"
              ? "Nenhuma anotação encontrada."
              : "Nenhuma anotação ainda. Crie sua primeira!"}
          </p>
          {!search && filter === "all" && (
            <Button onClick={newNote} className="bg-gradient-hero text-primary-foreground">
              <Plus size={16} className="mr-1" /> Criar anotação
            </Button>
          )}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-3">
          {filtered.map((n) => (
            <button
              key={n.id}
              onClick={() => { setEditing(n); setOpen(true); }}
              className="group text-left bg-gradient-card rounded-2xl p-5 border border-border/60 hover:border-primary/50 transition-all hover:shadow-lg"
            >
              <div className="flex items-start justify-between gap-3 mb-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    {n.category && (
                      <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-primary/15 text-primary font-semibold">
                        {n.category}
                      </span>
                    )}
                    {n.is_favorite && <Star size={12} className="text-primary fill-primary" />}
                  </div>
                  <h3 className="font-serif text-lg font-bold truncate text-foreground">
                    {n.title || "Sem título"}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {new Date(n.updated_at).toLocaleDateString("pt-BR", {
                      day: "2-digit", month: "long", year: "numeric",
                    })}
                  </p>
                </div>
                <div className="flex gap-0.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={(e) => { e.stopPropagation(); toggleFavorite(n); }}
                    className="h-8 w-8 rounded-md inline-flex items-center justify-center hover:bg-muted/60"
                  >
                    <Star size={14} className={n.is_favorite ? "fill-primary text-primary" : ""} />
                  </span>
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={(e) => { e.stopPropagation(); remove(n.id); }}
                    className="h-8 w-8 rounded-md inline-flex items-center justify-center hover:bg-destructive/15 hover:text-destructive"
                  >
                    <Trash2 size={14} />
                  </span>
                </div>
              </div>
              <p className="text-sm text-foreground/75 line-clamp-4">
                {htmlToText(n.content)}
              </p>
              {n.link_label && (
                <div className="mt-3 inline-flex items-center gap-1 text-xs text-primary/80">
                  <Link2 size={12} /> {n.link_label}
                </div>
              )}
            </button>
          ))}
        </div>
      )}

      <EditorSheet
        open={open}
        onOpenChange={setOpen}
        note={editing}
        userId={user?.id}
        onSaved={() => qc.invalidateQueries({ queryKey: ["pregacoes"] })}
        onClose={() => setOpen(false)}
      />
    </div>
  );
}

function EditorSheet({
  open, onOpenChange, note, userId, onSaved, onClose,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  note: Note | null;
  userId?: string;
  onSaved: () => void;
  onClose: () => void;
}) {
  const [id, setId] = useState<string>("");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState<string>("none");
  const [isFavorite, setIsFavorite] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkType, setLinkType] = useState<string | null>(null);
  const [linkId, setLinkId] = useState<string | null>(null);
  const [linkLabel, setLinkLabel] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [autoSavedAt, setAutoSavedAt] = useState<Date | null>(null);
  const initial = useRef({ title: "", content: "", category: "none" });

  useEffect(() => {
    if (open && note) {
      setId(note.id);
      setTitle(note.title ?? "");
      setContent(note.content ?? "");
      setCategory(note.category ?? "none");
      setIsFavorite(note.is_favorite ?? false);
      setLinkType(note.link_type);
      setLinkId(note.link_id);
      setLinkLabel(note.link_label);
      setAutoSavedAt(null);
      initial.current = {
        title: note.title ?? "",
        content: note.content ?? "",
        category: note.category ?? "none",
      };
    }
  }, [open, note]);

  const save = useCallback(async (silent = false) => {
    if (!userId) return;
    const plain = htmlToText(content);
    if (!plain && !title.trim()) {
      if (!silent) toast.error("Escreva algo antes de salvar");
      return;
    }
    setBusy(true);
    try {
      const payload = {
        title: title || null,
        content,
        context: CONTEXT,
        category: category === "none" ? null : category,
        is_favorite: isFavorite,
        link_type: linkType,
        link_id: linkId,
        link_label: linkLabel,
        updated_at: new Date().toISOString(),
      };
      if (id) {
        const { error } = await supabase.from("notes").update(payload).eq("id", id);
        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from("notes")
          .insert({ user_id: userId, ...payload })
          .select()
          .single();
        if (error) throw error;
        if (data) setId(data.id);
      }
      setAutoSavedAt(new Date());
      onSaved();
      if (!silent) toast.success("Anotação salva");
    } catch (e: any) {
      if (!silent) toast.error(e.message);
    } finally {
      setBusy(false);
    }
  }, [userId, title, content, category, isFavorite, linkType, linkId, linkLabel, id, onSaved]);

  // Autosave (debounced)
  useEffect(() => {
    if (!open) return;
    const dirty =
      title !== initial.current.title ||
      content !== initial.current.content ||
      category !== initial.current.category;
    if (!dirty) return;
    const plain = htmlToText(content);
    if (!plain && !title.trim()) return;
    const t = setTimeout(() => { save(true); }, 1500);
    return () => clearTimeout(t);
  }, [title, content, category, open, save]);

  async function shareToFeed() {
    if (!userId) return;
    const plain = htmlToText(content);
    if (!plain) return toast.error("Escreva algo antes de compartilhar");
    await save(true);
    const text = `${title ? `📖 ${title}\n\n` : ""}${plain}`;
    const { error } = await supabase.from("community_posts").insert({
      user_id: userId,
      type: "moment",
      text,
    });
    if (error) toast.error(error.message);
    else toast.success("Compartilhado no feed!");
  }

  function shareWhatsapp() {
    const plain = htmlToText(content);
    const text = `${title ? `*${title}*\n\n` : ""}${plain}`;
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank");
  }

  function exportNote() {
    const plain = htmlToText(content);
    const body = `${title || "Anotação"}\n${"-".repeat(40)}\n\n${plain}\n`;
    const blob = new Blob([body], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(title || "anotacao").replace(/[^\w\-]+/g, "_")}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Anotação exportada");
  }

  async function handleDelete() {
    if (!id) { onClose(); return; }
    if (!confirm("Apagar esta anotação?")) return;
    const { error } = await supabase.from("notes").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Anotação apagada");
    onSaved();
    onClose();
  }

  const plainText = htmlToText(content);

  const IconBtn = ({
    onClick, title, active, danger, children,
  }: {
    onClick: () => void;
    title: string;
    active?: boolean;
    danger?: boolean;
    children: React.ReactNode;
  }) => (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={title}
      className={`h-11 w-11 rounded-xl inline-flex items-center justify-center transition-colors active:scale-95 ${
        danger
          ? "text-destructive hover:bg-destructive/15"
          : active
          ? "bg-primary/15 text-primary"
          : "text-foreground/85 hover:bg-muted/60"
      }`}
    >
      {children}
    </button>
  );

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-3xl p-0 bg-gradient-to-b from-background to-background/95 border-l border-primary/20 flex flex-col gap-0"
      >
        {/* Top bar — safe area + larger taps */}
        <div
          className="border-b border-border/60 bg-background/85 backdrop-blur"
          style={{ paddingTop: "max(env(safe-area-inset-top), 0.5rem)" }}
        >
          <div className="flex items-center gap-1 px-2 sm:px-4 py-2">
            <IconBtn onClick={onClose} title="Voltar">
              <ArrowLeft size={20} />
            </IconBtn>
            <div className="flex-1 text-center text-[11px] sm:text-xs text-muted-foreground truncate px-1">
              {busy
                ? "Salvando..."
                : autoSavedAt
                ? `Salvo às ${autoSavedAt.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`
                : "Rascunho"}
            </div>
            <div className="flex items-center gap-0.5">
              <IconBtn
                onClick={() => setIsFavorite((v) => !v)}
                title="Favoritar"
                active={isFavorite}
              >
                <Star size={20} className={isFavorite ? "fill-primary" : ""} />
              </IconBtn>
              <IconBtn
                onClick={() => setLinkOpen((v) => !v)}
                title="Vincular a conteúdo"
                active={!!linkId}
              >
                <Link2 size={20} />
              </IconBtn>
              <IconBtn onClick={shareToFeed} title="Compartilhar no feed">
                <Share2 size={20} />
              </IconBtn>
              <IconBtn onClick={shareWhatsapp} title="WhatsApp">
                <MessageCircle size={20} />
              </IconBtn>
              <IconBtn onClick={exportNote} title="Exportar">
                <Download size={20} />
              </IconBtn>
              {id && (
                <IconBtn onClick={handleDelete} title="Excluir" danger>
                  <Trash2 size={20} />
                </IconBtn>
              )}
            </div>
          </div>
        </div>

        {/* Editor body */}
        <div className="flex-1 overflow-y-auto px-3 sm:px-8 py-5">
          <div className="max-w-2xl mx-auto space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span>
                {new Date().toLocaleDateString("pt-BR", {
                  weekday: "long", day: "2-digit", month: "long", year: "numeric",
                })}
              </span>
              <span>•</span>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger className="h-8 w-auto min-w-[140px] border-primary/30 bg-primary/5 text-xs">
                  <SelectValue placeholder="Categoria" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Sem categoria</SelectItem>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Título da anotação..."
              className="!text-2xl sm:!text-3xl font-serif font-bold border-0 border-b border-border/60 rounded-none px-0 bg-transparent focus-visible:ring-0 focus-visible:border-primary h-auto py-3"
            />

            {linkOpen && (
              <LinkPicker
                userLinkType={linkType}
                userLinkId={linkId}
                onPick={(t, lid, lbl) => {
                  setLinkType(t); setLinkId(lid); setLinkLabel(lbl);
                  setLinkOpen(false);
                }}
                onClear={() => { setLinkType(null); setLinkId(null); setLinkLabel(null); }}
              />
            )}

            {linkLabel && !linkOpen && (
              <div className="inline-flex items-center gap-2 text-sm bg-primary/10 text-primary px-3 py-1.5 rounded-full border border-primary/30">
                <Link2 size={14} />
                <span>{linkLabel}</span>
                <button
                  onClick={() => { setLinkType(null); setLinkId(null); setLinkLabel(null); }}
                  className="hover:opacity-70"
                >
                  <X size={14} />
                </button>
              </div>
            )}

            <NoteRichEditor value={content} onChange={setContent} />

            <div className="text-xs text-muted-foreground text-right">
              {plainText.length} caracteres • {plainText.split(/\s+/).filter(Boolean).length} palavras
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div
          className="flex items-center justify-between gap-2 px-4 sm:px-6 py-3 border-t border-border/60 bg-background/80 backdrop-blur"
          style={{ paddingBottom: "max(env(safe-area-inset-bottom), 0.75rem)" }}
        >
          <Button variant="outline" onClick={onClose} className="flex-1 sm:flex-none">
            Fechar
          </Button>
          <Button
            onClick={() => save(false)}
            disabled={busy}
            className="flex-1 sm:flex-none bg-gradient-hero text-primary-foreground shadow-lg"
          >
            <Save size={16} className="mr-1" /> {busy ? "Salvando..." : "Salvar"}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function LinkPicker({
  userLinkType, userLinkId, onPick, onClear,
}: {
  userLinkType: string | null;
  userLinkId: string | null;
  onPick: (type: string, id: string, label: string) => void;
  onClear: () => void;
}) {
  const [type, setType] = useState<string>(userLinkType ?? "sermons");
  const [search, setSearch] = useState("");

  const { data: items } = useQuery({
    queryKey: ["link-picker", type, search],
    queryFn: async () => {
      const table = type;
      const q = supabase.from(table as any).select("id, title").limit(20);
      if (search.trim()) q.ilike("title", `%${search}%`);
      const { data } = await q.order("title");
      return ((data ?? []) as unknown) as { id: string; title: string }[];
    },
  });

  const typeLabel: Record<string, string> = {
    sermons: "Pregação", books: "Ebook", devotionals: "Devocional",
  };

  return (
    <div className="bg-card/60 border border-border/60 rounded-xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <Label className="text-sm">Vincular a um conteúdo</Label>
        {userLinkId && (
          <Button variant="ghost" size="sm" onClick={onClear}>
            <X size={14} className="mr-1" /> Remover vínculo
          </Button>
        )}
      </div>
      <div className="flex gap-2">
        {(["sermons", "books", "devotionals"] as const).map((t) => (
          <Button
            key={t}
            variant={type === t ? "default" : "outline"}
            size="sm"
            onClick={() => setType(t)}
          >
            {typeLabel[t]}
          </Button>
        ))}
      </div>
      <Input
        placeholder={`Buscar ${typeLabel[type].toLowerCase()}...`}
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <div className="max-h-56 overflow-y-auto divide-y divide-border/40 rounded-md border border-border/40">
        {!items?.length ? (
          <div className="p-3 text-sm text-muted-foreground text-center">Nenhum resultado.</div>
        ) : (
          items.map((it) => (
            <button
              key={it.id}
              onClick={() => onPick(type, it.id, `${typeLabel[type]}: ${it.title}`)}
              className="w-full text-left px-3 py-2 hover:bg-primary/10 text-sm flex items-center justify-between gap-2"
            >
              <span className="truncate">{it.title}</span>
              {userLinkId === it.id && <Check size={14} className="text-primary shrink-0" />}
            </button>
          ))
        )}
      </div>
    </div>
  );
}
