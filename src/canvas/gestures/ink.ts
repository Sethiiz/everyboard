import { type Pt, type Stroke, uid } from '../../core/types'
import { nearStroke } from '../../geometry'
import type { Stage } from '../stage'
import { snapAngle } from './snap'
import type { Gesture } from './types'

export const ERASER_R = 12

export function ink(s: Stage, a: Pt): Gesture {
  const { b } = s
  const marker = b.tool === 'marker'
  const mk = (pts: number[]): Stroke => ({
    id: 's.live',
    type: 'stroke',
    color: marker ? b.markerColor : b.color,
    size: +((marker ? b.size * 5 : b.size) / b.cam.z).toPrecision(4),
    pts,
    ...(b.cam.z !== 1 && { k: +(1 / b.cam.z).toPrecision(4) }),
    ...(marker && { marker }),
  })
  const pts = [s.round(a.x), s.round(a.y)]
  let tip = a
  let end = a
  let straight = false
  const show = (q: number[]) => {
    s.live.item = mk(q)
    s.draw()
  }
  show(pts)
  return {
    move(p, e) {
      straight = e.shiftKey
      if (straight) {
        end = snapAngle(a, p)
        return show([a.x, a.y, end.x, end.y].map(s.round))
      }
      end = p
      for (const q of e.getCoalescedEvents?.() ?? []) step(s.world(q))
      step(p)
      show([...pts, s.round(p.x), s.round(p.y)])
    },
    up() {
      const q = straight ? [a.x, a.y, end.x, end.y].map(s.round) : [...pts, s.round(end.x), s.round(end.y)]
      s.live = {}
      b.change(i => [...i, { ...mk(q), id: uid() }])
    },
    cancel() {
      s.live = {}
    },
  }
  function step(p: Pt) {
    tip = { x: tip.x + (p.x - tip.x) * 0.45, y: tip.y + (p.y - tip.y) * 0.45 }
    const n = pts.length
    if (Math.hypot(tip.x - pts[n - 2], tip.y - pts[n - 1]) * b.cam.z > 1.5)
      pts.push(s.round(tip.x), s.round(tip.y))
  }
}

export function erase(s: Stage, a: Pt): Gesture {
  const { b } = s
  let prev = a
  const rub = (p: Pt) => {
    const r = ERASER_R / b.cam.z
    const n = Math.ceil(Math.hypot(p.x - prev.x, p.y - prev.y) / r) || 1
    const gone = new Set<string>()
    for (let k = 0; k <= n; k++) {
      const q = { x: prev.x + ((p.x - prev.x) * k) / n, y: prev.y + ((p.y - prev.y) * k) / n }
      for (const i of b.items)
        if (i.type === 'stroke' && !gone.has(i.id) && nearStroke(i, q, r)) gone.add(i.id)
    }
    prev = p
    if (gone.size) b.set(b.items.filter(i => !gone.has(i.id)))
  }
  b.begin()
  rub(a)
  return { move: rub, up: () => b.commit(), cancel: () => b.cancel() }
}
