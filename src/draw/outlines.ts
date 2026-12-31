import type { Item, Rect, Stroke } from '../core/types'
import { bounds } from '../geometry'
import { arcPiece, linePiece, type Piece, quadPiece, type View } from './pieces'

const paths = new WeakMap<Item, Path2D>()
export function strokePath(i: Stroke, s: number) {
  const cached = paths.get(i)
  if (cached) return cached
  const b = bounds(i)
  const pts = i.pts.map((v, k) => (v - (k % 2 ? b.y : b.x)) * s)
  const n = pts.length
  const p = new Path2D()
  paths.set(i, p)
  p.moveTo(pts[0], pts[1])
  if (n <= 4) p.lineTo(pts[n - 2] + 0.01, pts[n - 1])
  else {
    for (let k = 2; k < n - 2; k += 2)
      p.quadraticCurveTo(pts[k], pts[k + 1], (pts[k] + pts[k + 2]) / 2, (pts[k + 1] + pts[k + 3]) / 2)
    p.lineTo(pts[n - 2], pts[n - 1])
  }
  return p
}
export function strokePieces({ pts: q }: Stroke, v: View): Piece[] {
  const n = q.length
  const out: Piece[] = []
  let x = q[0]
  let y = q[1]
  for (let k = 2; k < n - 2; k += 2) {
    const mx = (q[k] + q[k + 2]) / 2
    const my = (q[k + 1] + q[k + 3]) / 2
    out.push(quadPiece(v, x, y, q[k], q[k + 1], mx, my))
    x = mx
    y = my
  }
  return [...out, linePiece(v, x, y, q[n - 2], q[n - 1])]
}
export function polyPieces(v: View, ...q: number[]): Piece[] {
  return q.flatMap((_, k) =>
    k % 2 ? [] : [linePiece(v, q[k], q[k + 1], q[(k + 2) % q.length], q[(k + 3) % q.length])],
  )
}
export function rectPieces(v: View, { x, y, w, h }: Rect, r: number): Piece[] {
  const X = x + w
  const Y = y + h
  const q = Math.PI / 2
  return [
    linePiece(v, x + r, y, X - r, y),
    arcPiece(v, X - r, y + r, r, r, -q),
    linePiece(v, X, y + r, X, Y - r),
    arcPiece(v, X - r, Y - r, r, r, 0),
    linePiece(v, X - r, Y, x + r, Y),
    arcPiece(v, x + r, Y - r, r, r, q),
    linePiece(v, x, Y - r, x, y + r),
    arcPiece(v, x + r, y + r, r, r, 2 * q),
  ]
}
