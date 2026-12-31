import type { Board } from '../core/board'
import type { Pt, Rect } from '../core/types'

export function handles(b: Board, r: Rect): Pt[] {
  const s = b.selected
  if (s.length === 1 && s[0].type === 'line')
    return [
      { x: s[0].x1, y: s[0].y1 },
      { x: s[0].x2, y: s[0].y2 },
    ]
  return [
    { x: r.x, y: r.y },
    { x: r.x + r.w, y: r.y },
    { x: r.x, y: r.y + r.h },
    { x: r.x + r.w, y: r.y + r.h },
  ]
}
