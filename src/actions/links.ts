import type { Board } from '../core/board'
import { type Line, type Shape, type ShapeKind, uid } from '../core/types'
import { isBox, overlaps, SIDES } from '../geometry'

export function addLinked(b: Board, id: string, side: number, kind: ShapeKind) {
  const src = b.items.find(i => i.id === id)
  if (!src || !isBox(src)) return
  const like = src.type === 'shape' ? src : undefined
  const k = like ? (like.k ?? 1) : b.unit
  const extra = k !== 1 && { k }
  const w = like?.w ?? 160 * k
  const h = like?.h ?? 110 * k
  const d = SIDES[side]
  const gap = 90 * k
  const step = (d.x ? h : w) + 30 * k
  const cx = src.x + src.w / 2 + d.x * ((src.w + w) / 2 + gap)
  const cy = src.y + src.h / 2 + d.y * ((src.h + h) / 2 + gap)
  const spot = (n: number) => {
    const o = Math.ceil(n / 2) * (n % 2 ? 1 : -1) * step
    return { x: cx - w / 2 + (d.x ? 0 : o), y: cy - h / 2 + (d.x ? o : 0), w, h }
  }
  const boxes = b.items.filter(isBox)
  let n = 0
  while (n < 200 && boxes.some(i => overlaps(i, spot(n)))) n++
  const color = like?.color ?? b.color
  const size = like?.size ?? Math.min(b.size, 8) * k
  const s: Shape = { id: uid(), type: 'shape', kind, color, size, text: '', ...extra, ...spot(n) }
  const l: Line = {
    id: uid(),
    type: 'line',
    color,
    size,
    arrow: true,
    ...extra,
    from: id,
    to: s.id,
    x1: src.x,
    y1: src.y,
    x2: s.x,
    y2: s.y,
  }
  b.quick = null
  b.tool = 'select'
  b.sel = new Set([s.id])
  b.change(a => [...a, l, s])
}
