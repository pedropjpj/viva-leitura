export type AchievementStats = {
  bibleChapters: number;
  prayerRequests: number;
  devotionalsFav: number;
  hymnsFav: number;
  booksFav: number;
  booksReading: number;
  totalFavorites: number;
};

export type Achievement = {
  key: string;
  title: string;
  description: string;
  emoji: string;
  goal: number;
  category: "bible" | "prayer" | "devotional" | "hymn" | "book" | "geral";
  value: (s: AchievementStats) => number;
};

export const ACHIEVEMENTS: Achievement[] = [
  // Bíblia
  { key: "bible_1",  emoji: "📖", title: "Primeira leitura", description: "Leia 1 capítulo da Bíblia", goal: 1, category: "bible", value: (s) => s.bibleChapters },
  { key: "bible_10", emoji: "📚", title: "Sede de Palavra", description: "Leia 10 capítulos", goal: 10, category: "bible", value: (s) => s.bibleChapters },
  { key: "bible_50", emoji: "🏆", title: "Estudante fiel", description: "Leia 50 capítulos", goal: 50, category: "bible", value: (s) => s.bibleChapters },
  { key: "bible_200", emoji: "👑", title: "Mestre na Palavra", description: "Leia 200 capítulos", goal: 200, category: "bible", value: (s) => s.bibleChapters },

  // Oração
  { key: "prayer_1",  emoji: "🙏", title: "Primeira oração", description: "Envie seu primeiro pedido de oração", goal: 1, category: "prayer", value: (s) => s.prayerRequests },
  { key: "prayer_10", emoji: "✨", title: "Vida de oração", description: "Envie 10 pedidos de oração", goal: 10, category: "prayer", value: (s) => s.prayerRequests },

  // Devocionais
  { key: "dev_1",  emoji: "💛", title: "Devocional do dia", description: "Favorite 1 devocional", goal: 1, category: "devotional", value: (s) => s.devotionalsFav },
  { key: "dev_10", emoji: "🌟", title: "Coração devoto", description: "Favorite 10 devocionais", goal: 10, category: "devotional", value: (s) => s.devotionalsFav },

  // Hinos
  { key: "hymn_5",  emoji: "🎵", title: "Voz de adoração", description: "Favorite 5 hinos da Harpa", goal: 5, category: "hymn", value: (s) => s.hymnsFav },

  // Livros
  { key: "book_1",  emoji: "📕", title: "Primeira leitura", description: "Comece a ler um livro", goal: 1, category: "book", value: (s) => s.booksReading },
  { key: "book_5",  emoji: "📚", title: "Leitor dedicado", description: "Leia 5 livros diferentes", goal: 5, category: "book", value: (s) => s.booksReading },

  // Geral
  { key: "all_25",  emoji: "🌈", title: "Apaixonado pela Palavra", description: "25 itens favoritados no total", goal: 25, category: "geral", value: (s) => s.totalFavorites },
];
