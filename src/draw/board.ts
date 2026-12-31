import type { Camera } from '../core/camera'
import type { Background, Item } from '../core/types'
import { bounds, overlaps } from '../geometry'
import type { Theme } from '../themes/palettes'
import { drawItem } from './item'

export function drawBoard(
  c: CanvasRenderingContext2D,
  items: Item[],
  cam: Camera,
  w: number,
  h: number,
  dpr: number,
  t: Theme,
  bg: Background,
  editing?: string,
) {
  c.setTransform(dpr, 0, 0, dpr, 0, 0)
  c.fillStyle = t.board
  c.fillRect(0, 0, w, h)
  if (bg !== 'plain') {
    let step = 32 * cam.z
    while (step < 18) step *= 2
    while (step > 72) step /= 2
    const ox = (((-cam.x * cam.z) % step) + step) % step
    const oy = (((-cam.y * cam.z) % step) + step) % step
    c.fillStyle = t.grid
    if (bg === 'dots')
      for (let x = ox; x < w; x += step) for (let y = oy; y < h; y += step) c.fillRect(x - 1, y - 1, 2, 2)
    else {
      c.globalAlpha = 0.7
      for (let x = ox; x < w; x += step) c.fillRect(Math.round(x), 0, 1, h)
      for (let y = oy; y < h; y += step) c.fillRect(0, Math.round(y), w, 1)
      c.globalAlpha = 1
    }
  }
  c.setTransform(1, 0, 0, 1, 0, 0)
  const v = { x: cam.x, y: cam.y, k: dpr * cam.z, w: w * dpr, h: h * dpr }
  const view = { x: cam.x, y: cam.y, w: w / cam.z, h: h / cam.z }
  for (const i of items) {
    const b = bounds(i)
    const size = 'size' in i ? i.size : 0
    if (Math.max(b.w, b.h, size) * v.k > 0.1 && overlaps(b, view, 20 * (i.k ?? 1) + size * 2))
      drawItem(c, i, t, v, editing)
  }
}
