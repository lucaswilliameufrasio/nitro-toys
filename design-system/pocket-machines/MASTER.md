# Pocket Machines — design system

Os três toys (roleta, racha de digitação, MPC) passam a ser **a mesma família**: três máquinas de
bolso de papel cartão, com visor preto e dois botões de tinta. Um sistema, três aparelhos.

## Origem e decisão

Consulta ao `ui-ux-pro-max` (`"pocket hardware synth toy party instrument industrial"`) devolveu
o estilo **Vibrant & Block-based**, paleta "musical red + warm amber" (`#DC2626`, `#D97706`,
fundo `#FFFBEB`) e tipografia Righteous/Poppins.

Aceito a família de cores e o bloco/energia. Rejeito três coisas, com motivo:

- **Padrão "Product Demo / landing"** — não é página de marketing, é app de tela única.
- **Fontes web (Righteous/Poppins)** — o `Text` do NitroUI só aceita `.ttf`/`.otf` empacotado; instalar
  fonte nova exige aprovação. Fica SF Pro do sistema, com micro-rótulos em caixa alta e números grandes.
- **Verde de "sucesso"** — o vermelho já é marca e erro. Acerto é tinta preta em negrito; erro é
  vermelho em fundo vermelho claro. Menos cores, sem ambiguidade.

## Conceito

Papel cartão creme como corpo do aparelho, visor preto como único elemento "eletrônico", tinta
vermelha para a única ação de cada tela, âmbar para o que está vivo (roleta girando, barras do
medidor). Nada de gradiente, vidro ou sombra difusa: contorno de 1 px, raio generoso e tipografia
grande. A hierarquia vem do contraste creme/preto, não de efeitos.

## Tokens

Implementados em `src/theme.ts` de cada app (cópia idêntica; são projetos separados).

| Token | Valor | Uso |
|---|---|---|
| `canvas` | `#F7F1E4` | fundo da tela (papel) |
| `surface` | `#FFFFFF` | cartão, chip, campo |
| `line` | `#E4DAC6` | contorno de 1 px |
| `ink` | `#17140F` | texto principal |
| `inkSoft` | `#6B6152` | micro-rótulo (5,3:1 sobre canvas) |
| `primary` | `#D92D20` | única ação da tela, vencedor |
| `onPrimary` | `#FFFFFF` | texto sobre vermelho (4,8:1) |
| `accent` | `#E8871E` | estado vivo, destaque secundário |
| `lcd` / `onLcd` | `#17140F` / `#F7F1E4` | visor (15:1) |
| `lcdSoft` | `#8C8474` | micro-rótulo no visor (4,6:1 sobre `lcd`) |
| `dangerSoft` | `#FBE5E2` | fundo de caractere errado |

Espaço: 4 / 8 / 12 / 16 / 24 / 32. Raio: chip 14, cartão 20, aparelho 28, pílula 999.
Tipografia: micro 10 semibold caixa alta, label 11, corpo 15, título 26 bold, visor 44 bold.
Feedback: pressionar encolhe para 0.97 (0.94 nos pads) em ≤160 ms; nada anima sem intenção.

## Por tela

**RoletaDeBar** — visor no topo com o resultado (`A CONTA É DE` + nome em 44), roleta como poço
preto com pás vermelhas e âmbares, ponteiro creme, oito nomes como teclas brancas (vencedor vira
vermelho), uma pílula vermelha `girar`. O contador de renders vive no rodapé do visor.

**RachaDeDigitacao** — placar preto de três colunas (WPM / acerto / ms), frase em teclas de papel
com o caractere atual em âmbar, campo de digitação branco, medidor de latência em barras (vermelho
acima de 16 ms), pílula vermelha `reiniciar`.

**MpcDeBolso** — 16 pads em quatro faixas (vermelho, âmbar, creme, preto) com inversão ao toque,
visor preto embaixo com último golpe, ms da chamada e estado do motor de áudio.

## Estados cobertos

| Tela | Vazio / inicial | Em uso | Resultado | Erro |
|---|---|---|---|---|
| Roleta | `?` no visor + dica | `GIRANDO` em âmbar e pás girando | nome + chip destacado + histórico | ângulo final sempre válido; sem erro possível |
| Racha | 0 WPM, 100%, frase limpa | caractere atual em âmbar, erros em vermelho | WPM final travado | `prepare`/`play` com try/catch não se aplica aqui |
| MPC | `—` + `motor parado` | pad pressionado escurece (âmbar na faixa preta) por 160 ms | último golpe + ms + pico | `prepare` falho deixa `preparando vozes…` |

## Alternativa rejeitada

"Vidro escuro com gradiente e acento neon" (a cara de app de 2023–24): descartada por não
distinguir os três aparelhos, brigar com o contexto de bar (escuro no escuro) e depender de blur,
que custa caro em view nativa.
