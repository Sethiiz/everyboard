import type { Background, Color, Item, Rect, Shape, Note, Text } from './types'
import { bounds, overlaps } from './geometry'
import { storage } from './storage'

export interface Theme { board: string; grid: string; accent: string; ink: Record<Color, string>; note: Record<Color, string>; noteText: string }
export const THEMES: Record<'light' | 'dark', Theme> = {
  light: {
    board: '#fbfcfb', grid: '#d3dbd6', accent: '#1c7a58', noteText: '#1d2823',
    ink: { ink: '#1d2823', red: '#d23b35', orange: '#d9711c', yellow: '#c79a06', green: '#23875a', blue: '#2767c9', purple: '#7a49c4', pink: '#cc4488' },
    note: { ink: '#e4e9e6', red: '#ffc9c2', orange: '#ffd8ad', yellow: '#ffe98a', green: '#c3ebc9', blue: '#c4defb', purple: '#ddd0f8', pink: '#fbcfe3' },
  },
  dark: {
    board: '#1d3029', grid: '#35493f', accent: '#7fd6ae', noteText: '#17211c',
    ink: { ink: '#f1f5f2', red: '#ff8d83', orange: '#ffb066', yellow: '#f7d95e', green: '#86dba0', blue: '#8fc1ff', purple: '#c6a8ff', pink: '#ff9dcb' },
    note: { ink: '#cfd8d3', red: '#f5b0a8', orange: '#f5c48f', yellow: '#f3da72', green: '#a8d9b1', blue: '#a9cbee', purple: '#c9b8ec', pink: '#ecb6d0' },
  },
}
export const FONT = '"Nunito Sans Variable", system-ui, sans-serif'
export const LH = 1.3, PAD = 14, SHAPE_FS = 18

const images = new Map<string, HTMLImageElement | 'loading' | 'error'>()
export const imageEvents = new EventTarget()
export const clearImages = () => images.clear()
const MIME: Record<string, string> = { jpg: 'jpeg', svg: 'svg+xml' }
export function loadImage(src: string) {
  const im = images.get(src)
  if (im) return im
  images.set(src, 'loading')
  const done = (v: HTMLImageElement | 'error') => { images.set(src, v); imageEvents.dispatchEvent(new Event('load')) }
  storage.readAsset(src).then(b64 => {
    const el = new Image(), ext = src.split('.').pop()!
    el.onload = () => done(el); el.onerror = () => done('error')
    el.src = `data:image/${MIME[ext] ?? ext};base64,${b64}`
  }).catch(() => done('error'))
  return 'loading' as const
}

const paths = new WeakMap<Item, Path2D>()
export function strokePath(pts: number[]) {
  const p = new Path2D(), n = pts.length
  p.moveTo(pts[0], pts[1])
  if (n <= 4) p.lineTo(pts[n - 2] + 0.01, pts[n - 1])
  else {
    for (let k = 2; k < n - 2; k += 2) p.quadraticCurveTo(pts[k], pts[k + 1], (pts[k] + pts[k + 2]) / 2, (pts[k + 1] + pts[k + 3]) / 2)
    p.lineTo(pts[n - 2], pts[n - 1])
  }
  return p
}

const mctx = document.createElement('canvas').getContext('2d')!
export function wrap(text: string, fs: number, maxW: number): string[] {
  mctx.font = `500 ${fs}px ${FONT}`
  const out: string[] = []
  for (const para of text.split('\n')) {
    let line = ''
    for (const tok of para.split(/(\s+)/)) {
      if (mctx.measureText(line + tok).width <= maxW) { line += tok; continue }
      if (line.trim()) { out.push(line.trimEnd()); line = '' }
      if (!tok.trim()) continue
      for (const ch of tok) { // palavra maior que a linha: quebra por letra
        if (line && mctx.measureText(line + ch).width > maxW) { out.push(line); line = '' }
        line += ch
      }
    }
    out.push(line)
  }
  return out
}
export function measure(text: string, fs: number) {
  mctx.font = `500 ${fs}px ${FONT}`
  const l = text.split('\n')
  return { w: Math.max(fs / 2, ...l.map(s => mctx.measureText(s).width)) + 2, h: l.length * fs * LH }
}
interface Layout { lines: string[]; fs: number; h: number }
const layouts = new WeakMap<Item, Layout>()
export function textBox(i: Note | Shape | Text): Rect {
  if (i.type === 'text') return i
  if (i.type === 'note' || i.kind === 'rect') return { x: i.x + PAD, y: i.y + PAD, w: Math.max(8, i.w - PAD * 2), h: Math.max(8, i.h - PAD * 2) }
  const k = i.kind === 'ellipse' ? 0.7 : 0.5
  return { x: i.x + (i.w * (1 - k)) / 2, y: i.y + (i.h * (1 - k)) / 2, w: i.w * k, h: i.h * k }
}
/** Nota e forma encolhem a letra até o texto caber. */
export function layout(i: Note | Shape | Text): Layout {
  let l = layouts.get(i)
  if (l) return l
  if (i.type === 'text') l = { lines: i.text.split('\n'), fs: i.fs, h: i.h }
  else {
    const b = textBox(i)
    let fs = i.type === 'note' ? 24 : SHAPE_FS
    for (;; fs--) {
      const lines = wrap(i.text, fs, b.w)
      l = { lines, fs, h: lines.length * fs * LH }
      if (l.h <= b.h || fs <= 7) break
    }
  }
  layouts.set(i, l)
  return l
}

function drawText(c: CanvasRenderingContext2D, i: Note | Shape | Text, color: string) {
  if (!i.text) return
  const l = layout(i), b = textBox(i), mid = i.type === 'shape'
  c.font = `500 ${l.fs}px ${FONT}`; c.fillStyle = color; c.textBaseline = 'middle'; c.textAlign = mid ? 'center' : 'left'
  const x = mid ? b.x + b.w / 2 : b.x, y0 = mid ? b.y + Math.max(0, (b.h - l.h) / 2) : b.y
  l.lines.forEach((s, k) => { const y = y0 + (k + 0.5) * l.fs * LH; if (i.type === 'text' || y < i.y + i.h) c.fillText(s, x, y) })
}

export function drawItem(c: CanvasRenderingContext2D, i: Item, t: Theme, editing?: string) {
  const col = t.ink[i.color]
  c.lineCap = c.lineJoin = 'round'
  switch (i.type) {
    case 'stroke': {
      let p = paths.get(i)
      if (!p) paths.set(i, (p = strokePath(i.pts)))
      // no claro, o marca-texto multiplica como tinta de verdade, sem apagar o que está embaixo
      const ink = i.marker && t === THEMES.light
      c.strokeStyle = ink ? t.note[i.color] : col; c.lineWidth = i.size
      if (ink) c.globalCompositeOperation = 'multiply'; else if (i.marker) c.globalAlpha = 0.35
      c.stroke(p); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'
      break
    }
    case 'line': {
      c.strokeStyle = c.fillStyle = col; c.lineWidth = i.size
      const a = Math.atan2(i.y2 - i.y1, i.x2 - i.x1), h = i.arrow ? Math.min(10 + i.size * 2.5, Math.hypot(i.x2 - i.x1, i.y2 - i.y1)) : 0
      c.beginPath(); c.moveTo(i.x1, i.y1); c.lineTo(i.x2 - Math.cos(a) * h * 0.7, i.y2 - Math.sin(a) * h * 0.7); c.stroke()
      if (h) {
        c.beginPath(); c.moveTo(i.x2, i.y2)
        for (const s of [-0.42, 0.42]) c.lineTo(i.x2 - Math.cos(a + s) * h, i.y2 - Math.sin(a + s) * h)
        c.fill()
      }
      break
    }
    case 'note':
      c.save()
      c.shadowColor = 'rgba(15,35,27,.22)'; c.shadowBlur = 9 * c.getTransform().a; c.shadowOffsetY = 3 * c.getTransform().a
      c.fillStyle = t.note[i.color]; c.beginPath(); c.roundRect(i.x, i.y, i.w, i.h, 3); c.fill()
      c.restore()
      if (editing !== i.id) drawText(c, i, t.noteText)
      break
    case 'text':
      if (editing !== i.id) drawText(c, i, col)
      break
    case 'shape':
      c.beginPath()
      if (i.kind === 'rect') c.roundRect(i.x, i.y, i.w, i.h, Math.min(8, i.w / 4, i.h / 4))
      else if (i.kind === 'ellipse') c.ellipse(i.x + i.w / 2, i.y + i.h / 2, i.w / 2, i.h / 2, 0, 0, Math.PI * 2)
      else { c.moveTo(i.x + i.w / 2, i.y); c.lineTo(i.x + i.w, i.y + i.h / 2); c.lineTo(i.x + i.w / 2, i.y + i.h); c.lineTo(i.x, i.y + i.h / 2); c.closePath() }
      if (i.fill) { c.fillStyle = col; c.globalAlpha = 0.2; c.fill(); c.globalAlpha = 1 }
      c.strokeStyle = col; c.lineWidth = i.size; c.stroke()
      if (editing !== i.id) drawText(c, i, t.ink.ink)
      break
    case 'image': {
      const im = loadImage(i.src)
      if (im instanceof HTMLImageElement) c.drawImage(im, i.x, i.y, i.w, i.h)
      else {
        c.fillStyle = t.grid; c.fillRect(i.x, i.y, i.w, i.h)
        if (im === 'error') { c.fillStyle = t.ink.ink; c.font = `500 14px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Imagem não encontrada em assets', i.x + i.w / 2, i.y + i.h / 2, i.w) }
      }
    }
  }
}

export interface Camera { x: number; y: number; z: number }
export function drawBoard(c: CanvasRenderingContext2D, items: Item[], cam: Camera, w: number, h: number, dpr: number, t: Theme, bg: Background, editing?: string) {
  c.setTransform(dpr, 0, 0, dpr, 0, 0)
  c.fillStyle = t.board; c.fillRect(0, 0, w, h)
  if (bg !== 'plain') {
    let step = 32 * cam.z
    while (step < 18) step *= 2
    while (step > 72) step /= 2
    const ox = ((-cam.x * cam.z) % step + step) % step, oy = ((-cam.y * cam.z) % step + step) % step
    c.fillStyle = t.grid
    if (bg === 'dots') for (let x = ox; x < w; x += step) for (let y = oy; y < h; y += step) c.fillRect(x - 1, y - 1, 2, 2)
    else { c.globalAlpha = 0.7; for (let x = ox; x < w; x += step) c.fillRect(Math.round(x), 0, 1, h); for (let y = oy; y < h; y += step) c.fillRect(0, Math.round(y), w, 1); c.globalAlpha = 1 }
  }
  const k = dpr * cam.z
  c.setTransform(k, 0, 0, k, -cam.x * k, -cam.y * k)
  const view = { x: cam.x, y: cam.y, w: w / cam.z, h: h / cam.z }
  for (const i of items) if (overlaps(bounds(i), view, 20)) drawItem(c, i, t, editing)
}
