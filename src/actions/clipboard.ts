import type { Board } from '../core/board'
import { type Pt, uid } from '../core/types'
import { isItem } from '../core/validate'
import { measure } from '../draw/text'
import { bounds, union } from '../geometry'
import { storage } from '../storage'
import { addImages } from './images'

let clip = ''
export function copy(b: Board) {
  if (!b.sel.size) return
  clip = JSON.stringify({ lousa: b.selected })
  navigator.clipboard
    ?.writeText(clip)
    .catch(e => console.warn('Área de transferência do sistema indisponível', e))
}
function parseItems(text: string) {
  try {
    const items: unknown = JSON.parse(text)?.lousa
    return Array.isArray(items) && items.every(isItem) ? items : null
  } catch {
    return null
  }
}
export function pasteText(b: Board, text: string, at: Pt) {
  const src = parseItems(text)
  const r = src && union(src.map(bounds))
  if (src && r) return b.insert(src, at.x - r.x - r.w / 2, at.y - r.y - r.h / 2)
  text = text.replace(/\r/g, '').trimEnd()
  if (!text.trim()) return
  const fs = 22 * b.unit
  const m = measure(text, fs)
  b.insert(
    [{ id: uid(), type: 'text', color: b.color, x: at.x - m.w / 2, y: at.y - m.h / 2, text, fs, ...m }],
    0,
    0,
  )
}
export async function pasteFallback(b: Board, at: Pt) {
  const png = await storage.clipboardImage().catch(() => null)
  if (png)
    await addImages(
      b,
      [new File([Uint8Array.from(atob(png), c => c.charCodeAt(0))], 'imagem.png', { type: 'image/png' })],
      at,
    )
  else if (clip) pasteText(b, clip, at)
}
