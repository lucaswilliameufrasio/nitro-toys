import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimationFrameScheduler } from 'nitro-ui-core'
import {
  AnimationCurve,
  GestureRecognizerState,
  Image,
  PanGestureRecognizer,
  TapGestureRecognizer,
  Text,
  View,
  type ViewRef,
  useSafeAreaInsets,
} from 'nitro-ui-renderer'
import launchLogo from './assets/launch-logo.png'
import { color, radius, space, type } from './theme'
import { CAN_RELOAD_IN_PLACE, applyNow, checkForUpdate, downloadUpdate, type UpdateInfo } from './ota'

const NAMES = ['Lucas', 'Ana', 'Bia', 'Caio', 'Duda', 'Léo', 'Nanda', 'Rafa']
const SEGMENT = 360 / NAMES.length

const WELL = 322
const BLADE_WIDTH = 70
const BLADE_LENGTH = 146
const BLADE_COLORS = [color.primary, color.accent, color.primary, color.accent, color.primary, color.accent, color.primary, color.accent]

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

/** Card sitting under the pointer at the top of the wheel. */
function winnerIndex(angle: number) {
  const turns = Math.round(-angle / SEGMENT)
  return ((turns % NAMES.length) + NAMES.length) % NAMES.length
}

export function App() {
  const safeArea = useSafeAreaInsets()
  const wheel = useRef<ViewRef>(null)
  const angle = useRef(0)
  const dragStart = useRef(0)
  const running = useRef(false)
  const renders = useRef(0)
  renders.current += 1

  const [winner, setWinner] = useState<number | null>(null)
  const [spins, setSpins] = useState(0)
  const [history, setHistory] = useState<number[]>([])
  const [spinning, setSpinning] = useState(false)
  const [update, setUpdate] = useState<UpdateInfo | null>(null)
  const [updatePending, setUpdatePending] = useState(false)
  const [booting, setBooting] = useState(true)
  const overlay = useRef<ViewRef>(null)

  function spin(velocityX: number) {
    if (running.current || wheel.current === null) {
      return
    }
    const view = wheel.current
    running.current = true
    setSpinning(true)

    const momentum = clamp(velocityX * 0.5, -2600, 2600)
    const from = angle.current
    // A slow flick still travels at least two segments, and the wheel rests
    // with a segment centred under the pointer.
    const travelled = Math.abs(momentum) < SEGMENT ? Math.sign(momentum || 1) * SEGMENT * 2 : momentum
    const target = Math.round((from + travelled) / SEGMENT) * SEGMENT
    const duration = clamp(Math.abs(target - from) * 0.55, 700, 2200)
    const started = performance.now()
    const scheduler = new AnimationFrameScheduler()

    const step = () => {
      const progress = clamp((performance.now() - started) / duration, 0, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      view.setRotation(from + (target - from) * eased)
      if (progress < 1) {
        scheduler.requestAnimationFrame(step)
        return
      }
      const landed = winnerIndex(target)
      angle.current = target
      running.current = false
      setSpinning(false)
      setWinner(landed)
      setSpins((previous) => previous + 1)
      setHistory((previous) => [landed, ...previous].slice(0, 3))
    }

    scheduler.requestAnimationFrame(step)
  }

  const pan = useMemo(() => {
    const recognizer = new PanGestureRecognizer()
    recognizer.onPan = (event, view) => {
      if (event.state === GestureRecognizerState.Began) {
        dragStart.current = angle.current
        return
      }
      if (event.state === GestureRecognizerState.Changed) {
        angle.current = dragStart.current + event.translation(view).x * 0.55
        // Native rotation straight from the gesture: no React commit per frame.
        view.setRotation(angle.current)
        return
      }
      if (event.state === GestureRecognizerState.Ended || event.state === GestureRecognizerState.Cancelled) {
        spin(event.velocity(view).x)
      }
    }
    return recognizer
  }, [])

  const spinButton = useMemo(() => {
    const recognizer = new TapGestureRecognizer()
    recognizer.onTap = () => spin(2600 + Math.random() * 2200)
    return recognizer
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => spin(2600 + Math.random() * 2200), 1200)
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    let alive = true
    void (async () => {
      try {
        const info = await checkForUpdate()
        if (!alive || info === null) {
          return
        }
        await downloadUpdate(info)
        if (alive) {
          setUpdate(info)
        }
      } catch (error) {
        console.log('[ota]', String(error))
      }
    })()
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    if (!booting) {
      return
    }
    // The launch screen shows this same mark at the same size; fades it out so
    // the handoff reads as a transition instead of a jump cut.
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

  const dismissUpdate = useMemo(() => {
    const recognizer = new TapGestureRecognizer()
    recognizer.onTap = () => setUpdatePending(true)
    return recognizer
  }, [])

  const reopenUpdate = useMemo(() => {
    const recognizer = new TapGestureRecognizer()
    recognizer.onTap = () => {
      if (CAN_RELOAD_IN_PLACE) {
        applyNow()
        return
      }
      setUpdatePending(true)
    }
    return recognizer
  }, [])

  const chosen = winner === null ? null : NAMES[winner]

  return (
    <View layout={{ flex: 1 }} style={{ background: color.canvas }}>
      <View
        layout={{
          flex: 1,
          paddingTop: safeArea.top + space.m,
          paddingBottom: safeArea.bottom + space.m,
          paddingHorizontal: space.xl,
        }}
      >
      {update !== null && !updatePending ? (
        <View
          layout={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: space.m,
            padding: space.m,
            marginBottom: space.m,
          }}
          style={{ background: color.lcd, cornerRadius: radius.card }}
        >
          <View layout={{ flex: 1 }}>
            <Text fontSize={type.micro} fontWeight="bold" color={color.accent} numberOfLines={1} iosRenderer="core-text">
              {`ATUALIZAÇÃO ${update.version}`}
            </Text>
            <Text fontSize={type.label} color={color.onLcd} numberOfLines={1} iosRenderer="core-text">
              {CAN_RELOAD_IN_PLACE ? 'baixada e verificada' : 'aplica ao reabrir o app'}
            </Text>
          </View>
          {CAN_RELOAD_IN_PLACE ? (
            <View
              layout={{ paddingHorizontal: space.m, paddingVertical: 8 }}
              style={{ background: 0x2a241cff, cornerRadius: radius.pill }}
              gestureRecognizers={[dismissUpdate]}
            >
              <Text fontSize={type.label} fontWeight="semibold" color={color.onLcd} numberOfLines={1} iosRenderer="core-text">
                depois
              </Text>
            </View>
          ) : null}
          <View
            layout={{ paddingHorizontal: space.m, paddingVertical: 8 }}
            style={{ background: color.accent, cornerRadius: radius.pill }}
            gestureRecognizers={[reopenUpdate]}
          >
            <Text fontSize={type.label} fontWeight="bold" color={color.onAccent} numberOfLines={1} iosRenderer="core-text">
              {CAN_RELOAD_IN_PLACE ? 'reabrir' : 'entendi'}
            </Text>
          </View>
        </View>
      ) : null}

      <View layout={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text fontSize={type.micro} fontWeight="semibold" color={color.inkSoft} numberOfLines={1} iosRenderer="core-text">
          RODÍZIO
        </Text>
        <Text fontSize={type.micro} fontWeight="semibold" color={color.inkSoft} numberOfLines={1} iosRenderer="core-text">
          {`${NAMES.length} PESSOAS`}
        </Text>
      </View>

      <Text fontSize={type.title} fontWeight="bold" color={color.ink} layout={{ marginTop: space.s }} numberOfLines={1} iosRenderer="core-text">
        quem paga?
      </Text>
      <Text fontSize={type.body} color={color.inkSoft} layout={{ marginTop: space.xs }} numberOfLines={1} iosRenderer="core-text">
        arraste a roleta ou toque em girar
      </Text>

      <View
        layout={{ marginTop: space.l, padding: space.l, borderWidth: 1 }}
        style={{ background: color.lcd, cornerRadius: radius.card, borderColor: color.lcd }}
      >
        <View layout={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text fontSize={type.micro} fontWeight="semibold" color={color.lcdSoft} numberOfLines={1} iosRenderer="core-text">
            A CONTA É DE
          </Text>
          {spinning ? (
            <Text fontSize={type.micro} fontWeight="bold" color={color.accent} numberOfLines={1} iosRenderer="core-text">
              GIRANDO
            </Text>
          ) : (
            <Text fontSize={type.micro} fontWeight="semibold" color={color.lcdSoft} numberOfLines={1} iosRenderer="core-text">
              {`${spins} ${spins === 1 ? 'GIRO' : 'GIROS'} · ${renders.current} RENDERS`}
            </Text>
          )}
        </View>
        <Text
          fontSize={type.display}
          fontWeight="bold"
          color={chosen === null ? color.lcdSoft : color.onLcd}
          layout={{ marginTop: space.xs }}
          numberOfLines={1}
          iosRenderer="core-text"
        >
          {chosen === null ? '?' : chosen}
        </Text>
      </View>

      <View layout={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <View
          layout={{ width: WELL, height: WELL, justifyContent: 'center', alignItems: 'center' }}
          style={{ background: color.lcd, cornerRadius: WELL / 2 }}
        >
          <View ref={wheel} layout={{ width: WELL, height: WELL }} gestureRecognizers={[pan]}>
            {BLADE_COLORS.map((blade, index) => (
              <View
                key={`blade-${index}`}
                layout={{ position: 'absolute', left: 0, top: 0, width: WELL, height: WELL, alignItems: 'center' }}
                style={{ rotate: index * SEGMENT }}
              >
                <View
                  layout={{ marginTop: WELL / 2 - BLADE_LENGTH, width: BLADE_WIDTH, height: BLADE_LENGTH }}
                  style={{ background: blade, cornerRadius: BLADE_WIDTH / 2 }}
                />
              </View>
            ))}
          </View>
          <View
            layout={{
              position: 'absolute',
              left: WELL / 2 - 42,
              top: WELL / 2 - 42,
              width: 84,
              height: 84,
              alignItems: 'center',
              justifyContent: 'center',
            }}
            style={{ background: color.onLcd, cornerRadius: 42 }}
          >
            <Text fontSize={type.micro} fontWeight="bold" color={color.ink} numberOfLines={1} iosRenderer="core-text">
              GIRAR
            </Text>
          </View>
          <View layout={{ position: 'absolute', top: -16, left: 0, width: WELL, alignItems: 'center' }}>
            <Text fontSize={26} color={color.primary} numberOfLines={1} iosRenderer="core-text">
              ▼
            </Text>
          </View>
        </View>
      </View>

      <View layout={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s, justifyContent: 'center', marginBottom: space.m }}>
        {NAMES.map((name, index) => (
          <View
            key={name}
            layout={{
              width: 86,
              height: 38,
              alignItems: 'center',
              justifyContent: 'center',
              borderWidth: 1,
            }}
            style={{
              background: winner === index ? color.primary : color.surface,
              cornerRadius: radius.chip,
              borderColor: winner === index ? color.primary : color.line,
            }}
          >
            <Text
              fontSize={type.body}
              fontWeight={winner === index ? 'bold' : 'medium'}
              color={winner === index ? color.onPrimary : color.ink}
              numberOfLines={1}
              iosRenderer="core-text"
            >
              {name}
            </Text>
          </View>
        ))}
      </View>

      <View
        layout={{ marginBottom: space.m, padding: space.m, borderWidth: 1 }}
        style={{ background: color.surface, cornerRadius: radius.card, borderColor: color.line }}
      >
        <Text fontSize={type.micro} fontWeight="semibold" color={color.inkSoft} numberOfLines={1} iosRenderer="core-text">
          ÚLTIMOS A PAGAR
        </Text>
        {history.length === 0 ? (
          <Text fontSize={type.label} color={color.inkSoft} layout={{ marginTop: space.xs }} numberOfLines={1} iosRenderer="core-text">
            o primeiro giro abre o histórico
          </Text>
        ) : (
          <View layout={{ flexDirection: 'row', gap: space.s, marginTop: space.xs }}>
            {history.map((index, position) => (
              <View
                key={`${index}-${position}`}
                layout={{ alignItems: 'center', paddingVertical: 6, paddingHorizontal: 14 }}
                style={{ background: position === 0 ? color.cream : color.canvas, cornerRadius: radius.chip }}
              >
                <Text fontSize={type.label} fontWeight="semibold" color={color.ink} numberOfLines={1} iosRenderer="core-text">
                  {NAMES[index]}
                </Text>
              </View>
            ))}
          </View>
        )}
      </View>

      <View
        layout={{ paddingVertical: 16, alignItems: 'center' }}
        style={{ background: color.primary, cornerRadius: radius.pill }}
        gestureRecognizers={[spinButton]}
      >
        <Text fontSize={16} fontWeight="bold" color={color.onPrimary} numberOfLines={1} iosRenderer="core-text">
          girar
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
