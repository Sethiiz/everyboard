import { type Line, type Pt, uid } from '../../core/types'
import { bendTo, curveAt, linkLine } from '../../geometry'
import type { Stage } from '../stage'
import { snapAngle } from './snap'
import type { Gesture } from './types'

export function connector(s: Stage, a: Pt, source?: string): Gesture {
  const { b } = s
  const from = source ?? s.dropTarget(a)?.id
  let l: Line | null = null
  return {
    move(p, e) {
      const t = s.dropTarget(p)?.id
      const to = t !== from ? t : undefined
      const q = e.shiftKey && !to ? snapAngle(a, p) : p
      l = linkLine(
        {
          id: uid(),
          type: 'line',
          color: b.color,
          ...s.pen(),
          arrow: !!source || b.tool === 'arrow',
          x1: a.x,
          y1: a.y,
          x2: q.x,
          y2: q.y,
          from,
          to,
        },
        s.byId,
      )
      s.live = { item: l, target: to ?? from }
      s.draw()
    },
    up(p) {
      s.live = {}
      const line = source && s.dropTarget(p)?.id === source ? null : l
      if (line && Math.hypot(line.x2 - line.x1, line.y2 - line.y1) > 8 / b.cam.z) {
        b.tool = 'select'
        b.sel = new Set([line.id])
        b.change(i => [...i, line])
      } else s.draw()
    },
    cancel() {
      s.live = {}
    },
  }
}

export function bend(s: Stage, l: Line): Gesture {
  const { b } = s
  const flat = linkLine({ ...l, bend: undefined }, s.byId)
  const m = curveAt(flat, 0.5)
  b.begin()
  return {
    move(p) {
      if (Math.abs(bendTo(flat, p)[1]) * b.cam.z < 6 && s.near(m, p, 40))
        return b.patch(l.id, { bend: undefined })
      let n = l
      for (let k = 0; k < 12; k++) n = linkLine({ ...n, bend: bendTo(n, p) }, s.byId)
      b.patch(l.id, { bend: n.bend })
    },
    up: () => b.commit(),
    cancel: () => b.cancel(),
  }
}

export function moveEnd(s: Stage, l: Line, second: boolean): Gesture {
  const { b } = s
  b.begin()
  return {
    move(p, e) {
      const t = s.dropTarget(p)?.id
      const other = second ? l.from : l.to
      const id = t !== other ? t : undefined
      const q = e.shiftKey && !id ? snapAngle(second ? { x: l.x1, y: l.y1 } : { x: l.x2, y: l.y2 }, p) : p
      b.patch(l.id, second ? { x2: q.x, y2: q.y, to: id } : { x1: q.x, y1: q.y, from: id })
      s.live = { target: id }
    },
    up() {
      s.live = {}
      b.commit()
    },
    cancel() {
      s.live = {}
      b.cancel()
    },
  }
}
