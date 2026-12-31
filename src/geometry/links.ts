import type { BoxItem, Item, Line, Pt, Rect } from '../core/types'
import { control } from './curve'
import { isBox } from './items'

function edge(i: BoxItem, to: Pt, g: number): Pt {
  const hw = i.w / 2 + g
  const hh = i.h / 2 + g
  const cx = i.x + i.w / 2
  const cy = i.y + i.h / 2
  const dx = to.x - cx
  const dy = to.y - cy
  if (!dx && !dy) return { x: cx, y: cy }
  const ax = Math.abs(dx) / hw
  const ay = Math.abs(dy) / hh
  const kind = i.type === 'shape' ? i.kind : 'rect'
  const t = 1 / (kind === 'ellipse' ? Math.hypot(ax, ay) : kind === 'diamond' ? ax + ay : Math.max(ax, ay))
  return { x: cx + dx * t, y: cy + dy * t }
}
const center = (i: BoxItem): Pt => ({ x: i.x + i.w / 2, y: i.y + i.h / 2 })

export function linkLine(l: Line, get: (id: string) => Item | undefined): Line {
  const a = l.from ? get(l.from) : undefined
  const b = l.to ? get(l.to) : undefined
  const A = a && isBox(a) ? a : undefined
  const B = b && isBox(b) ? b : undefined
  const g = 6 * (l.k ?? 1)
  const s = A ? center(A) : { x: l.x1, y: l.y1 }
  const e = B ? center(B) : { x: l.x2, y: l.y2 }
  const c = control({ ...l, x1: s.x, y1: s.y, x2: e.x, y2: e.y })
  const p = A ? edge(A, c ?? e, g) : s
  const q = B ? edge(B, c ?? s, g) : e
  if (p.x === l.x1 && p.y === l.y1 && q.x === l.x2 && q.y === l.y2 && !!A === !!l.from && !!B === !!l.to)
    return l
  return { ...l, x1: p.x, y1: p.y, x2: q.x, y2: q.y, from: A?.id, to: B?.id }
}
export function relink(items: Item[]): Item[] {
  if (!items.some(i => i.type === 'line' && (i.from || i.to))) return items
  const m = new Map(items.map(i => [i.id, i]))
  return items.map(i => (i.type === 'line' && (i.from || i.to) ? linkLine(i, id => m.get(id)) : i))
}

export const SIDES: Pt[] = [
  { x: 0, y: -1 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
]
export const sidePoint = (r: Rect, side: number): Pt => ({
  x: r.x + (r.w * (1 + SIDES[side].x)) / 2,
  y: r.y + (r.h * (1 + SIDES[side].y)) / 2,
})
