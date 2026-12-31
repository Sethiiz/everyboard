import type { Line, Pt } from '../core/types'
import { segDist } from './rect'

export function control(l: Line): Pt | undefined {
  if (!l.bend) return
  const a = Math.atan2(l.y2 - l.y1, l.x2 - l.x1)
  const [u, n] = l.bend
  const c = Math.cos(a)
  const s = Math.sin(a)
  return { x: (l.x1 + l.x2) / 2 + 2 * (u * c - n * s), y: (l.y1 + l.y2) / 2 + 2 * (u * s + n * c) }
}
export function curveAt(l: Line, t: number, c = control(l)): Pt {
  const u = 1 - t
  if (!c) return { x: u * l.x1 + t * l.x2, y: u * l.y1 + t * l.y2 }
  return {
    x: u * u * l.x1 + 2 * u * t * c.x + t * t * l.x2,
    y: u * u * l.y1 + 2 * u * t * c.y + t * t * l.y2,
  }
}
export function bendTo(l: Line, m: Pt): [number, number] {
  const a = Math.atan2(l.y2 - l.y1, l.x2 - l.x1)
  const dx = m.x - (l.x1 + l.x2) / 2
  const dy = m.y - (l.y1 + l.y2) / 2
  const c = Math.cos(a)
  const s = Math.sin(a)
  return [dx * c + dy * s, dy * c - dx * s]
}
export function lineDist(l: Line, p: Pt) {
  const c = control(l)
  if (!c) return segDist(p, l.x1, l.y1, l.x2, l.y2)
  const N = 24
  const d = (t: number) => {
    const q = curveAt(l, t, c)
    return Math.hypot(q.x - p.x, q.y - p.y)
  }
  let bt = 0
  for (let n = 1; n <= N; n++) if (d(n / N) < d(bt)) bt = n / N
  let lo = Math.max(0, bt - 1 / N)
  let hi = Math.min(1, bt + 1 / N)
  for (let n = 0; n < 60; n++) {
    const a = lo + (hi - lo) / 3
    const b = hi - (hi - lo) / 3
    if (d(a) < d(b)) hi = b
    else lo = a
  }
  return Math.min(d((lo + hi) / 2), d(bt))
}
