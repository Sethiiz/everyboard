import type { Line, Stroke } from '../core/types'
import { control, curveAt } from '../geometry'
import type { Theme } from '../themes/palettes'
import { fillDeep, strokeDeep } from './deep'
import { polyPieces, strokePath, strokePieces } from './outlines'
import { linePiece, quadPiece } from './pieces'
import type { Placed } from './place'

export function drawStroke(c: CanvasRenderingContext2D, i: Stroke, t: Theme, p: Placed) {
  const { v, b, k, x, y, deep } = p

  const ink = i.marker && !t.dark
  c.strokeStyle = ink ? t.note[i.color] : t.ink[i.color]
  if (ink) c.globalCompositeOperation = 'multiply'
  else if (i.marker) c.globalAlpha = 0.35
  if (deep) strokeDeep(c, strokePieces(i, v), i.size * k, v)
  else {
    const s = 1000 / Math.max(b.w, b.h)
    const path = strokePath(i, s)
    c.setTransform(k / s, 0, 0, k / s, x, y)
    c.lineWidth = i.size * s
    c.stroke(path)
    c.setTransform(1, 0, 0, 1, 0, 0)
  }
  c.globalAlpha = 1
  c.globalCompositeOperation = 'source-over'
}

export function drawLine(c: CanvasRenderingContext2D, i: Line, t: Theme, p: Placed) {
  const { v, k, u, deep, toX, toY } = p
  const col = t.ink[i.color]

  c.strokeStyle = c.fillStyle = col
  c.lineWidth = i.size * k
  const q = control(i)
  const len = q
    ? Math.hypot(q.x - i.x1, q.y - i.y1) + Math.hypot(i.x2 - q.x, i.y2 - q.y)
    : Math.hypot(i.x2 - i.x1, i.y2 - i.y1)
  const hd = i.arrow ? Math.min(10 * u + i.size * 2.5, len) : 0
  const end = q ? 2 * Math.hypot(i.x2 - q.x, i.y2 - q.y) : 0
  const back = (d: number) => Math.max(0.5, 1 - d / (end || len || 1))
  const cut = back(hd * 0.7)
  const base = q ? curveAt(i, back(hd), q) : { x: i.x1, y: i.y1 }
  const a = Math.atan2(i.y2 - base.y, i.x2 - base.x)
  const { x: ex, y: ey } = q
    ? curveAt(i, cut, q)
    : { x: i.x2 - Math.cos(a) * hd * 0.7, y: i.y2 - Math.sin(a) * hd * 0.7 }
  const mid = q && { x: i.x1 + (q.x - i.x1) * cut, y: i.y1 + (q.y - i.y1) * cut }
  const head = [
    i.x2,
    i.y2,
    ...[-0.42, 0.42].flatMap(s => [i.x2 - Math.cos(a + s) * hd, i.y2 - Math.sin(a + s) * hd]),
  ]
  if (deep) {
    strokeDeep(
      c,
      [mid ? quadPiece(v, i.x1, i.y1, mid.x, mid.y, ex, ey) : linePiece(v, i.x1, i.y1, ex, ey)],
      i.size * k,
      v,
    )
    if (hd) {
      c.fillStyle = col
      fillDeep(c, polyPieces(v, ...head), v)
    }
    return
  }
  c.beginPath()
  c.moveTo(toX(i.x1), toY(i.y1))
  if (mid) c.quadraticCurveTo(toX(mid.x), toY(mid.y), toX(ex), toY(ey))
  else c.lineTo(toX(ex), toY(ey))
  c.stroke()
  if (hd) {
    c.beginPath()
    for (let n = 0; n < 6; n += 2) c.lineTo(toX(head[n]), toY(head[n + 1]))
    c.fill()
  }
}
