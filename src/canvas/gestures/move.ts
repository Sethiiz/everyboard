import type { Item, Pt, Rect } from '../../core/types'
import { bounds, isBox, overlaps, rectOf, translate } from '../../geometry'
import { align } from '../align'
import type { Stage } from '../stage'
import type { Gesture } from './types'

export function drag(s: Stage, a: Pt, e: PointerEvent): Gesture {
  const { b } = s
  let start: Item[] | null = null
  let r0: Rect = { x: a.x, y: a.y, w: 0, h: 0 }
  let others: Rect[] = []
  return {
    move(p, ev) {
      let dx = p.x - a.x
      let dy = p.y - a.y
      if (!start) {
        if (Math.hypot(dx, dy) * b.cam.z < 4) return
        if (e.ctrlKey) b.insert(b.selected, 0, 0)
        start = b.items
        r0 = b.selRect() ?? r0
        const v = { x: b.cam.x, y: b.cam.y, w: b.view.w / b.cam.z, h: b.view.h / b.cam.z }
        others = start
          .filter(i => isBox(i) && !b.sel.has(i.id) && overlaps(i, v))
          .slice(-200)
          .map(bounds)
        b.begin()
      }
      if (ev.shiftKey) {
        if (Math.abs(dx) > Math.abs(dy)) dy = 0
        else dx = 0
      }
      s.live.guides = []
      if (!ev.ctrlKey || e.ctrlKey) {
        const fit = align({ ...r0, x: r0.x + dx, y: r0.y + dy }, others, 6 / b.cam.z)
        dx += fit.dx
        dy += fit.dy
        s.live.guides = fit.guides
      }
      b.set(start.map(i => (b.sel.has(i.id) ? translate(i, dx, dy) : i)))
    },
    up() {
      s.live = {}
      if (start) b.commit()
      else s.draw()
    },
    cancel() {
      s.live = {}
      if (start) b.cancel()
    },
  }
}

export function marquee(s: Stage, a: Pt, add: boolean): Gesture {
  const { b } = s
  const keep = add ? [...b.sel] : []
  if (!add) b.select([])
  return {
    move(p) {
      const m = rectOf(a, p)
      s.live.marquee = m
      b.select([...keep, ...b.items.filter(i => overlaps(bounds(i), m)).map(i => i.id)])
    },
    up() {
      s.live = {}
      s.draw()
    },
    cancel() {
      s.live = {}
    },
  }
}
