# clawd-corretea

Un mod para Claude Code: un muñequito naranja de Claude corretea por una franja justo encima del cuadro de mensaje (en la pestaña Code de la app de escritorio y en el modo de pantalla completa del terminal).

- Va de un lado a otro y se da la vuelta en los bordes o al chocar con la interfaz.
- Corre más rápido mientras Claude está trabajando; cuando está libre, a veces se para y canturrea (♪).
- Si le haces clic, da un salto y suelta una frase.
- Se queda quieto si la ventana no tiene el foco o si tienes activado reducir el movimiento.

## Instalar

En el prompt de una sesión de Claude Code en el terminal:

```
/plugin install clawd-corretea --marketplace G0kut0/clawd-corretea
```

Responde `y` para añadir el marketplace y pulsa Enter para elegir el ámbito de usuario.

Desde una shell:

```bash
claude plugin install clawd-corretea --marketplace G0kut0/clawd-corretea
```

En la app de escritorio, donde `/plugin` no funciona: pulsa + junto al cuadro de mensaje, luego Plugins, Add marketplace con `G0kut0/clawd-corretea`, y después Add plugin.

## Personalizar

Las frases, la velocidad y el dibujo son constantes al principio de `hooks/avatar.tsx`.

## Licencia

MIT
