import { useState, useRef, useEffect } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Sparkles, Image as ImageIcon, Mic, BookOpen, X, Loader2, Square } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { toast } from "sonner";
import { registerActivity } from "@/lib/streak";

type ComposerProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPosted?: () => void;
};

type PostType = "moment" | "testimony" | "prayer" | "verse_share";

export function Composer({ open, onOpenChange, onPosted }: ComposerProps) {
  const { user } = useAuth();
  const [tab, setTab] = useState<"texto" | "foto" | "audio" | "versiculo">("texto");
  const [text, setText] = useState("");
  const [type, setType] = useState<PostType>("moment");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [verseQuery, setVerseQuery] = useState("");
  const [verseResults, setVerseResults] = useState<{ id: number; book_name: string; chapter: number; verse: number; text: string }[]>([]);
  const [selectedVerse, setSelectedVerse] = useState<{ ref: string; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // audio recording
  const [recording, setRecording] = useState(false);
  const [recordTime, setRecordTime] = useState(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const tickRef = useRef<number | null>(null);

  useEffect(() => {
    if (!open) reset();
  }, [open]);

  function reset() {
    setText("");
    setType("moment");
    setImageFile(null);
    setImagePreview(null);
    setAudioBlob(null);
    setAudioUrl(null);
    setVerseQuery("");
    setVerseResults([]);
    setSelectedVerse(null);
    setRecording(false);
    setRecordTime(0);
    setTab("texto");
  }

  function pickImage(file: File) {
    if (file.size > 10 * 1024 * 1024) return toast.error("Imagem muito grande (máx 10 MB)");
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    setType("moment");
  }

  async function startRecording() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (e) => e.data.size && chunksRef.current.push(e.data);
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        setAudioBlob(blob);
        setAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
      };
      mr.start();
      recorderRef.current = mr;
      setRecording(true);
      setRecordTime(0);
      tickRef.current = window.setInterval(() => {
        setRecordTime((t) => {
          if (t >= 60) {
            stopRecording();
            return t;
          }
          return t + 1;
        });
      }, 1000);
    } catch {
      toast.error("Não consegui acessar o microfone");
    }
  }
  function stopRecording() {
    recorderRef.current?.stop();
    if (tickRef.current) clearInterval(tickRef.current);
    setRecording(false);
  }

  async function searchVerse() {
    if (!verseQuery.trim()) return;
    const { data } = await supabase.rpc("search_bible" as any, { q: verseQuery, lim: 20 });
    setVerseResults((data as any) ?? []);
  }

  async function publish() {
    if (!user) return toast.error("Entre para publicar");
    if (!text.trim() && !imageFile && !audioBlob && !selectedVerse) {
      return toast.error("Escreva algo, anexe uma foto, áudio ou versículo");
    }
    setSubmitting(true);
    try {
      let image_url: string | null = null;
      let audio_url: string | null = null;

      if (imageFile) {
        const ext = imageFile.name.split(".").pop() || "jpg";
        const path = `${user.id}/${Date.now()}.${ext}`;
        const { error } = await supabase.storage.from("community-media").upload(path, imageFile, { upsert: false });
        if (error) throw error;
        image_url = supabase.storage.from("community-media").getPublicUrl(path).data.publicUrl;
      }

      if (audioBlob) {
        const path = `${user.id}/${Date.now()}.webm`;
        const { error } = await supabase.storage.from("community-media").upload(path, audioBlob, { upsert: false, contentType: "audio/webm" });
        if (error) throw error;
        audio_url = supabase.storage.from("community-media").getPublicUrl(path).data.publicUrl;
      }

      const finalType: PostType = selectedVerse ? "verse_share" : audio_url ? "testimony" : type;

      const { error } = await supabase.from("community_posts" as any).insert({
        user_id: user.id,
        type: finalType,
        text: text.trim() || null,
        image_url,
        audio_url,
        verse_text: selectedVerse?.text ?? null,
        verse_ref: selectedVerse?.ref ?? null,
      });
      if (error) throw error;

      toast.success("Publicado!");
      registerActivity("post");
      reset();
      onOpenChange(false);
      onPosted?.();
    } catch (err: any) {
      console.error(err);
      toast.error(err?.message || "Falha ao publicar");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="h-[90vh] sm:h-[85vh] flex flex-col p-0 rounded-t-3xl">
        <SheetHeader className="px-5 pt-5 pb-3 border-b border-border">
          <SheetTitle className="text-left flex items-center gap-2">
            <Sparkles size={18} className="text-primary" />
            Compartilhar momento com Deus
          </SheetTitle>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* tipo da postagem */}
          <div className="flex gap-2 flex-wrap">
            {(
              [
                ["moment", "✨ Momento"],
                ["testimony", "🙌 Testemunho"],
                ["prayer", "🙏 Pedido"],
                ["verse_share", "📖 Versículo"],
              ] as [PostType, string][]
            ).map(([k, l]) => (
              <button
                key={k}
                onClick={() => setType(k)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border ${
                  type === k ? "bg-foreground text-background border-foreground" : "border-border hover:bg-muted"
                }`}
              >
                {l}
              </button>
            ))}
          </div>

          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="O que Deus colocou no seu coração hoje?"
            rows={5}
            className="resize-none text-[15px] leading-relaxed border-border rounded-2xl"
          />

          <Tabs value={tab} onValueChange={(v) => setTab(v as any)}>
            <TabsList className="grid grid-cols-4 w-full">
              <TabsTrigger value="texto" className="text-xs"><Sparkles size={14} /></TabsTrigger>
              <TabsTrigger value="foto" className="text-xs"><ImageIcon size={14} /></TabsTrigger>
              <TabsTrigger value="audio" className="text-xs"><Mic size={14} /></TabsTrigger>
              <TabsTrigger value="versiculo" className="text-xs"><BookOpen size={14} /></TabsTrigger>
            </TabsList>

            <TabsContent value="texto" className="text-sm text-muted-foreground pt-2">
              Escreva livremente acima. Você pode publicar só com texto.
            </TabsContent>

            <TabsContent value="foto" className="space-y-2 pt-2">
              {imagePreview ? (
                <div className="relative">
                  <img src={imagePreview} alt="" className="w-full max-h-64 object-cover rounded-2xl" />
                  <button
                    onClick={() => { setImageFile(null); setImagePreview(null); }}
                    className="absolute top-2 right-2 w-8 h-8 rounded-full bg-background/90 flex items-center justify-center"
                  >
                    <X size={16} />
                  </button>
                </div>
              ) : (
                <label className="block w-full py-10 border-2 border-dashed border-border rounded-2xl text-center cursor-pointer hover:bg-muted/30">
                  <ImageIcon size={28} className="mx-auto mb-2 text-muted-foreground" />
                  <div className="text-sm font-medium">Tocar para escolher foto</div>
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && pickImage(e.target.files[0])} />
                </label>
              )}
            </TabsContent>

            <TabsContent value="audio" className="space-y-3 pt-2">
              {audioUrl ? (
                <div className="space-y-2">
                  <audio src={audioUrl} controls className="w-full" />
                  <Button variant="outline" size="sm" onClick={() => { setAudioBlob(null); setAudioUrl(null); }} className="rounded-full">
                    <X size={14} className="mr-1" /> Remover
                  </Button>
                </div>
              ) : recording ? (
                <div className="flex flex-col items-center gap-3 py-6">
                  <div className="w-16 h-16 rounded-full bg-red-500 flex items-center justify-center animate-pulse">
                    <Mic size={28} className="text-white" />
                  </div>
                  <div className="font-mono text-2xl tabular-nums">{Math.floor(recordTime / 60)}:{String(recordTime % 60).padStart(2, "0")}</div>
                  <Button onClick={stopRecording} variant="destructive" size="sm" className="rounded-full">
                    <Square size={14} className="mr-1" /> Parar
                  </Button>
                  <div className="text-xs text-muted-foreground">Máx 60 segundos</div>
                </div>
              ) : (
                <div className="text-center py-6">
                  <Button onClick={startRecording} className="rounded-full">
                    <Mic size={16} className="mr-2" /> Gravar áudio
                  </Button>
                  <div className="text-xs text-muted-foreground mt-2">Compartilhe sua voz, oração ou louvor</div>
                </div>
              )}
            </TabsContent>

            <TabsContent value="versiculo" className="space-y-3 pt-2">
              {selectedVerse ? (
                <div className="p-3 rounded-2xl border border-border bg-card">
                  <div className="font-serif italic text-sm leading-relaxed">"{selectedVerse.text}"</div>
                  <div className="text-xs font-semibold text-primary mt-2">— {selectedVerse.ref}</div>
                  <Button variant="outline" size="sm" onClick={() => setSelectedVerse(null)} className="rounded-full mt-2">
                    <X size={14} className="mr-1" /> Remover
                  </Button>
                </div>
              ) : (
                <>
                  <div className="flex gap-2">
                    <Input
                      value={verseQuery}
                      onChange={(e) => setVerseQuery(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), searchVerse())}
                      placeholder="Buscar versículo..."
                      className="rounded-full"
                    />
                    <Button onClick={searchVerse} variant="outline" className="rounded-full">Buscar</Button>
                  </div>
                  <div className="space-y-1.5 max-h-60 overflow-y-auto">
                    {verseResults.map((v) => (
                      <button
                        key={v.id}
                        onClick={() => setSelectedVerse({ ref: `${v.book_name} ${v.chapter}:${v.verse}`, text: v.text })}
                        className="w-full text-left p-3 rounded-xl border border-border hover:bg-muted/40"
                      >
                        <div className="text-xs font-bold text-primary">{v.book_name} {v.chapter}:{v.verse}</div>
                        <div className="text-sm mt-1 line-clamp-2">{v.text}</div>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </TabsContent>
          </Tabs>
        </div>

        <div className="px-5 py-4 border-t border-border flex gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} className="rounded-full flex-1">
            Cancelar
          </Button>
          <Button onClick={publish} disabled={submitting} className="rounded-full flex-[2]">
            {submitting ? <Loader2 size={16} className="animate-spin mr-2" /> : <Sparkles size={16} className="mr-2" />}
            Publicar
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
