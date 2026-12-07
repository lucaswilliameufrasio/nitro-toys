# NitroUI — três toys rodando no simulador iOS

Três projetos NitroUI (0.4.0) criados com `bunx create-nitro-ui`, buildados e executados no
**iPhone 18 Pro Max / iOS 27.0** do Mac mini (Xcode 27.2), sem conta de desenvolvedor: bundle ids
`com.example.*`, **nenhuma assinatura** (`--sign` nunca passou no build).

Cada app tem o seu README, com screenshot, o que é, para que serve e o que ele prova:

| # | App | Para que serve | Tese que testa |
|---|-----|----------------|----------------|
| 1 | [`RoletaDeBar`](./RoletaDeBar/README.md) | decidir quem paga a conta | gesto → rotação nativa sem commit do React por frame · cliente OTA completo |
| 2 | [`RachaDeDigitacao`](./RachaDeDigitacao/README.md) | corrida de digitação + medidor de latência | `TextInput` síncrono, `onBeforeTextChange`, latência de tecla→commit |
| 3 | [`MpcDeBolso`](./MpcDeBolso/README.md) | drum machine de bolso | módulo nativo (Nitro) de áudio + 16 vozes sintetizadas |

## Design: "Pocket Machines"

Os três usam **um sistema de design só**, documentado em
[`design-system/pocket-machines/MASTER.md`](./design-system/pocket-machines/MASTER.md): corpo de
papel cartão creme, visor preto como único elemento "eletrônico", tinta vermelha para a ação única de
cada tela, âmbar para o que está vivo. Tokens compartilhados em `src/theme.ts` de cada app (cópia
idêntica; os projetos são separados).

Antes → depois:

| App | Antes | Depois |
|---|---|---|
| Roleta | `docs/roleta-antes.png` | `docs/roleta-depois.png` |
| Racha (vazio) | `docs/racha-antes.png` | `docs/racha-depois.png` |
| Racha (em uso) | `docs/racha-em-uso-antes.png` | `docs/racha-em-uso-depois.png` |
| MPC | `docs/mpc-antes.png` | `docs/mpc-depois.png` |

O que mudou além da pele:

- hierarquia passa a vir do contraste creme/preto; o resultado de cada tela vive no visor, em 44–48 pt;
- um só botão de ação por tela, sempre vermelho e no alcance do polegar;
- rodapé honesto em vez de vazio: `ÚLTIMOS A PAGAR` (os três últimos sorteios da sessão) na Roleta e
  `ÚLTIMA CORRIDA` (WPM, acerto e commit médio) no Racha — os dois só mostram número depois que
  existe um, com estado vazio explícito antes;
- MPC: 16 pads em quatro faixas (vermelho, âmbar, creme, preto) que invertem ao toque e crescem para
  preencher a face.

## Release medido

Números de build de release em [`docs/release.md`](./docs/release.md): **42 MB** de app universal
(8,9 KB é o JS do app), **26–29 MB** de memória em repouso, e **1,4–1,6 s de splash branco** antes do
primeiro frame — achado que aponta para o `UILaunchScreen` vazio no `Info.plist` e para a correção
de uma linha que ainda não foi feita.

## Evidência coletada (simulador, não CI)

- Builds: `** BUILD SUCCEEDED **` nos três; `bun run typecheck` (`tsc --noEmit`) limpo nos três.
- Racha: 146–151 WPM, 100% de acerto, mediana 4,3–8,5 ms de tecla→commit, máximo 13,6 ms,
  28 barras no histograma. Corrida em andamento capturada em vídeo a 10 fps
  (`RachaDeDigitacao/docs/digitando.png`).
- MPC: `motor ativo · 16 vozes · 3–4 tocando`, chamadas de 3,07 a 11,36 ms, fill de abertura
  capturado em vídeo a 20 fps com o pad pressionado em frames consecutivas (`MpcDeBolso/docs/tocando*.png`).
  A captura revelou um bug de contraste: a faixa preta invertia para creme (a cor do fundo) e o pad
  desaparecia — corrigido, pressionado agora escurece sempre.
- Roleta: giro completo, parada centrada no ponteiro, vencedor no visor, na grade e no histórico.
- Toque real no simulador (`serve-sim tap`, coordenadas normalizadas): `reabrir` do OTA trocou o
  bundle no mesmo binário e remontou o app; pad `SNARE` do MPC tocou a voz nativa em 6,14 ms.
- Roleta (giro): `simctl recordVideo` + amostragem a 10 fps → 10 frames consecutivos com movimento
  (28–31 de diferença média na região da roleta entre frames vizinhas), ~1 s de rotação contínua
  capturada em `RoletaDeBar/docs/girando*.png`.

### Limites honestos

- **Sem injeção de toque/teclado** neste Mac (`simctl` não injeta toque; `System Events` está sem
  permissão de automação). Arrastar a roleta, tocar nos pads e digitar de verdade **não foram
  exercitados**: a digitação foi pelo replay interno, os pads pelo fill de abertura, o giro pelo
  auto-spin.
- **Áudio não foi capturado**: `simctl recordVideo` grava só vídeo. A prova é o estado do grafo
  (`engine.isRunning`, `player.isPlaying`), não a escuta.
- **Android não implementado** em `Modules/Pads` (só existe a implementação Swift).
- Contraste medido nos pares novos: `ink`/`canvas` 15:1, `onPrimary`/`primary` 4,8:1,
  `inkSoft`/`canvas` 5,3:1, `lcdSoft`/`lcd` 4,6:1.
- Nada foi commitado, publicado, assinado, empacotado ou enviado para conta de desenvolvedor.

## Rodar

No Mac mini (Apple Silicon, Xcode 27), um app por vez na porta 8081:

```sh
cd ~/projects/nitro-toys/RoletaDeBar   # ou RachaDeDigitacao, MpcDeBolso
bun run start          # dev server
bun run nitro-ui ios --device 4642F4EE-150E-4144-8EFE-B94B6D20C4E0
```

## Gate de identidade

`sinete verify` roda no pre-commit (`scripts/git-hooks/pre-commit`), então divergência de nome, id ou
versão não entra no histórico:

```sh
git config core.hooksPath scripts/git-hooks   # uma vez por clone
mise run identity                             # checagem sob demanda
```

## Versões

Pinadas em `mise.toml` e no projeto nativo. Fonte: upstream consultado em 2026-12-06.

| Componente | Versão | Por quê |
|---|---|---|
| NitroUI (cli/renderer/core/runtime) | **0.4.0** | última no npm |
| React | **19.3.0** | 19.3.1 é a última; segurada até um rebuild dos dois apps (sem advisory) |
| TypeScript | **7.0.2** | última |
| Bun | **1.4.5** | `mise.toml` |
| Node | **26.14.0** | LTS do dia; `serve-sim` (toque no iOS) exige ≥ 24.21 |
| JDK | **Corretto 17.0.21.1.2** | o plugin Gradle do NitroUI exige toolchain 17; com 21 o build falha |
| Xcode / iOS | **27.2** / **27.0** | não pinável por mise; documentado |
| Android | compileSdk **36**, build-tools **36.0.0**, NDK **29.0.14206865**, CMake **3.22.1** | fixados em `android/app/build.gradle.kts` |

```sh
mise install   # bun, node, java
```

## Hashes dos fontes

```
791ad4dc RoletaDeBar/src/App.tsx
0afe135e RachaDeDigitacao/src/App.tsx
96995139 MpcDeBolso/src/App.tsx
c22a793b RoletaDeBar/src/theme.ts   (idêntico nos três apps)
9779bfa5 MpcDeBolso/Modules/Pads/ios/HybridPads.swift
```
