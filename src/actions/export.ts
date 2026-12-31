import type { Board } from '../core/board'
import { context2d } from '../core/canvas2d'
import type { Item } from '../core/types'
import { drawBoard } from '../draw/board'
import { loadImage } from '../draw/images'
import { drawItem } from '../draw/item'
import { bounds, fitZoom, union } from '../geometry'
import { storage } from '../storage'
import type { Theme } from '../themes/palettes'

export async function exportPng(b: Board, theme: Theme) {
  const src = b.sel.size ? b.selected : b.items
  const r = union(src.map(bounds))
  if (!r) {
    b.notice = 'O quadro está vazio, não há o que exportar.'
    return b.emit()
  }
  const big = Math.max(r.w, r.h)
  const tiny = big > 0 && big < 40
  const k = tiny ? 1600 / big : Math.min(2, 8000 / (big + 80))
  const m = tiny ? 80 / k : 40
  const w = r.w + m * 2
  const h = r.h + m * 2
  const c = document.createElement('canvas')
  c.width = Math.ceil(w * k)
  c.height = Math.ceil(h * k)
  for (let n = 0; n < 50 && src.some(i => i.type === 'image' && loadImage(i.src) === 'loading'); n++)
    await new Promise(r => setTimeout(r, 100))
  drawBoard(context2d(c), src, { x: r.x - m, y: r.y - m, z: 1 }, w, h, k, theme, 'plain')
  try {
    if (await storage.exportPng(b.name, c.toDataURL('image/png').split(',')[1])) {
      b.notice = 'PNG exportado.'
      b.emit()
    }
  } catch (e) {
    b.notice = `Não consegui exportar: ${e}`
    b.emit()
  }
}

export function thumbnail(c: HTMLCanvasElement, items: Item[], theme: Theme) {
  const g = context2d(c)
  const r = union(items.map(bounds))
  const { width: w, height: h } = c
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.fillStyle = theme.board
  g.fillRect(0, 0, w, h)
  if (!r) return
  const k = fitZoom(r, w - 40, h - 40, 1.2)
  const v = { x: r.x + r.w / 2 - w / 2 / k, y: r.y + r.h / 2 - h / 2 / k, k, w, h }
  for (const i of items) drawItem(g, i, theme, v)
}
