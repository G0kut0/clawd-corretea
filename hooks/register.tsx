import type { Register } from 'claude-code'

// Alto de la franja por la que corretea: 1 fila de bocadillo, 1 de salto, 3 de cuerpo.
const ROWS = 5

export const register: Register = on => {
  on('ui.render', { component: 'BesidePrompt' }, ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'terminal') {
      return next(e)
    }

    const rows = Math.min(ROWS, e.props.floatRows + 1)
    const columns = e.props.floatColumns

    if (rows < 4 || columns < 12) {
      return next(e)
    }

    const { Box, Client } = $.ui.resolve(e)

    // Una celda de ancho 0 que no quita sitio; de ella flota una franja
    // anclada justo encima del cuadro de mensaje, a lo ancho del chat.
    return (
      <Box width={0}>
        <Box position="absolute" anchor="above" right={0} width={columns} height={rows}>
          <Client
            key="clawd"
            module="./avatar.tsx"
            width="100%"
            height="100%"
            props={{ isWorking: e.props.isWorking, surface: e.surface }}
          />
        </Box>
      </Box>
    )
  })
}
