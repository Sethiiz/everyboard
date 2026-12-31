import type { Board } from '../core/board'
import type { BoxItem, Line, Pt } from '../core/types'
import { curveAt, isBox, sidePoint, topAt } from '../geometry'
import type { Stage } from './stage'

const REACH = 11

const active = ({ b, hover }: Stage) =>
  b.sel.size > 1 ? [] : b.items.filter(i => i.id === hover || b.sel.has(i.id))

export const dotItems = (s: Stage) =>
  active(s).filter((i): i is BoxItem => isBox(i) && i.type !== 'text' && Math.min(i.w, i.h) * s.b.cam.z >= 40)

export const bendable = (s: Stage) =>
  active(s).filter((i): i is Line => {
    if (i.type !== 'line') return false
    const m = curveAt(i, 0.5)
    return !s.near(m, { x: i.x1, y: i.y1 }, 20) && !s.near(m, { x: i.x2, y: i.y2 }, 20)
  })

export const bendAt = (s: Stage, p: Pt) => bendable(s).find(l => s.near(curveAt(l, 0.5), p, REACH))

export function sideAt(s: Stage, p: Pt) {
  for (const i of dotItems(s))
    for (let side = 0; side < 4; side++) if (s.near(sidePoint(i, side), p, REACH)) return { id: i.id, side }
  return null
}

export function setQuick({ b }: Stage, q: Board['quick']) {
  if (q?.id === b.quick?.id && q?.side === b.quick?.side) return
  b.quick = q
  b.emit()
}

export function track(s: Stage, p: Pt) {
  const { b } = s
  if (b.tool !== 'select' || b.editing || s.space) {
    s.hover = undefined
    return setQuick(s, null)
  }
  const q = sideAt(s, p)
  const old = s.hover
  if (!q && !bendAt(s, p)) s.hover = topAt(b.items, p, s.tol)?.id
  setQuick(s, q ?? sideAt(s, p))
  if (old !== s.hover) s.draw()
}
