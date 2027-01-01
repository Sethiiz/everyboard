import { context2d } from '../core/canvas2d'

const OUT = 16
const IN = 24
const RES = 2
const EDGE = OUT + IN
const SIDE = EDGE * 2 + 2
let sprite: HTMLCanvasElement | undefined

function build() {
  const el = document.createElement('canvas')
  el.width = el.height = SIDE * RES
  const c = context2d(el)
  const far = SIDE * RES * 2
  c.shadowColor = 'rgba(15,35,27,.22)'
  c.shadowBlur = 9 * RES
  c.shadowOffsetX = far
  c.shadowOffsetY = 3 * RES
  c.beginPath()
  c.roundRect(OUT * RES - far, OUT * RES, (SIDE - OUT * 2) * RES, (SIDE - OUT * 2) * RES, 3 * RES)
  c.fill()
  return el
}

export function drawShadow(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  k: number,
) {
  if (w < IN * 2 * k || h < IN * 2 * k) return false
  sprite ??= build()
  const cuts = (a: number, s: number) =>
    [a - OUT * k, a + IN * k, a + s - IN * k, a + s + OUT * k].map(Math.round)
  const from = [0, EDGE, EDGE + 2, SIDE].map(v => v * RES)
  const xs = cuts(x, w)
  const ys = cuts(y, h)
  for (let r = 0; r < 3; r++)
    for (let q = 0; q < 3; q++) {
      const dw = xs[q + 1] - xs[q]
      const dh = ys[r + 1] - ys[r]
      if ((r === 1 && q === 1) || dw <= 0 || dh <= 0) continue
      c.drawImage(
        sprite,
        from[q],
        from[r],
        from[q + 1] - from[q],
        from[r + 1] - from[r],
        xs[q],
        ys[r],
        dw,
        dh,
      )
    }
  return true
}
