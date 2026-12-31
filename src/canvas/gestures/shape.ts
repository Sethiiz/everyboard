import { type Pt, type Rect, type Shape, uid } from '../../core/types'
import { rectOf } from '../../geometry'
import type { Stage } from '../stage'
import type { Gesture } from './types'

export function shape(s: Stage, a: Pt): Gesture {
  const { b } = s
  const kind = b.tool as Shape['kind']
  const mk = (r: Rect): Shape => ({
    id: uid(),
    type: 'shape',
    kind,
    color: b.color,
    ...s.pen(),
    text: '',
    ...r,
  })
  let r: Rect | null = null
  return {
    move(p, e) {
      let q = p
      if (e.shiftKey) {
        const d = Math.max(Math.abs(p.x - a.x), Math.abs(p.y - a.y))
        q = { x: a.x + d * Math.sign(p.x - a.x || 1), y: a.y + d * Math.sign(p.y - a.y || 1) }
      }
      r = rectOf(a, q)
      s.live.item = mk(r)
      s.draw()
    },
    up() {
      s.live = {}
      const u = b.unit
      const made = mk(
        r && Math.max(r.w, r.h) > 8 / b.cam.z
          ? { ...r, w: Math.max(r.w, 10 * u), h: Math.max(r.h, 10 * u) }
          : { x: a.x - 80 * u, y: a.y - 55 * u, w: 160 * u, h: 110 * u },
      )
      b.tool = 'select'
      b.sel = new Set([made.id])
      b.change(i => [...i, made])
    },
    cancel() {
      s.live = {}
    },
  }
}
