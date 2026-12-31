import type { Pt, Rect } from '../core/types'

export function union(rs: Rect[]): Rect | null {
  if (!rs.length) return null
  const x = Math.min(...rs.map(r => r.x))
  const y = Math.min(...rs.map(r => r.y))
  return { x, y, w: Math.max(...rs.map(r => r.x + r.w)) - x, h: Math.max(...rs.map(r => r.y + r.h)) - y }
}
export const overlaps = (a: Rect, b: Rect, m = 0) =>
  a.x - m <= b.x + b.w && a.x + a.w + m >= b.x && a.y - m <= b.y + b.h && a.y + a.h + m >= b.y
export const inside = (p: Pt, r: Rect, m = 0) =>
  p.x >= r.x - m && p.x <= r.x + r.w + m && p.y >= r.y - m && p.y <= r.y + r.h + m
export const rectOf = (a: Pt, b: Pt): Rect => ({
  x: Math.min(a.x, b.x),
  y: Math.min(a.y, b.y),
  w: Math.abs(a.x - b.x),
  h: Math.abs(a.y - b.y),
})

export function fitZoom(r: Rect, w: number, h: number, cap: number) {
  const z = Math.min(w / r.w, h / r.h)
  const m = Math.max(r.w, r.h)
  return m > 0 && m * cap < 40 ? z : Math.min(cap, z)
}

export function segDist(p: Pt, x1: number, y1: number, x2: number, y2: number) {
  const dx = x2 - x1
  const dy = y2 - y1
  const l = dx * dx + dy * dy
  const t = l ? Math.max(0, Math.min(1, ((p.x - x1) * dx + (p.y - y1) * dy) / l)) : 0
  return Math.hypot(p.x - x1 - t * dx, p.y - y1 - t * dy)
}
