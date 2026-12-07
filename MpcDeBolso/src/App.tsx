import { useEffect, useMemo, useRef, useState } from 'react'
import { Pads } from 'app-pads'
import { AnimationCurve, Image, TapGestureRecognizer, Text, View, useSafeAreaInsets, type ViewRef } from 'nitro-ui-renderer'
import launchLogo from './assets/launch-logo.png'
import { color, radius, space, type } from './theme'

const PADS = ['kick', 'snare', 'hat', 'open', 'clap', 'tom1', 'tom2', 'rim', 'bell', 'bass', 'blip', 'zap', 'shaker', 'conga', 'crash', 'stab']

const ROW_FILL = [color.primary, color.accent, color.cream, color.ink]
const ROW_INK = [color.onPrimary, color.onAccent, color.ink, color.onLcd]
// Pressed pads go dark (never to a light tone: cream on cream disappears into the canvas).
const ROW_PRESSED_FILL = [color.ink, color.ink, color.ink, color.accent]
const ROW_PRESSED_INK = [color.onLcd, color.onLcd, color.onLcd, color.onAccent]

export function App() {
  const safeArea = useSafeAreaInsets()
  const pads = useMemo(() => new Pads(), [])
  const clear = useRef<ReturnType<typeof setTimeout> | null>(null)

  const [hit, setHit] = useState<number | null>(null)
  const [lastPad, setLastPad] = useState<number | null>(null)
  const [lastMs, setLastMs] = useState(0)
  const [maxMs, setMaxMs] = useState(0)
  const [ready, setReady] = useState(false)
  const [status, setStatus] = useState('motor parado')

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
    try {
      pads.prepare()
      setReady(true)
      setStatus(pads.status())
    } catch (error) {
      console.error(error)
    }
  }, [pads])

  function trigger(index: number) {
    let spent = 0
    try {
      spent = pads.play(index)
      pads.haptic()
    } catch (error) {
      console.error(error)
      return
    }
    setHit(index)
    setLastPad(index)
    setStatus(pads.status())
    setLastMs(spent)
    setMaxMs((previous) => Math.max(previous, spent))
    if (clear.current !== null) {
      clearTimeout(clear.current)
    }
    clear.current = setTimeout(() => setHit(null), 160)
  }

  useEffect(() => {
    if (!ready) {
      return
    }
    const fill = [
      setTimeout(() => trigger(0), 600),
      setTimeout(() => trigger(4), 780),
      setTimeout(() => trigger(2), 960),
      setTimeout(() => trigger(14), 1140),
    ]
    return () => {
      for (const timer of fill) {
        clearTimeout(timer)
      }
    }
  }, [ready])

  const gestures = useMemo(
    () =>
      PADS.map((_, index) => {
        const recognizer = new TapGestureRecognizer()
        recognizer.onTap = () => trigger(index)
        return recognizer
      }),
    [],
  )

  return (
    <View layout={{ flex: 1 }} style={{ background: color.canvas }}>
      <View
        layout={{
          flex: 1,
          paddingTop: safeArea.top + space.m,
        paddingBottom: safeArea.bottom + space.m,
        paddingHorizontal: space.xl,
      }}
      style={{ background: color.canvas }}
    >
      <View layout={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text fontSize={type.micro} fontWeight="semibold" color={color.inkSoft} numberOfLines={1} iosRenderer="core-text">
          MPC DE BOLSO
        </Text>
        <Text fontSize={type.micro} fontWeight="semibold" color={color.inkSoft} numberOfLines={1} iosRenderer="core-text">
          {`${PADS.length} VOZES`}
        </Text>
      </View>

      <Text fontSize={type.title} fontWeight="bold" color={color.ink} layout={{ marginTop: space.s }} numberOfLines={1} iosRenderer="core-text">
        {ready ? 'bata nos pads' : 'preparando vozes…'}
      </Text>

      <View layout={{ flex: 1, gap: space.s, paddingVertical: space.l }}>
        {[0, 1, 2, 3].map((row) => (
          <View key={`row-${row}`} layout={{ flex: 1, flexDirection: 'row', gap: space.s }}>
            {PADS.slice(row * 4, row * 4 + 4).map((label, column) => {
              const index = row * 4 + column
              const pressed = hit === index
              const fill = pressed ? ROW_PRESSED_FILL[row] : ROW_FILL[row]
              const ink = pressed ? ROW_PRESSED_INK[row] : ROW_INK[row]
              return (
                <View
                  key={label}
                  layout={{
                    flex: 1,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: row === 2 ? 1 : 0,
                  }}
                  style={{
                    background: fill,
                    cornerRadius: radius.card,
                    borderColor: color.line,
                    scale: pressed ? 0.94 : 1,
                  }}
                  gestureRecognizers={[gestures[index]]}
                >
                  <Text fontSize={14} fontWeight="bold" color={ink} numberOfLines={1} iosRenderer="core-text">
                    {label.toUpperCase()}
                  </Text>
                  <Text fontSize={type.micro} color={ink} layout={{ marginTop: 2 }} numberOfLines={1} iosRenderer="core-text">
                    {`${index + 1}`}
                  </Text>
                </View>
              )
            })}
          </View>
        ))}
      </View>

      <View
        layout={{ padding: space.l, flexDirection: 'row', justifyContent: 'space-between' }}
        style={{ background: color.lcd, cornerRadius: radius.card }}
      >
        <View>
          <Text fontSize={type.micro} fontWeight="semibold" color={color.lcdSoft} numberOfLines={1} iosRenderer="core-text">
            ÚLTIMO GOLPE
          </Text>
          <Text fontSize={30} fontWeight="bold" color={color.onLcd} layout={{ marginTop: space.xs }} numberOfLines={1} iosRenderer="core-text">
            {lastPad === null ? '—' : PADS[lastPad]}
          </Text>
        </View>
        <View layout={{ alignItems: 'flex-end' }}>
          <Text fontSize={type.micro} fontWeight="semibold" color={color.lcdSoft} numberOfLines={1} iosRenderer="core-text">
            CHAMADA NATIVA (MS)
          </Text>
          <Text fontSize={30} fontWeight="bold" color={color.accent} layout={{ marginTop: space.xs }} numberOfLines={1} iosRenderer="core-text">
            {`${lastMs.toFixed(2)}`}
          </Text>
        </View>
      </View>

      <Text fontSize={type.micro} color={color.inkSoft} layout={{ marginTop: space.s }} numberOfLines={1} iosRenderer="core-text">
        {`pico ${maxMs.toFixed(2)} ms · ${status}`}
      </Text>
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
