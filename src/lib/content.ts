// Static content data for Viva Leitura — replaceable via admin panel later.

export const CATEGORIES = [
  { id: "desenvolvimento_pessoal", label: "Desenvolvimento Pessoal", icon: "📈" },
  { id: "infantil", label: "Infantil", icon: "🧸" },
  { id: "romance", label: "Romance", icon: "💞" },
  { id: "educacao", label: "Educação", icon: "🎓" },
  { id: "negocios", label: "Negócios", icon: "💼" },
  { id: "jovens", label: "Jovens", icon: "🌟" },
  { id: "familia", label: "Família", icon: "🏡" },
  { id: "devocional", label: "Devocional", icon: "🕊️" },
  { id: "biblia", label: "Bíblia", icon: "📖" },
  { id: "exclusivo", label: "Exclusivos", icon: "✨" },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]["id"];

export const CATEGORY_LABEL: Record<string, string> = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, c.label]),
);

// =================== 20 DEVOCIONAIS ===================
export interface Devotional {
  id: string;
  theme: string;
  verse: string;
  verse_reference: string;
  reflection: string;
  application: string;
  prayer: string;
}

export const DEVOTIONALS: Devotional[] = [
  {
    id: "dev-01", theme: "Confiança",
    verse: "Confia no Senhor de todo o teu coração e não te estribes no teu próprio entendimento.",
    verse_reference: "Provérbios 3:5",
    reflection: "Confiar é entregar o controle. Quando enfrentamos dúvidas, o coração tende a buscar respostas dentro de si — mas a paz verdadeira vem de descansar Naquele que vê o caminho inteiro. Hoje, em vez de tentar resolver tudo sozinho, escolha confiar.",
    application: "Identifique uma área onde você está lutando para soltar o controle. Escreva-a e entregue conscientemente a Deus em oração.",
    prayer: "Senhor, eu reconheço que nem sempre entendo Teus caminhos, mas escolho confiar. Aquieta meu coração e dirige meus passos. Em Jesus, amém.",
  },
  {
    id: "dev-02", theme: "Gratidão",
    verse: "Em tudo dai graças, porque esta é a vontade de Deus em Cristo Jesus para convosco.",
    verse_reference: "1 Tessalonicenses 5:18",
    reflection: "A gratidão muda a perspectiva. Mesmo nos dias difíceis, há sementes de bondade ao nosso redor. Quando treinamos os olhos para enxergá-las, descobrimos que a alegria não depende de circunstâncias perfeitas.",
    application: "Liste 5 coisas pelas quais você é grato hoje — comece pelas mais simples.",
    prayer: "Pai, obrigado pela vida, pelo Teu amor e por cada bênção que muitas vezes não percebo. Cria em mim um coração agradecido. Amém.",
  },
  {
    id: "dev-03", theme: "Fé",
    verse: "Ora, a fé é o firme fundamento das coisas que se esperam, e a prova das coisas que se não vêem.",
    verse_reference: "Hebreus 11:1",
    reflection: "Fé não é ausência de dúvidas — é caminhar mesmo quando o caminho parece nebuloso. Cada passo dado em obediência fortalece a confiança no Pai.",
    application: "Que passo de fé Deus está te chamando a dar essa semana? Comprometa-se com o primeiro movimento.",
    prayer: "Senhor, aumenta a minha fé. Quero crer mesmo quando não vejo. Sustenta-me em Tua promessa. Amém.",
  },
  {
    id: "dev-04", theme: "Paz",
    verse: "Deixo-vos a paz, a minha paz vos dou; não vo-la dou como o mundo a dá.",
    verse_reference: "João 14:27",
    reflection: "A paz de Cristo não depende do silêncio externo, mas da presença interna do Espírito. Mesmo no meio da tempestade, podemos ter um centro tranquilo.",
    application: "Reserve 10 minutos hoje em silêncio, apenas respirando e dizendo: 'Tu és a minha paz'.",
    prayer: "Príncipe da Paz, acalma a minha alma. Que Tua presença seja maior que qualquer ansiedade. Amém.",
  },
  {
    id: "dev-05", theme: "Perseverança",
    verse: "Não nos cansemos de fazer o bem, porque a seu tempo ceifaremos, se não houvermos desfalecido.",
    verse_reference: "Gálatas 6:9",
    reflection: "Há colheitas que demoram. A tentação é desistir antes do tempo, mas Deus honra os corações que perseveram. Continue plantando.",
    application: "Identifique algo bom que você sentiu vontade de abandonar. Renove o compromisso por mais uma semana.",
    prayer: "Pai, fortalece minhas mãos. Não me deixes desistir do bem que iniciei contigo. Amém.",
  },
  {
    id: "dev-06", theme: "Amor",
    verse: "Nós amamos porque ele nos amou primeiro.",
    verse_reference: "1 João 4:19",
    reflection: "Todo amor verdadeiro começa em Deus. Quando bebemos diariamente da fonte do amor Dele, naturalmente transbordamos para os outros.",
    application: "Demonstre amor concreto a alguém hoje — uma mensagem, um gesto, uma escuta atenta.",
    prayer: "Senhor, enche-me do Teu amor para que eu possa amar como amaste. Amém.",
  },
  {
    id: "dev-07", theme: "Direção",
    verse: "Lâmpada para os meus pés é tua palavra, e luz para o meu caminho.",
    verse_reference: "Salmos 119:105",
    reflection: "A Palavra de Deus ilumina o próximo passo. Não precisamos enxergar todo o caminho — só o suficiente para dar mais um passo com confiança.",
    application: "Leia um capítulo da Bíblia hoje pedindo direção específica para uma decisão atual.",
    prayer: "Espírito Santo, ilumina meu caminho pela Palavra. Quero seguir Tua direção. Amém.",
  },
  {
    id: "dev-08", theme: "Esperança",
    verse: "Porque sou eu que conheço os planos que tenho para vocês, planos de fazê-los prosperar e não de causar dano.",
    verse_reference: "Jeremias 29:11",
    reflection: "Esperança não é otimismo ingênuo — é confiança ancorada no caráter de Deus. Mesmo quando os dias parecem cinzentos, Ele tem planos de bem.",
    application: "Anote uma promessa bíblica e mantenha-a visível na sua semana.",
    prayer: "Deus de esperança, enche-me de toda alegria e paz no crer. Amém.",
  },
  {
    id: "dev-09", theme: "Coragem",
    verse: "Esforça-te e tem bom ânimo; não temas, nem te espantes; porque o Senhor teu Deus é contigo.",
    verse_reference: "Josué 1:9",
    reflection: "Coragem não é ausência de medo — é dar o passo apesar dele, sabendo que não estamos sós. Deus vai à frente, ao lado e atrás.",
    application: "Que medo está te paralisando? Dê um passo hoje em direção àquilo que você tem evitado.",
    prayer: "Senhor, fortalece o meu coração. Vou onde Tu fores. Amém.",
  },
  {
    id: "dev-10", theme: "Renovação",
    verse: "Eis que faço uma coisa nova; agora sairá à luz; porventura não a percebeis?",
    verse_reference: "Isaías 43:19",
    reflection: "Deus está sempre fazendo algo novo. Quando soltamos o velho, abrimos espaço para o que Ele quer trazer. Renovação começa no coração.",
    application: "O que precisa ser deixado para trás? Escreva e entregue em oração.",
    prayer: "Pai, renova minhas forças e meu interior. Quero caminhar no novo que vem de Ti. Amém.",
  },
  {
    id: "dev-11", theme: "Perdão",
    verse: "Suportai-vos uns aos outros, perdoando-vos mutuamente, como também Cristo vos perdoou.",
    verse_reference: "Colossenses 3:13",
    reflection: "O perdão liberta primeiro quem perdoa. Não significa esquecer ou aprovar — significa entregar a dívida ao único Juiz justo.",
    application: "Há alguém que você precisa perdoar? Comece em oração, hoje.",
    prayer: "Senhor, ajuda-me a perdoar como fui perdoado. Cura as feridas do meu coração. Amém.",
  },
  {
    id: "dev-12", theme: "Sabedoria",
    verse: "E, se algum de vós tem falta de sabedoria, peça-a a Deus, que a todos dá liberalmente.",
    verse_reference: "Tiago 1:5",
    reflection: "Sabedoria não é apenas conhecimento — é saber aplicar o conhecimento no tempo certo. Deus distribui generosamente a quem pede com fé.",
    application: "Peça sabedoria sobre uma decisão específica e aguarde com expectativa.",
    prayer: "Pai, dá-me sabedoria para discernir Tua vontade em cada escolha. Amém.",
  },
  {
    id: "dev-13", theme: "Humildade",
    verse: "Humilhai-vos, pois, debaixo da potente mão de Deus, para que a seu tempo vos exalte.",
    verse_reference: "1 Pedro 5:6",
    reflection: "A humildade não nos diminui — nos posiciona corretamente diante de Deus. Quando reconhecemos nossa dependência, abrimos espaço para a graça.",
    application: "Reconheça hoje algum erro recente — peça desculpas a quem precisar.",
    prayer: "Senhor, quebranta meu orgulho. Quero ser pequeno aos meus olhos para que sejas grande na minha vida. Amém.",
  },
  {
    id: "dev-14", theme: "Serviço",
    verse: "Porque o Filho do Homem também não veio para ser servido, mas para servir.",
    verse_reference: "Marcos 10:45",
    reflection: "Servir é o caminho da grandeza no Reino. Cada gesto de bondade, ainda que invisível aos homens, é visto e honrado por Deus.",
    application: "Sirva alguém hoje sem esperar reconhecimento.",
    prayer: "Jesus, ensina-me a servir como serviste. Esvazia-me de mim para que Tu sejas visto. Amém.",
  },
  {
    id: "dev-15", theme: "Fidelidade",
    verse: "Bem está, servo bom e fiel. Sobre o pouco foste fiel, sobre muito te colocarei.",
    verse_reference: "Mateus 25:21",
    reflection: "Deus se importa com o pouco que recebemos hoje. Fidelidade nas pequenas coisas constrói o caráter para as grandes responsabilidades.",
    application: "Identifique uma 'pequena coisa' que você tem negligenciado — retome-a com fidelidade.",
    prayer: "Senhor, faze-me fiel no oculto. Que Te agrade o que faço, ainda que ninguém veja. Amém.",
  },
  {
    id: "dev-16", theme: "Alegria",
    verse: "A alegria do Senhor é a vossa força.",
    verse_reference: "Neemias 8:10",
    reflection: "Alegria espiritual não depende de circunstâncias — brota da consciência de quem somos em Cristo. Essa alegria nos sustenta nos vales.",
    application: "Cante, sorria, agradeça. Pratique a alegria como ato de fé hoje.",
    prayer: "Pai, restaura em mim a alegria da Tua salvação. Amém.",
  },
  {
    id: "dev-17", theme: "Obediência",
    verse: "Se me amais, guardai os meus mandamentos.",
    verse_reference: "João 14:15",
    reflection: "Obediência é a expressão concreta do amor. Não obedecemos para sermos amados — obedecemos porque já somos.",
    application: "Há alguma área onde você sabe a vontade de Deus mas tem adiado obediência? Decida obedecer hoje.",
    prayer: "Senhor, dá-me um coração pronto para obedecer com alegria. Amém.",
  },
  {
    id: "dev-18", theme: "Santidade",
    verse: "Sede santos, porque eu sou santo.",
    verse_reference: "1 Pedro 1:16",
    reflection: "Santidade é separação para Deus — uma vida que reflete o caráter Dele. Não é perfeição instantânea, mas direção consistente.",
    application: "Identifique um hábito que te afasta de Deus. Peça graça para abandoná-lo.",
    prayer: "Espírito Santo, santifica-me em verdade. Tua Palavra é a verdade. Amém.",
  },
  {
    id: "dev-19", theme: "Propósito",
    verse: "Porque somos feitura sua, criados em Cristo Jesus para boas obras.",
    verse_reference: "Efésios 2:10",
    reflection: "Você não foi criado por acaso. Há um propósito específico para sua vida — descoberto na intimidade com o Criador.",
    application: "Pergunte hoje em oração: 'Senhor, que boa obra preparaste para eu fazer hoje?'",
    prayer: "Pai, revela-me o propósito para o qual me criaste. Quero viver Tua vontade. Amém.",
  },
  {
    id: "dev-20", theme: "Vitória",
    verse: "Mas, em todas estas coisas, somos mais que vencedores, por aquele que nos amou.",
    verse_reference: "Romanos 8:37",
    reflection: "A vitória não está em ausência de lutas, mas em saber em quem confiamos no meio delas. Em Cristo, somos mais que vencedores.",
    application: "Escreva 'Sou mais que vencedor' e coloque onde possa ver. Repita até crer.",
    prayer: "Jesus, obrigado pela vitória que conquistaste por mim. Caminho hoje em Tua vitória. Amém.",
  },
];

// =================== EBOOKS EXCLUSIVOS ===================
// O conteúdo dos eBooks exclusivos foi movido para `exclusive-books.server.ts`
// e é entregue somente via server function (`exclusive-books.functions.ts`)
// após verificação de assinatura, para evitar exposição no bundle do cliente.
// Use `EXCLUSIVE_BOOKS_META` de `@/lib/exclusive-books` para metadados públicos.

// =================== INTIMIDADE COM DEUS ===================
export interface IntimacyTopic { id: string; title: string; sections: { heading: string; body: string }[] }

export const INTIMACY_TOPICS: IntimacyTopic[] = [
  {
    id: "como-jejuar",
    title: "Como Jejuar",
    sections: [
      { heading: "O que é jejum", body: "Jejum é a abstinência voluntária de alimento (ou de algo legítimo) por um tempo determinado, com o propósito de buscar a Deus de maneira mais focada. Não é dieta, nem barganha — é uma postura de humilhação diante do Senhor para sensibilizar o espírito." },
      { heading: "Tipos de jejum", body: "• **Jejum total**: abstém-se de toda comida e ingere apenas água por um período curto.\n• **Jejum parcial**: pula refeições específicas (ex.: café da manhã) ou abstém-se de certos alimentos.\n• **Jejum de Daniel**: 21 dias sem carnes, doces e alimentos refinados (Daniel 10)." },
      { heading: "Como iniciar", body: "Comece de forma simples: pule uma refeição e use esse tempo para orar e ler a Palavra. À medida que ganhar maturidade, aumente progressivamente a duração. Sempre defina um propósito claro para o jejum." },
      { heading: "Plano de jejum 7 dias", body: "Dia 1-2: Pule o café da manhã, ore por clareza espiritual.\nDia 3-4: Pule café e almoço, dedique-se à leitura bíblica.\nDia 5: Jejum de Daniel — sem doces e refinados.\nDia 6: Jejum parcial de mídia — abstenha-se de redes sociais e dedique o tempo à oração.\nDia 7: Dia de gratidão — restabeleça refeições leves e celebre o que Deus fez." },
      { heading: "Cuidados importantes", body: "• Beba água em abundância.\n• Não jejue se tiver condição médica sem orientação profissional.\n• Quebre o jejum com refeições leves.\n• Lembre-se: o objetivo é encontrar Deus, não impressioná-Lo." },
    ],
  },
  {
    id: "como-orar",
    title: "Como Orar",
    sections: [
      { heading: "O que é oração", body: "Oração é conversa com Deus — um relacionamento, não uma fórmula. É falar e ouvir, adorar e suplicar, agradecer e interceder. É o respiro da alma." },
      { heading: "Modelo prático (ACTS)", body: "**A**doração — louve a Deus pelo que Ele é.\n**C**onfissão — reconheça pecados e receba perdão.\n**T**hanksgiving (gratidão) — agradeça pelas bênçãos.\n**S**úplica — apresente pedidos por você e por outros." },
      { heading: "Como criar rotina diária", body: "Escolha um horário fixo (de manhã, ao acordar, é ideal). Comece com 10 minutos. Tenha um caderno para registrar pedidos e respostas. Escolha um lugar tranquilo e crie um pequeno ritual: Bíblia aberta, café, silêncio." },
      { heading: "Plano de oração 21 dias", body: "Semana 1 — Adoração: cada dia foque em um atributo de Deus (santidade, amor, justiça, fidelidade...).\nSemana 2 — Intercessão: ore por uma pessoa específica por dia.\nSemana 3 — Entrega: ore por uma área da sua vida por dia (família, trabalho, futuro, propósito...)." },
    ],
  },
  {
    id: "crescimento-espiritual",
    title: "Crescimento Espiritual",
    sections: [
      { heading: "Como estudar a Bíblia", body: "Use o método **OIA**: **O**bservar (o que o texto diz?), **I**nterpretar (o que significa no contexto?), **A**plicar (o que isso muda na minha vida?). Comece pelo Evangelho de João. Marque versículos. Faça perguntas ao texto." },
      { heading: "Como ter constância espiritual", body: "Constância nasce de hábito + propósito. Não dependa de sentimento — escolha a disciplina, e o sentimento virá. Comece pequeno e seja fiel ao mínimo viável: 5 minutos por dia é melhor que 1 hora esporádica." },
      { heading: "Como desenvolver intimidade com Deus", body: "Intimidade vem do tempo + sinceridade. Fale com Ele como se fala com um amigo. Compartilhe alegrias, dores, dúvidas. Não esconda nada — Ele já sabe. E aprenda a ouvir: a voz de Deus é mansa e suave (1 Reis 19)." },
      { heading: "Como vencer distrações", body: "Identifique seus principais ladrões de tempo (redes, notificações, comparação). Crie limites: telefone fora do quarto, notificações desligadas no horário de oração. Substitua o consumo passivo por algo que alimente a alma — música de adoração, leitura, caminhada com Deus." },
    ],
  },
];

// =================== BÍBLIA — livros ===================
export const BIBLE_BOOKS_PT = [
  // Antigo Testamento
  { abbr: "gn", name: "Gênesis", testament: "AT", chapters: 50 },
  { abbr: "ex", name: "Êxodo", testament: "AT", chapters: 40 },
  { abbr: "lv", name: "Levítico", testament: "AT", chapters: 27 },
  { abbr: "nm", name: "Números", testament: "AT", chapters: 36 },
  { abbr: "dt", name: "Deuteronômio", testament: "AT", chapters: 34 },
  { abbr: "js", name: "Josué", testament: "AT", chapters: 24 },
  { abbr: "jz", name: "Juízes", testament: "AT", chapters: 21 },
  { abbr: "rt", name: "Rute", testament: "AT", chapters: 4 },
  { abbr: "1sm", name: "1 Samuel", testament: "AT", chapters: 31 },
  { abbr: "2sm", name: "2 Samuel", testament: "AT", chapters: 24 },
  { abbr: "1rs", name: "1 Reis", testament: "AT", chapters: 22 },
  { abbr: "2rs", name: "2 Reis", testament: "AT", chapters: 25 },
  { abbr: "1cr", name: "1 Crônicas", testament: "AT", chapters: 29 },
  { abbr: "2cr", name: "2 Crônicas", testament: "AT", chapters: 36 },
  { abbr: "ed", name: "Esdras", testament: "AT", chapters: 10 },
  { abbr: "ne", name: "Neemias", testament: "AT", chapters: 13 },
  { abbr: "et", name: "Ester", testament: "AT", chapters: 10 },
  { abbr: "jó", name: "Jó", testament: "AT", chapters: 42 },
  { abbr: "sl", name: "Salmos", testament: "AT", chapters: 150 },
  { abbr: "pv", name: "Provérbios", testament: "AT", chapters: 31 },
  { abbr: "ec", name: "Eclesiastes", testament: "AT", chapters: 12 },
  { abbr: "ct", name: "Cânticos", testament: "AT", chapters: 8 },
  { abbr: "is", name: "Isaías", testament: "AT", chapters: 66 },
  { abbr: "jr", name: "Jeremias", testament: "AT", chapters: 52 },
  { abbr: "lm", name: "Lamentações", testament: "AT", chapters: 5 },
  { abbr: "ez", name: "Ezequiel", testament: "AT", chapters: 48 },
  { abbr: "dn", name: "Daniel", testament: "AT", chapters: 12 },
  { abbr: "os", name: "Oséias", testament: "AT", chapters: 14 },
  { abbr: "jl", name: "Joel", testament: "AT", chapters: 3 },
  { abbr: "am", name: "Amós", testament: "AT", chapters: 9 },
  { abbr: "ob", name: "Obadias", testament: "AT", chapters: 1 },
  { abbr: "jn", name: "Jonas", testament: "AT", chapters: 4 },
  { abbr: "mq", name: "Miquéias", testament: "AT", chapters: 7 },
  { abbr: "na", name: "Naum", testament: "AT", chapters: 3 },
  { abbr: "hc", name: "Habacuque", testament: "AT", chapters: 3 },
  { abbr: "sf", name: "Sofonias", testament: "AT", chapters: 3 },
  { abbr: "ag", name: "Ageu", testament: "AT", chapters: 2 },
  { abbr: "zc", name: "Zacarias", testament: "AT", chapters: 14 },
  { abbr: "ml", name: "Malaquias", testament: "AT", chapters: 4 },
  // Novo Testamento
  { abbr: "mt", name: "Mateus", testament: "NT", chapters: 28 },
  { abbr: "mc", name: "Marcos", testament: "NT", chapters: 16 },
  { abbr: "lc", name: "Lucas", testament: "NT", chapters: 24 },
  { abbr: "jo", name: "João", testament: "NT", chapters: 21 },
  { abbr: "at", name: "Atos", testament: "NT", chapters: 28 },
  { abbr: "rm", name: "Romanos", testament: "NT", chapters: 16 },
  { abbr: "1co", name: "1 Coríntios", testament: "NT", chapters: 16 },
  { abbr: "2co", name: "2 Coríntios", testament: "NT", chapters: 13 },
  { abbr: "gl", name: "Gálatas", testament: "NT", chapters: 6 },
  { abbr: "ef", name: "Efésios", testament: "NT", chapters: 6 },
  { abbr: "fp", name: "Filipenses", testament: "NT", chapters: 4 },
  { abbr: "cl", name: "Colossenses", testament: "NT", chapters: 4 },
  { abbr: "1ts", name: "1 Tessalonicenses", testament: "NT", chapters: 5 },
  { abbr: "2ts", name: "2 Tessalonicenses", testament: "NT", chapters: 3 },
  { abbr: "1tm", name: "1 Timóteo", testament: "NT", chapters: 6 },
  { abbr: "2tm", name: "2 Timóteo", testament: "NT", chapters: 4 },
  { abbr: "tt", name: "Tito", testament: "NT", chapters: 3 },
  { abbr: "fm", name: "Filemom", testament: "NT", chapters: 1 },
  { abbr: "hb", name: "Hebreus", testament: "NT", chapters: 13 },
  { abbr: "tg", name: "Tiago", testament: "NT", chapters: 5 },
  { abbr: "1pe", name: "1 Pedro", testament: "NT", chapters: 5 },
  { abbr: "2pe", name: "2 Pedro", testament: "NT", chapters: 3 },
  { abbr: "1jo", name: "1 João", testament: "NT", chapters: 5 },
  { abbr: "2jo", name: "2 João", testament: "NT", chapters: 1 },
  { abbr: "3jo", name: "3 João", testament: "NT", chapters: 1 },
  { abbr: "jd", name: "Judas", testament: "NT", chapters: 1 },
  { abbr: "ap", name: "Apocalipse", testament: "NT", chapters: 22 },
];

export type BibleBook = (typeof BIBLE_BOOKS_PT)[number];
