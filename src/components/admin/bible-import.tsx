import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { BookMarked, Upload } from "lucide-react";

// Aceita formato:
// [{ book_abbr, book_name, book_order, testament, chapter, verse, text }, ...]
// OU formato comum: [{ abbrev, name, chapters: [["v1","v2",...], ...] }, ...]

type Verse = {
  book_abbr: string; book_name: string; book_order: number;
  testament: string; chapter: number; verse: number; text: string;
};

function normalize(raw: any): Verse[] {
  if (!Array.isArray(raw)) throw new Error("JSON deve ser um array");
  // Formato 1: já normalizado
  if (raw[0]?.book_abbr && raw[0]?.text) return raw as Verse[];
  // Formato 2: livros com chapters[][]
  const out: Verse[] = [];
  raw.forEach((book: any, idx: number) => {
    const abbr = book.abbrev || book.abbr || book.book_abbr;
    const name = book.name || book.book_name;
    const order = book.order ?? book.book_order ?? idx + 1;
    const testament = book.testament || (order <= 39 ? "AT" : "NT");
    const chapters = book.chapters;
    if (!Array.isArray(chapters)) throw new Error(`Livro ${name} sem capítulos`);
    chapters.forEach((verses: string[], ci: number) => {
      verses.forEach((text: string, vi: number) => {
        out.push({
          book_abbr: abbr, book_name: name, book_order: order,
          testament, chapter: ci + 1, verse: vi + 1, text,
        });
      });
    });
  });
  return out;
}

export function BibleImport() {
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [count, setCount] = useState<number | null>(null);

  async function loadCount() {
    const { count: c } = await supabase.from("bible_verses").select("*", { count: "exact", head: true });
    setCount(c ?? 0);
  }

  async function handle(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true); setProgress("Lendo arquivo...");
    try {
      const text = await file.text();
      const raw = JSON.parse(text);
      const verses = normalize(raw);
      setProgress(`${verses.length} versículos. Limpando tabela...`);

      // Limpa primeiro
      await supabase.from("bible_verses").delete().gt("id", 0);

      // Insere em lotes de 1000
      const batch = 1000;
      for (let i = 0; i < verses.length; i += batch) {
        const slice = verses.slice(i, i + batch);
        const { error } = await supabase.from("bible_verses").insert(slice);
        if (error) throw error;
        setProgress(`Enviando ${Math.min(i + batch, verses.length)}/${verses.length}...`);
      }
      toast.success(`${verses.length} versículos importados!`);
      setProgress(""); loadCount();
    } catch (err: any) {
      toast.error(`Falha: ${err.message}`);
      setProgress("");
    } finally {
      setBusy(false);
      e.target.value = "";
    }
  }

  return (
    <section className="bg-gradient-card rounded-2xl p-6 border border-border mb-8">
      <h2 className="font-serif text-xl font-bold mb-1 flex items-center gap-2">
        <BookMarked size={20} /> Bíblia Offline
      </h2>
      <p className="text-sm text-muted-foreground mb-4">
        Envie um arquivo JSON com a Bíblia. Os versículos ficam armazenados no servidor e disponíveis para leitura sem internet (após primeira carga).
      </p>

      <div className="flex items-end gap-3 mb-3">
        <div className="flex-1">
          <Label>Arquivo JSON da Bíblia</Label>
          <Input type="file" accept="application/json,.json" onChange={handle} disabled={busy} />
        </div>
        <Button variant="outline" onClick={loadCount} disabled={busy}>Verificar</Button>
      </div>

      {progress && <p className="text-sm text-gold flex items-center gap-2"><Upload size={14} className="animate-pulse" />{progress}</p>}
      {count !== null && <p className="text-sm text-muted-foreground">📖 {count.toLocaleString("pt-BR")} versículos no banco</p>}

      <details className="mt-4 text-xs text-muted-foreground">
        <summary className="cursor-pointer">Formatos aceitos</summary>
        <pre className="mt-2 p-3 bg-secondary/40 rounded text-[10px] overflow-x-auto">{`Formato 1 (normalizado):
[{"book_abbr":"gn","book_name":"Gênesis","book_order":1,"testament":"AT","chapter":1,"verse":1,"text":"No princípio..."}]

Formato 2 (livros com capítulos):
[{"abbrev":"gn","name":"Gênesis","chapters":[["No princípio...","E a terra..."], ...]}]`}</pre>
      </details>
    </section>
  );
}
