# MPC de Bolso

Uma drum machine de bolso: 16 pads, 16 vozes **sintetizadas no aparelho** — nenhum arquivo de sample.

<img src="./docs/apresentacao.png" width="320" alt="MPC de Bolso no simulador do iPhone: 16 pads em faixas vermelha, âmbar, creme e preta, com o visor preto mostrando último golpe e latência da chamada nativa" />

No meio do fill de abertura — duas frames de vídeo, com o pad pressionado invertido para escuro
(ou âmbar, na faixa preta, para não sumir no fundo):

<img src="./docs/tocando.png" width="320" alt="Pad CRASH pressionado: na faixa preta ele vira âmbar, com o visor mostrando último golpe crash e 3,07 ms" />
<img src="./docs/tocando-2.png" width="320" alt="Pad HAT pressionado: na faixa vermelha ele vira preto, com o visor mostrando último golpe hat e 7,46 ms" />

## O que é e para que serve

Um instrumento de percussão para o colo e para o bar. Quatro faixas de quatro pads — bateria,
tambores, tons, efeitos — cada um com uma voz gerada por síntese: kick, snare, hats, clap, tons,
rim, cowbell, bass, blip, zap, shaker, conga, crash e stab. Bater com dois dedos ao mesmo tempo
funciona; o pad inverte de cor enquanto está pressionado e volta.

Serve também como **prova de latência de toque**: o visor mostra quanto custou a chamada nativa que
agendou o áudio (`play()` retorna esse tempo) e o pico da sessão. No simulador ficou entre 3 e 12 ms.

## Como usar

- Toque nos pads. Cada voz reinicia do zero se você bater de novo no mesmo pad.
- O visor embaixo mostra `ÚLTIMO GOLPE`, a latência da chamada em ms, o pico e o estado do motor.
- Ao abrir, o app toca um fill curto (kick, clap, hat, crash) — é o "hello" da máquina e a prova de
  que o áudio subiu.

## Toque real

<img src="./docs/toque-real.png" width="320" alt="Pad SNARE tocado por um toque real no simulador: visor mostra snare e 6,14 ms" />

O tap no pad foi dado de verdade no simulador (`serve-sim tap` em coordenadas normalizadas), não por
harness interno: o visor passou a `snare · 6,14 ms` e o contador foi para `5 tocando` (4 do fill de
abertura + 1 do dedo).

## Splash

<img src="./docs/splash.png" width="320" alt="Launch screen: cata-vento da família sobre o creme, centralizado" />

O mesmo padrão dos outros dois apps: launch screen estática com o logo em 160 pt e overlay no
primeiro frame com o mesmo PNG, que dissolve em 280 ms. Ver a skill `splash-screen`.

## O que ele demonstra no NitroUI

- **Módulo nativo próprio** (`Modules/Pads`, publicado como `app-pads`): spec em Nitro, implementação
  em Swift com `AVAudioEngine`. O Nitrogen gera os bindings; o JS chama `pads.play(index)` direto.
- **Áudio sem assets**: as 16 vozes são buffers PCM renderizados na inicialização (envelope
  exponencial, varredura de frequência, ruído com high-pass, bursts para o clap). Nada de `.wav`.
- **16 `AVAudioPlayerNode`** ligados ao mixer, um por voz, para polifonia e retrigger imediato.
- **Haptics nativos** (`UIImpactFeedbackGenerator`) no mesmo módulo.
- **Estado exposto de forma honesta**: `status()` devolve `motor ativo · 16 vozes · N tocando`,
  lido do próprio grafo de áudio — não é um mock.
- O fill de abertura foi gravado com `simctl recordVideo` e amostrado a 20 fps: dá para ver o pad
  pressionado em frames consecutivas, com o visor mudando de `kick` → `clap` → `hat` → `crash` e a
  latência de cada chamada (`3,07 ms`, `7,46 ms`…). Foi essa captura que revelou o bug de contraste
  do estado pressionado: a faixa preta invertia para creme, que é a mesma cor do fundo, e o pad
  desaparecia. Agora pressionado escurece sempre (a faixa preta vai para âmbar).

## Como rodar

```sh
bun run nitro-ui prepare     # gera os bindings do módulo Pads
bun run start                # dev server (porta 8081)
bun run nitro-ui ios --device <UDID>
```

Requer Bun, Xcode 27 e simulador iOS 27. Build de simulador: sem assinatura, sem conta de
desenvolvedor.

## Limites conhecidos

- **O som não foi capturado**: `simctl recordVideo` grava só vídeo. A prova de que o áudio toca é o
  estado do grafo (`engine.isRunning`, `player.isPlaying`) e a latência de cada chamada, não a
  escuta.
- **Toque real não foi exercitado em automação** (o Mac não tem injeção de toque); o fill de abertura
  cobre o caminho `play()` de ponta a ponta.
- **Android não implementado**: `Modules/Pads` só tem a implementação Swift. O projeto Android compila
  a estrutura, mas falta a classe Kotlin.
- Haptics não acontecem no simulador (só em aparelho).

## Design

Tokens e regras em [`../design-system/pocket-machines/MASTER.md`](../design-system/pocket-machines/MASTER.md).
Cores, espaçamento e tipografia vêm de `src/theme.ts`.
