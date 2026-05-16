create table if not exists public.reading_plans (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  description text not null,
  emoji text not null default '📖',
  gradient text not null default 'from-primary to-primary',
  category text,
  days_count int not null default 7,
  display_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.reading_plan_days (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.reading_plans(id) on delete cascade,
  day int not null,
  title text not null,
  verse text not null,
  verse_reference text not null,
  devotional text not null,
  prayer text not null,
  unique(plan_id, day)
);

create table if not exists public.user_reading_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_id uuid not null references public.reading_plans(id) on delete cascade,
  saved boolean not null default false,
  started_at timestamptz,
  completed_at timestamptz,
  current_day int not null default 1,
  completed_days int[] not null default '{}',
  updated_at timestamptz not null default now(),
  unique(user_id, plan_id)
);

create index if not exists idx_user_reading_plans_user on public.user_reading_plans(user_id);

alter table public.reading_plans enable row level security;
alter table public.reading_plan_days enable row level security;
alter table public.user_reading_plans enable row level security;

drop policy if exists "Plans are readable by all" on public.reading_plans;
create policy "Plans are readable by all" on public.reading_plans for select using (true);

drop policy if exists "Plan days are readable by all" on public.reading_plan_days;
create policy "Plan days are readable by all" on public.reading_plan_days for select using (true);

drop policy if exists "Admins manage plans" on public.reading_plans;
create policy "Admins manage plans" on public.reading_plans for all to authenticated
  using (public.has_role(auth.uid(), 'admin'::app_role)) with check (public.has_role(auth.uid(), 'admin'::app_role));

drop policy if exists "Admins manage plan days" on public.reading_plan_days;
create policy "Admins manage plan days" on public.reading_plan_days for all to authenticated
  using (public.has_role(auth.uid(), 'admin'::app_role)) with check (public.has_role(auth.uid(), 'admin'::app_role));

drop policy if exists "Users see own progress" on public.user_reading_plans;
create policy "Users see own progress" on public.user_reading_plans for select to authenticated using (auth.uid() = user_id);

drop policy if exists "Users insert own progress" on public.user_reading_plans;
create policy "Users insert own progress" on public.user_reading_plans for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "Users update own progress" on public.user_reading_plans;
create policy "Users update own progress" on public.user_reading_plans for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users delete own progress" on public.user_reading_plans;
create policy "Users delete own progress" on public.user_reading_plans for delete to authenticated using (auth.uid() = user_id);

drop trigger if exists trg_user_reading_plans_updated on public.user_reading_plans;
create trigger trg_user_reading_plans_updated before update on public.user_reading_plans for each row execute function public.set_updated_at();

delete from public.reading_plans where slug in ('amor','cura','ansiedade','raiva','esperanca','depressao','medo','paz','estresse','paciencia','perda','inveja','alegria','tentacao','orgulho','duvida');

with p as (
  insert into public.reading_plans (slug, title, description, emoji, gradient, days_count, display_order)
  values ('amor', 'Amor', '7 dias para mergulhar no amor de Deus e amar como Cristo amou.', '❤️', 'from-rose-500 via-pink-500 to-fuchsia-600', 7, 1)
  returning id
)
insert into public.reading_plan_days (plan_id, day, title, verse_reference, verse, devotional, prayer)
values
((select id from p), 1, 'O amor que veio do céu', 'Jo 3:16', 'Porque Deus amou o mundo de tal maneira que deu o seu Filho unigênito, para que todo aquele que nele crê não pereça, mas tenha a vida eterna.', 'Antes mesmo de você existir, Deus já havia decidido amar você. O amor de Deus não é uma resposta ao seu desempenho — é a essência de quem Ele é. Hoje, deixe esse amor te alcançar como a primeira chuva de uma estação nova.', 'Pai, recebo hoje o teu amor. Que ele cure feridas que nem sei nomear e me ensine a viver como filho amado. Em Jesus, amém.'),
((select id from p), 2, 'Amando o próximo', 'Mt 22:39', 'Amarás o teu próximo como a ti mesmo.', 'Amar o próximo começa por enxergá-lo. É olhar para a vida ao seu redor sem pressa, lembrando que cada pessoa carrega a imagem de Deus. Pequenos gestos de cuidado pregam mais que muitos sermões.', 'Senhor, abre meus olhos para ver as pessoas como tu as vês. Faz do meu dia um sinal do teu amor. Amém.'),
((select id from p), 3, 'Amor que perdoa', '1 Co 13:4-5', 'O amor é paciente, é benigno; o amor não arde em ciúmes, não se ufana, não se ensoberbece, não se conduz inconvenientemente, não procura os seus interesses, não se exaspera, não se ressente do mal.', 'O amor verdadeiro não guarda mágoas como troféus. Quando perdoamos, não inocentamos o erro — entregamos a Deus o direito de fazer justiça e libertamos o nosso coração para amar de novo.', 'Pai, me ajuda a perdoar como fui perdoado. Tira de mim qualquer raiz de amargura. Em Jesus, amém.'),
((select id from p), 4, 'Amor em ação', '1 Jo 3:18', 'Filhinhos, não amemos de palavra, nem de língua, mas de fato e de verdade.', 'Amar não é um sentimento que se sente — é uma decisão que se faz e se prova em atitudes. Hoje, escolha um gesto concreto: uma ligação, uma ajuda silenciosa, um abraço sem motivo aparente.', 'Senhor, transforma meu amor em verbo. Que minhas mãos hoje façam o que meu coração já sente. Amém.'),
((select id from p), 5, 'O amor nunca falha', '1 Co 13:8', 'O amor jamais acaba.', 'Tudo nesta vida tem prazo de validade — exceto o amor de Deus. Quando tudo parecer ruir, segura-te ao único que permanece. O amor d''Ele não cansa, não desiste, não muda de ideia.', 'Obrigado, Senhor, porque o teu amor é a base que sustenta a minha vida. Quero confiar nele em qualquer estação. Amém.'),
((select id from p), 6, 'Amando os inimigos', 'Mt 5:44', 'Amai os vossos inimigos e orai pelos que vos perseguem.', 'Amar quem nos ama é fácil; amar quem nos fere é divino. Jesus nos chama a um amor que rompe ciclos, devolve bem por mal e revela ao mundo que somos filhos do Pai.', 'Pai, dá-me coragem de orar por quem me feriu. Cura o meu coração e usa-me como instrumento da tua paz. Amém.'),
((select id from p), 7, 'Permanecer no amor', 'Jo 15:9', 'Como o Pai me amou, também eu vos amei; permanecei no meu amor.', 'Permanecer no amor de Cristo é uma escolha diária: voltar a Ele, descansar n''Ele, depender d''Ele. Quando estamos cheios do amor do Pai, transbordamos amor para todos ao redor.', 'Senhor, quero permanecer em ti hoje e sempre. Que o teu amor seja o lugar onde eu moro. Em Jesus, amém.');

with p as (
  insert into public.reading_plans (slug, title, description, emoji, gradient, days_count, display_order)
  values ('cura', 'Cura', '7 dias para receber a cura de Jesus em corpo, alma e memória.', '🌿', 'from-emerald-500 via-teal-500 to-cyan-600', 7, 2)
  returning id
)
insert into public.reading_plan_days (plan_id, day, title, verse_reference, verse, devotional, prayer)
values
((select id from p), 1, 'Pelas suas pisaduras', 'Is 53:5', 'Mas ele foi traspassado pelas nossas transgressões e moído pelas nossas iniquidades; o castigo que nos traz a paz estava sobre ele, e pelas suas pisaduras fomos sarados.', 'A cruz não foi apenas perdão — foi também cura. Jesus levou no corpo as marcas que abrem espaço para a tua restauração. Hoje, traz para os pés d''Ele aquilo que dói.', 'Jesus, recebo pela tua cruz a cura que precisei. Toca onde eu não consigo alcançar. Amém.'),
((select id from p), 2, 'Deus que sara', 'Êx 15:26', 'Eu sou o Senhor que te sara.', 'Antes de qualquer remédio existir, Deus já se apresentou como Aquele que cura. Ele continua sendo o mesmo. Tua cura pode vir pelo natural ou pelo sobrenatural — mas a fonte é sempre Ele.', 'Senhor, creio que tu és o meu Curador. Coloco minha saúde nas tuas mãos. Amém.'),
((select id from p), 3, 'Coração quebrantado', 'Sl 147:3', 'Sara os de coração quebrantado, e liga-lhes as feridas.', 'Há feridas que ninguém vê, mas Deus conhece cada uma. Ele se aproxima do que está partido com mãos delicadas, costurando aquilo que parecia perdido para sempre.', 'Pai, te entrego as feridas escondidas do meu coração. Faz-me inteiro outra vez. Amém.'),
((select id from p), 4, 'Estende a mão', 'Mt 8:3', 'Jesus, estendendo a mão, tocou-o, dizendo: Quero, fica limpo.', 'Jesus não se afasta do que precisa de cura — Ele toca. Não há doença, vergonha ou passado que afaste o toque d''Ele. Ele quer. E quando Ele quer, transforma.', 'Jesus, estende hoje a tua mão sobre mim. Eu creio: tu queres e tu podes. Amém.'),
((select id from p), 5, 'Cura da memória', 'Fp 3:13-14', 'Esquecendo-me das coisas que para trás ficam e avançando para as que diante de mim estão, prossigo para o alvo.', 'Não é apagar a história — é deixar de ser refém dela. Deus cura a memória quando o passado deixa de definir o futuro e começa a servir de testemunho do que Ele te tirou.', 'Senhor, cura minhas lembranças. Que o que foi dor se torne testemunho da tua graça. Amém.'),
((select id from p), 6, 'Oração da fé', 'Tg 5:14-15', 'Está alguém entre vós doente? Chame os presbíteros da igreja, e estes orem sobre ele... e a oração da fé salvará o enfermo.', 'A cura nem sempre é solitária — há poder na oração feita em comunidade. Não tenha vergonha de pedir oração. A fé que se compartilha se multiplica.', 'Pai, cerca-me de irmãos que orem por mim, e usa-me também para orar por outros. Amém.'),
((select id from p), 7, 'Restauração total', 'Jr 30:17', 'Restaurar-te-ei a saúde e curarei as tuas feridas, diz o Senhor.', 'Deus tem a última palavra sobre a tua história. Ele não restaura pela metade — Ele recompõe, redime e devolve com mais. Confia: o melhor capítulo ainda está por vir.', 'Senhor, declaro: tu restaurarás. Eu confio no teu tempo e na tua bondade. Amém.');

with p as (
  insert into public.reading_plans (slug, title, description, emoji, gradient, days_count, display_order)
  values ('ansiedade', 'Ansiedade', '7 dias para trocar a ansiedade pela paz que vem de Deus.', '🕊️', 'from-sky-500 via-blue-500 to-indigo-600', 7, 3)
  returning id
)
insert into public.reading_plan_days (plan_id, day, title, verse_reference, verse, devotional, prayer)
values
((select id from p), 1, 'Não andeis ansiosos', 'Fp 4:6-7', 'Não andeis ansiosos de coisa alguma; em tudo, porém, sejam conhecidas, diante de Deus, as vossas petições, pela oração e pela súplica, com ações de graças.', 'A oração não é o que fazemos quando tudo dá errado — é o que nos sustenta antes do erro chegar. Cada preocupação pode virar conversa com o Pai, e cada conversa, uma porta para a paz d''Ele.', 'Pai, hoje entrego cada preocupação. Recebo em troca a tua paz que excede todo entendimento. Amém.'),
((select id from p), 2, 'Ele cuida de você', '1 Pe 5:7', 'Lançando sobre ele toda a vossa ansiedade, porque ele tem cuidado de vós.', 'Lançar é mais que entregar — é jogar para longe. Deus não te oferece um cuidado distante; Ele se inclina sobre a tua vida com atenção de Pai. Você pode descansar.', 'Senhor, lanço sobre ti tudo o que pesa. Obrigado porque tu cuidas de mim. Amém.'),
((select id from p), 3, 'O hoje basta', 'Mt 6:34', 'Não vos inquieteis com o dia de amanhã, pois o amanhã trará os seus cuidados.', 'A ansiedade vive no futuro — Deus vive no eterno e te encontra no presente. Ele te dá graça suficiente para hoje. Amanhã, Ele já estará lá esperando, com nova porção.', 'Pai, traz meu coração de volta ao hoje. Hoje a tua graça me basta. Amém.'),
((select id from p), 4, 'Aquietai-vos', 'Sl 46:10', 'Aquietai-vos e sabei que eu sou Deus.', 'Antes de tentar resolver tudo, pare. O silêncio diante de Deus reorganiza o coração. Ele é Deus — e isso é suficiente para acalmar qualquer tempestade interior.', 'Senhor, eu paro. Reconheço que tu és Deus e eu não. Descanso em ti. Amém.'),
((select id from p), 5, 'Pensamentos cativos', '2 Co 10:5', 'Levando cativo todo pensamento à obediência de Cristo.', 'Você não precisa acreditar em todo pensamento que aparece. Os ansiosos são insistentes, mas não são senhores. Em Cristo, você tem autoridade para escolher onde sua mente vai morar.', 'Jesus, dá-me autoridade sobre os meus pensamentos. Que minha mente descanse em ti. Amém.'),
((select id from p), 6, 'A paz que Ele dá', 'Jo 14:27', 'Deixo-vos a paz, a minha paz vos dou; não vo-la dou como a dá o mundo.', 'A paz do mundo depende das circunstâncias; a de Cristo, da presença d''Ele. Ela não tira a tempestade — ela te ancora dentro dela. É uma paz que cabe em qualquer dia.', 'Jesus, recebo a tua paz. Que ela esteja sobre mim como manto, mesmo no caos. Amém.'),
((select id from p), 7, 'Confia no Senhor', 'Pv 3:5-6', 'Confia no Senhor de todo o teu coração e não te estribes no teu próprio entendimento.', 'A ansiedade tenta entender tudo; a fé escolhe confiar mesmo sem entender. Deus dirige caminhos que a tua razão não consegue mapear. Confia: Ele sabe o que faz.', 'Senhor, confio em ti com tudo o que tenho. Conduz meus passos hoje. Amém.');

with p as (
  insert into public.reading_plans (slug, title, description, emoji, gradient, days_count, display_order)
  values ('raiva', 'Raiva', '7 dias para domar a raiva e cultivar mansidão.', '🔥', 'from-orange-500 via-red-500 to-rose-600', 7, 4)
  returning id
)
insert into public.reading_plan_days (plan_id, day, title, verse_reference, verse, devotional, prayer)
values
((select id from p), 1, 'Irai-vos e não pequeis', 'Ef 4:26', 'Irai-vos e não pequeis; não se ponha o sol sobre a vossa ira.', 'Sentir raiva é humano; o pecado começa quando ela toma o volante. Deus não te condena por sentir — te chama a não dormir cultivando o que queima por dentro.', 'Pai, ensina-me a sentir sem destruir. Não deixa o sol se pôr sobre a minha raiva. Amém.'),
((select id from p), 2, 'Tardio em irar', 'Tg 1:19-20', 'Todo homem seja pronto para ouvir, tardio para falar, tardio para se irar.', 'Quem ouve mais e fala menos guarda a si mesmo de muitos arrependimentos. A pressa em reagir é parente próxima da raiva — escutar é o primeiro passo da paz.', 'Senhor, dá-me ouvidos pacientes e boca prudente. Amém.'),
((select id from p), 3, 'Resposta branda', 'Pv 15:1', 'A resposta branda desvia o furor, mas a palavra dura suscita a ira.', 'Uma palavra suave tem o poder de desarmar uma guerra inteira. A força mais profunda não está no grito, mas na mansidão consciente que escolhe não alimentar o fogo.', 'Pai, controla a minha língua. Que minhas palavras tragam paz, não fogo. Amém.'),
((select id from p), 4, 'Domínio próprio', 'Pv 16:32', 'Melhor é o longânimo do que o herói da guerra; e o que domina o seu espírito é melhor do que o que toma uma cidade.', 'Conquistar o próprio coração é a maior das batalhas. O Espírito Santo te dá domínio próprio — não como repressão, mas como liberdade de não ser refém das emoções.', 'Espírito Santo, governa minhas reações. Quero ser livre dentro de mim. Amém.'),
((select id from p), 5, 'Não te vingues', 'Rm 12:19', 'Não vos vingueis a vós mesmos, amados, mas dai lugar à ira de Deus.', 'A vingança parece justa, mas envenena quem a bebe. Entregar a Deus o que te feriu é confiar que Ele é Juiz justo — e libertar o teu coração para viver leve.', 'Senhor, abro mão da vingança. Tu farás justiça a teu tempo. Amém.'),
((select id from p), 6, 'Fruto do Espírito', 'Gl 5:22-23', 'O fruto do Espírito é: amor, alegria, paz, longanimidade, benignidade, bondade, fidelidade, mansidão, domínio próprio.', 'A mansidão não nasce do esforço — nasce do Espírito habitando em nós. Quanto mais convivemos com Ele, mais o fogo se transforma em luz que aquece sem queimar.', 'Espírito Santo, produz em mim o teu fruto. Amém.'),
((select id from p), 7, 'Bem-aventurados os mansos', 'Mt 5:5', 'Bem-aventurados os mansos, porque herdarão a terra.', 'A mansidão não é fraqueza — é força debaixo do controle de Deus. Quem é manso ganha terreno na vida porque não desperdiça energia em brigas que não constroem.', 'Jesus, me ensina a tua mansidão. Eu quero ser como tu. Amém.');

with p as (
  insert into public.reading_plans (slug, title, description, emoji, gradient, days_count, display_order)
  values ('esperanca', 'Esperança', '7 dias para reacender a esperança que não decepciona.', '🌅', 'from-amber-400 via-orange-500 to-rose-500', 7, 5)
  returning id
)
insert into public.reading_plan_days (plan_id, day, title, verse_reference, verse, devotional, prayer)
values
((select id from p), 1, 'Esperança não decepciona', 'Rm 5:5', 'A esperança não confunde, porque o amor de Deus é derramado em nosso coração pelo Espírito Santo.', 'A esperança cristã não é otimismo ingênuo — é a certeza de que Deus está no comando da história. Ela é firmada no caráter de quem prometeu, não nas circunstâncias.', 'Pai, renova a minha esperança. Que ela esteja firme em ti. Amém.'),
((select id from p), 2, 'Renovação das forças', 'Is 40:31', 'Os que esperam no Senhor renovarão as suas forças.', 'Esperar em Deus não é ficar parado — é confiar enquanto se caminha. Quem confia n''Ele encontra fôlego novo justamente onde achou que não conseguiria mais.', 'Senhor, espero em ti. Renova as minhas forças hoje. Amém.'),
((select id from p), 3, 'Âncora da alma', 'Hb 6:19', 'A qual temos como âncora da alma, segura e firme.', 'Tempestades vêm — mas a esperança em Cristo é uma âncora que não solta. Quando o vento sopra mais forte, ela segura mais firme. Você não vai à deriva.', 'Jesus, és a minha âncora. Em ti minha alma encontra firmeza. Amém.'),
((select id from p), 4, 'Planos de futuro', 'Jr 29:11', 'Eu é que sei que pensamentos tenho a vosso respeito... pensamentos de paz e não de mal, para vos dar o fim que esperais.', 'Deus não improvisa contigo. Cada detalhe da tua história está sob o cuidado de Alguém que pensa em ti com bondade. O fim Ele já viu — e é bom.', 'Pai, confio nos teus planos. Conduz-me até o fim que tu já preparaste. Amém.'),
((select id from p), 5, 'Manhã de alegria', 'Sl 30:5', 'Pode o choro durar uma noite, mas a alegria vem pela manhã.', 'A noite parece eterna, mas tem prazo. Deus não te abandona no escuro — Ele está preparando uma manhã que tu ainda não consegues ver. Espera mais um pouco.', 'Senhor, espero a tua manhã. Que a alegria me alcance de novo. Amém.'),
((select id from p), 6, 'Aquele que prometeu', 'Hb 10:23', 'Retenhamos firme a confissão da nossa esperança, sem vacilar, pois quem fez a promessa é fiel.', 'Tua esperança é tão sólida quanto Aquele em quem ela está depositada. E Deus é fiel — sempre. Ele não abandona promessa, não esquece pacto, não muda de ideia.', 'Pai, agarro firme as tuas promessas. Tu és fiel. Amém.'),
((select id from p), 7, 'Esperança viva', '1 Pe 1:3', 'Ele... nos regenerou para uma viva esperança, mediante a ressurreição de Jesus Cristo.', 'Porque Ele ressuscitou, nada está morto pra sempre. A esperança cristã não é desejo — é vida pulsando. Onde Cristo está, sempre há um amanhã possível.', 'Jesus ressuscitado, ressuscita o que está morto em mim. Amém.');

with p as (
  insert into public.reading_plans (slug, title, description, emoji, gradient, days_count, display_order)
  values ('depressao', 'Depressão', '7 dias para encontrar luz nos dias mais escuros.', '🌧️', 'from-slate-600 via-blue-700 to-indigo-800', 7, 6)
  returning id
)
insert into public.reading_plan_days (plan_id, day, title, verse_reference, verse, devotional, prayer)
values
((select id from p), 1, 'Por que estás abatida', 'Sl 42:11', 'Por que estás abatida, ó minha alma? Espera em Deus, pois ainda o louvarei.', 'O salmista não esconde a tristeza — ele conversa com a própria alma e a chama de volta para Deus. Tu também podes: nomear a dor não é fraqueza; é coragem em direção à luz.', 'Pai, esta minha alma cansada espera em ti. Volta a sorrir nela. Amém.'),
((select id from p), 2, 'Perto dos quebrantados', 'Sl 34:18', 'Perto está o Senhor dos que têm o coração quebrantado.', 'Deus não foge de quem está caído — Ele se aproxima. Quando achas que estás mais longe d''Ele, Ele está mais perto, em silêncio, segurando a tua mão.', 'Senhor, eu sinto a tua proximidade. Sustenta-me hoje. Amém.'),
((select id from p), 3, 'Vinde a mim', 'Mt 11:28', 'Vinde a mim, todos os que estais cansados e sobrecarregados, e eu vos aliviarei.', 'Jesus não pede que você chegue arrumado, descansado ou pronto. Ele te chama assim como estás. Vai até Ele com o peso e descobre que Seus braços comportam tudo.', 'Jesus, venho como estou. Recebo o teu alívio. Amém.'),
((select id from p), 4, 'Ele te leva no colo', 'Is 46:4', 'Eu mesmo vos carregarei... eu mesmo vos levarei e vos salvarei.', 'Há dias em que andar é demais. Nesses dias, deixa-te carregar. Deus se compromete: se não puderes caminhar, Ele mesmo te levará. Tu não estás sozinho.', 'Pai, hoje me deixo carregar por ti. Obrigado por não me soltar. Amém.'),
((select id from p), 5, 'Lâmpada nos meus pés', 'Sl 119:105', 'Lâmpada para os meus pés é a tua palavra.', 'Quando o caminho é escuro, Deus não acende holofote — Ele acende lâmpada. Luz para o próximo passo basta. Não precisas ver tudo: precisas dar o passo de hoje.', 'Senhor, ilumina o meu próximo passo. Amém.'),
((select id from p), 6, 'Misericórdias renovadas', 'Lm 3:22-23', 'As misericórdias do Senhor são a causa de não sermos consumidos... renovam-se cada manhã.', 'Cada manhã traz uma porção fresca da bondade de Deus. O ontem não esgotou a graça — hoje há provisão nova. Acorda crendo: Ele te encontra de novo.', 'Pai, recebo as tuas misericórdias novas hoje. Amém.'),
((select id from p), 7, 'Alegria pela manhã', 'Sl 30:5', 'De noite vem o choro, mas a alegria vem pela manhã.', 'Tua noite tem fim. Deus não criou o coração humano para morar em escuridão. A manhã vem — e quando vem, o riso volta a habitar onde só havia silêncio.', 'Senhor, eu espero a tua manhã. Reacende a alegria em mim. Amém.');

with p as (
  insert into public.reading_plans (slug, title, description, emoji, gradient, days_count, display_order)
  values ('medo', 'Medo', '7 dias para vencer o medo com a coragem que Deus dá.', '🦁', 'from-yellow-500 via-orange-600 to-red-700', 7, 7)
  returning id
)
insert into public.reading_plan_days (plan_id, day, title, verse_reference, verse, devotional, prayer)
values
((select id from p), 1, 'Não temas, eu te ajudo', 'Is 41:10', 'Não temas, porque eu sou contigo... eu te ajudo, eu te sustento com a minha destra fiel.', 'Deus não promete a ausência do medo — promete a presença d''Ele dentro do medo. Tu não enfrentas nada sozinho. A mão d''Ele é mais forte do que aquilo que te assusta.', 'Pai, sinto medo, mas tu estás comigo. Sustenta-me com a tua mão. Amém.'),
((select id from p), 2, 'Espírito de poder', '2 Tm 1:7', 'Deus não nos deu espírito de covardia, mas de poder, de amor e de moderação.', 'O medo paralisa; o Espírito impulsiona. Em Cristo, tu tens dentro de ti uma natureza nova — corajosa, lúcida, amorosa. Não vivas debaixo do que Ele já te tirou.', 'Espírito Santo, faz-me viver no que tu já me deste. Amém.'),
((select id from p), 3, 'O Senhor é meu pastor', 'Sl 23:4', 'Ainda que eu ande pelo vale da sombra da morte, não temerei mal nenhum, porque tu estás comigo.', 'O vale tem sombra, mas tem saída. E mesmo lá, o Pastor caminha contigo. A presença d''Ele transforma o vale em caminho — e o caminho em testemunho.', 'Senhor, atravesso o vale ao teu lado. Não temerei. Amém.'),
((select id from p), 4, 'O amor expulsa o medo', '1 Jo 4:18', 'No amor não existe medo; antes, o perfeito amor lança fora o medo.', 'Quanto mais conheces o amor de Deus, menos espaço há para o medo. O medo encolhe diante do amor. Hoje, deixa-te alcançar pelo abraço do Pai.', 'Pai, derrama em mim o teu perfeito amor. Que ele expulse cada medo. Amém.'),
((select id from p), 5, 'Sê forte e corajoso', 'Js 1:9', 'Sê forte e corajoso; não temas, nem te espantes, porque o Senhor, teu Deus, é contigo.', 'A coragem cristã não é confiança em si mesmo — é confiança em quem caminha junto. Onde Deus te chamou, Ele te capacita. Avança. Ele já está adiante.', 'Senhor, dá-me coragem de avançar. Tu vais comigo. Amém.'),
((select id from p), 6, 'A quem temerei', 'Sl 27:1', 'O Senhor é a minha luz e a minha salvação; a quem temerei?', 'Quando se sabe de quem se é, o medo perde o trono. Deus é luz que dissipa as sombras inventadas e salvação que garante o final. Olha para Ele e respira.', 'Pai, em ti não temerei. Tu és minha luz. Amém.'),
((select id from p), 7, 'A paz vence o medo', 'Jo 14:27', 'Não se turbe o vosso coração, nem se atemorize.', 'Jesus oferece uma paz que sobrevive ao caos. O coração não precisa se turbar quando se firma em quem nunca se turba. Hoje, escolhe ancorar-te n''Ele.', 'Jesus, recebo a tua paz no lugar do medo. Amém.');

with p as (
  insert into public.reading_plans (slug, title, description, emoji, gradient, days_count, display_order)
  values ('paz', 'Paz', '7 dias para habitar na paz que excede todo entendimento.', '🕊️', 'from-cyan-400 via-sky-500 to-blue-600', 7, 8)
  returning id
)
insert into public.reading_plan_days (plan_id, day, title, verse_reference, verse, devotional, prayer)
values
((select id from p), 1, 'Paz com Deus', 'Rm 5:1', 'Justificados pela fé, temos paz com Deus.', 'Antes de ser sentimento, paz é status — a relação certa com o Pai por meio de Jesus. Tu não precisas conquistar essa paz; em Cristo, ela já é tua.', 'Pai, obrigado pela paz que tenho contigo em Jesus. Amém.'),
((select id from p), 2, 'Paz que excede', 'Fp 4:7', 'A paz de Deus, que excede todo entendimento, guardará o vosso coração.', 'Existe uma paz que não cabe na lógica. Ela aparece justamente quando tudo deveria estar em pânico. É um presente sobrenatural — recebe sem entender.', 'Senhor, recebo a tua paz que excede a razão. Amém.'),
((select id from p), 3, 'Em ti tenho paz', 'Jo 16:33', 'No mundo passais por aflições; mas tende bom ânimo; eu venci o mundo.', 'Jesus não promete uma vida sem aflição — promete vitória dentro dela. A paz d''Ele não depende do mundo melhorar; depende d''Ele já ter vencido.', 'Jesus, em ti tenho paz, mesmo no caos. Amém.'),
((select id from p), 4, 'Pensamento firme', 'Is 26:3', 'Tu, Senhor, conservarás em perfeita paz aquele cujo propósito é firme.', 'A paz mora em mentes que escolhem onde pensar. Quanto mais firmes em Deus os teus pensamentos, mais estável a tua paz. Cuida do que tu meditas.', 'Pai, fixa minha mente em ti. Que minha paz seja perfeita. Amém.'),
((select id from p), 5, 'Pacificadores', 'Mt 5:9', 'Bem-aventurados os pacificadores, porque serão chamados filhos de Deus.', 'Pacificar é mais do que evitar conflito — é construir pontes. Deus chama os Seus filhos a levar paz onde estiverem, sendo presença de céu na terra.', 'Senhor, faz de mim um pacificador. Amém.'),
((select id from p), 6, 'Paz acima de tudo', 'Cl 3:15', 'Seja a paz de Cristo o árbitro em vosso coração.', 'Deixa que a paz seja juíza das tuas decisões. Se algo rouba a paz que vem do Espírito, é sinal para parar e reconsiderar. Ela é bússola interior.', 'Espírito Santo, governa pelo teu sinal de paz. Amém.'),
((select id from p), 7, 'Bendito da paz', '2 Ts 3:16', 'O Senhor da paz vos dê continuamente a paz em toda maneira.', 'Deus não dá paz às vezes — Ele é o Senhor da paz. Em qualquer dia, qualquer hora, qualquer situação, há sempre paz disponível n''Ele.', 'Senhor da paz, dá-me a tua paz hoje e sempre. Amém.');

with p as (
  insert into public.reading_plans (slug, title, description, emoji, gradient, days_count, display_order)
  values ('estresse', 'Estresse', '7 dias para descansar em Deus em meio à correria.', '🌳', 'from-lime-500 via-green-600 to-emerald-700', 7, 9)
  returning id
)
insert into public.reading_plan_days (plan_id, day, title, verse_reference, verse, devotional, prayer)
values
((select id from p), 1, 'Vinde e descansai', 'Mc 6:31', 'Vinde repousar um pouco, à parte, num lugar deserto.', 'Jesus chamou os discípulos para descansar — porque até quem trabalha para Deus precisa parar. O descanso não é fraqueza; é obediência. Tira tempo. Respira.', 'Senhor, ajuda-me a parar. Quero aprender a descansar em ti. Amém.'),
((select id from p), 2, 'Cessai e sabei', 'Sl 46:10', 'Aquietai-vos e sabei que eu sou Deus.', 'Quando o mundo grita, sussurra para a tua alma: ''Ele é Deus.'' Não você. Não as suas listas. Ele. Esse pequeno saber muda a temperatura interior.', 'Pai, eu paro e te reconheço como Deus. Amém.'),
((select id from p), 3, 'Jugo suave', 'Mt 11:29-30', 'Tomai sobre vós o meu jugo... porque o meu jugo é suave e o meu fardo é leve.', 'Não é a vida que pesa — é o jugo errado. Quando trocamos o jugo da autossuficiência pelo de Cristo, o cansaço vira descanso e a luta vira caminhada.', 'Jesus, troco o meu jugo pelo teu. Amém.'),
((select id from p), 4, 'Sábado para Deus', 'Êx 20:8', 'Lembra-te do dia de sábado, para o santificar.', 'Deus instituiu o descanso porque te conhece. Há um ritmo divino entre trabalho e pausa. Honrar esse ritmo é confiar que Deus continua trabalhando enquanto descansas.', 'Pai, ensina-me a guardar tempo para descansar em ti. Amém.'),
((select id from p), 5, 'Ele dá aos seus', 'Sl 127:2', 'Aos seus amados ele o dá enquanto dormem.', 'O esforço excessivo tem origem na desconfiança. Deus pode fazer mais em uma noite contigo do que tu farias em mil dias sem Ele. Confia. Dorme em paz.', 'Senhor, confio que tu ages enquanto eu descanso. Amém.'),
((select id from p), 6, 'Ele alarga', 'Sl 18:19', 'Tirou-me para um lugar espaçoso.', 'Deus tira os Seus do aperto. O estresse encurrala; a presença d''Ele alarga. Pede para Ele te conduzir a um lugar onde a tua alma respire de novo.', 'Pai, tira-me do aperto. Conduz-me ao lugar espaçoso. Amém.'),
((select id from p), 7, 'O Senhor vai contigo', 'Êx 33:14', 'A minha presença irá contigo, e eu te darei descanso.', 'A maior promessa contra o estresse é a presença. Não é o fim das tarefas que traz descanso — é Quem caminha contigo no meio delas. Ele vai, Ele descansa contigo.', 'Senhor, tua presença comigo. É o suficiente. Amém.');

with p as (
  insert into public.reading_plans (slug, title, description, emoji, gradient, days_count, display_order)
  values ('paciencia', 'Paciência', '7 dias para cultivar paciência no caráter e na espera.', '⌛', 'from-yellow-400 via-amber-500 to-orange-600', 7, 10)
  returning id
)
insert into public.reading_plan_days (plan_id, day, title, verse_reference, verse, devotional, prayer)
values
((select id from p), 1, 'Espera no Senhor', 'Sl 27:14', 'Espera pelo Senhor, tem bom ânimo, e fortalecer-se-á o teu coração.', 'Esperar em Deus não é tempo perdido — é tempo formando caráter. Na espera, Ele te transforma para receber o que prometeu sem se quebrar com o peso.', 'Pai, ensina-me a esperar com bom ânimo. Amém.'),
((select id from p), 2, 'Tempo de Deus', 'Ec 3:1', 'Tudo tem o seu tempo determinado.', 'Há estações que precisam ser vividas inteiras — não puladas. Deus não atrasa: Ele alinha. Quando algo demora, é porque mais está sendo preparado nos bastidores.', 'Senhor, confio no teu tempo. Amém.'),
((select id from p), 3, 'Paciência produz', 'Tg 1:4', 'A paciência tenha a sua obra perfeita, para que sejais perfeitos e completos.', 'A paciência não é só virtude — é processo. Ela vai polindo arestas, removendo pressa, modelando alma. Quem não foge dela, sai do outro lado mais inteiro.', 'Pai, produz em mim a obra completa da paciência. Amém.'),
((select id from p), 4, 'Frutos com paciência', 'Lc 8:15', 'Conservam-na e produzem fruto, com perseverança.', 'Frutos não nascem da pressa, nascem do tempo. Deus está formando em ti algo que precisa de raiz funda — não te apresses por resultados rasos.', 'Senhor, dá-me raiz funda e fruto duradouro. Amém.'),
((select id from p), 5, 'Suportai-vos', 'Ef 4:2', 'Suportai-vos uns aos outros em amor.', 'A paciência mais difícil é com pessoas. Suportar é amar mesmo quando incomoda. É lembrar que Deus tem suportado a ti em muito mais coisas — e fazer o mesmo.', 'Pai, dá-me paciência com as pessoas. Amém.'),
((select id from p), 6, 'Não desfaleças', 'Gl 6:9', 'Não nos cansemos de fazer o bem, porque a seu tempo ceifaremos.', 'A colheita vem para quem não desistiu na entressafra. Continua semeando o bem mesmo sem ver o fruto. Deus garante: a hora certa chega.', 'Senhor, não me deixes desistir. Amém.'),
((select id from p), 7, 'Como o Pai', '2 Pe 3:9', 'Não retarda o Senhor a sua promessa... mas é longânimo para convosco.', 'Deus é paciente contigo em níveis que tu nem imaginas. Conhecer essa paciência te torna mais paciente também — com os outros e contigo mesmo.', 'Pai, faz-me paciente como tu és. Amém.');

with p as (
  insert into public.reading_plans (slug, title, description, emoji, gradient, days_count, display_order)
  values ('perda', 'Perda', '7 dias para atravessar o luto na presença de Deus.', '🤍', 'from-stone-400 via-gray-500 to-slate-700', 7, 11)
  returning id
)
insert into public.reading_plan_days (plan_id, day, title, verse_reference, verse, devotional, prayer)
values
((select id from p), 1, 'Bem-aventurados os que choram', 'Mt 5:4', 'Bem-aventurados os que choram, porque serão consolados.', 'Chorar não é ausência de fé — é a fé tendo coragem de sentir. Jesus prometeu consolo justamente para os que se permitem chorar diante d''Ele.', 'Pai, recebo o teu consolo no meio do meu choro. Amém.'),
((select id from p), 2, 'Deus enxuga', 'Ap 21:4', 'Deus lhes enxugará dos olhos toda lágrima.', 'Há um dia chegando em que a dor não terá mais palavra. Até lá, Ele se inclina pessoalmente para enxugar — uma a uma — as lágrimas que ainda caem.', 'Senhor, enxuga as minhas lágrimas com a tua mão. Amém.'),
((select id from p), 3, 'Jesus chorou', 'Jo 11:35', 'Jesus chorou.', 'O verso mais curto da Bíblia é o mais íntimo. Jesus, diante da dor, chorou. Tua dor não O surpreende; Ele te entende — e chora contigo.', 'Jesus, obrigado por chorar comigo. Amém.'),
((select id from p), 4, 'Tempo de chorar', 'Ec 3:4', 'Tempo de chorar e tempo de rir.', 'Existe uma estação para o luto — não a apresses, não te envergonhes dela. Deus respeita o teu tempo. O riso também voltará, no momento certo.', 'Pai, dá-me coragem de viver o meu tempo de chorar. Amém.'),
((select id from p), 5, 'Deus do consolo', '2 Co 1:3-4', 'O Pai das misericórdias e Deus de toda consolação, que nos conforta em toda a nossa tribulação.', 'Deus consola não para que esqueças, mas para que possas seguir vivendo. E o consolo que recebes vira combustível para consolar outros que ainda virão.', 'Senhor, conforta-me. Faz-me também instrumento de teu consolo. Amém.'),
((select id from p), 6, 'Esperança que permanece', '1 Ts 4:13', 'Para que não vos entristeçais como os outros que não têm esperança.', 'Em Cristo, nossa tristeza é diferente — não menos profunda, mas com chão. Há reencontro garantido. A esperança não anula a saudade, mas a transforma.', 'Pai, sustenta-me com a esperança da ressurreição. Amém.'),
((select id from p), 7, 'Forças renovadas', 'Sl 23:3', 'Refrigera-me a alma.', 'A perda esgota. Deus se compromete a refrescar de novo a tua alma — devagar, com cuidado de Pastor. Tu vais andar de novo, em pastos verdes.', 'Senhor, refrigera a minha alma. Amém.');

with p as (
  insert into public.reading_plans (slug, title, description, emoji, gradient, days_count, display_order)
  values ('inveja', 'Inveja', '7 dias para vencer a inveja com gratidão e contentamento.', '🌱', 'from-green-500 via-emerald-600 to-teal-700', 7, 12)
  returning id
)
insert into public.reading_plan_days (plan_id, day, title, verse_reference, verse, devotional, prayer)
values
((select id from p), 1, 'O coração tranquilo', 'Pv 14:30', 'O coração tranquilo é vida para o corpo, mas a inveja é a podridão dos ossos.', 'A inveja consome por dentro. Deus quer te dar tranquilidade — uma alma que celebra o que o outro tem porque sabe que o que veio para ela é único.', 'Pai, dá-me um coração tranquilo. Amém.'),
((select id from p), 2, 'Não cobiçarás', 'Êx 20:17', 'Não cobiçarás.', 'Cobiçar é desviar o olhar de Deus para a vida alheia. O remédio começa em devolver o foco: olhar para o que recebeste, não para o que não tens.', 'Senhor, fixa meus olhos no que tu me deste. Amém.'),
((select id from p), 3, 'Onde há inveja', 'Tg 3:16', 'Onde há inveja e sentimento faccioso, aí há confusão e toda espécie de coisas ruins.', 'A inveja desorganiza relacionamentos. Pedir a Deus para arrancá-la pela raiz é pedir paz para a tua alma e para a tua casa.', 'Pai, arranca a inveja do meu coração. Amém.'),
((select id from p), 4, 'Aprendi o contentamento', 'Fp 4:11-12', 'Aprendi a viver contente em toda e qualquer situação.', 'Contentamento se aprende — não nasce pronto. É escolher a gratidão como linguagem do dia, mesmo enquanto Deus ainda está respondendo orações.', 'Senhor, ensina-me a viver contente em ti. Amém.'),
((select id from p), 5, 'Gratidão diária', '1 Ts 5:18', 'Em tudo dai graças.', 'A gratidão é o antídoto natural da inveja. Onde há agradecimento, não há espaço para reclamação. Hoje, lista três coisas pelas quais agradecer.', 'Pai, faz da gratidão a minha respiração. Amém.'),
((select id from p), 6, 'Alegrai-vos com os que se alegram', 'Rm 12:15', 'Alegrai-vos com os que se alegram.', 'Comemorar a vitória do outro liberta tua alma. Quando aprendes a celebrar o bem alheio, descobres que há benção suficiente para todos — e para ti também.', 'Senhor, ensina-me a comemorar a alegria do meu próximo. Amém.'),
((select id from p), 7, 'Buscai primeiro', 'Mt 6:33', 'Buscai, pois, em primeiro lugar, o seu reino.', 'Quem busca primeiro o Reino tem a alma curada da comparação. As coisas vêm a seu tempo, e tu vives livre — focado n''Ele, não no que falta.', 'Pai, busco primeiro o teu Reino. Amém.');

with p as (
  insert into public.reading_plans (slug, title, description, emoji, gradient, days_count, display_order)
  values ('alegria', 'Alegria', '7 dias para redescobrir a alegria que vem do Senhor.', '🌻', 'from-yellow-400 via-amber-500 to-orange-500', 7, 13)
  returning id
)
insert into public.reading_plan_days (plan_id, day, title, verse_reference, verse, devotional, prayer)
values
((select id from p), 1, 'A alegria do Senhor', 'Ne 8:10', 'A alegria do Senhor é a vossa força.', 'Existe alegria que sobra mesmo na falta — porque não vem do que tens, vem de quem te tem. Essa alegria é também tua força para enfrentar qualquer dia.', 'Pai, derrama em mim a tua alegria. Amém.'),
((select id from p), 2, 'Alegrai-vos sempre', 'Fp 4:4', 'Alegrai-vos sempre no Senhor; outra vez digo: alegrai-vos!', 'Paulo não disse ''alegrai-vos com tudo'' — disse ''no Senhor''. A circunstância nem sempre dá motivo, mas Cristo é motivo permanente. N''Ele, há sempre razão para sorrir.', 'Jesus, em ti me alegro sempre. Amém.'),
((select id from p), 3, 'Plenitude de alegria', 'Sl 16:11', 'Na tua presença há plenitude de alegria.', 'A maior fonte de alegria é a presença de Deus. Não é o que Ele faz; é Ele mesmo. Cultiva intimidade — e descobre alegrias que ninguém pode tirar.', 'Senhor, leva-me à plenitude da tua presença. Amém.'),
((select id from p), 4, 'Considerai motivo de alegria', 'Tg 1:2', 'Tende por motivo de toda alegria o passardes por várias provações.', 'Difícil — mas verdadeiro: a fé amadurece nas provações. Quando começamos a ver com olhos de eternidade, até a luta se torna mais leve.', 'Pai, dá-me olhos de fé para encontrar alegria mesmo nas provas. Amém.'),
((select id from p), 5, 'O fruto', 'Gl 5:22', 'O fruto do Espírito é... alegria.', 'Alegria é fruto, não esforço. Quanto mais o Espírito conduz tua vida, mais natural ela brota — sem precisar fingir.', 'Espírito Santo, produz em mim a tua alegria. Amém.'),
((select id from p), 6, 'Cantai ao Senhor', 'Sl 96:1', 'Cantai ao Senhor um cântico novo.', 'O louvor reativa o coração. Mesmo quando não sentes, canta — e logo sentirás. A alegria muitas vezes vem por trás do passo de fé do louvor.', 'Pai, eu canto a ti. Reacende minha alegria. Amém.'),
((select id from p), 7, 'Alegria perfeita', 'Jo 15:11', 'Para que a minha alegria esteja em vós, e a vossa alegria seja completa.', 'Jesus quer transferir Sua alegria para ti. Não uma migalha — uma alegria completa, que enche, transborda e contagia. Recebe-a hoje.', 'Jesus, completa a minha alegria com a tua. Amém.');

with p as (
  insert into public.reading_plans (slug, title, description, emoji, gradient, days_count, display_order)
  values ('tentacao', 'Tentação', '7 dias para vencer a tentação pelo poder de Cristo.', '🛡️', 'from-violet-600 via-purple-700 to-indigo-800', 7, 14)
  returning id
)
insert into public.reading_plan_days (plan_id, day, title, verse_reference, verse, devotional, prayer)
values
((select id from p), 1, 'Saída fiel', '1 Co 10:13', 'Fiel é Deus, que não permitirá sejais tentados além das vossas forças; pelo contrário, juntamente com a tentação, vos proverá livramento.', 'Toda tentação tem porta de saída. Deus se compromete: Ele mesmo provê o caminho. Tua tarefa é procurar a porta antes de ceder à pressa.', 'Pai, mostra-me hoje a porta de saída. Amém.'),
((select id from p), 2, 'Vigiai e orai', 'Mt 26:41', 'Vigiai e orai, para que não entreis em tentação.', 'A oração é o muro invisível ao redor da alma. Quem vigia ora antes; quem ora vigia melhor. Antes que a tentação chegue, prepara o coração.', 'Senhor, ensina-me a vigiar em oração. Amém.'),
((select id from p), 3, 'Resisti ao diabo', 'Tg 4:7', 'Resisti ao diabo, e ele fugirá de vós.', 'O inimigo se aproveita da hesitação. Quando resistes em nome de Jesus, ele foge — porque a autoridade não está em ti, está em Cristo em ti.', 'Jesus, em teu nome resisto. Amém.'),
((select id from p), 4, 'Refúgio em Deus', 'Sl 18:2', 'O Senhor é o meu rochedo, a minha fortaleza, o meu libertador.', 'Em momentos de luta, corre para Deus, não para a tentação. Ele é a fortaleza onde nenhuma flecha alcança. Lá dentro, há vitória.', 'Pai, em ti me refugio. Amém.'),
((select id from p), 5, 'Esconde a Palavra', 'Sl 119:11', 'Escondi a tua palavra no meu coração, para eu não pecar contra ti.', 'A Palavra guardada por dentro é antídoto na hora certa. Jesus venceu o tentador citando a Escritura. Memoriza versos hoje — eles te servirão amanhã.', 'Senhor, esconde a tua Palavra em mim. Amém.'),
((select id from p), 6, 'Misericórdia oportuna', 'Hb 4:15-16', 'Não temos um sumo sacerdote incapaz de compadecer-se das nossas fraquezas.', 'Jesus entende — Ele foi tentado também. Por isso podes te aproximar com confiança e receber misericórdia e graça no momento exato em que precisas.', 'Jesus, recebo a tua graça oportuna. Amém.'),
((select id from p), 7, 'Coroa da vida', 'Tg 1:12', 'Bem-aventurado o homem que suporta, com perseverança, a provação; porque, depois de ter sido aprovado, receberá a coroa da vida.', 'A vitória sobre a tentação não é só sobre evitar pecado — é sobre ganhar caráter. Cada vez que resistes, algo eterno é tecido em ti.', 'Pai, dá-me perseverança até o fim. Amém.');

with p as (
  insert into public.reading_plans (slug, title, description, emoji, gradient, days_count, display_order)
  values ('orgulho', 'Orgulho', '7 dias para deixar o orgulho e vestir-se de humildade.', '🙇', 'from-zinc-500 via-stone-600 to-neutral-800', 7, 15)
  returning id
)
insert into public.reading_plan_days (plan_id, day, title, verse_reference, verse, devotional, prayer)
values
((select id from p), 1, 'Antes da queda', 'Pv 16:18', 'A soberba precede a ruína.', 'O orgulho é silencioso, mas perigoso. Ele cresce quando paramos de nos avaliar diante de Deus. Hoje, examina o coração — e curva-te antes de cair.', 'Pai, expõe e arranca o orgulho de mim. Amém.'),
((select id from p), 2, 'Resiste aos soberbos', 'Tg 4:6', 'Deus resiste aos soberbos, mas dá graça aos humildes.', 'Onde há humildade, há graça. Onde há orgulho, Deus se opõe. Não por castigo — por amor. Ele resiste para que voltes ao chão e recebas tudo que Ele tem para ti.', 'Senhor, quero a tua graça. Eu me humilho. Amém.'),
((select id from p), 3, 'Esvaziou-se', 'Fp 2:5-7', 'Tende em vós o mesmo sentimento que houve também em Cristo Jesus, ... esvaziou-se a si mesmo, assumindo a forma de servo.', 'Jesus, sendo Deus, escolheu se esvaziar. Quanto mais alguém é, mais pode descer. A verdadeira grandeza serve sem precisar ser notada.', 'Jesus, ensina-me o teu sentimento. Amém.'),
((select id from p), 4, 'O maior será servo', 'Mc 10:43', 'Quem quiser tornar-se grande entre vós será esse o que vos sirva.', 'No Reino, a régua é invertida: maior é quem serve. O orgulho exige posição; a humildade encontra grandeza no avental, não no trono.', 'Pai, quero ser grande aos teus olhos: servo de todos. Amém.'),
((select id from p), 5, 'Humilde de coração', 'Mt 11:29', 'Aprendei de mim, porque sou manso e humilde de coração.', 'Jesus não disse ''aprende minhas obras'' — disse ''aprende meu coração''. A humildade é interior antes de ser visível. Pede para Ele te formar por dentro.', 'Jesus, forma em mim o teu coração humilde. Amém.'),
((select id from p), 6, 'Não façais nada', 'Fp 2:3', 'Nada façais por partidarismo ou vanglória, mas por humildade, considerando cada um os outros superiores a si mesmo.', 'Considerar o outro superior não é se diminuir — é parar de se promover. Deus eleva quem se esquece de si para celebrar quem está ao lado.', 'Pai, livra-me da vanglória. Amém.'),
((select id from p), 7, 'Humilhai-vos', '1 Pe 5:6', 'Humilhai-vos, portanto, sob a poderosa mão de Deus, para que ele, em tempo oportuno, vos exalte.', 'Quem se humilha sob a mão de Deus está no lugar mais seguro do universo. Ele te exalta na hora certa — e a exaltação que vem d''Ele permanece.', 'Senhor, eu me humilho debaixo da tua mão. Amém.');

with p as (
  insert into public.reading_plans (slug, title, description, emoji, gradient, days_count, display_order)
  values ('duvida', 'Dúvida', '7 dias para fortalecer a fé em meio às dúvidas.', '❓', 'from-blue-500 via-indigo-600 to-violet-700', 7, 16)
  returning id
)
insert into public.reading_plan_days (plan_id, day, title, verse_reference, verse, devotional, prayer)
values
((select id from p), 1, 'Creio, ajuda', 'Mc 9:24', 'Creio, ajuda-me na minha falta de fé!', 'Esse pai foi sincero — e Jesus respondeu. Tu também podes orar com tuas dúvidas em mãos. A honestidade abre caminho para a fé crescer.', 'Senhor, creio. Ajuda a minha incredulidade. Amém.'),
((select id from p), 2, 'Pedi com fé', 'Tg 1:5-6', 'Se a algum de vós falta sabedoria, peça-a a Deus... peça-a, porém, com fé, em nada duvidando.', 'Deus não se ofende com tuas perguntas — Ele se afasta da indecisão crônica. Pede com fé, mesmo que pequena. Ele responde a quem se firma n''Ele.', 'Pai, dá-me fé para pedir. Amém.'),
((select id from p), 3, 'A fé vem pelo ouvir', 'Rm 10:17', 'A fé vem pela pregação, e a pregação, pela palavra de Cristo.', 'A fé não é sentimento abstrato — é alimentada pela Palavra. Quanto mais escutas o que Deus disse, menos espaço a dúvida tem para falar mais alto.', 'Senhor, nutre minha fé com a tua Palavra. Amém.'),
((select id from p), 4, 'Bem-aventurados os que creem', 'Jo 20:29', 'Bem-aventurados os que não viram e creram.', 'A fé crê antes de ver — e por isso vê. Tomé precisou tocar; tu podes confiar. Deus se revela de modo especial a quem decide crer mesmo sem provas visíveis.', 'Jesus, escolho crer mesmo sem ver. Amém.'),
((select id from p), 5, 'Fé do tamanho de mostarda', 'Mt 17:20', 'Se tiverdes fé como um grão de mostarda... nada vos será impossível.', 'Não é o tamanho da tua fé que move montanhas — é o tamanho do teu Deus. Uma fé pequena, mas real, posta em Cristo, faz coisas que parecem impossíveis.', 'Pai, usa a minha pequena fé. Amém.'),
((select id from p), 6, 'Não te deixarei', 'Hb 13:5', 'Eu, de modo nenhum, te deixarei, nunca jamais te abandonarei.', 'Quando duvidares de tudo, agarra-te a isto: Ele não te deixa. Mesmo quando não sentes, Ele permanece. Ele é fiel mesmo quando tu vacilas.', 'Senhor, agarro-me à tua fidelidade. Amém.'),
((select id from p), 7, 'Olhar para Jesus', 'Hb 12:2', 'Olhando firmemente para o Autor e Consumador da fé, Jesus.', 'A dúvida cresce quando olhamos para as ondas; a fé floresce quando olhamos para Jesus. Tira os olhos do problema e fixa-os n''Ele — e a alma se firma.', 'Jesus, fixo meus olhos em ti. Amém.');