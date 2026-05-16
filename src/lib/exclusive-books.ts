// Metadata pública (apenas capa/título/sinopse) — SEGURA para o bundle do cliente.
// O conteúdo completo dos capítulos vive em `exclusive-books.server.ts` e só é
// servido para usuários com assinatura ativa via `exclusive-books.functions.ts`.

export interface ExclusiveBookMeta {
  id: string;
  title: string;
  author: string;
  synopsis: string;
  cover_emoji: string;
  kind: "chapters" | "days";
}

export const EXCLUSIVE_BOOKS_META: ExclusiveBookMeta[] = [
  {
    id: "ebook-caminhando-pela-fe",
    title: "Caminhando Pela Fé",
    author: "Anderson Freitas",
    cover_emoji: "🚶‍♂️",
    synopsis:
      "Um convite a viver cada dia confiando que o Pai está conduzindo seus passos, mesmo quando o caminho parece incerto.",
    kind: "chapters",
  },
  {
    id: "ebook-21-dias",
    title: "21 Dias de Transformação Espiritual",
    author: "Anderson Freitas",
    cover_emoji: "🌅",
    synopsis:
      "Um plano diário de 21 dias com versículo, reflexão, aplicação e oração para renovar seu caminho com Deus.",
    kind: "days",
  },
];

export const EXCLUSIVE_BOOK_IDS = EXCLUSIVE_BOOKS_META.map((b) => b.id);
