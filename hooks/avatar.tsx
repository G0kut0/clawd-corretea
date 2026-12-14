import type { ClientModule, ClientSurface } from 'claude-code'

type Props = { isWorking: boolean }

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
const ORANGE = '#D97757'
const TICK_MS = 100

const HEAD = ' ▐▛███▜▌ '
const BODY = '▝▜█████▛▘'
const LEGS = ['  ▘▘ ▝▝  ', '  ▝▘ ▘▝  ', '  ▘▝ ▝▘  ']
const PHRASES = ['¡Hola!', '¡Ánimo!', '¿Un descanso?', 'git push y a dormir', '¿Un café?']

let latest: Props = { isWorking: false }

const pick = (list: readonly string[]): string => list[Math.floor(Math.random() * list.length)] ?? ''

// ¿Choca el cuerpo, en la columna x, con algo de la interfaz que corta el dibujo?
const isBlocked = (surface: ClientSurface<State>, x: number, top: number) =>
  surface.beneath.some(
    b =>
      b.kind === 'interface' &&
      x < b.x + b.columns &&
      x + WIDTH > b.x &&
      top < b.y + b.rows &&
      top + 3 > b.y,
  )

const Avatar: ClientModule<Props, State> = (props, surface) => {
  latest = props
  const { Box, Text } = surface.elements
  const maxX = Math.max(0, surface.columns - WIDTH)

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

      const columns = Math.max(0, surface.columns - WIDTH)
      const top = surface.rows - 3
      const speed = latest.isWorking ? 0.7 : 0.35
      let { x, dir, pause } = s
      const sayFor = Math.max(0, s.sayFor - 1)
      const hop = Math.max(0, s.hop - 1)

      if (pause > 0) {
        pause -= 1
      } else {
        let nextX = x + dir * speed
        if (nextX < 0 || nextX > columns || isBlocked(surface, Math.round(nextX), top)) {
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
  const bubbleLeft = Math.min(Math.max(0, x + WIDTH / 2 - bubble.length / 2), Math.max(0, surface.columns - bubble.length))

  return (
    <Box width={surface.columns} height={surface.rows}>
      {bubble === '' ? null : (
        <Box position="absolute" left={bubbleLeft} top={isUp ? 0 : 1}>
          <Text mono dimColor>{bubble}</Text>
        </Box>
      )}
      <Box position="absolute" left={x} bottom={isUp ? 1 : 0} flexDirection="column">
        <Text mono color={ORANGE}>{HEAD}</Text>
        <Text mono color={ORANGE}>{BODY}</Text>
        <Text mono color={ORANGE}>{legs}</Text>
      </Box>
    </Box>
  )
}

export default Avatar
