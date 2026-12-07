# Racha de Digitação

Corrida de digitação em PT-BR que mede **quanto tempo sua tecla leva para virar tela** — WPM,
acerto e a latência real de cada commit.

<img src="./docs/apresentacao.png" width="320" alt="Racha de Digitação no simulador do iPhone: placar preto com WPM, acerto e latência, a frase em teclas de papel e o gráfico de latência vazio" />

A mesma tela no meio de uma corrida, com o gráfico se enchendo tecla a tecla:

<img src="./docs/digitando.png" width="320" alt="Corrida em andamento: 151 WPM, 100% de acerto, 4,3 ms, frase parcialmente digitada com o cursor em âmbar e o gráfico de barras já preenchido à direita" />

A frase em uso, com o resultado da última corrida:

<img src="./docs/em-uso.png" width="320" alt="Mesma tela após uma corrida: 146 WPM, 100% de acerto, gráfico de barras preenchido e o cartão ÚLTIMA CORRIDA com 146 WPM, 100% e 7,8 ms" />

## O que é e para que serve

Um teste de digitação de 25–30 caracteres com três números no visor e um gráfico. Serve para dois
usos ao mesmo tempo:

1. **Jogo**: digitar a frase o mais rápido e certo possível, com `WPM` e `acerto` ao vivo.
2. **Instrumento de medição**: cada tecla registra o tempo entre o evento nativo e o commit do
   React (`useLayoutEffect`), e o gráfico mostra a distribuição. É o número que a landing do
   NitroUI não publica — "quanto custa uma tecla" — medido no seu aparelho.

Frase sem acento de propósito: o campo normaliza a edição para ASCII minúsculo em
`onBeforeTextChange`, então o autocorrect que ia escrever "não" vira "nao" em vez de sabotar a
corrida.

## Como usar

- Toque no campo e digite a frase. O caractere atual fica em âmbar; erro fica vermelho.
- Terminou a frase → o placar travado mostra o resultado, e o cartão `ÚLTIMA CORRIDA` guarda WPM,
  acerto e a média de commit dos últimos keystrokes.
- **Segure a frase por ~1 s** para ver uma demonstração automática (útil em máquina sem teclado).
- `reiniciar` sorteia outra frase e zera o placar; a última corrida continua visível.

## Splash

<img src="./docs/splash.png" width="320" alt="Launch screen: cata-vento da família sobre o creme, centralizado" />

O mesmo padrão dos outros dois apps: launch screen estática com o logo em 160 pt e overlay no
primeiro frame com o mesmo PNG, que dissolve em 280 ms. Ver a skill `splash-screen`.

## O que ele demonstra no NitroUI

- **`TextInput` controlado sem piscar**: o `onTextChanged` entrega o texto a cada tecla, incluindo
  composição provisional, e o React remonta 30 nós de `Text` para colorir a frase.
- **`onBeforeTextChange` síncrono**: o retorno da função é o texto aceito, então a normalização roda
  antes do caractere chegar à tela.
- **Latência honesta**: `performance.now()` no evento → `useLayoutEffect` depois do commit. Mediana
  observada no simulador: **8,4–9,0 ms**, máximo 11–13 ms, com 30 células por tecla. Abaixo de um
  frame (16,7 ms), que é o argumento inteiro do framework.
- Estado vazio e de erro são estados de tela de verdade, não placeholders.

## Como rodar

```sh
bun run start          # dev server (porta 8081)
bun run nitro-ui ios --device <UDID>
```

Requer Bun, Xcode 27 e um simulador iOS 27. Build de simulador: sem assinatura, sem conta de
desenvolvedor.

## Limites conhecidos

- **Digitação real não foi exercitada em automação**: o Mac usado não tem injeção de teclado. Os
  números de WPM e latência da captura vêm do replay interno, que passa pelo mesmo caminho de
  atualização; o teclado de verdade é para ser testado no aparelho.
- O `TextInput` do NitroUI 0.4 não expõe cor de texto nem tamanho de fonte; por isso o campo é
  branco com texto do sistema, e a frase é desenhada fora dele.

## Design

Tokens e regras em [`../design-system/pocket-machines/MASTER.md`](../design-system/pocket-machines/MASTER.md).
Cores, espaçamento e tipografia vêm de `src/theme.ts`.
