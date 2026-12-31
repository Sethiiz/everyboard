import type { Pt, Rect } from '../../core/types'
import { remap } from '../../geometry'
import type { Stage } from '../stage'
import type { Gesture, Mods } from './types'

export function resize(s: Stage, h: number, r: Rect, a: Pt): Gesture {
  const { b } = s
  const start = b.items
  const sel = b.selected
  const keep = sel.some(i => i.type !== 'note' && i.type !== 'shape')
  const stretch = sel.some(i => i.type !== 'text')
  const dx = h % 2 ? 1 : -1
  const dy = h > 1 ? 1 : -1
  const min = 12 * b.unit
  let last = a
  b.begin()
  const apply = (e: Mods) => {
    const c = e.altKey ? 2 : 1
    const ax = e.altKey ? r.x + r.w / 2 : dx > 0 ? r.x : r.x + r.w
    const ay = e.altKey ? r.y + r.h / 2 : dy > 0 ? r.y : r.y + r.h
    let w = Math.max(min, (last.x - ax) * dx * c)
    let hh = Math.max(min, (last.y - ay) * dy * c)
    if (e.ctrlKey && stretch) {
      if (Math.abs(w - r.w) >= Math.abs(hh - r.h)) hh = r.h
      else w = r.w
    } else if (keep || e.shiftKey) {
      const k = Math.max(r.w && w / r.w, r.h && hh / r.h)
      w = r.w * k
      hh = r.h * k
    }
    const to = {
      x: e.altKey ? ax - w / 2 : dx > 0 ? ax : ax - w,
      y: e.altKey ? ay - hh / 2 : dy > 0 ? ay : ay - hh,
      w,
      h: hh,
    }
    b.set(start.map(i => (b.sel.has(i.id) ? remap(i, r, to) : i)))
  }
  return {
    move(p, e) {
      last = p
      apply(e)
    },
    mods: apply,
    up: () => b.commit(),
    cancel: () => b.cancel(),
  }
}

export function scale(s: Stage, e: PointerEvent, r: Rect): Gesture {
  const { b, ov } = s
  const x0 = e.clientX
  const start = b.items
  const min = Math.min(1, (12 * b.unit) / (Math.max(r.w, r.h) || 1))
  b.begin()
  return {
    move(_, ev) {
      const d = ev.clientX - x0
      const k = Math.max(min, Math.exp((Math.abs(d) < 4 ? 0 : d) * 0.005))
      const w = r.w * k
      const h = r.h * k
      const to = { x: r.x + (r.w - w) / 2, y: r.y + (r.h - h) / 2, w, h }
      b.set(k === 1 ? start : start.map(i => (b.sel.has(i.id) ? remap(i, r, to) : i)))
      ov.style.cursor = 'ew-resize'
    },
    up() {
      b.commit()
      s.cursor()
    },
    cancel() {
      b.cancel()
      s.cursor()
    },
  }
}
