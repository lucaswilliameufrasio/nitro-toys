import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  LongPressGestureRecognizer,
  AnimationCurve,
  Image,
  TapGestureRecognizer,
  Text,
  TextInput,
  View,
  useKeyboardInset,
  useSafeAreaInsets,
  type ViewRef,
  type TextInputRef,
} from 'nitro-ui-renderer'
import launchLogo from './assets/launch-logo.png'
import { color, radius, space, type } from './theme'

const PHRASES = [
  'quem nao arrisca nao petisca',
  'casa de ferreiro espeto de pau',
  'o barato sai caro no fim do mes',
  'agua mole pedra dura tanto bate',
]

// Machine-driven replay, used to capture evidence on a Mac without keyboard injection.
const DEMO_ON_OPEN = false

const CELL_HEIGHT = 32

const FOLD: Record<string, string> = {
  á: 'a', à: 'a', â: 'a', ã: 'a', ä: 'a',
  é: 'e', è: 'e', ê: 'e', ë: 'e',
  í: 'i', ì: 'i', î: 'i', ï: 'i',
  ó: 'o', ò: 'o', ô: 'o', õ: 'o', ö: 'o',
  ú: 'u', ù: 'u', û: 'u', ü: 'u',
  ç: 'c',
}

/** Keeps the field lowercase ASCII: autocorrect accents and caps become the plain letters. */
function sanitize(text: string) {
  let output = ''
  for (const char of text.toLowerCase()) {
    const folded = FOLD[char] ?? char
    if (folded === ' ' || (folded >= 'a' && folded <= 'z')) {
      output += folded
    }
  }
  return output
}

function median(values: number[]) {
  if (values.length === 0) {
    return 0
  }
  const sorted = [...values].sort((left, right) => left - right)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 0 ? (sorted[middle - 1] + sorted[middle]) / 2 : sorted[middle]
}

export function App() {
  const safeArea = useSafeAreaInsets()
  const keyboardInset = useKeyboardInset()
  const input = useRef<TextInputRef>(null)
  const pendingStart = useRef<number | null>(null)
  const startedAt = useRef<number | null>(null)
  const finishedAt = useRef<number | null>(null)
  const demoTimers = useRef<ReturnType<typeof setTimeout>[]>([])
  const runCommits = useRef<number[]>([])

  const [phrase, setPhrase] = useState(PHRASES[0])
  const [typed, setTyped] = useState('')
  const [commits, setCommits] = useState<number[]>([])
  const [finished, setFinished] = useState(false)
  const [lastRun, setLastRun] = useState<{ wpm: number; accuracy: number; ms: number } | null>(null)

  useLayoutEffect(() => {
    if (pendingStart.current === null) {
      return
    }
    const elapsed = performance.now() - pendingStart.current
    pendingStart.current = null
    runCommits.current.push(elapsed)
    setCommits((previous) => [...previous.slice(-39), elapsed])
  })

  const correct = useMemo(() => {
    let total = 0
    for (let index = 0; index < typed.length; index += 1) {
      if (typed[index] === phrase[index]) {
        total += 1
      }
    }
    return total
  }, [typed, phrase])

  const elapsedMs =
    startedAt.current === null ? 0 : (finishedAt.current ?? performance.now()) - startedAt.current
  const minutes = Math.max(elapsedMs, 1) / 60000
  const wpm = startedAt.current === null ? 0 : correct / 5 / minutes
  const accuracy = typed.length === 0 ? 100 : Math.round((correct / typed.length) * 100)
  const commitMedian = median(commits)

  function nextPhrase() {
    const options = PHRASES.filter((option) => option !== phrase)
    return options[Math.floor(Math.random() * options.length)]
  }

  function applyText(text: string, target: string) {
    pendingStart.current = performance.now()
    if (startedAt.current === null && text.length > 0) {
      startedAt.current = performance.now()
    }
    setTyped(text)
    if (text.length >= target.length) {
      finishedAt.current = performance.now()
      const run = Math.max(finishedAt.current - (startedAt.current ?? finishedAt.current), 1)
      let hits = 0
      for (let index = 0; index < text.length; index += 1) {
        if (text[index] === target[index]) {
          hits += 1
        }
      }
      const commits = runCommits.current
      const commitAvg = commits.length === 0 ? 0 : commits.reduce((total, value) => total + value, 0) / commits.length
      setLastRun({
        wpm: Math.round(hits / 5 / (run / 60000)),
        accuracy: Math.round((hits / text.length) * 100),
        ms: commitAvg,
      })
      setFinished(true)
      return
    }
    setFinished(false)
  }

  function resetTo(next: string) {
    for (const timer of demoTimers.current) {
      clearTimeout(timer)
    }
    demoTimers.current = []
    setPhrase(next)
    setTyped('')
    setCommits([])
    setFinished(false)
    startedAt.current = null
    finishedAt.current = null
    pendingStart.current = null
    runCommits.current = []
    input.current?.setText('')
  }

  function handleReset() {
    resetTo(nextPhrase())
  }

  /** Replays the phrase through the same update path, for machines without keyboard injection. */
  function runDemo() {
    const next = nextPhrase()
    resetTo(next)
    for (let index = 1; index <= next.length; index += 1) {
      const timer = setTimeout(() => {
        const typedSoFar = next.slice(0, index)
        input.current?.setText(typedSoFar)
        applyText(typedSoFar, next)
      }, 150 + index * 85)
      demoTimers.current.push(timer)
    }
  }

  const [booting, setBooting] = useState(true)
  const overlay = useRef<ViewRef>(null)

  useEffect(() => {
    if (!booting) {
      return
    }
    const timer = setTimeout(() => {
      const view = overlay.current
      if (view === null) {
        setBooting(false)
        return
      }
      const animator = view.animate(0.28, AnimationCurve.EaseOut, () => {
        view.opacity = 0
      })
      animator.startAnimation()
      setTimeout(() => setBooting(false), 300)
    }, 140)
    return () => clearTimeout(timer)
  }, [booting])

  useEffect(() => {
    if (!DEMO_ON_OPEN) {
      return
    }
    const timer = setTimeout(runDemo, 900)
    return () => clearTimeout(timer)
  }, [])

  const demoGesture = useMemo(() => {
    const recognizer = new LongPressGestureRecognizer()
    recognizer.minimumPressDuration = 0.6
    recognizer.onLongPress = () => runDemo()
    return recognizer
  }, [phrase])

  const resetButton = useMemo(() => {
    const recognizer = new TapGestureRecognizer()
    recognizer.onTap = handleReset
    return recognizer
  }, [phrase])

  const spark = commits.slice(-28)
  const sparkMax = Math.max(16, ...spark)
  const slots: (number | null)[] = [
    ...Array<null>(28 - spark.length).fill(null),
    ...spark,
  ]

  return (
    <View layout={{ flex: 1 }} style={{ background: color.canvas }}>
      <View
        layout={{
          flex: 1,
          paddingTop: safeArea.top + space.m,
        paddingBottom: safeArea.bottom + keyboardInset + space.m,
        paddingHorizontal: space.xl,
      }}
      style={{ background: color.canvas }}
    >
      <View layout={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text fontSize={type.micro} fontWeight="semibold" color={color.inkSoft} numberOfLines={1} iosRenderer="core-text">
          CORRIDA
        </Text>
        <Text fontSize={type.micro} fontWeight="semibold" color={color.inkSoft} numberOfLines={1} iosRenderer="core-text">
          {finished ? 'CONCLUÍDA' : 'PT-BR'}
        </Text>
      </View>

      <Text fontSize={type.title} fontWeight="bold" color={color.ink} layout={{ marginTop: space.s }} numberOfLines={1} iosRenderer="core-text">
        racha de digitação
      </Text>

      <View
        layout={{ marginTop: space.l, padding: space.l, flexDirection: 'row' }}
        style={{ background: color.lcd, cornerRadius: radius.card }}
      >
        <View layout={{ flex: 1 }}>
          <Text fontSize={type.micro} fontWeight="semibold" color={color.lcdSoft} numberOfLines={1} iosRenderer="core-text">
            WPM
          </Text>
          <Text fontSize={36} fontWeight="bold" color={color.accent} layout={{ marginTop: space.xs }} numberOfLines={1} iosRenderer="core-text">
            {`${Math.round(wpm)}`}
          </Text>
        </View>
        <View layout={{ flex: 1 }}>
          <Text fontSize={type.micro} fontWeight="semibold" color={color.lcdSoft} numberOfLines={1} iosRenderer="core-text">
            ACERTO
          </Text>
          <Text fontSize={36} fontWeight="bold" color={color.onLcd} layout={{ marginTop: space.xs }} numberOfLines={1} iosRenderer="core-text">
            {`${accuracy}%`}
          </Text>
        </View>
        <View layout={{ flex: 1 }}>
          <Text fontSize={type.micro} fontWeight="semibold" color={color.lcdSoft} numberOfLines={1} iosRenderer="core-text">
            TECLA→COMMIT
          </Text>
          <Text fontSize={36} fontWeight="bold" color={color.onLcd} layout={{ marginTop: space.xs }} numberOfLines={1} iosRenderer="core-text">
            {commitMedian.toFixed(1)}
          </Text>
        </View>
      </View>

      <View
        layout={{ marginTop: space.m, padding: space.m, borderWidth: 1 }}
        style={{ background: color.surface, cornerRadius: radius.card, borderColor: color.line }}
        gestureRecognizers={[demoGesture]}
      >
        <View layout={{ flexDirection: 'row' }}>
          {phrase.split('').map((target, index) => {
            const typedChar = index < typed.length ? typed[index] : null
            const isRight = typedChar === target
            const isCursor = index === typed.length
            let ink: number = color.inkSoft
            let background: number = 0x00000000
            if (typedChar !== null) {
              ink = isRight ? color.ink : color.primary
              background = isRight ? 0x00000000 : color.dangerSoft
            }
            if (isCursor) {
              background = color.cream
              ink = color.ink
            }
            return (
              <View
                key={`${target}-${index}`}
                layout={{
                  flex: 1,
                  height: CELL_HEIGHT,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                style={{ background, cornerRadius: 6 }}
              >
                <Text
                  fontSize={13}
                  fontWeight={isRight || isCursor ? 'bold' : 'regular'}
                  color={ink}
                  numberOfLines={1}
                  iosRenderer="core-text"
                >
                  {target === ' ' ? '·' : target}
                </Text>
              </View>
            )
          })}
        </View>
      </View>

      <TextInput
        ref={input}
        placeholder="toque aqui e digite"
        layout={{ marginTop: space.m, padding: space.m, borderWidth: 1 }}
        style={{ background: color.surface, cornerRadius: radius.chip, borderColor: color.line }}
        onBeforeTextChange={(edit) => sanitize(edit.proposedText).slice(0, phrase.length)}
        onTextChanged={(change) => applyText(change.text, phrase)}
      />

      <View
        layout={{ flex: 1, maxHeight: 200, marginTop: space.m, padding: space.m, borderWidth: 1 }}
        style={{ background: color.surface, cornerRadius: radius.card, borderColor: color.line }}
      >
        <View layout={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: space.s }}>
          <Text fontSize={type.micro} fontWeight="semibold" color={color.inkSoft} numberOfLines={1} iosRenderer="core-text">
            LATÊNCIA ATÉ O COMMIT (MS)
          </Text>
          <Text fontSize={type.micro} fontWeight="semibold" color={color.inkSoft} numberOfLines={1} iosRenderer="core-text">
            {`MÁX ${spark.length === 0 ? '0' : Math.max(...spark).toFixed(1)}`}
          </Text>
        </View>
        {spark.length === 0 ? (
          <View layout={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <Text fontSize={type.label} color={color.inkSoft} numberOfLines={1} iosRenderer="core-text">
              as barras aparecem com a primeira tecla
            </Text>
          </View>
        ) : (
        <View layout={{ flex: 1, flexDirection: 'row', alignItems: 'flex-end', gap: 3 }}>
          {slots.map((value, index) => (
            <View
              key={`bar-${index}`}
              layout={{
                flex: 1,
                height: `${value === null ? 3 : Math.max(3, Math.min(100, (value / sparkMax) * 100))}%`,
              }}
              style={{
                background: value === null ? color.line : value > 16 ? color.primary : color.ink,
                cornerRadius: 2,
              }}
            />
          ))}
        </View>
        )}
      </View>

      <View
        layout={{ marginTop: space.m, padding: space.m, borderWidth: 1 }}
        style={{ background: color.surface, cornerRadius: radius.card, borderColor: color.line }}
      >
        <Text fontSize={type.micro} fontWeight="semibold" color={color.inkSoft} numberOfLines={1} iosRenderer="core-text">
          ÚLTIMA CORRIDA
        </Text>
        {lastRun === null ? (
          <Text fontSize={type.label} color={color.inkSoft} layout={{ marginTop: space.xs }} numberOfLines={1} iosRenderer="core-text">
            aparece aqui depois da primeira
          </Text>
        ) : (
          <View layout={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: space.xs }}>
            <View layout={{ flexDirection: 'row', alignItems: 'baseline' }}>
              <Text fontSize={22} fontWeight="bold" color={color.ink} numberOfLines={1} iosRenderer="core-text">
                {`${lastRun.wpm}`}
              </Text>
              <Text fontSize={type.micro} color={color.inkSoft} layout={{ marginLeft: 4 }} numberOfLines={1} iosRenderer="core-text">
                WPM
              </Text>
            </View>
            <View layout={{ flexDirection: 'row', alignItems: 'baseline' }}>
              <Text fontSize={22} fontWeight="bold" color={color.ink} numberOfLines={1} iosRenderer="core-text">
                {`${lastRun.accuracy}%`}
              </Text>
              <Text fontSize={type.micro} color={color.inkSoft} layout={{ marginLeft: 4 }} numberOfLines={1} iosRenderer="core-text">
                ACERTO
              </Text>
            </View>
            <View layout={{ flexDirection: 'row', alignItems: 'baseline' }}>
              <Text fontSize={22} fontWeight="bold" color={color.ink} numberOfLines={1} iosRenderer="core-text">
                {lastRun.ms.toFixed(1)}
              </Text>
              <Text fontSize={type.micro} color={color.inkSoft} layout={{ marginLeft: 4 }} numberOfLines={1} iosRenderer="core-text">
                MS
              </Text>
            </View>
          </View>
        )}
      </View>

      <Text fontSize={type.label} color={color.inkSoft} layout={{ marginTop: space.s }} numberOfLines={1} iosRenderer="core-text">
        segure a frase por 1s para ver a demo
      </Text>

      <View layout={{ flex: 1 }} />

      <View
        layout={{ paddingVertical: 16, alignItems: 'center' }}
        style={{ background: color.primary, cornerRadius: radius.pill }}
        gestureRecognizers={[resetButton]}
      >
        <Text fontSize={16} fontWeight="bold" color={color.onPrimary} numberOfLines={1} iosRenderer="core-text">
          reiniciar
        </Text>
      </View>
      </View>

      {booting ? (
        <View
          ref={overlay}
          layout={{
            position: 'absolute',
            left: 0,
            top: 0,
            right: 0,
            bottom: 0,
            alignItems: 'center',
            justifyContent: 'center',
          }}
          style={{ background: color.canvas }}
        >
          <Image image={launchLogo} layout={{ width: 160, height: 160 }} />
        </View>
      ) : null}
    </View>
  )
}
