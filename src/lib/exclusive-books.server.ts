// Conteúdo COMPLETO dos eBooks exclusivos.
// Este arquivo termina em `.server.ts` e é bloqueado do bundle do cliente.
// Acesso somente via server functions com verificação de assinatura.

export interface BookChapter {
  title: string;
  content: string;
}

export interface ChaptersBookContent {
  kind: "chapters";
  id: string;
  title: string;
  author: string;
  synopsis: string;
  cover_emoji: string;
  chapters: BookChapter[];
}

export interface TransformDay {
  day: number;
  verse: string;
  reference: string;
  reflection: string;
  application: string;
  prayer: string;
}

export interface DaysBookContent {
  kind: "days";
  id: string;
  title: string;
  author: string;
  synopsis: string;
  cover_emoji: string;
  days: TransformDay[];
}

export type ExclusiveBookContent = ChaptersBookContent | DaysBookContent;

const EBOOK_CAMINHANDO: ChaptersBookContent = {
  kind: "chapters",
  id: "ebook-caminhando-pela-fe",
  title: "Caminhando Pela Fé",
  author: "Anderson Freitas",
  cover_emoji: "🚶‍♂️",
  synopsis:
    "Um convite a viver cada dia confiando que o Pai está conduzindo seus passos, mesmo quando o caminho parece incerto.",
  chapters: [
    {
      title: "Capítulo 1 — O Primeiro Passo",
      content: `Há um momento em toda jornada de fé em que precisamos dar o primeiro passo sem ver o caminho inteiro. Foi assim com Abraão, que partiu sem saber para onde ia. Foi assim com Pedro, que pôs o pé fora do barco no meio da tempestade.

A fé não nasce da clareza completa, mas da confiança em Quem nos chama. Talvez você esteja diante de uma decisão e queira garantias antes de avançar. Mas Deus raramente entrega o mapa todo — Ele entrega o próximo passo, e isso basta.

Levante-se. O caminho começa quando você decide caminhar.`,
    },
    {
      title: "Capítulo 2 — Caminhando no Deserto",
      content: `Todos nós passaremos por desertos. Lugares onde a paisagem é seca, a oração parece não chegar ao teto e a alegria some. Mas o deserto não é o fim — é a sala de aula. É lá que Deus nos ensina a depender Dele de forma que jamais aprenderíamos no oásis.

O povo de Israel passou 40 anos no deserto. Não porque Deus se esqueceu deles, mas porque Ele estava formando um caráter capaz de habitar a terra prometida. Se você está no deserto agora, não desperdice essa estação. Ouça. Aprenda. Confie. A travessia tem um destino.`,
    },
    {
      title: "Capítulo 3 — Quando a Fé Vacila",
      content: `Mesmo os gigantes da fé tiveram momentos de fraqueza. Elias, depois de uma das maiores vitórias espirituais da Bíblia, sentou-se debaixo de um zimbro e pediu para morrer. E o que Deus fez? Não o repreendeu — alimentou-o, deu-lhe descanso e, na hora certa, falou em voz mansa e suave.

Se sua fé está vacilando, não se condene. Coma, descanse, e escute a voz suave do Pai. Ele não desiste de você. Está restaurando, com ternura, o que parecia quebrado.`,
    },
    {
      title: "Capítulo 4 — Caminhando com Outros",
      content: `Caminhar pela fé não é caminhar sozinho. Deus nos colocou em comunidade porque sabe que somos fortalecidos quando temos companheiros de jornada. Os discípulos foram enviados de dois em dois. Paulo sempre andou com alguém.

Hoje, valorize quem caminha contigo. Ore por essas pessoas, sirva-as, deixe-se servir. Há graça especial reservada para os que andam juntos no Senhor.`,
    },
    {
      title: "Capítulo 5 — O Destino É Cristo",
      content: `No fim das contas, caminhar pela fé não é só sobre chegar em algum lugar — é sobre tornar-se semelhante a Alguém. O destino dessa jornada é Cristo formado em nós.

Cada passo, cada lágrima, cada vitória te aproxima do retrato do Filho. E quando o caminho terminar, o Pai te dirá: "Bem está, servo bom e fiel". Continue caminhando. A herança é gloriosa.`,
    },
  ],
};

const TRANSFORM_THEMES: Array<[string, string, string]> = [
  ["Renovação da mente", "Romanos 12:2", "E não vos conformeis com este mundo, mas transformai-vos pela renovação da vossa mente."],
  ["Identidade em Cristo", "2 Coríntios 5:17", "Assim que, se alguém está em Cristo, nova criatura é."],
  ["Tempo com Deus", "Salmos 5:3", "Pela manhã ouvirás a minha voz, ó Senhor."],
  ["Descanso na graça", "Mateus 11:28", "Vinde a mim, todos os que estais cansados e oprimidos."],
  ["Poder do Espírito", "Atos 1:8", "Recebereis a virtude do Espírito Santo."],
  ["Disciplina espiritual", "1 Timóteo 4:7", "Exercita-te a ti mesmo em piedade."],
  ["Comunidade", "Hebreus 10:25", "Não deixemos a nossa congregação."],
  ["Verdade que liberta", "João 8:32", "Conhecereis a verdade, e a verdade vos libertará."],
  ["Oração eficaz", "Tiago 5:16", "Muito pode, por sua eficácia, a súplica do justo."],
  ["Generosidade", "Atos 20:35", "Mais bem-aventurada coisa é dar do que receber."],
  ["Vida no Espírito", "Gálatas 5:25", "Se vivemos em Espírito, andemos também em Espírito."],
  ["Pureza de coração", "Mateus 5:8", "Bem-aventurados os limpos de coração."],
  ["Esperança", "Romanos 15:13", "O Deus de esperança vos encha de toda alegria."],
  ["Perdão", "Mateus 6:14", "Se perdoardes aos homens... vosso Pai vos perdoará."],
  ["Confiança", "Salmos 37:5", "Entrega o teu caminho ao Senhor; confia nele."],
  ["Adoração", "Salmos 95:6", "Vinde, adoremos e prostremo-nos."],
  ["Missão", "Mateus 28:19", "Ide, fazei discípulos de todas as nações."],
  ["Frutificar", "João 15:5", "Aquele que está em mim, e eu nele, esse dá muito fruto."],
  ["Visão eterna", "Colossenses 3:2", "Pensai nas coisas que são de cima."],
  ["Batalha espiritual", "Efésios 6:11", "Revesti-vos de toda a armadura de Deus."],
  ["Vitória final", "Apocalipse 21:5", "Eis que faço novas todas as coisas."],
];

const EBOOK_21_DIAS: DaysBookContent = {
  kind: "days",
  id: "ebook-21-dias",
  title: "21 Dias de Transformação Espiritual",
  author: "Anderson Freitas",
  cover_emoji: "🌅",
  synopsis:
    "Um plano diário de 21 dias com versículo, reflexão, aplicação e oração para renovar seu caminho com Deus.",
  days: TRANSFORM_THEMES.map(([theme, ref, verse], i) => ({
    day: i + 1,
    verse,
    reference: ref,
    reflection: `Hoje, no Dia ${i + 1}, somos convidados a refletir sobre **${theme}**. Esta é uma oportunidade de pausar, ouvir o que Deus quer falar ao seu coração e permitir que Sua Palavra trabalhe em você. Não tenha pressa — leia o versículo várias vezes e pergunte: "Espírito Santo, o que queres me dizer hoje?" Deixe que a verdade penetre e transforme.`,
    application: `Aplique hoje: dedique 10 minutos em silêncio meditando no versículo. Anote uma frase específica que Deus falou ao seu coração e dê um passo prático relacionado a "${theme}".`,
    prayer: `Pai, no Dia ${i + 1} desta jornada, abro o meu coração para Ti. Trabalha em mim a obra de ${theme.toLowerCase()}. Que eu não saia o mesmo. Em nome de Jesus, amém.`,
  })),
};

const BOOKS: Record<string, ExclusiveBookContent> = {
  [EBOOK_CAMINHANDO.id]: EBOOK_CAMINHANDO,
  [EBOOK_21_DIAS.id]: EBOOK_21_DIAS,
};

export function getExclusiveBookById(id: string): ExclusiveBookContent | null {
  return BOOKS[id] ?? null;
}
