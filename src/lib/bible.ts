// Bible API client — uses bible-api.com (Almeida 1969 in Portuguese)
// Endpoint: https://bible-api.com/{ref}?translation=almeida
import { BIBLE_BOOKS_PT } from "@/lib/content";

export interface BibleVerse {
  book_id: string;
  book_name: string;
  chapter: number;
  verse: number;
  text: string;
}

export interface BibleResponse {
  reference: string;
  verses: BibleVerse[];
  text: string;
  translation_id: string;
  translation_name: string;
}

const BIBLE_NAME_TO_ID: Record<string, string> = {
  "Gênesis": "genesis", "Êxodo": "exodus", "Levítico": "leviticus",
  "Números": "numbers", "Deuteronômio": "deuteronomy", "Josué": "joshua",
  "Juízes": "judges", "Rute": "ruth", "1 Samuel": "1 samuel",
  "2 Samuel": "2 samuel", "1 Reis": "1 kings", "2 Reis": "2 kings",
  "1 Crônicas": "1 chronicles", "2 Crônicas": "2 chronicles",
  "Esdras": "ezra", "Neemias": "nehemiah", "Ester": "esther",
  "Jó": "job", "Salmos": "psalms", "Provérbios": "proverbs",
  "Eclesiastes": "ecclesiastes", "Cânticos": "song of solomon",
  "Isaías": "isaiah", "Jeremias": "jeremiah", "Lamentações": "lamentations",
  "Ezequiel": "ezekiel", "Daniel": "daniel", "Oséias": "hosea",
  "Joel": "joel", "Amós": "amos", "Obadias": "obadiah",
  "Jonas": "jonah", "Miquéias": "micah", "Naum": "nahum",
  "Habacuque": "habakkuk", "Sofonias": "zephaniah", "Ageu": "haggai",
  "Zacarias": "zechariah", "Malaquias": "malachi",
  "Mateus": "matthew", "Marcos": "mark", "Lucas": "luke", "João": "john",
  "Atos": "acts", "Romanos": "romans", "1 Coríntios": "1 corinthians",
  "2 Coríntios": "2 corinthians", "Gálatas": "galatians", "Efésios": "ephesians",
  "Filipenses": "philippians", "Colossenses": "colossians",
  "1 Tessalonicenses": "1 thessalonians", "2 Tessalonicenses": "2 thessalonians",
  "1 Timóteo": "1 timothy", "2 Timóteo": "2 timothy", "Tito": "titus",
  "Filemom": "philemon", "Hebreus": "hebrews", "Tiago": "james",
  "1 Pedro": "1 peter", "2 Pedro": "2 peter", "1 João": "1 john",
  "2 João": "2 john", "3 João": "3 john", "Judas": "jude",
  "Apocalipse": "revelation",
};

// ============= Bíblia offline (Almeida Corrigida Fiel — domínio público) =============
// Carrega o JSON empacotado no app sob demanda (code-split via dynamic import).
type LocalBible = Record<string, string[][]>;
let _localBiblePromise: Promise<LocalBible> | undefined;
function loadLocalBible(): Promise<LocalBible> {
  if (!_localBiblePromise) {
    _localBiblePromise = import("@/data/bible-pt-acf.json").then(
      (m) => (m.default ?? m) as LocalBible,
    );
  }
  return _localBiblePromise;
}

export async function fetchChapter(bookNamePt: string, chapter: number): Promise<BibleResponse> {
  // Servimos SEMPRE da Bíblia local (Almeida Corrigida Fiel, em português).
  // Sem fallback online para evitar que algum capítulo apareça em inglês.
  const bible = await loadLocalBible();
  const book = bible[bookNamePt];
  const verses = book?.[chapter - 1];
  if (!verses || verses.length === 0) {
    throw new Error(`Capítulo não encontrado: ${bookNamePt} ${chapter}`);
  }
  const bookId = BIBLE_NAME_TO_ID[bookNamePt] ?? bookNamePt;
  return {
    reference: `${bookNamePt} ${chapter}`,
    verses: verses.map((text, i) => ({
      book_id: bookId,
      book_name: bookNamePt,
      chapter,
      verse: i + 1,
      text,
    })),
    text: verses.join(" "),
    translation_id: "acf",
    translation_name: "Almeida Corrigida Fiel",
  };
}


// ============= Reference parser =============
// Aceita: "João 3:16", "joao 3 16", "Salmos 23", "1 Coríntios 13:4-7",
// "Sl 23", "Rm 8.28", etc. Retorna abbr + capítulo + versículo (opcional).
export interface ParsedRef {
  abbr: string;
  bookName: string;
  chapter: number;
  verse?: number;
}

function normalize(s: string) {
  return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
}

// Aliases comuns (abreviações populares em português)
const ALIASES: Record<string, string> = {
  "gn": "gn", "gen": "gn", "genesis": "gn",
  "ex": "ex", "exodo": "ex",
  "lv": "lv", "lev": "lv", "levitico": "lv",
  "nm": "nm", "num": "nm", "numeros": "nm",
  "dt": "dt", "deut": "dt", "deuteronomio": "dt",
  "js": "js", "jos": "js", "josue": "js",
  "jz": "jz", "juizes": "jz",
  "rt": "rt", "rute": "rt",
  "1sm": "1sm", "1 sm": "1sm", "1samuel": "1sm", "1 samuel": "1sm",
  "2sm": "2sm", "2 sm": "2sm", "2samuel": "2sm", "2 samuel": "2sm",
  "1rs": "1rs", "1 rs": "1rs", "1reis": "1rs", "1 reis": "1rs",
  "2rs": "2rs", "2 rs": "2rs", "2reis": "2rs", "2 reis": "2rs",
  "1cr": "1cr", "1 cr": "1cr", "1cronicas": "1cr", "1 cronicas": "1cr",
  "2cr": "2cr", "2 cr": "2cr", "2cronicas": "2cr", "2 cronicas": "2cr",
  "ed": "ed", "esdras": "ed",
  "ne": "ne", "neemias": "ne",
  "et": "et", "ester": "et",
  "jo (livro)": "jó", "jo livro": "jó",
  "sl": "sl", "salmo": "sl", "salmos": "sl",
  "pv": "pv", "prov": "pv", "proverbios": "pv",
  "ec": "ec", "ecl": "ec", "eclesiastes": "ec",
  "ct": "ct", "cantares": "ct", "canticos": "ct", "cantico": "ct",
  "is": "is", "isaias": "is",
  "jr": "jr", "jeremias": "jr",
  "lm": "lm", "lamentacoes": "lm",
  "ez": "ez", "ezequiel": "ez",
  "dn": "dn", "daniel": "dn",
  "os": "os", "oseias": "os",
  "jl": "jl", "joel": "jl",
  "am": "am", "amos": "am",
  "ob": "ob", "obadias": "ob",
  "jn": "jn", "jonas": "jn",
  "mq": "mq", "miqueias": "mq",
  "na": "na", "naum": "na",
  "hc": "hc", "habacuque": "hc",
  "sf": "sf", "sofonias": "sf",
  "ag": "ag", "ageu": "ag",
  "zc": "zc", "zacarias": "zc",
  "ml": "ml", "malaquias": "ml",
  "mt": "mt", "mateus": "mt",
  "mc": "mc", "marcos": "mc",
  "lc": "lc", "lucas": "lc",
  "joao": "jo", "jo": "jo",
  "at": "at", "atos": "at",
  "rm": "rm", "romanos": "rm",
  "1co": "1co", "1 co": "1co", "1corintios": "1co", "1 corintios": "1co",
  "2co": "2co", "2 co": "2co", "2corintios": "2co", "2 corintios": "2co",
  "gl": "gl", "galatas": "gl",
  "ef": "ef", "efesios": "ef",
  "fp": "fp", "filipenses": "fp",
  "cl": "cl", "colossenses": "cl",
  "1ts": "1ts", "1 ts": "1ts", "1tessalonicenses": "1ts", "1 tessalonicenses": "1ts",
  "2ts": "2ts", "2 ts": "2ts", "2tessalonicenses": "2ts", "2 tessalonicenses": "2ts",
  "1tm": "1tm", "1 tm": "1tm", "1timoteo": "1tm", "1 timoteo": "1tm",
  "2tm": "2tm", "2 tm": "2tm", "2timoteo": "2tm", "2 timoteo": "2tm",
  "tt": "tt", "tito": "tt",
  "fm": "fm", "filemom": "fm",
  "hb": "hb", "heb": "hb", "hebreus": "hb",
  "tg": "tg", "tiago": "tg",
  "1pe": "1pe", "1 pe": "1pe", "1pedro": "1pe", "1 pedro": "1pe",
  "2pe": "2pe", "2 pe": "2pe", "2pedro": "2pe", "2 pedro": "2pe",
  "1jo": "1jo", "1 jo": "1jo", "1joao": "1jo", "1 joao": "1jo",
  "2jo": "2jo", "2 jo": "2jo", "2joao": "2jo", "2 joao": "2jo",
  "3jo": "3jo", "3 jo": "3jo", "3joao": "3jo", "3 joao": "3jo",
  "jd": "jd", "judas": "jd",
  "ap": "ap", "apocalipse": "ap",
};

// Parse references with optional verse range, e.g. "1Samuel 18:6-9", "Mateus 6:25-34", "Sl 23"
export interface ParsedPassage {
  bookName: string;
  chapter: number;
  verseStart?: number;
  verseEnd?: number;
}

export function parsePassage(input: string): ParsedPassage | null {
  const raw = input.trim();
  if (!raw) return null;
  const m = raw.match(/^\s*((?:[1-3]\s*)?[A-Za-zÀ-ÿ]+)\s*(\d{1,3})(?:\s*[:.\s]\s*(\d{1,3})(?:\s*[-–—]\s*(\d{1,3}))?)?/);
  if (!m) return null;
  const bookKey = normalize(m[1]).replace(/\s+/g, " ");
  const chapter = parseInt(m[2], 10);
  const verseStart = m[3] ? parseInt(m[3], 10) : undefined;
  const verseEnd = m[4] ? parseInt(m[4], 10) : undefined;
  let abbr = ALIASES[bookKey] ?? ALIASES[bookKey.replace(/\s+/g, "")];
  if (!abbr) {
    const found = BIBLE_BOOKS_PT.find((b) => normalize(b.name) === bookKey);
    if (found) abbr = found.abbr;
  }
  if (!abbr) return null;
  const meta = BIBLE_BOOKS_PT.find((b) => b.abbr === abbr);
  if (!meta) return null;
  return { bookName: meta.name, chapter, verseStart, verseEnd };
}

export async function fetchPassage(reference: string): Promise<{ reference: string; bookName: string; chapter: number; verses: { verse: number; text: string }[] } | null> {
  const p = parsePassage(reference);
  if (!p) return null;
  const bible = await loadLocalBible();
  const book = bible[p.bookName];
  const chapterVerses = book?.[p.chapter - 1];
  if (!chapterVerses) return null;
  const start = p.verseStart ?? 1;
  const end = p.verseEnd ?? p.verseStart ?? chapterVerses.length;
  const verses = chapterVerses
    .map((text, i) => ({ verse: i + 1, text }))
    .filter((v) => v.verse >= start && v.verse <= end);
  return { reference, bookName: p.bookName, chapter: p.chapter, verses };
}

export function parseReference(input: string): ParsedRef | null {
  const raw = input.trim();
  if (!raw) return null;
  // Captura: [1-3]? Nome do livro + capítulo (+ :v ou .v ou espaço v)
  const m = raw.match(/^\s*((?:[1-3]\s*)?[A-Za-zÀ-ÿ]+)\s*(\d{1,3})(?:\s*[:.\s]\s*(\d{1,3}))?/);
  if (!m) return null;
  const bookKey = normalize(m[1]).replace(/\s+/g, " ");
  const chapter = parseInt(m[2], 10);
  const verse = m[3] ? parseInt(m[3], 10) : undefined;

  let abbr = ALIASES[bookKey] ?? ALIASES[bookKey.replace(/\s+/g, "")];
  if (!abbr) {
    // Tenta correspondência por nome completo normalizado
    const found = BIBLE_BOOKS_PT.find((b) => normalize(b.name) === bookKey);
    if (found) abbr = found.abbr;
  }
  if (!abbr) return null;
  const meta = BIBLE_BOOKS_PT.find((b) => b.abbr === abbr);
  if (!meta) return null;
  if (chapter < 1 || chapter > meta.chapters) return null;
  return { abbr, bookName: meta.name, chapter, verse };
}
