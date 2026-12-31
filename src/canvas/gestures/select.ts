import type { Pt } from '../../core/types'
import { inside, isBox, sidePoint, topAt } from '../../geometry'
import { bendAt, sideAt } from '../dots'
import { handles } from '../handles'
import type { Stage } from '../stage'
import { bend, connector, moveEnd } from './lines'
import { drag, marquee } from './move'
import { resize, scale } from './size'
import type { Gesture } from './types'

function grab(s: Stage, a: Pt, e: PointerEvent) {
  const r = s.b.selRect()
  return e.altKey && r ? scale(s, e, r) : drag(s, a, e)
}

export function select(s: Stage, a: Pt, e: PointerEvent): Gesture | null {
  const { b } = s
  const r = b.selRect()
  if (r) {
    const k = handles(b, r).findIndex(q => Math.hypot(q.x - a.x, q.y - a.y) <= 9 / b.cam.z)
    const one = b.selected[0]
    if (k >= 0) return b.sel.size === 1 && one.type === 'line' ? moveEnd(s, one, k === 1) : resize(s, k, r, a)
  }
  const plain = !e.ctrlKey && !e.altKey
  const q = plain && sideAt(s, a)
  if (q) {
    const from = s.byId(q.id)
    return from && isBox(from) ? connector(s, sidePoint(from, q.side), q.id) : null
  }
  const c = plain && bendAt(s, a)
  if (c) {
    b.select([c.id])
    return bend(s, c)
  }
  const t = topAt(b.items, a, s.tol)
  if (!t)
    return b.sel.size > 1 && r && inside(a, r) && !e.shiftKey ? grab(s, a, e) : marquee(s, a, e.shiftKey)
  if (e.shiftKey) {
    const ids = new Set(b.sel)
    if (!ids.delete(t.id)) ids.add(t.id)
    b.select(ids)
    return null
  }
  if (!b.sel.has(t.id)) b.select([t.id])
  return grab(s, a, e)
}
