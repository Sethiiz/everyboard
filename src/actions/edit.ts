import type { Board } from '../core/board'
import { type Item, type Note, type Pt, type Text, uid } from '../core/types'
import { LH, measure } from '../draw/text'
import { bounds, isBox } from '../geometry'

export function startEdit(b: Board, id: string) {
  b.begin()
  b.editing = id
  b.sel = new Set([id])
  b.tool = 'select'
  b.emit()
}
export function endEdit(b: Board) {
  const id = b.editing
  if (!id) return
  b.editing = null
  const i = b.items.find(i => i.id === id)
  if (i?.type === 'text' && !i.text.trim()) {
    b.set(b.items.filter(x => x.id !== id))
    b.sel = new Set()
  }
  b.commit()
}
export function setText(b: Board, id: string, text: string) {
  const i = b.items.find(i => i.id === id)
  if (i) b.patch(id, i.type === 'text' ? { text, ...measure(text, i.fs) } : { text })
}
export function addNote(b: Board, x: number, y: number, color = b.noteColor, k = b.unit) {
  const n: Note = {
    id: uid(),
    type: 'note',
    color,
    x,
    y,
    w: 180 * k,
    h: 180 * k,
    text: '',
    ...(k !== 1 && { k }),
  }
  b.begin()
  b.set([...b.items, n])
  startEdit(b, n.id)
}
export function addText(b: Board, p: Pt) {
  const fs = +(22 / b.cam.z).toPrecision(3)
  const t: Text = {
    id: uid(),
    type: 'text',
    color: b.color,
    x: p.x,
    y: p.y - (fs * LH) / 2,
    text: '',
    fs,
    ...measure('', fs),
  }
  b.begin()
  b.set([...b.items, t])
  startEdit(b, t.id)
}
export function nextNote(b: Board, id: string) {
  const n = b.items.find(i => i.id === id)
  if (n?.type !== 'note') return
  endEdit(b)
  const k = n.k ?? 1
  let x = n.x + n.w + 20 * k
  const blocker = () =>
    b.items.find(i => i.type === 'note' && Math.abs(i.x - x) < 60 * k && Math.abs(i.y - n.y) < 60 * k)
  for (let hit = blocker(); hit; hit = blocker()) x = bounds(hit).x + bounds(hit).w + 20 * k
  addNote(b, x, n.y, n.color, k)
}

export const canHoldText = (i?: Item) => !!i && isBox(i) && i.type !== 'image'
