import { bounds, fitZoom, relink, translate, union } from '../geometry'
import { storage } from '../storage'
import { type Camera, loadCamera, saveCamera } from './camera'
import { parse, serialize } from './file'
import { loadSmooth, saveSmooth } from './smooth'
import type { Background, Color, Item, Line, Rect, Tool } from './types'
import { uid } from './types'

const MIN_Z = 1e-12
const maxZoom = (x: number, y: number) => 1e15 / Math.max(1, Math.abs(x), Math.abs(y))

export class Board {
  items: Item[] = []
  background: Background = 'dots'
  sel = new Set<string>()
  tool: Tool = 'select'
  color: Color = 'ink'
  markerColor: Color = 'yellow'
  noteColor: Color = 'yellow'
  size = 4
  smooth = loadSmooth()
  cam: Camera = { x: -640, y: -400, z: 1 }
  editing: string | null = null
  quick: { id: string; side: number } | null = null
  saveState: 'saved' | 'dirty' | 'error' = 'saved'
  notice = ''
  view = { w: 1280, h: 800 }

  private undoStack: Item[][] = []
  private redoStack: Item[][] = []
  private before: Item[] | null = null
  private subs = new Set<() => void>()
  private timer = 0
  private saving: Promise<void> = Promise.resolve()
  private savedItems: Item[] = []
  private savedBg: Background = 'dots'
  rev = 0

  constructor(
    public name: string,
    private mtime: number,
  ) {}

  static async open(name: string) {
    const [s, m] = await storage.read(name)
    const f = parse(s)
    const b = new Board(name, m)
    b.items = b.savedItems = f.items
    b.background = b.savedBg = f.background ?? 'dots'
    b.cam = loadCamera(name) ?? b.cam
    return b
  }

  subscribe = (f: () => void) => {
    this.subs.add(f)
    return () => {
      this.subs.delete(f)
    }
  }
  snapshot = () => this.rev
  emit() {
    this.rev++
    for (const f of this.subs) f()
  }

  get unit() {
    const { z } = this.cam
    return z >= 0.5 && z <= 2 ? 1 : +(Math.min(2, Math.max(0.5, z)) / z).toPrecision(4)
  }

  begin() {
    this.before ??= this.items
  }
  set(items: Item[]) {
    this.items = relink(items)
    this.touch()
  }
  commit() {
    if (this.before && this.before !== this.items) {
      this.undoStack.push(this.before)
      if (this.undoStack.length > 300) this.undoStack.shift()
      this.redoStack = []
    }
    this.before = null
    this.emit()
  }
  cancel() {
    if (this.before) {
      this.items = this.before
      this.before = null
      this.touch()
    }
  }
  change(f: (items: Item[]) => Item[]) {
    this.begin()
    this.set(f(this.items))
    this.commit()
  }
  update(ids: Set<string>, f: (i: Item) => Item) {
    this.change(a => a.map(i => (ids.has(i.id) ? f(i) : i)))
  }
  patch(id: string, p: Partial<Item>) {
    this.set(this.items.map(i => (i.id === id ? ({ ...i, ...p } as Item) : i)))
  }
  get canUndo() {
    return this.undoStack.length > 0
  }
  get canRedo() {
    return this.redoStack.length > 0
  }
  private step(from: Item[][], to: Item[][]) {
    if (this.before) return
    const s = from.pop()
    if (!s) return
    to.push(this.items)
    this.items = s
    const ids = new Set(s.map(i => i.id))
    this.sel = new Set([...this.sel].filter(i => ids.has(i)))
    this.touch()
  }
  undo() {
    this.step(this.undoStack, this.redoStack)
  }
  redo() {
    this.step(this.redoStack, this.undoStack)
  }

  get selected() {
    return this.items.filter(i => this.sel.has(i.id))
  }
  selRect(): Rect | null {
    return this.sel.size ? union(this.selected.map(bounds)) : null
  }
  select(ids: Iterable<string>) {
    this.sel = new Set(ids)
    this.emit()
  }
  setTool(t: Tool) {
    this.tool = t
    if (t !== 'select') this.sel = new Set()
    this.emit()
  }
  remove() {
    if (this.sel.size) {
      const s = this.sel
      this.sel = new Set()
      this.change(a => a.filter(i => !s.has(i.id)))
    }
  }
  order(front: boolean) {
    const s = this.selected
    this.change(a => {
      const r = a.filter(i => !this.sel.has(i.id))
      return front ? [...r, ...s] : [...s, ...r]
    })
  }
  insert(src: Item[], dx: number, dy: number) {
    const ids = new Map(src.map(i => [i.id, uid()]))
    const fresh = src.map(i => {
      const n = { ...translate(i, dx, dy), id: ids.get(i.id) ?? uid() }
      if (n.type === 'line') {
        const l = n as Line
        l.from = l.from && ids.get(l.from)
        l.to = l.to && ids.get(l.to)
      }
      return n as Item
    })
    this.tool = 'select'
    this.sel = new Set(fresh.map(i => i.id))
    this.change(a => [...a, ...fresh])
  }
  duplicate() {
    if (this.sel.size) this.insert(this.selected, 24 * this.unit, 24 * this.unit)
  }
  setColor(c: Color) {
    const s = this.selected
    if (s.length) return this.update(this.sel, i => ({ ...i, color: c }))
    if (this.tool === 'marker') this.markerColor = c
    else if (this.tool === 'note') this.noteColor = c
    else this.color = c
    this.emit()
  }
  setSize(size: number) {
    this.size = size
    if (this.selected.some(i => 'size' in i))
      this.update(this.sel, i =>
        'size' in i ? { ...i, size: (i.type === 'stroke' && i.marker ? size * 5 : size) * (i.k ?? 1) } : i,
      )
    else this.emit()
  }

  setSmooth(v: number) {
    this.smooth = saveSmooth(v)
    this.emit()
  }

  setCam(c: Camera) {
    this.cam = c
    this.emit()
  }
  zoomAt(f: number, sx = this.view.w / 2, sy = this.view.h / 2) {
    const { x, y, z } = this.cam
    const max = Math.max(z, maxZoom(x + sx / z, y + sy / z))
    const n = Math.min(max, Math.max(MIN_Z, z * f))
    this.setCam({ x: x + sx / z - sx / n, y: y + sy / z - sy / n, z: n })
  }
  fit() {
    const r = union(this.items.map(bounds))
    const { w, h } = this.view
    if (!r) return this.setCam({ x: -w / 2, y: -h / 2, z: 1 })
    const z = Math.min(
      maxZoom(r.x, r.y),
      Math.max(MIN_Z, fitZoom(r, Math.max(50, w - 120), Math.max(50, h - 220), 1.5)),
    )
    this.setCam({ x: r.x + r.w / 2 - w / 2 / z, y: r.y + r.h / 2 - h / 2 / z, z })
  }

  setBackground(b: Background) {
    this.background = b
    this.touch()
  }
  private get dirty() {
    return this.items !== this.savedItems || this.background !== this.savedBg
  }
  private touch() {
    this.saveState = 'dirty'
    clearTimeout(this.timer)
    this.timer = window.setTimeout(() => this.flush(), 600)
    this.emit()
  }
  flush(): Promise<void> {
    clearTimeout(this.timer)
    saveCamera(this.name, this.cam)
    this.saving = this.saving.then(() => this.save())
    return this.saving
  }
  private async save() {
    if (!this.dirty) {
      if (this.saveState !== 'saved') {
        this.saveState = 'saved'
        this.emit()
      }
      return
    }
    const { items, background } = this
    const body = serialize(items, background)
    try {
      try {
        this.mtime = await storage.write(this.name, body, this.mtime)
      } catch (e) {
        if (e !== 'conflict') throw e
        const n = `${this.name} (conflito ${new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-')})`
        this.mtime = await storage.write(n, body, null)
        this.notice = `O arquivo "${this.name}" mudou fora do Everyboard. Sua versão foi salva como "${n}".`
        this.name = n
      }
      this.savedItems = items
      this.savedBg = background
      this.saveState = this.dirty ? 'dirty' : 'saved'
    } catch (e) {
      this.saveState = 'error'
      this.notice = `Não consegui salvar: ${e}`
    }
    this.emit()
  }
  async rename(to: string) {
    to = to.trim()
    if (!to || to === this.name) return
    await this.flush()
    await storage.rename(this.name, to)
    this.name = to
    this.emit()
  }
  dismiss() {
    this.notice = ''
    this.emit()
  }
}
