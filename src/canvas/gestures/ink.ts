import { type Pt, type Stroke, uid } from '../../core/types'
import { nearStroke } from '../../geometry'
import type { Stage } from '../stage'
import { Lag } from './lag'
import { snapAngle } from './snap'
import type { Gesture } from './types'

export const ERASER_R = 12

export function ink(s: Stage, a: Pt, time: number): Gesture {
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
  let raf = 0
  const lag = b.smooth > 0 ? new Lag(a, time, b.smooth) : null
  const show = (q: number[]) => {
    s.live.item = mk(q)
    s.draw()
  }
  const trail = (p: Pt) => show([...pts, s.round(p.x), s.round(p.y)])
  const follow = (now: number) => {
    raf = 0
    if (!lag || straight) return
    lag.advance(end, now, add)
    trail(lag.tip)
    if (lag.gap * b.cam.z > 0.3) raf = requestAnimationFrame(follow)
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
      const passed = e.getCoalescedEvents?.() ?? []
      if (lag) {
        for (const q of passed) lag.advance(s.world(q), q.timeStamp, add)
        lag.advance(p, e.timeStamp, add)
        raf ||= requestAnimationFrame(follow)
        return trail(lag.tip)
      }
      for (const q of passed) step(s.world(q))
      step(p)
      trail(p)
    },
    up() {
      cancelAnimationFrame(raf)
      if (!straight) lag?.finish(0.5 / b.cam.z, add)
      const q = straight ? [a.x, a.y, end.x, end.y].map(s.round) : [...pts, s.round(end.x), s.round(end.y)]
      s.live = {}
      b.change(i => [...i, { ...mk(q), id: uid() }])
    },
    cancel() {
      cancelAnimationFrame(raf)
      s.live = {}
    },
  }
  function step(p: Pt) {
    tip = { x: tip.x + (p.x - tip.x) * 0.45, y: tip.y + (p.y - tip.y) * 0.45 }
    add(tip)
  }
  function add(p: Pt) {
    const n = pts.length
    if (Math.hypot(p.x - pts[n - 2], p.y - pts[n - 1]) * b.cam.z > 1.5) pts.push(s.round(p.x), s.round(p.y))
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
