import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { parseHarpaFile, type ParsedHymn } from "@/lib/harpa-parser";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Upload, FileText, Trash2 } from "lucide-react";

export function HarpaImport() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [parsed, setParsed] = useState<ParsedHymn[] | null>(null);
  const [filename, setFilename] = useState<string>("");
  const [overwrite, setOverwrite] = useState(true);
  const [busy, setBusy] = useState(false);
  const qc = useQueryClient();

  const { data: count, refetch } = useQuery({
    queryKey: ["hymns-count"],
    queryFn: async () => {
      const { count } = await supabase.from("hymns").select("*", { count: "exact", head: true });
      return count ?? 0;
    },
  });

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) { toast.error("Arquivo muito grande (máx. 10MB)"); return; }
    setFilename(file.name);
    try {
      const text = await file.text();
      const hymns = parseHarpaFile(file.name, text);
      if (hymns.length === 0) {
        toast.error("Nenhum hino reconhecido. Verifique o formato.");
        setParsed(null);
        return;
      }
      setParsed(hymns);
      toast.success(`${hymns.length} hinos prontos para importar`);
    } catch (err: any) {
      toast.error(`Erro ao ler arquivo: ${err.message}`);
      setParsed(null);
    }
  }

  async function importNow() {
    if (!parsed) return;
    setBusy(true);
    try {
      // Upsert em lotes para evitar payloads grandes
      const batchSize = 100;
      let done = 0;
      for (let i = 0; i < parsed.length; i += batchSize) {
        const batch = parsed.slice(i, i + batchSize).map((h) => ({
          number: h.number,
          title: h.title,
          lyrics: h.lyrics,
          stanzas: h.stanzas ?? null,
          is_active: true,
        }));
        const { error } = overwrite
          ? await supabase.from("hymns").upsert(batch, { onConflict: "number" })
          : await supabase.from("hymns").insert(batch);
        if (error) throw error;
        done += batch.length;
      }
      toast.success(`${done} hinos importados`);
      setParsed(null); setFilename("");
      if (inputRef.current) inputRef.current.value = "";
      refetch();
      qc.invalidateQueries({ queryKey: ["hymns-list"] });
    } catch (err: any) {
      toast.error(`Falha ao importar: ${err.message}`);
    } finally {
      setBusy(false);
    }
  }

  async function clearAll() {
    if (!confirm("Apagar TODOS os hinos cadastrados? Essa ação não pode ser desfeita.")) return;
    setBusy(true);
    const { error } = await supabase.from("hymns").delete().gt("number", 0);
    setBusy(false);
    if (error) toast.error(error.message);
    else { toast.success("Hinos removidos"); refetch(); qc.invalidateQueries({ queryKey: ["hymns-list"] }); }
  }

  return (
    <section className="bg-gradient-card rounded-2xl p-6 border border-border mb-8">
      <div className="flex items-center justify-between mb-1">
        <h2 className="font-serif text-xl font-bold">Harpa Cristã — Importar</h2>
        <span className="text-sm text-muted-foreground">{count ?? 0} hinos cadastrados</span>
      </div>
      <p className="text-sm text-muted-foreground mb-4">
        Envie um arquivo <strong>.json</strong> ou <strong>.txt</strong> com os hinos.
      </p>

      <details className="text-xs text-muted-foreground mb-4 bg-secondary/40 p-3 rounded-lg">
        <summary className="cursor-pointer font-medium">Formatos aceitos</summary>
        <div className="mt-2 space-y-2">
          <div>
            <strong>JSON</strong> — array ou objeto com chave <code>hymns</code>:
            <pre className="bg-background/60 p-2 rounded mt-1 overflow-auto">{`[
  { "number": 1, "title": "Chuvas de Graça", "lyrics": "Estrofe 1 linha 1\\nlinha 2\\n\\nEstrofe 2..." },
  { "number": 2, "title": "...", "stanzas": [["linha","linha"],["linha"]] }
]`}</pre>
          </div>
          <div>
            <strong>TXT</strong> — blocos separados por linha em branco dupla. Cabeçalho: <code>123 - Título</code>:
            <pre className="bg-background/60 p-2 rounded mt-1 overflow-auto">{`1 - Chuvas de Graça
Estrofe 1 linha 1
Estrofe 1 linha 2

Estrofe 2 linha 1
Estrofe 2 linha 2


2 - Outro Hino
...`}</pre>
          </div>
        </div>
      </details>

      <div className="flex flex-wrap items-center gap-3">
        <input
          ref={inputRef}
          type="file"
          accept=".json,.txt,application/json,text/plain"
          onChange={onPick}
          className="hidden"
          id="harpa-file"
        />
        <label htmlFor="harpa-file">
          <Button asChild variant="outline" className="cursor-pointer">
            <span><Upload size={16} className="mr-2" />Escolher arquivo</span>
          </Button>
        </label>
        {filename && (
          <span className="inline-flex items-center gap-1 text-sm text-muted-foreground">
            <FileText size={14} />{filename} {parsed && `· ${parsed.length} hinos`}
          </span>
        )}
        <div className="flex items-center gap-2 ml-auto">
          <Switch checked={overwrite} onCheckedChange={setOverwrite} id="ov" />
          <label htmlFor="ov" className="text-sm">Sobrescrever existentes</label>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mt-4">
        <Button onClick={importNow} disabled={!parsed || busy} className="bg-gradient-hero text-primary-foreground">
          {busy ? "Importando…" : "Importar agora"}
        </Button>
        <Button onClick={clearAll} disabled={busy} variant="outline" className="text-destructive">
          <Trash2 size={16} className="mr-2" />Limpar tudo
        </Button>
      </div>
    </section>
  );
}
