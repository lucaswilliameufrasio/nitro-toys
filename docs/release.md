# Build de release — o que foi medido

Medido no simulador (iPhone 18 Pro Max / iOS 27.0, Mac mini Apple Silicon, Xcode 27.2), com
`bun run nitro-ui ios --build-only --release`. Nenhuma assinatura, nenhuma conta envolvida.

## Tamanho

| | Valor |
|---|---|
| `.app` (universal simulator) | **42 MB** |
| Executável `NitroUI` | 43.654.408 B (arm64 + x86_64) |
| `main.hbc` (o JS do app, em Hermes bytecode) | **8.888 B** |
| `Frameworks/` | não existe — tudo linkado no binário |

O app inteiro cabe em ~9 KB de bytecode. O resto do binário é React, Hermes (Static Hermes) e as
bibliotecas do NitroUI compiladas estaticamente. Como é um build universal de simulador, cada
arquitetura carrega ~22 MB; um build de device (arm64 só) deve ficar perto da metade, mas isso
**não foi medido**.

Tempo de build de release: ~4,5 min por app (18:05 → 18:10 → 18:14 → 18:19).

## Memória em repouso

`footprint <pid>` com a tela inicial em repouso, build de release:

| App | `phys_footprint` |
|---|---|
| Roleta | 26 MB |
| Racha | 26 MB |
| MPC | 29 MB |

O MPC custa ~3 MB a mais: 16 buffers PCM pré-renderizados (até 1 s a 44,1 kHz) e o `AVAudioEngine`.

## Primeiro frame

Método: `simctl recordVideo`, amostrado a 60 fps, amostrando um pixel da faixa creme do topo. Marca
o início no primeiro frame do **splash branco** (a launch screen do sistema) e o fim no primeiro
frame com a cor do canvas do app. Resolução: ±17 ms.

| App | Splash branco | Primeiro frame | **Tempo sem UI** |
|---|---|---|---|
| Roleta | 1,82 s | 3,38 s | **1.567 ms** |
| Racha | 1,93 s | 3,37 s | **1.433 ms** |
| MPC | 1,97 s | 3,37 s | **1.400 ms** |

## Achado: 1,4–1,6 s de tela branca

O app segura uma launch screen **branca** por quase um segundo e meio antes de pintar o primeiro
frame creme. Isso é o "unstyled first paint" clássico, e a causa está no projeto nativo:

```xml
<!-- ios/NitroUI/Info.plist -->
<key>UILaunchScreen</key>
<dict/>
```

Um `dict` vazio faz o sistema usar o fundo padrão (branco). A correção é declarar a cor do canvas:

```xml
<key>UILaunchScreen</key>
<dict>
  <key>UIColorName</key>
  <string>Canvas</string>
</dict>
```

com um color asset `Canvas` = `#F7F1E4` no catálogo do projeto `ios/`. Isso não é magia de
performance: o tempo total até o primeiro frame continua o mesmo, mas a espera deixa de ser um
flash branco e passa a ser o próprio corpo creme do aparelho — a transição fica contínua.

**Não foi corrigido ainda** (mesma pergunta de escopo: o build de release foi medido, não
alterado). É a próxima mudança de uma linha, seguida de um build de 4,5 min e da mesma medição.

## O que estes números não dizem

- Simulador não é device: launch, memória e GPU mudam.
- O build medido é universal de simulador (arm64 + x86_64); tamanho de device não foi medido.
- A medição começa no splash, não no toque: exclui a transição do SpringBoard e o spawn do processo
  (algumas centenas de ms).
- Memória é `phys_footprint` em repouso na tela inicial, não pico durante uso.
- O JS do app é 8,9 KB porque o NitroUI pré-compila o framework; não quer dizer que o app carregue
  em 9 KB — a maior parte do trabalho está no binário.

## Reproduzir

```sh
cd ~/projects/nitro-toys/<App>
bun run nitro-ui ios --build-only --release
du -sh .nitro/build/Build/Products/Release-iphonesimulator/NitroUI.app
xcrun simctl install <UDID> .nitro/build/Build/Products/Release-iphonesimulator/NitroUI.app
# gravar o launch e amostrar:
xcrun simctl io <UDID> recordVideo --codec=h264 --force /tmp/launch.mov &
sleep 1.5; xcrun simctl launch <UDID> com.example.<app>; sleep 4; kill -INT %1
```
