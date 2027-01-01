import type { Img, Note, Shape } from '../core/types'
import type { Theme } from '../themes/palettes'
import { fillDeep, strokeDeep } from './deep'
import { loadImage } from './images'
import { polyPieces, rectPieces } from './outlines'
import { arcPiece } from './pieces'
import type { Placed } from './place'
import { drawShadow } from './shadow'
import { drawText, FONT } from './text'

export function drawNote(c: CanvasRenderingContext2D, i: Note, t: Theme, p: Placed, editing?: string) {
  const { v, b, k, u, x, y, w, h, deep } = p

  c.fillStyle = t.note[i.color]
  if (deep) fillDeep(c, rectPieces(v, b, 3 * u), v)
  else {
    c.save()
    if (9 * u * k < 250 && !drawShadow(c, x, y, w, h, u * k)) {
      c.shadowColor = 'rgba(15,35,27,.22)'
      c.shadowBlur = 9 * u * k
      c.shadowOffsetY = 3 * u * k
    }
    c.beginPath()
    c.roundRect(x, y, w, h, 3 * u * k)
    c.fill()
    c.restore()
  }
  if (editing !== i.id) drawText(c, i, t.noteText, v)
}

export function drawShape(c: CanvasRenderingContext2D, i: Shape, t: Theme, p: Placed, editing?: string) {
  const { v, b, k, u, x, y, w, h, deep } = p
  const col = t.ink[i.color]

  const r = Math.min(8 * u, i.w / 4, i.h / 4)
  const mx = i.x + i.w / 2
  const my = i.y + i.h / 2
  if (deep) {
    const ps =
      i.kind === 'rect'
        ? rectPieces(v, b, r)
        : i.kind === 'ellipse'
          ? [0, 1, 2, 3].map(q => arcPiece(v, mx, my, i.w / 2, i.h / 2, (q * Math.PI) / 2))
          : polyPieces(v, mx, i.y, i.x + i.w, my, mx, i.y + i.h, i.x, my)
    if (i.fill) {
      c.fillStyle = col
      c.globalAlpha = 0.2
      fillDeep(c, ps, v)
      c.globalAlpha = 1
    }
    c.strokeStyle = col
    strokeDeep(c, ps, i.size * k, v)
  } else {
    c.beginPath()
    if (i.kind === 'rect') c.roundRect(x, y, w, h, r * k)
    else if (i.kind === 'ellipse') c.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2)
    else {
      c.moveTo(x + w / 2, y)
      c.lineTo(x + w, y + h / 2)
      c.lineTo(x + w / 2, y + h)
      c.lineTo(x, y + h / 2)
      c.closePath()
    }
    if (i.fill) {
      c.fillStyle = col
      c.globalAlpha = 0.2
      c.fill()
      c.globalAlpha = 1
    }
    c.strokeStyle = col
    c.lineWidth = i.size * k
    c.stroke()
  }
  if (editing !== i.id) drawText(c, i, t.ink.ink, v)
}

export function drawImage(c: CanvasRenderingContext2D, i: Img, t: Theme, p: Placed) {
  const { v, k, u, x, y, w, h, deep } = p

  const l = Math.max(x, -2)
  const a = Math.max(y, -2)
  const W = Math.min(x + w, v.w + 2) - l
  const H = Math.min(y + h, v.h + 2) - a
  if (W <= 0 || H <= 0) return
  const im = loadImage(i.src, Math.max(w, h))
  if (typeof im === 'object') {
    if (!deep) c.drawImage(im, x, y, w, h)
    else {
      const [iw, ih] =
        im instanceof HTMLImageElement ? [im.naturalWidth, im.naturalHeight] : [im.width, im.height]
      const sx = iw / w
      const sy = ih / h
      c.drawImage(im, (l - x) * sx, (a - y) * sy, W * sx, H * sy, l, a, W, H)
    }
  } else {
    c.fillStyle = t.grid
    c.fillRect(l, a, W, H)
    if (im === 'error' && !deep) {
      c.fillStyle = t.ink.ink
      c.font = `500 ${14 * u * k}px ${FONT}`
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText('Imagem não encontrada em assets', x + w / 2, y + h / 2, w)
    }
  }
}
