import type { Rect } from '../core/types'
import { union } from '../geometry'

export function align(r: Rect, others: Rect[], tol: number) {
  const edges = (s: number, l: number) => [s, s + l / 2, s + l]
  let bx = tol
  let by = tol
  let dx = 0
  let dy = 0
  for (const q of others) {
    for (const a of edges(r.x, r.w))
      for (const c of edges(q.x, q.w))
        if (Math.abs(c - a) < bx) {
          bx = Math.abs(c - a)
          dx = c - a
        }
    for (const a of edges(r.y, r.h))
      for (const c of edges(q.y, q.h))
        if (Math.abs(c - a) < by) {
          by = Math.abs(c - a)
          dy = c - a
        }
  }
  const m = { ...r, x: r.x + dx, y: r.y + dy }
  const guides: [number, number, number, number][] = []
  for (const q of others) {
    const u = union([m, q]) ?? m
    if (bx < tol)
      for (const a of edges(m.x, m.w))
        if (edges(q.x, q.w).some(c => Math.abs(c - a) < tol / 500)) guides.push([a, u.y, a, u.y + u.h])
    if (by < tol)
      for (const a of edges(m.y, m.h))
        if (edges(q.y, q.h).some(c => Math.abs(c - a) < tol / 500)) guides.push([u.x, a, u.x + u.w, a])
  }
  return { dx, dy, guides }
}
