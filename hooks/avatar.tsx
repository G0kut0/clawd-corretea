import type { ClientModule, ClientSurface } from 'claude-code'

type Props = { isWorking: boolean; surface: string }

type State = {
  x: number
  dir: 1 | -1
  step: number
  pause: number
  hop: number
  say: string
  sayFor: number
}

const WIDTH = 9
// Tamaño de cada píxel en escritorio, en celdas: 0.5 es el tamaño del texto del terminal.
const PIXEL = 0.35

// Ancho y alto del muñeco en celdas: en escritorio se escala, en el terminal es texto.
const sizeOf = (surface: string) =>
  surface === 'desktop' ? { w: WIDTH * 2 * PIXEL, h: 3 * 2 * PIXEL } : { w: WIDTH, h: 3 }
const ORANGE = '#D97757'
const TICK_MS = 100

const HEAD = ' ▐▛███▜▌ '
const BODY = '▝▜█████▛▘'
const LEGS = ['  ▘▘ ▝▝  ', '  ▝▘ ▘▝  ', '  ▘▝ ▝▘  ']
const PHRASES = ['¡Hola!', '¡Ánimo!', '¿Un descanso?', 'git push y a dormir', '¿Un café?']

let latest: Props = { isWorking: false, surface: 'terminal' }

// Cada carácter de bloque son 2x2 «píxeles»: arriba-izq, arriba-der, abajo-izq, abajo-der.
const QUADRANTS: Record<string, number> = {
  ' ': 0, '▘': 1, '▝': 2, '▀': 3, '▖': 4, '▌': 5, '▞': 6, '▛': 7,
  '▗': 8, '▚': 9, '▐': 10, '▜': 11, '▄': 12, '▙': 13, '▟': 14, '█': 15,
}

// Una racha de píxeles seguidos de una misma fila: [columna, fila, largo], en medias celdas.
type Run = [number, number, number]

const toRuns = (rows: readonly string[]): Run[] => {
  const runs: Run[] = []
  rows.forEach((row, r) => {
    for (const half of [0, 1]) {
      const bits = [...row].flatMap(ch => {
        const q = QUADRANTS[ch] ?? 0
        return half === 0 ? [q & 1, q & 2] : [q & 4, q & 8]
      })
      let start = -1
      bits.concat([0]).forEach((on, i) => {
        if (on && start < 0) start = i
        if (!on && start >= 0) {
          runs.push([start, r * 2 + half, i - start])
          start = -1
        }
      })
    }
  })
  return runs
}

const pick = (list: readonly string[]): string => list[Math.floor(Math.random() * list.length)] ?? ''

// ¿Choca el cuerpo, en la columna x, con algo de la interfaz que corta el dibujo?
const isBlocked = (surface: ClientSurface<State>, x: number, top: number) =>
  surface.beneath.some(
    b =>
      b.kind === 'interface' &&
      x < b.x + b.columns &&
      x + sizeOf(latest.surface).w > b.x &&
      top < b.y + b.rows &&
      top + sizeOf(latest.surface).h > b.y,
  )

const Avatar: ClientModule<Props, State> = (props, surface) => {
  latest = props
  const { Box, Text } = surface.elements
  const size = sizeOf(props.surface)
  const maxX = Math.max(0, surface.columns - size.w)

  if (surface.state === undefined) {
    const start: State = { x: maxX, dir: -1, step: 0, pause: 0, hop: 0, say: '', sayFor: 0 }
    surface.setState(start)

    surface.onPointer(event => {
      const s = surface.state
      if (event.type !== 'down' || s === undefined) return
      surface.setState({ ...s, hop: 6, pause: 0, say: pick(PHRASES), sayFor: 25 })
    })

    surface.every(TICK_MS, () => {
      const s = surface.state
      if (s === undefined || surface.isMotionReduced || !surface.isWindowFocused) return

      const columns = Math.max(0, surface.columns - sizeOf(latest.surface).w)
      const top = surface.rows - sizeOf(latest.surface).h
      const speed = latest.isWorking ? 0.7 : 0.35
      let { x, dir, pause } = s
      const sayFor = Math.max(0, s.sayFor - 1)
      const hop = Math.max(0, s.hop - 1)

      if (pause > 0) {
        pause -= 1
      } else {
        let nextX = x + dir * speed
        if (nextX < 0 || nextX > columns || isBlocked(surface, nextX, top)) {
          dir = dir === 1 ? -1 : 1
          nextX = Math.min(columns, Math.max(0, x))
        }
        x = nextX
        if (!latest.isWorking && Math.random() < 0.01) pause = 15 + Math.floor(Math.random() * 30)
      }

      surface.setState({
        x,
        dir,
        pause,
        hop,
        step: pause > 0 ? s.step : s.step + 1,
        say: sayFor > 0 ? s.say : pause > 20 ? '♪' : '',
        sayFor,
      })
    })
  }

  const s = surface.state ?? { x: maxX, dir: -1, step: 0, pause: 0, hop: 0, say: '', sayFor: 0 }
  const x = Math.min(maxX, Math.max(0, s.x))
  const isUp = s.hop > 3
  const legs = (s.pause > 0 ? LEGS[0] : LEGS[(Math.floor(s.step / 2) % 2) + 1]) ?? ''
  const bubble = s.say === '' ? '' : s.say.slice(0, Math.max(0, surface.columns - 1))
  const bubbleLeft = Math.min(Math.max(0, x + size.w / 2 - bubble.length / 2), Math.max(0, surface.columns - bubble.length))

  return (
    <Box width={surface.columns} height={surface.rows}>
      {bubble === '' ? null : (
        <Box position="absolute" left={bubbleLeft} top={Math.max(0, surface.rows - size.h - (isUp ? 2 : 1))}>
          <Text mono dimColor>{bubble}</Text>
        </Box>
      )}
      {props.surface === 'desktop' ? (
        // En escritorio cada línea de texto es más alta que el bloque y queda
        // una raya entre filas: se pinta con cajas de color, como píxeles.
        <Box position="absolute" left={x} bottom={isUp ? 1 : 0} width={size.w} height={size.h}>
          {toRuns([HEAD, BODY, legs]).map(([px, py, len]) => (
            <Box
              position="absolute"
              left={px * PIXEL}
              top={py * PIXEL}
              width={len * PIXEL}
              height={PIXEL * 1.12}
              backgroundColor={ORANGE}
            />
          ))}
        </Box>
      ) : (
        <Box position="absolute" left={x} bottom={isUp ? 1 : 0} flexDirection="column">
          <Text mono color={ORANGE}>{HEAD}</Text>
          <Text mono color={ORANGE}>{BODY}</Text>
          <Text mono color={ORANGE}>{legs}</Text>
        </Box>
      )}
    </Box>
  )
}

export default Avatar
