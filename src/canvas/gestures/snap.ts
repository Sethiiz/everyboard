import type { Pt } from '../../core/types'

export const snapAngle = (a: Pt, p: Pt): Pt => {
  const s = Math.PI / 12
  const t = Math.round(Math.atan2(p.y - a.y, p.x - a.x) / s) * s
  const d = Math.hypot(p.x - a.x, p.y - a.y)
  return { x: a.x + Math.cos(t) * d, y: a.y + Math.sin(t) * d }
}
