
CREATE TABLE public.intimacy_topics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  sections jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_active boolean NOT NULL DEFAULT true,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.intimacy_topics ENABLE ROW LEVEL SECURITY;

CREATE POLICY intimacy_read_active ON public.intimacy_topics FOR SELECT TO authenticated
USING (is_active = true OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY intimacy_admin_all ON public.intimacy_topics FOR ALL TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER intimacy_topics_updated_at BEFORE UPDATE ON public.intimacy_topics
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.intimacy_topics (slug, title, sections, display_order) VALUES
('como-jejuar', 'Como Jejuar', '[
  {"heading":"O que é jejum","body":"Jejum é a abstinência voluntária de alimento (ou de algo legítimo) por um tempo determinado, com o propósito de buscar a Deus de maneira mais focada. Não é dieta, nem barganha — é uma postura de humilhação diante do Senhor para sensibilizar o espírito."},
  {"heading":"Tipos de jejum","body":"• **Jejum total**: abstém-se de toda comida e ingere apenas água por um período curto.\n• **Jejum parcial**: pula refeições específicas (ex.: café da manhã) ou abstém-se de certos alimentos.\n• **Jejum de Daniel**: 21 dias sem carnes, doces e alimentos refinados (Daniel 10)."},
  {"heading":"Como iniciar","body":"Comece de forma simples: pule uma refeição e use esse tempo para orar e ler a Palavra. À medida que ganhar maturidade, aumente progressivamente a duração. Sempre defina um propósito claro para o jejum."},
  {"heading":"Plano de jejum 7 dias","body":"Dia 1-2: Pule o café da manhã, ore por clareza espiritual.\nDia 3-4: Pule café e almoço, dedique-se à leitura bíblica.\nDia 5: Jejum de Daniel — sem doces e refinados.\nDia 6: Jejum parcial de mídia — abstenha-se de redes sociais e dedique o tempo à oração.\nDia 7: Dia de gratidão — restabeleça refeições leves e celebre o que Deus fez."},
  {"heading":"Cuidados importantes","body":"• Beba água em abundância.\n• Não jejue se tiver condição médica sem orientação profissional.\n• Quebre o jejum com refeições leves.\n• Lembre-se: o objetivo é encontrar Deus, não impressioná-Lo."}
]'::jsonb, 1),
('como-orar', 'Como Orar', '[
  {"heading":"O que é oração","body":"Oração é conversa com Deus — um relacionamento, não uma fórmula. É falar e ouvir, adorar e suplicar, agradecer e interceder. É o respiro da alma."},
  {"heading":"Modelo prático (ACTS)","body":"**A**doração — louve a Deus pelo que Ele é.\n**C**onfissão — reconheça pecados e receba perdão.\n**T**hanksgiving (gratidão) — agradeça pelas bênçãos.\n**S**úplica — apresente pedidos por você e por outros."},
  {"heading":"Como criar rotina diária","body":"Escolha um horário fixo (de manhã, ao acordar, é ideal). Comece com 10 minutos. Tenha um caderno para registrar pedidos e respostas. Escolha um lugar tranquilo e crie um pequeno ritual: Bíblia aberta, café, silêncio."},
  {"heading":"Plano de oração 21 dias","body":"Semana 1 — Adoração: cada dia foque em um atributo de Deus (santidade, amor, justiça, fidelidade...).\nSemana 2 — Intercessão: ore por uma pessoa específica por dia.\nSemana 3 — Entrega: ore por uma área da sua vida por dia (família, trabalho, futuro, propósito...)."}
]'::jsonb, 2),
('crescimento-espiritual', 'Crescimento Espiritual', '[
  {"heading":"Como estudar a Bíblia","body":"Use o método **OIA**: **O**bservar (o que o texto diz?), **I**nterpretar (o que significa no contexto?), **A**plicar (o que isso muda na minha vida?). Comece pelo Evangelho de João. Marque versículos. Faça perguntas ao texto."},
  {"heading":"Como ter constância espiritual","body":"Constância nasce de hábito + propósito. Não dependa de sentimento — escolha a disciplina, e o sentimento virá. Comece pequeno e seja fiel ao mínimo viável: 5 minutos por dia é melhor que 1 hora esporádica."},
  {"heading":"Como desenvolver intimidade com Deus","body":"Intimidade vem do tempo + sinceridade. Fale com Ele como se fala com um amigo. Compartilhe alegrias, dores, dúvidas. Não esconda nada — Ele já sabe. E aprenda a ouvir: a voz de Deus é mansa e suave (1 Reis 19)."},
  {"heading":"Como vencer distrações","body":"Identifique seus principais ladrões de tempo (redes, notificações, comparação). Crie limites: telefone fora do quarto, notificações desligadas no horário de oração. Substitua o consumo passivo por algo que alimente a alma — música de adoração, leitura, caminhada com Deus."}
]'::jsonb, 3);
