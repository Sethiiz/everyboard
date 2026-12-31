import type { Pt } from '../core/types'
import { DEEP, type Piece, type View } from './pieces'

function flatten(ps: Piece[], v: View, m: number): Pt[] {
  const out = [ps[0].at(0)]
  const rec = (p: Piece, t0: number, a: Pt, t1: number, b: Pt, depth: number) => {
    const s = p.c * (t1 - t0) ** 2
    const r = m + s
    const away =
      Math.max(a.x, b.x) < -r ||
      Math.min(a.x, b.x) > v.w + r ||
      Math.max(a.y, b.y) < -r ||
      Math.min(a.y, b.y) > v.h + r
    if (s < 0.2 || away || depth > 60) {
      out.push(b)
      return
    }
    const t = (t0 + t1) / 2
    const q = p.at(t)
    rec(p, t0, a, t, q, depth + 1)
    rec(p, t, q, t1, b, depth + 1)
  }
  for (const p of ps) rec(p, 0, p.at(0), 1, p.at(1), 0)
  return out
}

function clipLine(a: Pt, b: Pt, v: View, m: number): [Pt, Pt] | null {
  const dx = b.x - a.x
  const dy = b.y - a.y
  let t0 = 0
  let t1 = 1
  for (const [d, q] of [
    [-dx, a.x + m],
    [dx, v.w + m - a.x],
    [-dy, a.y + m],
    [dy, v.h + m - a.y],
  ]) {
    if (!d) {
      if (q < 0) return null
    } else if (d < 0) t0 = Math.max(t0, q / d)
    else t1 = Math.min(t1, q / d)
  }
  if (t0 > t1) return null
  const at = (t: number) => ({ x: a.x + dx * t, y: a.y + dy * t })
  return [t0 ? at(t0) : a, t1 < 1 ? at(t1) : b]
}

function nearest(ps: Piece[], q: Pt): Pt {
  const N = 8
  const d = (p: Piece, t: number) => {
    const a = p.at(t)
    return Math.hypot(a.x - q.x, a.y - q.y)
  }
  let best = Infinity
  let bp = ps[0]
  let bt = 0
  for (const p of ps)
    for (let n = 0; n <= N; n++) {
      const e = d(p, n / N)
      if (e < best) {
        best = e
        bp = p
        bt = n / N
      }
    }
  let lo = Math.max(0, bt - 1 / N)
  let hi = Math.min(1, bt + 1 / N)
  for (let n = 0; n < 90; n++) {
    const a = lo + (hi - lo) / 3
    const b = hi - (hi - lo) / 3
    if (d(bp, a) < d(bp, b)) hi = b
    else lo = a
  }
  const t = (lo + hi) / 2
  return bp.at(d(bp, t) < best ? t : bt)
}

export function strokeDeep(c: CanvasRenderingContext2D, ps: Piece[], lw: number, v: View) {
  c.beginPath()
  if (lw < DEEP) {
    const m = lw / 2 + 2
    const pts = flatten(ps, v, m)
    let end: Pt | null = null
    for (let n = 1; n < pts.length; n++) {
      const s = clipLine(pts[n - 1], pts[n], v, m)
      if (!s) {
        end = null
        continue
      }
      if (end !== s[0]) c.moveTo(s[0].x, s[0].y)
      c.lineTo(s[1].x, s[1].y)
      end = s[1]
    }
    c.lineWidth = lw
    c.stroke()
    return
  }
  const q = { x: v.w / 2, y: v.h / 2 }
  const p = nearest(ps, q)
  const d = Math.hypot(q.x - p.x, q.y - p.y)
  const R = Math.hypot(v.w, v.h)
  const e = lw / 2 - d
  if (e <= -R) return
  if (e >= R || !d) c.rect(0, 0, v.w, v.h)
  else {
    const nx = (q.x - p.x) / d
    const ny = (q.y - p.y) / d
    const L = 2 * R
    const at = (n: number, t: number) => c.lineTo(q.x + nx * n - ny * t, q.y + ny * n + nx * t)
    at(e, -L)
    at(e, L)
    at(-L, L)
    at(-L, -L)
    c.closePath()
  }
  c.fillStyle = c.strokeStyle
  c.fill()
}

export function fillDeep(c: CanvasRenderingContext2D, ps: Piece[], v: View) {
  const m = 2
  let pts = flatten(ps, v, m)
  for (const f of [
    (p: Pt) => p.x + m,
    (p: Pt) => v.w + m - p.x,
    (p: Pt) => p.y + m,
    (p: Pt) => v.h + m - p.y,
  ]) {
    const out: Pt[] = []
    for (const [n, b] of pts.entries()) {
      const a = pts[(n || pts.length) - 1]
      const fa = f(a)
      const fb = f(b)
      if (fa >= 0 !== fb >= 0) {
        const t = fa / (fa - fb)
        out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })
      }
      if (fb >= 0) out.push(b)
    }
    pts = out
  }
  if (pts.length < 3) return
  c.beginPath()
  for (const p of pts) c.lineTo(p.x, p.y)
  c.closePath()
  c.fill()
}
