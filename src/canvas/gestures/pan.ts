import type { Stage } from '../stage'
import type { Gesture } from './types'

export function pan(s: Stage, e: PointerEvent): Gesture {
  const { b, ov } = s
  const from = s.local(e)
  const c = b.cam
  ov.style.cursor = 'grabbing'
  return {
    move: (_, ev) => {
      const p = s.local(ev)
      b.setCam({ ...c, x: c.x - (p.x - from.x) / c.z, y: c.y - (p.y - from.y) / c.z })
      ov.style.cursor = 'grabbing'
    },
    up: s.cursor,
  }
}
