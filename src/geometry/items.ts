import type { BoxItem, Item, Pt, Rect, Stroke } from '../core/types'
import { bendTo, control, curveAt, lineDist } from './curve'
import { inside, segDist } from './rect'

const cache = new WeakMap<Item, Rect>()

export function bounds(i: Item): Rect {
  let r = cache.get(i)
  if (r) return r
  if (i.type === 'stroke') {
    let x0 = Infinity
    let y0 = Infinity
    let x1 = -Infinity
    let y1 = -Infinity
    for (let k = 0; k < i.pts.length; k += 2) {
      x0 = Math.min(x0, i.pts[k])
      x1 = Math.max(x1, i.pts[k])
      y0 = Math.min(y0, i.pts[k + 1])
      y1 = Math.max(y1, i.pts[k + 1])
    }
    const p = i.size / 2
    r = { x: x0 - p, y: y0 - p, w: x1 - x0 + i.size, h: y1 - y0 + i.size }
  } else if (i.type === 'line') {
    const c = control(i)
    const ps: Pt[] = [
      { x: i.x1, y: i.y1 },
      { x: i.x2, y: i.y2 },
    ]
    if (c)
      for (const [a, m, b] of [
        [i.x1, c.x, i.x2],
        [i.y1, c.y, i.y2],
      ]) {
        const t = (a - m) / (a - 2 * m + b)
        if (t > 0 && t < 1) ps.push(curveAt(i, t, c))
      }
    const xs = ps.map(p => p.x)
    const ys = ps.map(p => p.y)
    const x = Math.min(...xs)
    const y = Math.min(...ys)
    r = { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y }
  } else r = { x: i.x, y: i.y, w: i.w, h: i.h }
  cache.set(i, r)
  return r
}

export function nearStroke(s: Stroke, p: Pt, tol: number) {
  if (!inside(p, bounds(s), tol)) return false
  const d = tol + s.size / 2
  const q = s.pts
  for (let k = 0; k < q.length; k += 2) {
    const n = Math.min(k + 2, q.length - 2)
    if (segDist(p, q[k], q[k + 1], q[n], q[n + 1]) <= d) return true
  }
  return false
}

export const isBox = (i: Item): i is BoxItem => i.type !== 'stroke' && i.type !== 'line'

function hit(i: Item, p: Pt, tol: number): boolean {
  if (i.type === 'stroke') return nearStroke(i, p, tol)
  if (i.type === 'line') return inside(p, bounds(i), tol + i.size) && lineDist(i, p) <= tol + i.size / 2
  if (!inside(p, i, tol)) return false
  if (i.type !== 'shape' || i.kind === 'rect') return true
  const nx = Math.abs(p.x - i.x - i.w / 2) / (i.w / 2 + tol)
  const ny = Math.abs(p.y - i.y - i.h / 2) / (i.h / 2 + tol)
  return i.kind === 'ellipse' ? nx * nx + ny * ny <= 1 : nx + ny <= 1
}
export function topAt(items: Item[], p: Pt, tol: number, ok: (i: Item) => boolean = () => true) {
  for (let k = items.length - 1; k >= 0; k--) if (ok(items[k]) && hit(items[k], p, tol)) return items[k]
}

export const translate = <T extends Item>(i: T, dx: number, dy: number): T => {
  if (i.type === 'stroke') return { ...i, pts: i.pts.map((v, k) => v + (k % 2 ? dy : dx)) }
  if (i.type === 'line') return { ...i, x1: i.x1 + dx, y1: i.y1 + dy, x2: i.x2 + dx, y2: i.y2 + dy }
  return { ...i, x: i.x + dx, y: i.y + dy }
}
export function remap(i: Item, a: Rect, b: Rect): Item {
  const sx = a.w ? b.w / a.w : 1
  const sy = a.h ? b.h / a.h : 1
  const mapX = (x: number) => b.x + (x - a.x) * sx
  const mapY = (y: number) => b.y + (y - a.y) * sy
  if (i.type === 'stroke') return { ...i, pts: i.pts.map((v, k) => (k % 2 ? mapY(v) : mapX(v))) }
  if (i.type === 'line') {
    const l = { ...i, x1: mapX(i.x1), y1: mapY(i.y1), x2: mapX(i.x2), y2: mapY(i.y2) }
    const m = curveAt(i, 0.5)
    if (i.bend) l.bend = bendTo(l, { x: mapX(m.x), y: mapY(m.y) })
    return l
  }
  const r = { ...i, x: mapX(i.x), y: mapY(i.y), w: i.w * sx, h: i.h * sy }
  if (r.type === 'text') {
    r.fs *= sy
    r.w = i.w * sy
  }
  return r
}
