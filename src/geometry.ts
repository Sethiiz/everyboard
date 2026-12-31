import type { BoxItem, Item, Line, Pt, Rect, Stroke } from './types'

const cache = new WeakMap<Item, Rect>()

/** Itens são imutáveis, então o retângulo pode ficar em cache pelo próprio objeto. */
export function bounds(i: Item): Rect {
  let r = cache.get(i)
  if (r) return r
  if (i.type === 'stroke') {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
    for (let k = 0; k < i.pts.length; k += 2) {
      x0 = Math.min(x0, i.pts[k]); x1 = Math.max(x1, i.pts[k])
      y0 = Math.min(y0, i.pts[k + 1]); y1 = Math.max(y1, i.pts[k + 1])
    }
    const p = i.size / 2
    r = { x: x0 - p, y: y0 - p, w: x1 - x0 + i.size, h: y1 - y0 + i.size }
  } else if (i.type === 'line') {
    r = { x: Math.min(i.x1, i.x2), y: Math.min(i.y1, i.y2), w: Math.abs(i.x2 - i.x1), h: Math.abs(i.y2 - i.y1) }
  } else r = { x: i.x, y: i.y, w: i.w, h: i.h }
  cache.set(i, r)
  return r
}

export function union(rs: Rect[]): Rect | null {
  if (!rs.length) return null
  const x = Math.min(...rs.map(r => r.x)), y = Math.min(...rs.map(r => r.y))
  return { x, y, w: Math.max(...rs.map(r => r.x + r.w)) - x, h: Math.max(...rs.map(r => r.y + r.h)) - y }
}
export const overlaps = (a: Rect, b: Rect, m = 0) =>
  a.x - m <= b.x + b.w && a.x + a.w + m >= b.x && a.y - m <= b.y + b.h && a.y + a.h + m >= b.y
export const inside = (p: Pt, r: Rect, m = 0) => p.x >= r.x - m && p.x <= r.x + r.w + m && p.y >= r.y - m && p.y <= r.y + r.h + m
export const rectOf = (a: Pt, b: Pt): Rect =>
  ({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) })

export function segDist(p: Pt, x1: number, y1: number, x2: number, y2: number) {
  const dx = x2 - x1, dy = y2 - y1, l = dx * dx + dy * dy
  const t = l ? Math.max(0, Math.min(1, ((p.x - x1) * dx + (p.y - y1) * dy) / l)) : 0
  return Math.hypot(p.x - x1 - t * dx, p.y - y1 - t * dy)
}
export function nearStroke(s: Stroke, p: Pt, tol: number) {
  if (!inside(p, bounds(s), tol)) return false
  const d = tol + s.size / 2, q = s.pts
  for (let k = 0; k < q.length; k += 2) {
    const n = Math.min(k + 2, q.length - 2)
    if (segDist(p, q[k], q[k + 1], q[n], q[n + 1]) <= d) return true
  }
  return false
}

export const isBox = (i: Item): i is BoxItem => i.type !== 'stroke' && i.type !== 'line'

export function hit(i: Item, p: Pt, tol: number): boolean {
  if (i.type === 'stroke') return nearStroke(i, p, tol)
  if (i.type === 'line') return segDist(p, i.x1, i.y1, i.x2, i.y2) <= tol + i.size / 2
  if (!inside(p, i, tol)) return false
  if (i.type !== 'shape' || i.kind === 'rect') return true
  const nx = Math.abs(p.x - i.x - i.w / 2) / (i.w / 2 + tol), ny = Math.abs(p.y - i.y - i.h / 2) / (i.h / 2 + tol)
  return i.kind === 'ellipse' ? nx * nx + ny * ny <= 1 : nx + ny <= 1
}
/** De cima para baixo na pilha. */
export function topAt(items: Item[], p: Pt, tol: number, ok: (i: Item) => boolean = () => true) {
  for (let k = items.length - 1; k >= 0; k--) if (ok(items[k]) && hit(items[k], p, tol)) return items[k]
}

export const translate = <T extends Item>(i: T, dx: number, dy: number): T => {
  if (i.type === 'stroke') return { ...i, pts: i.pts.map((v, k) => v + (k % 2 ? dy : dx)) }
  if (i.type === 'line') return { ...i, x1: i.x1 + dx, y1: i.y1 + dy, x2: i.x2 + dx, y2: i.y2 + dy }
  return { ...i, x: i.x + dx, y: i.y + dy }
}
/** Leva o item do retângulo `a` para o `b`. */
export function remap(i: Item, a: Rect, b: Rect): Item {
  const sx = a.w ? b.w / a.w : 1, sy = a.h ? b.h / a.h : 1
  const X = (x: number) => b.x + (x - a.x) * sx, Y = (y: number) => b.y + (y - a.y) * sy
  if (i.type === 'stroke') return { ...i, pts: i.pts.map((v, k) => (k % 2 ? Y(v) : X(v))) }
  if (i.type === 'line') return { ...i, x1: X(i.x1), y1: Y(i.y1), x2: X(i.x2), y2: Y(i.y2) }
  const r = { ...i, x: X(i.x), y: Y(i.y), w: i.w * sx, h: i.h * sy }
  if (r.type === 'text') { r.fs *= sy; r.w = i.w * sy }
  return r
}

/** Ponto da borda de `i` na direção de `to`. */
function edge(i: BoxItem, to: Pt): Pt {
  const g = 6, hw = i.w / 2 + g, hh = i.h / 2 + g, cx = i.x + i.w / 2, cy = i.y + i.h / 2
  const dx = to.x - cx, dy = to.y - cy
  if (!dx && !dy) return { x: cx, y: cy }
  const ax = Math.abs(dx) / hw, ay = Math.abs(dy) / hh
  const kind = i.type === 'shape' ? i.kind : 'rect'
  const t = 1 / (kind === 'ellipse' ? Math.hypot(ax, ay) : kind === 'diamond' ? ax + ay : Math.max(ax, ay))
  return { x: cx + dx * t, y: cy + dy * t }
}
const center = (i: BoxItem): Pt => ({ x: i.x + i.w / 2, y: i.y + i.h / 2 })

export function linkLine(l: Line, get: (id: string) => Item | undefined): Line {
  const a = l.from ? get(l.from) : undefined, b = l.to ? get(l.to) : undefined
  const A = a && isBox(a) ? a : undefined, B = b && isBox(b) ? b : undefined
  const p = A ? edge(A, B ? center(B) : { x: l.x2, y: l.y2 }) : { x: l.x1, y: l.y1 }
  const q = B ? edge(B, A ? center(A) : { x: l.x1, y: l.y1 }) : { x: l.x2, y: l.y2 }
  if (p.x === l.x1 && p.y === l.y1 && q.x === l.x2 && q.y === l.y2 && !!A === !!l.from && !!B === !!l.to) return l
  return { ...l, x1: p.x, y1: p.y, x2: q.x, y2: q.y, from: A?.id, to: B?.id }
}
/** Mantém as setas presas nos itens; quem perdeu o item vira ponta solta. */
export function relink(items: Item[]): Item[] {
  if (!items.some(i => i.type === 'line' && (i.from || i.to))) return items
  const m = new Map(items.map(i => [i.id, i]))
  return items.map(i => (i.type === 'line' && (i.from || i.to) ? linkLine(i, id => m.get(id)) : i))
}
