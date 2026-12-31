import type { Board } from './board'
import type { Item, Note, Pt, Text } from './types'
import { uid } from './types'
import { bounds, isBox, union } from './geometry'
import { drawBoard, drawItem, LH, loadImage, measure, type Theme } from './render'
import { storage } from './storage'

export const screenToWorld = (b: Board, sx: number, sy: number): Pt => ({ x: b.cam.x + sx / b.cam.z, y: b.cam.y + sy / b.cam.z })

export function startEdit(b: Board, id: string) { b.begin(); b.editing = id; b.sel = new Set([id]); b.tool = 'select'; b.emit() }
export function endEdit(b: Board) {
  const id = b.editing
  if (!id) return
  b.editing = null
  const i = b.items.find(i => i.id === id)
  if (i?.type === 'text' && !i.text.trim()) { b.set(b.items.filter(x => x.id !== id)); b.sel = new Set() }
  b.commit()
}
export function setText(b: Board, id: string, text: string) {
  const i = b.items.find(i => i.id === id)
  if (i) b.patch(id, i.type === 'text' ? { text, ...measure(text, i.fs) } : { text })
}
export function addNote(b: Board, x: number, y: number, color = b.noteColor) {
  const n: Note = { id: uid(), type: 'note', color, x, y, w: 180, h: 180, text: '' }
  b.begin(); b.set([...b.items, n]); startEdit(b, n.id)
}
export function addText(b: Board, p: Pt) {
  const fs = Math.max(6, Math.round(22 / b.cam.z)), t: Text = { id: uid(), type: 'text', color: b.color, x: p.x, y: p.y - (fs * LH) / 2, text: '', fs, ...measure('', fs) }
  b.begin(); b.set([...b.items, t]); startEdit(b, t.id)
}
/** Tab dentro de um post-it: cria o próximo ao lado, pulando os que já existem. */
export function nextNote(b: Board, id: string) {
  const n = b.items.find(i => i.id === id)
  if (n?.type !== 'note') return
  endEdit(b)
  let x = n.x + n.w + 20
  for (let hit; (hit = b.items.find(i => i.type === 'note' && Math.abs(i.x - x) < 60 && Math.abs(i.y - n.y) < 60)); ) x = bounds(hit).x + bounds(hit).w + 20
  addNote(b, x, n.y, n.color)
}

// ---- área de transferência
let clip = ''
export function copy(b: Board) {
  if (!b.sel.size) return
  clip = JSON.stringify({ lousa: b.selected })
  navigator.clipboard?.writeText(clip).catch(() => { /* a cópia interna continua valendo */ })
}
export function pasteText(b: Board, text: string, at: Pt) {
  try {
    const src = JSON.parse(text).lousa as Item[]
    const r = Array.isArray(src) && union(src.map(bounds))
    if (r) return b.insert(src, at.x - r.x - r.w / 2, at.y - r.y - r.h / 2)
  } catch { /* texto comum */ }
  text = text.replace(/\r/g, '').trimEnd()
  if (!text.trim()) return
  const m = measure(text, 22)
  b.insert([{ id: uid(), type: 'text', color: b.color, x: at.x - m.w / 2, y: at.y - m.h / 2, text, fs: 22, ...m }], 0, 0)
}
/** Quando o evento de colar não traz nada: imagem do sistema ou, por último, a cópia interna. */
export async function pasteFallback(b: Board, at: Pt) {
  const png = await storage.clipboardImage().catch(() => null)
  if (png) await addImages(b, [new File([Uint8Array.from(atob(png), c => c.charCodeAt(0))], 'imagem.png', { type: 'image/png' })], at)
  else if (clip) pasteText(b, clip, at)
}

const EXT: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp', 'image/svg+xml': 'svg' }
const readUrl = (f: File) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result as string); r.onerror = () => no(r.error); r.readAsDataURL(f) })
export async function addImages(b: Board, files: File[], at: Pt) {
  for (const f of files) {
    const ext = EXT[f.type]
    if (!ext) { b.notice = `Não consigo abrir "${f.name}": use PNG, JPG, GIF, WebP ou SVG.`; b.emit(); continue }
    try {
      const url = await readUrl(f), im = new Image()
      im.src = url
      await im.decode()
      const src = await storage.writeAsset(url.slice(url.indexOf(',') + 1), ext)
      const iw = im.naturalWidth || 300, ih = im.naturalHeight || 200, k = Math.min(1, 520 / Math.max(iw, ih)), w = iw * k, h = ih * k
      b.insert([{ id: uid(), type: 'image', color: 'ink', src, x: at.x - w / 2, y: at.y - h / 2, w, h }], 0, 0)
      at = { x: at.x + 40, y: at.y + 40 }
    } catch (e) { b.notice = `Não consegui adicionar a imagem: ${e}`; b.emit() }
  }
}

export async function exportPng(b: Board, theme: Theme) {
  const src = b.sel.size ? b.selected : b.items, r = union(src.map(bounds))
  if (!r) { b.notice = 'O quadro está vazio, não há o que exportar.'; return b.emit() }
  const m = 40, w = r.w + m * 2, h = r.h + m * 2, k = Math.min(2, 8000 / Math.max(w, h)), c = document.createElement('canvas')
  c.width = Math.ceil(w * k); c.height = Math.ceil(h * k)
  for (let n = 0; n < 50 && src.some(i => i.type === 'image' && loadImage(i.src) === 'loading'); n++) await new Promise(r => setTimeout(r, 100))
  drawBoard(c.getContext('2d')!, src, { x: r.x - m, y: r.y - m, z: 1 }, w, h, k, theme, 'plain')
  try {
    if (await storage.exportPng(b.name, c.toDataURL('image/png').split(',')[1])) { b.notice = 'PNG exportado.'; b.emit() }
  } catch (e) { b.notice = `Não consegui exportar: ${e}`; b.emit() }
}

export function thumbnail(c: HTMLCanvasElement, items: Item[], theme: Theme) {
  const g = c.getContext('2d')!, r = union(items.map(bounds)), { width: w, height: h } = c
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = theme.board; g.fillRect(0, 0, w, h)
  if (!r) return
  const z = Math.min(1.2, (w - 40) / Math.max(1, r.w), (h - 40) / Math.max(1, r.h))
  g.setTransform(z, 0, 0, z, w / 2 - (r.x + r.w / 2) * z, h / 2 - (r.y + r.h / 2) * z)
  for (const i of items) drawItem(g, i, theme)
}
export const canHoldText = (i?: Item) => !!i && isBox(i) && i.type !== 'image'
