# Roleta de Bar

Roleta de mesa para decidir **quem paga a conta** — sem discussão, sem "par ou ímpar".

<img src="./docs/apresentacao.png" width="320" alt="Roleta de Bar no simulador do iPhone: visor preto com o nome sorteado, roleta de pás vermelhas e âmbares e a grade com oito nomes" />

No meio do giro — duas frames de vídeo com 100 ms de diferença, capturadas no simulador:

<img src="./docs/girando.png" width="320" alt="Roleta girando: visor com GIRANDO em âmbar e um ponto de interrogação no lugar do resultado, pás em ângulos fora dos eixos" />
<img src="./docs/girando-2.png" width="320" alt="A mesma roleta 100 ms depois, com as pás em outros ângulos e o mesmo GIRANDO no visor" />

## O que é e para que serve

Um app de tela única para o fim do rolê: oito nomes, uma roleta e um botão. Você arrasta a roleta
(ou toca em `girar`), ela desacelera e para com uma pá sob o ponteiro; o nome sorteado aparece em
44 pt no visor e o chip dele fica vermelho na grade. O histórico `ÚLTIMOS A PAGAR` guarda os três
últimos sorteios da sessão, então ninguém paga duas vezes seguidas sem perceber.

Feito para ser usado em pé, no escuro, com o celular passando de mão em mão — daí o corpo creme de
papel cartão, o visor preto e um único botão vermelho.

## Como usar

- **Arraste** a roleta: ela acompanha o dedo e continua girando com a velocidade que você soltou.
- Durante o giro o visor mostra `GIRANDO` em âmbar e um `?` no lugar do nome — nada de resultado
  provisório enganando quem está olhando.
- **Toque em `girar`**: um giro automático, para quem não quer arrastar.
- A roleta gira uma vez sozinha ao abrir, só para mostrar que está viva.
- O visor mostra `GIROS · RENDERS` — o número de giros e quantas vezes o React re-renderizou.

## Splash

<img src="./docs/splash.png" width="320" alt="Launch screen: cata-vento da família sobre o creme, centralizado" />
<img src="./docs/splash-fade.png" width="320" alt="No handoff, o logo dissolve sobre o app já pintado" />

A launch screen do iOS é estática por definição — não dá para animar ali. A solução é fazer o
primeiro frame do app desenhar o **mesmo** logo, no mesmo tamanho e posição, e então animar a saída
dele. O resultado é uma transição contínua em vez de um flash.

## Atualização over-the-air

O app checa o manifesto do [pocket-ota](https://github.com/lucaswilliameufrasio/pocket-ota) no
lançamento, baixa o bundle quando há versão nova, confere o sha256 e grava em
`Application Support/ota/main.hbc`. O binário nunca muda: só o bytecode Hermes viaja.

<img src="./docs/ota-banner.png" width="320" alt="Faixa preta no topo: ATUALIZAÇÃO 1.6.0, baixada e verificada, com os botões depois e reabrir" />
<img src="./docs/ota-reaberto.png" width="320" alt="Depois de reabrir: a faixa sumiu e o app está na 1.6.0 — mesmo binário, bundle novo" />

Android usa o mesmo contrato e o mesmo `src/ota.ts`. Como o runtime não expõe reinício de runtime,
a faixa troca o botão por `entendi` e o texto por "aplica ao reabrir o app":

<img src="./docs/ota-android-banner.png" width="320" alt="Emulador Android: faixa ATUALIZAÇÃO 1.6.0, aplica ao reabrir o app, botão entendi" />
<img src="./docs/ota-android-aplicado.png" width="320" alt="Depois de fechar e abrir: faixa sumiu, app na 1.6.0" />

O manifesto vem **assinado** (Ed25519) e a chave pública fica em `src/ota-keys.ts`, que é **ignorado
pelo git** — um clone não deve confiar num servidor que nunca viu. Copie o exemplo e preencha:

```sh
cp src/ota-keys.example.ts src/ota-keys.ts   # o script abaixo faz isso se faltar
curl -s http://SEU-HOST:8080/v1/signing-key  # pegue o publicKey
```

`scripts/ota-keys.sh` roda antes de `start`/`ios`/`android`/`typecheck`: sem o arquivo local ele cria
o mapa vazio, e o app recusa toda atualização em vez de confiar em qualquer coisa.
Um manifesto sem assinatura válida não vira "sem atualização": vira recusa, e o app continua na versão
que já tinha. A verificação e o formato do payload estão em `Modules/Ota/src/manifest.ts`, com o mesmo
vetor assinado pelo servidor nos testes (`bun test` no `Modules/Ota`).

No Android o gancho é o `MainActivity.evaluateAppBundle`, que carrega o arquivo guardado com
`JSRuntime.evaluateFile` e cai no asset do APK quando não há update — ou quando o arquivo guardado não
abre. Isso não é teórico: um bundle compilado contra outro framework derrubava o processo antes de
existir UI (`FATAL EXCEPTION … Rebuild the app and its bytecode`), sem chance de baixar a correção.
Agora o loader descarta o arquivo, loga e segue com o bundle embutido. Esse método não existe no
runtime 0.4: vem do patch local em `patches/nitro-ui-runtime@0.4.0.patch` (quatro linhas, candidato
a upstream). O acesso em texto claro ao servidor local fica restrito ao host no
`network_security_config.xml`.

O caminho de "aplicar no próximo launch" também foi exercitado (`docs/ota-aplicado.png`). O toque em
`reabrir` foi dado de verdade no simulador, via `serve-sim tap` — não é só o launch que troca de
bundle: o runtime reinicia no lugar e o app remonta com o código novo.

Um detalhe que só apareceu nesse teste: o reload deixava a **janela do runtime anterior** na tela,
com a faixa antiga sobreposta. A correção está em `OtaLoader.showLauncher`, que esconde as janelas
existentes antes de subir o runtime novo.

- `Modules/Ota` (Nitro, Swift): `store(bytes:)` grava atômico, `installedVersion()`/`setInstalledVersion()`
  lembram qual bundle está no disco, `reload()` pede a reinicialização do runtime.
- `src/ota.ts`: manifesto → download → `sha256` em JS puro (Hermes não tem `crypto.subtle`) → grava.
- `ios/NitroUI/OtaLoader.swift`: um `DevLoader` que escolhe entre o bundle guardado e o embutido. É o
  único gancho público do runtime que deixa o app escolher o arquivo e ainda deixa o framework montar
  a raiz — no launch e no reload.
- O servidor esconde updates que exigem binário novo (`minNative`), então mudança nativa continua
  sendo build na loja.

## O que ele demonstra no NitroUI

- `PanGestureRecognizer` → `view.setRotation()` direto no callback nativo: **a roleta segue o dedo
  sem um commit do React por frame**. O contador `RENDERS` no visor é a prova ao vivo: ele não sobe
  enquanto você arrasta.
- Inércia: a `velocity` do gesto vira momento, e o giro é animado por um `requestAnimationFrame`
  com easing cúbico, parando com uma pá centrada no ponteiro. O vencedor é derivado do ângulo final.
- O giro foi gravado com `simctl recordVideo` e amostrado a 10 fps: **10 frames consecutivos com
  movimento** (diferença média de 28–31 na região da roleta entre frames vizinhas), o que dá ~1 s de
  rotação contínua. As pás alternam vermelho/âmbar, então dois quadros a 90° de distância parecem
  iguais — o ângulo total não se lê de uma imagem parada, só do par de frames.
- Tudo em uma tela: `View`, `Text`, dois tipos de gesture recognizer e nenhum módulo nativo.

## Como rodar

```sh
bun run start          # dev server (porta 8081)
bun run nitro-ui ios --device <UDID>
```

Requer Bun, Xcode 27 e um simulador iOS 27. O build é só para simulador: sem assinatura, sem conta
de desenvolvedor.

## Limites conhecidos

- O arrasto real **não foi exercitado**: o Mac usado não tem injeção de toque (`simctl` não injeta,
  `System Events` está sem permissão de automação). O giro automático cobre a animação, a inércia e a
  escolha do vencedor, e agora está capturado em vídeo; o acompanhar-do-dedo é para ser visto no
  aparelho.
- Sem som e sem haptics nesta tela.

## Design

Tokens e regras em [`../design-system/pocket-machines/MASTER.md`](../design-system/pocket-machines/MASTER.md).
Cores, espaçamento e tipografia vêm de `src/theme.ts`; nenhum valor cru no componente.
