import type { Pt } from '../core/types'

export interface View {
  x: number
  y: number
  k: number
  w: number
  h: number
}
export interface Piece {
  at(t: number): Pt
  c: number
}

export const DEEP = 1e5

const px = (v: View, x: number, y: number): Pt => ({ x: (x - v.x) * v.k, y: (y - v.y) * v.k })
export const linePiece = (v: View, x0: number, y0: number, x1: number, y1: number): Piece => {
  const a = px(v, x0, y0)
  const b = px(v, x1, y1)
  return { c: 0, at: t => (t === 1 ? b : { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }) }
}
export const quadPiece = (
  v: View,
  x0: number,
  y0: number,
  cx: number,
  cy: number,
  x1: number,
  y1: number,
): Piece => ({
  c: (Math.hypot(x0 - 2 * cx + x1, y0 - 2 * cy + y1) * v.k) / 4,
  at: t => {
    const u = 1 - t
    return px(v, u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * y0 + 2 * u * t * cy + t * t * y1)
  },
})
export const arcPiece = (v: View, cx: number, cy: number, rx: number, ry: number, a: number): Piece => ({
  c: (Math.max(rx, ry) * v.k * (Math.PI / 2) ** 2) / 8,
  at: t => px(v, cx + Math.cos(a + (t * Math.PI) / 2) * rx, cy + Math.sin(a + (t * Math.PI) / 2) * ry),
})
