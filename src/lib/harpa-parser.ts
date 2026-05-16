// Parser para arquivos da Harpa Cristã (JSON ou TXT)

export interface ParsedHymn {
  number: number;
  title: string;
  lyrics: string;
  stanzas?: string[][];
}

function brToLines(s: string): string[] {
  return String(s)
    .replace(/<br\s*\/?>/gi, "\n")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
}

function normalizeHymn(raw: any, keyHint?: string | number): ParsedHymn | null {
  if (!raw || typeof raw !== "object") return null;

  // Formato Daniel Liberato: { hino: "1 - Título", coro: "...", verses: { "1": "..." } }
  if (typeof raw.hino === "string" && (raw.verses || raw.coro)) {
    const m = raw.hino.match(/^\s*(\d{1,4})\s*[-.–:)]\s*(.+)$/);
    let number = m ? parseInt(m[1], 10) : Number(keyHint);
    const title = (m ? m[2] : raw.hino).trim();
    if (!Number.isFinite(number) || number <= 0 || !title) return null;

    const stanzas: string[][] = [];
    const chorus = raw.coro ? brToLines(raw.coro) : null;
    if (chorus && chorus.length) stanzas.push(chorus);

    const versesObj = raw.verses ?? raw.versos ?? {};
    const keys = Object.keys(versesObj).sort((a, b) => Number(a) - Number(b));
    for (const k of keys) {
      const lines = brToLines(versesObj[k]);
      if (lines.length) stanzas.push(lines);
    }
    if (stanzas.length === 0) return null;
    const lyrics = stanzas.map((s) => s.join("\n")).join("\n\n");
    return { number, title, lyrics, stanzas };
  }

  const number = Number(raw.number ?? raw.numero ?? raw.num ?? raw.id ?? keyHint);
  const title = String(raw.title ?? raw.titulo ?? raw.nome ?? "").trim();
  let lyrics = "";
  let stanzas: string[][] | undefined;

  if (Array.isArray(raw.stanzas) || Array.isArray(raw.estrofes)) {
    const arr = (raw.stanzas ?? raw.estrofes) as any[];
    stanzas = arr.map((s) =>
      Array.isArray(s)
        ? s.map(String)
        : String(s).split(/\r?\n/).filter((l) => l.trim().length > 0),
    );
    lyrics = stanzas.map((s) => s.join("\n")).join("\n\n");
  } else {
    lyrics = String(raw.lyrics ?? raw.letra ?? raw.text ?? raw.texto ?? "").trim();
    stanzas = lyrics
      .split(/\n\s*\n/)
      .map((block) => block.split(/\r?\n/).filter((l) => l.trim().length > 0));
  }

  if (!Number.isFinite(number) || number <= 0 || !title || !lyrics) return null;
  return { number, title, lyrics, stanzas };
}

export function parseJson(text: string): ParsedHymn[] {
  const data = JSON.parse(text);
  let entries: Array<[string | number | undefined, any]> = [];
  if (Array.isArray(data)) entries = data.map((v, i) => [i, v]);
  else if (Array.isArray(data.hymns)) entries = data.hymns.map((v: any, i: number) => [i, v]);
  else if (Array.isArray(data.harpa)) entries = data.harpa.map((v: any, i: number) => [i, v]);
  else if (Array.isArray(data.hinos)) entries = data.hinos.map((v: any, i: number) => [i, v]);
  else entries = Object.entries(data); // formato keyed por número (Daniel Liberato)
  return entries
    .map(([k, v]) => normalizeHymn(v, k))
    .filter((h): h is ParsedHymn => h !== null);
}

// Formato TXT esperado: blocos separados por linha em branco dupla.
// Primeira linha do bloco: "123 - Título" ou "123. Título" ou "Hino 123 - Título"
// Estrofes separadas por linha em branco simples dentro do bloco.
export function parseTxt(text: string): ParsedHymn[] {
  const normalized = text.replace(/\r\n/g, "\n");
  const blocks = normalized.split(/\n{3,}/).map((b) => b.trim()).filter(Boolean);

  const out: ParsedHymn[] = [];
  for (const block of blocks) {
    const lines = block.split("\n");
    const header = lines[0].trim();
    const m = header.match(/^(?:hino\s+)?(\d{1,4})\s*[-.–:)]\s*(.+)$/i)
      ?? header.match(/^(\d{1,4})\s+(.+)$/);
    if (!m) continue;
    const number = parseInt(m[1], 10);
    const title = m[2].trim();
    const body = lines.slice(1).join("\n").trim();
    if (!body) continue;
    const stanzas = body
      .split(/\n\s*\n/)
      .map((b) => b.split("\n").map((l) => l.trim()).filter(Boolean));
    out.push({ number, title, lyrics: body, stanzas });
  }
  return out;
}

export function parseHarpaFile(filename: string, text: string): ParsedHymn[] {
  const isJson = filename.toLowerCase().endsWith(".json") || text.trim().startsWith("[") || text.trim().startsWith("{");
  return isJson ? parseJson(text) : parseTxt(text);
}
