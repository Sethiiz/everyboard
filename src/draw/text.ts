import { context2d } from '../core/canvas2d'
import type { Item, Note, Rect, Shape, Text } from '../core/types'
import type { View } from './pieces'

export const FONT = '"Nunito Sans Variable", system-ui, sans-serif'
export const LH = 1.3
const PAD = 14
const SHAPE_FS = 18

const mctx = context2d()
function wrap(text: string, fs: number, maxW: number): string[] {
  mctx.font = `500 ${fs}px ${FONT}`
  const out: string[] = []
  for (const para of text.split('\n')) {
    let line = ''
    for (const tok of para.split(/(\s+)/)) {
      if (mctx.measureText(line + tok).width <= maxW) {
        line += tok
        continue
      }
      if (line.trim()) {
        out.push(line.trimEnd())
        line = ''
      }
      if (!tok.trim()) continue
      for (const ch of tok) {
        if (line && mctx.measureText(line + ch).width > maxW) {
          out.push(line)
          line = ''
        }
        line += ch
      }
    }
    out.push(line)
  }
  return out
}
const safeFont = (fs: number) => (fs >= 4 && fs <= 400 ? fs : 20)
export const nominal = (i: Item, fs: number) => (i.type === 'text' ? safeFont(fs) : fs / (i.k ?? 1))
export function measure(text: string, fs: number) {
  const f = safeFont(fs)
  const k = fs / f
  mctx.font = `500 ${f}px ${FONT}`
  const l = text.split('\n')
  return { w: (Math.max(f / 2, ...l.map(s => mctx.measureText(s).width)) + 2) * k, h: l.length * fs * LH }
}
interface Layout {
  lines: string[]
  fs: number
  h: number
}
const layouts = new WeakMap<Item, Layout>()
export function textBox(i: Note | Shape | Text): Rect {
  if (i.type === 'text') return i
  const u = i.k ?? 1
  const pad = PAD * u
  if (i.type === 'note' || i.kind === 'rect')
    return {
      x: i.x + pad,
      y: i.y + pad,
      w: Math.max(8 * u, i.w - pad * 2),
      h: Math.max(8 * u, i.h - pad * 2),
    }
  const k = i.kind === 'ellipse' ? 0.7 : 0.5
  return { x: i.x + (i.w * (1 - k)) / 2, y: i.y + (i.h * (1 - k)) / 2, w: i.w * k, h: i.h * k }
}
export function layout(i: Note | Shape | Text): Layout {
  let l = layouts.get(i)
  if (l) return l
  if (i.type === 'text') l = { lines: i.text.split('\n'), fs: i.fs, h: i.h }
  else {
    const b = textBox(i)
    const k = i.k ?? 1
    let fs = i.type === 'note' ? 24 : SHAPE_FS
    for (; ; fs--) {
      const lines = wrap(i.text, fs, b.w / k)
      l = { lines, fs: fs * k, h: lines.length * fs * LH * k }
      if (l.h <= b.h || fs <= 7) break
    }
  }
  layouts.set(i, l)
  return l
}

export function drawText(c: CanvasRenderingContext2D, i: Note | Shape | Text, color: string, v: View) {
  if (!i.text) return
  const l = layout(i)
  const b = textBox(i)
  const mid = i.type === 'shape'
  const px = l.fs * v.k
  if (px < 0.4 || px > 1e7) return
  const f = nominal(i, l.fs)
  const s = px / f
  c.font = `500 ${f}px ${FONT}`
  c.fillStyle = color
  c.textBaseline = 'middle'
  c.textAlign = mid ? 'center' : 'left'
  const x = ((mid ? b.x + b.w / 2 : b.x) - v.x) * v.k
  const y0 = mid ? b.y + Math.max(0, (b.h - l.h) / 2) : b.y
  l.lines.forEach((t, k) => {
    const wy = y0 + (k + 0.5) * l.fs * LH
    const y = (wy - v.y) * v.k
    if ((i.type !== 'text' && wy >= i.y + i.h) || y < -px * 2 || y > v.h + px * 2) return
    c.setTransform(s, 0, 0, s, x, y)
    c.fillText(t, 0, 0)
  })
  c.setTransform(1, 0, 0, 1, 0, 0)
}
