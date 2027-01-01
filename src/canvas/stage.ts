import type { Board } from '../core/board'
import { screenToWorld } from '../core/camera'
import { context2d } from '../core/canvas2d'
import type { Item, Pt, Rect, Tool } from '../core/types'
import { drawBoard } from '../draw/board'
import { imageClock, trimImages } from '../draw/images'
import { isBox, topAt } from '../geometry'
import type { Theme } from '../themes/palettes'
import type { Gesture } from './gestures/types'
import { drawOverlay } from './overlay'

interface Overlay {
  item?: Item
  marquee?: Rect
  guides?: [number, number, number, number][]
  erase?: Pt
  target?: string
}
interface Point {
  clientX: number
  clientY: number
}

const CURSOR: Partial<Record<Tool, string>> = { select: 'default', pan: 'grab', text: 'text', eraser: 'none' }

export class Stage {
  live: Overlay = {}
  gesture: Gesture | null = null
  space = false
  hover: string | undefined
  mouse: Pt = { x: 0, y: 0 }
  readonly o: CanvasRenderingContext2D
  private readonly g: CanvasRenderingContext2D
  private raf = 0
  private force = true
  private last: unknown[] = []

  constructor(
    readonly b: Board,
    private readonly base: HTMLCanvasElement,
    readonly ov: HTMLCanvasElement,
    private readonly themeRef: { current: Theme },
  ) {
    this.g = context2d(base)
    this.o = context2d(ov)
  }

  get theme() {
    return this.themeRef.current
  }
  get tol() {
    return 6 / this.b.cam.z
  }

  draw = () => {
    this.raf ||= requestAnimationFrame(this.frame)
  }
  redraw = () => {
    this.force = true
    this.draw()
  }
  stop() {
    cancelAnimationFrame(this.raf)
  }

  private frame = () => {
    this.raf = 0
    const { b, theme } = this
    const dpr = window.devicePixelRatio || 1
    const { w, h } = b.view
    const key = [b.items, b.cam, b.background, b.editing, theme, w, h, dpr]
    if (this.force || key.some((v, i) => v !== this.last[i])) {
      this.resize(Math.round(w * dpr), Math.round(h * dpr))
      const start = imageClock()
      drawBoard(this.g, b.items, b.cam, w, h, dpr, theme, b.background, b.editing ?? undefined)
      trimImages(start)
      this.last = key
      this.force = false
    }
    drawOverlay(this, dpr)
  }

  private resize(w: number, h: number) {
    for (const c of [this.base, this.ov]) {
      if (c.width === w && c.height === h) continue
      c.width = w
      c.height = h
    }
  }

  cursor = () => {
    const { b } = this
    this.ov.style.cursor = this.space
      ? 'grab'
      : b.quick && b.tool === 'select'
        ? 'crosshair'
        : (CURSOR[b.tool] ?? 'crosshair')
  }

  local(e: Point): Pt {
    const r = this.ov.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }
  world(e: Point): Pt {
    const p = this.local(e)
    return screenToWorld(this.b.cam, p.x, p.y)
  }
  near(a: Pt, p: Pt, r: number) {
    return Math.hypot(a.x - p.x, a.y - p.y) * this.b.cam.z <= r
  }
  byId = (id: string) => this.b.items.find(i => i.id === id)
  dropTarget(p: Pt) {
    return topAt(this.b.items, p, this.tol, isBox)
  }

  round = (v: number) => {
    const m = 100 * 10 ** Math.max(0, Math.ceil(Math.log10(this.b.cam.z)))
    return Math.round(v * m) / m
  }
  pen() {
    const k = this.b.unit
    return { size: Math.min(this.b.size, 8) * k, ...(k !== 1 && { k }) }
  }
}
