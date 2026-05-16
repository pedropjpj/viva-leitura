
# Transmitir para TV (Cast) — pregações, desenhos, filmes, estudos, louvores

## O que vai mudar para o usuário

Em todo player de vídeo do app (qualquer canal — pregações, desenhos, filmes, estudos, louvores, podcasts, shorts, infantil, jovens e canais futuros) aparece um botão premium:

**📺 Transmitir para TV**

Ao tocar:
1. O app procura dispositivos compatíveis na mesma rede Wi-Fi (Chromecast, Google TV, Android TV com Cast, Fire TV com Cast habilitado).
2. Mostra uma lista bonita ("Sala", "Quarto", etc.) em um sheet/modal.
3. Ao escolher, o vídeo começa a tocar na TV e o celular vira controle remoto: play/pause, avançar/voltar 10s, barra de progresso, volume, mudar para o próximo vídeo da lista, e desconectar.
4. O vídeo continua na TV mesmo com o celular bloqueado (a TV é quem reproduz; o celular só comanda).
5. Um indicador "Transmitindo para [nome da TV]" fica fixo no topo enquanto a sessão estiver ativa, em qualquer tela do app.

## Realidade técnica importante (precisa estar claro antes de aprovar)

Cast não é uma única API universal. Cada plataforma exige um caminho diferente, e algumas **só funcionam em build nativo, não no PWA/web**:

| Plataforma | Como funciona | Onde funciona |
|---|---|---|
| **Chromecast / Google TV / Android TV (com Cast embutido)** | Google Cast Web Sender SDK (`cast_sender.js`) | ✅ Navegador Chrome desktop, ✅ Chrome Android. ❌ Safari iOS, ❌ WebView do Capacitor (não tem Cast nativo no Chrome embutido). Para iOS e para o APK Capacitor é preciso plugin nativo. |
| **Fire TV** | Amazon Fling SDK — **não tem SDK web**. Só funciona via app nativo Android com a lib da Amazon. | ❌ Web/PWA. ⚠️ APK só com plugin Capacitor customizado (não existe oficial mantido). |
| **AirPlay (Apple TV / TVs com AirPlay)** | `<video x-webkit-airplay>` — botão nativo do Safari/iOS | ✅ Safari iOS automaticamente quando o vídeo é HTML5 nativo. ❌ Vídeo em iframe do YouTube **não suporta AirPlay nem Cast** porque o YouTube bloqueia. |

**Limite crítico do projeto atual:** hoje todo vídeo é renderizado num `<iframe>` do YouTube (`youtube-nocookie.com/embed/...`). O YouTube **desabilita** o botão de Cast/AirPlay dentro do iframe embed para forçar o uso do app oficial do YouTube. Isso significa que **não dá para "castar" um iframe do YouTube de dentro do nosso app** — nem com Web Sender, nem com plugin nativo, sem violar os Termos de Uso do YouTube.

### Caminhos possíveis (precisa de decisão)

**Opção A — Cast só de mídia própria (recomendada, honesta)**
Cast funciona perfeitamente para vídeos hospedados por nós (MP4/HLS no Supabase Storage ou outro CDN). Implementamos o botão e a infra completa, e ele aparece **apenas em vídeos nativos**. Em vídeos do YouTube, mostramos um aviso elegante: *"Para assistir na TV, abra este vídeo no app YouTube da sua TV"* com botão deep-link.
- ✅ Funciona de verdade, no Chrome web e (com plugin) no APK.
- ✅ Já temos `cover_url`, `youtube_id`; precisaríamos de um campo opcional `media_url` (MP4/HLS) no `sermons` para os vídeos hospedados por nós.
- ❌ Não casta os vídeos do YouTube atuais.

**Opção B — Web Sender no Chrome para vídeos próprios + AirPlay automático no iOS**
Subset da A: só implementa Google Cast Web Sender + AirPlay nativo. Sem plugin nativo no APK ainda. Mais rápido de entregar.
- ✅ Funciona em Chrome desktop/Android e Safari iOS.
- ❌ Não funciona dentro do APK Capacitor (WebView).
- ❌ Não cobre Fire TV.

**Opção C — Cast nativo completo via Capacitor (escopo grande)**
Adicionar plugin Capacitor para Google Cast (existe `@capacitor-community/google-cast` mas é antigo/instável) e custom plugin para Fire TV Fling. Funciona no APK.
- ⚠️ Aumenta muito a complexidade do build Android.
- ⚠️ Plugins Cast no Capacitor têm histórico de quebrar a cada atualização.
- ❌ Continua sem castar YouTube embeds.

**Opção D — "Falso cast": deep link pro app YouTube da TV**
Ao tocar em "Transmitir para TV", abrimos `https://youtube.com/watch?v=ID` que, se o usuário tem o app YouTube logado na mesma conta Google da TV, oferece o botão de Cast nativamente. Não é cast real do nosso app, mas resolve o caso de uso para 90% do conteúdo atual (que é YouTube).
- ✅ Zero infra nova.
- ❌ Sai do app (justamente o que você pediu pra evitar nas mensagens anteriores).

## Plano recomendado (Opção A + Opção B juntos)

### 1. Schema
Migration adicionando ao `sermons`:
- `media_url text null` — URL MP4/HLS hospedada por nós (quando existir, é castável)
- `media_kind text null check in ('mp4','hls')`

Sem essa coluna, continuamos usando o iframe YouTube. Quando o admin colar uma URL de mídia direta, ela vira a fonte primária do player e o botão Cast fica ativo.

### 2. Player híbrido
`src/components/video/video-player.tsx` passa a renderizar:
- `<video>` HTML5 nativo se houver `media_url` (com `controls`, `playsinline`, `x-webkit-airplay="allow"`).
- `<iframe>` YouTube como fallback (igual hoje).

Só no modo `<video>` o cast e o AirPlay funcionam.

### 3. Google Cast Web Sender
- Novo arquivo `src/lib/cast.ts`: carrega `https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1` sob demanda, inicializa `CastContext` com receiver default, expõe hooks `useCastSession()`, `useCastAvailability()`.
- Novo componente `src/components/video/cast-button.tsx`: botão premium "📺 Transmitir para TV" que abre o seletor nativo do Cast SDK (`<google-cast-launcher>` estilizado).
- Quando uma sessão Cast está ativa: o `<video>` local pausa, e os controles do `cast-button` viram remote control (play/pause, seek, volume) usando `RemotePlayerController`.
- Cria um "Mini-Cast Bar" sticky no topo (`src/components/video/cast-mini-bar.tsx`) montado no `app-shell`, mostrando "Transmitindo para [device]" + botão desconectar, persistente entre rotas.

### 4. AirPlay (iOS Safari)
Atributo `x-webkit-airplay="allow"` no `<video>` + ouvir `webkitplaybacktargetavailabilitychanged` para mostrar/esconder botão `📺 AirPlay`. Zero SDK.

### 5. Aviso para vídeos YouTube
Quando `media_url` está vazio e o usuário toca no botão Cast, abre um sheet:
> "Este vídeo está hospedado no YouTube e não permite transmissão direta. Toque abaixo para abrir no app YouTube da sua TV."
Com botão "Abrir no YouTube".

### 6. Visual
- Botão flutuante no canto superior direito do player, glass-card, ícone Cast da `lucide-react`.
- Quando conectado: badge dourado pulsante + nome da TV.
- Sheet de seleção: lista com ícone de TV, nome do device, e estado de conexão.
- Mini-bar global: gradiente gold sutil, altura 44px, dispensável.

### 7. Capacitor / APK (fora deste plano)
Deixamos o suporte nativo Android para uma segunda fase com plugin dedicado. No APK atual o botão Cast simplesmente não aparece (detectamos via `window.chrome?.cast` indisponível).

### 8. Fire TV
Não suportado nesta fase — não tem caminho web. Fica documentado como "fase 2 com plugin nativo".

## O que NÃO entra nesta fase

- Cast dentro do APK Capacitor (precisa plugin nativo, fase 2).
- Fire TV (precisa SDK Amazon Android, fase 2).
- Cast de vídeos do YouTube (impossível pelos Termos do YouTube — precisa migrar conteúdo para mídia própria).
- "Continuar assistindo" cross-device sincronizado (precisa tabela `playback_progress` por user/video — pode ser fase 2; o cast em si já mantém o vídeo tocando na TV com celular bloqueado, isso já vem de graça do protocolo).

## Decisão necessária antes de eu implementar

1. **Confirma a Opção A+B** (cast real só para mídia própria + aviso elegante para YouTube)? Ou prefere a Opção D (deep link YouTube — sai do app mas funciona com o conteúdo atual)?
2. Você tem ou pretende ter vídeos hospedados como MP4/HLS próprios? Se **todo** o catálogo é YouTube hoje e vai continuar sendo, a Opção A entrega botão bonito que **nunca vai ser usado** — nesse caso a Opção D é mais honesta.
