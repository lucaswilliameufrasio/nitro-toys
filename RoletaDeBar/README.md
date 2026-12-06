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
