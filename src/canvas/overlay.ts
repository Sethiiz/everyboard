import type { Pt, Rect } from '../core/types'
import { drawItem } from '../draw/item'
import { bounds, curveAt, sidePoint } from '../geometry'
import { bendable, dotItems } from './dots'
import { ERASER_R } from './gestures/ink'
import { handles } from './handles'
import type { Stage } from './stage'

export function drawOverlay(s: Stage, dpr: number) {
  const { b, o, ov, theme: t } = s
  const { w, h } = b.view
  const { x, y, z } = b.cam
  const k = dpr * z
  const W = w * dpr
  const H = h * dpr
  const toX = (v: number) => (v - x) * k
  const toY = (v: number) => (v - y) * k
  const cx = (v: number) => Math.max(-50, Math.min(W + 50, toX(v)))
  const cy = (v: number) => Math.max(-50, Math.min(H + 50, toY(v)))
  o.setTransform(1, 0, 0, 1, 0, 0)
  o.clearRect(0, 0, ov.width, ov.height)
  if (s.live.item) drawItem(o, s.live.item, t, { x, y, k, w: W, h: H })
  o.strokeStyle = t.accent
  o.lineWidth = 1.5 * dpr
  const box = (r: Rect, m = 0) => {
    const l = cx(r.x - m)
    const u = cy(r.y - m)
    o.strokeRect(l, u, cx(r.x + r.w + m) - l, cy(r.y + r.h + m) - u)
  }
  const target = s.live.target && b.items.find(i => i.id === s.live.target)
  if (target) box(bounds(target), 5 / z)
  const sel = b.selected
  if (sel.length > 1) {
    o.globalAlpha = 0.45
    for (const i of sel) box(bounds(i))
    o.globalAlpha = 1
  }
  const r = b.selRect()
  if (r && !b.editing) {
    const pts = handles(b, r)
    if (!(sel.length === 1 && sel[0].type === 'line')) box(r)
    o.fillStyle = t.board
    for (const p of pts) {
      o.beginPath()
      o.arc(cx(p.x), cy(p.y), 5 * dpr, 0, 7)
      o.fill()
      o.stroke()
    }
  }
  if (!s.gesture && b.tool === 'select' && !b.editing) {
    o.lineWidth = 1.5 * dpr
    const dot = (p: Pt, big: boolean) => {
      o.fillStyle = t.accent
      o.strokeStyle = t.board
      o.beginPath()
      o.arc(cx(p.x), cy(p.y), (big ? 8 : 5) * dpr, 0, 7)
      o.fill()
      o.stroke()
    }
    for (const i of dotItems(s))
      for (let n = 0; n < 4; n++) dot(sidePoint(i, n), b.quick?.id === i.id && b.quick.side === n)
    for (const l of bendable(s)) dot(curveAt(l, 0.5), false)
    o.strokeStyle = t.accent
  }
  if (s.live.marquee) {
    o.globalAlpha = 0.12
    o.fillStyle = t.accent
    const m = s.live.marquee
    const l = cx(m.x)
    const u = cy(m.y)
    o.fillRect(l, u, cx(m.x + m.w) - l, cy(m.y + m.h) - u)
    o.globalAlpha = 1
    box(m)
  }
  o.lineWidth = dpr
  for (const [x1, y1, x2, y2] of s.live.guides ?? []) {
    o.beginPath()
    o.moveTo(cx(x1), cy(y1))
    o.lineTo(cx(x2), cy(y2))
    o.stroke()
  }
  if (b.tool === 'eraser' && s.live.erase) {
    o.strokeStyle = t.ink.ink
    o.beginPath()
    o.arc(toX(s.live.erase.x), toY(s.live.erase.y), ERASER_R * dpr, 0, 7)
    o.stroke()
  }
}
