import { useEffect, useRef } from 'react'
import { useBoard, type Board } from './board'
import type { Item, Line, Pt, Rect, Shape, Stroke, Tool } from './types'
import { uid, COLORS } from './types'
import { bounds, inside, isBox, linkLine, nearStroke, overlaps, rectOf, remap, topAt, translate, union } from './geometry'
import { drawBoard, drawItem, FONT, imageEvents, layout, LH, textBox, type Theme } from './render'
import * as act from './actions'

interface Gesture { move(p: Pt, e: PointerEvent): void; up?(p: Pt, e: PointerEvent): void; cancel?(): void }
interface Overlay { item?: Item; marquee?: Rect; guides?: [number, number, number, number][]; erase?: Pt; target?: string }

const TOOL_KEYS: Record<string, Tool> = {
  v: 'select', h: 'pan', p: 'pen', m: 'marker', e: 'eraser', n: 'note', t: 'text', r: 'rect', o: 'ellipse', d: 'diamond', l: 'line', a: 'arrow',
}
const CURSOR: Partial<Record<Tool, string>> = { select: 'default', pan: 'grab', text: 'text', eraser: 'none' }
export const ERASER_R = 12
const round = (v: number) => Math.round(v * 100) / 100
const snapAngle = (a: Pt, p: Pt): Pt => {
  const s = Math.PI / 12, t = Math.round(Math.atan2(p.y - a.y, p.x - a.x) / s) * s, d = Math.hypot(p.x - a.x, p.y - a.y)
  return { x: a.x + Math.cos(t) * d, y: a.y + Math.sin(t) * d }
}

export function Canvas({ theme }: { theme: Theme }) {
  const b = useBoard()
  const base = useRef<HTMLCanvasElement>(null), over = useRef<HTMLCanvasElement>(null)
  const themeRef = useRef(theme)
  themeRef.current = theme
  const trap = useRef<HTMLDivElement>(null)
  const redraw = useRef(() => {})

  useEffect(() => {
    const cv = base.current!, ov = over.current!, host = ov.parentElement!
    const g = cv.getContext('2d')!, o = ov.getContext('2d')!
    let live: Overlay = {}, gesture: Gesture | null = null, space = false, raf = 0, force = true
    let mouse: Pt = { x: 0, y: 0 }, last: unknown[] = [], pasted = 0

    // ---- desenho: a camada de baixo só é refeita quando itens ou câmera mudam
    const frame = () => {
      raf = 0
      const dpr = window.devicePixelRatio || 1, { w, h } = b.view, t = themeRef.current
      const key = [b.items, b.cam, b.background, b.editing, t, w, h, dpr]
      if (force || key.some((v, i) => v !== last[i])) {
        for (const c of [cv, ov]) if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr) }
        drawBoard(g, b.items, b.cam, w, h, dpr, t, b.background, b.editing ?? undefined)
        last = key; force = false
      }
      const { x, y, z } = b.cam, k = dpr * z
      o.setTransform(1, 0, 0, 1, 0, 0); o.clearRect(0, 0, ov.width, ov.height)
      o.setTransform(k, 0, 0, k, -x * k, -y * k)
      if (live.item) drawItem(o, live.item, t)
      o.strokeStyle = t.accent; o.lineWidth = 1.5 / z
      const box = (r: Rect, m = 0) => o.strokeRect(r.x - m, r.y - m, r.w + 2 * m, r.h + 2 * m)
      const target = live.target && b.items.find(i => i.id === live.target)
      if (target) box(bounds(target), 5 / z)
      const sel = b.selected
      if (sel.length > 1) { o.globalAlpha = 0.45; for (const i of sel) box(bounds(i)); o.globalAlpha = 1 }
      const r = b.selRect()
      if (r && !b.editing) {
        const pts = handles(b, r)
        if (!(sel.length === 1 && sel[0].type === 'line')) box(r)
        o.fillStyle = t.board
        for (const p of pts) { o.beginPath(); o.arc(p.x, p.y, 5 / z, 0, 7); o.fill(); o.stroke() }
      }
      if (live.marquee) { o.globalAlpha = 0.12; o.fillStyle = t.accent; const m = live.marquee; o.fillRect(m.x, m.y, m.w, m.h); o.globalAlpha = 1; box(m) }
      o.lineWidth = 1 / z
      for (const [x1, y1, x2, y2] of live.guides ?? []) { o.beginPath(); o.moveTo(x1, y1); o.lineTo(x2, y2); o.stroke() }
      if (b.tool === 'eraser' && live.erase) { o.strokeStyle = t.ink.ink; o.beginPath(); o.arc(live.erase.x, live.erase.y, ERASER_R / z, 0, 7); o.stroke() }
    }
    const draw = () => { raf ||= requestAnimationFrame(frame) }
    redraw.current = () => { force = true; draw() }
    const cursor = () => { ov.style.cursor = space ? 'grab' : CURSOR[b.tool] ?? 'crosshair' }
    const unsub = b.subscribe(() => { cursor(); draw() })
    const ro = new ResizeObserver(() => { b.view = { w: host.clientWidth, h: host.clientHeight }; b.emit() })
    ro.observe(host)
    imageEvents.addEventListener('load', redraw.current)
    document.fonts.load(`500 20px ${FONT}`).then(redraw.current)

    const local = (e: { clientX: number; clientY: number }): Pt => { const r = ov.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top } }
    const world = (e: { clientX: number; clientY: number }) => { const p = local(e); return act.screenToWorld(b, p.x, p.y) }
    const tol = () => 6 / b.cam.z
    const dropTarget = (p: Pt) => topAt(b.items, p, tol(), isBox)

    // ---- gestos
    const pan = (e: PointerEvent): Gesture => {
      const s = local(e), c = b.cam
      ov.style.cursor = 'grabbing'
      return { move: (_, ev) => { const p = local(ev); b.setCam({ ...c, x: c.x - (p.x - s.x) / c.z, y: c.y - (p.y - s.y) / c.z }); ov.style.cursor = 'grabbing' }, up: cursor }
    }

    const draws = (a: Pt): Gesture => {
      const marker = b.tool === 'marker'
      const mk = (pts: number[]): Stroke => ({ id: 'live', type: 'stroke', color: marker ? b.markerColor : b.color, size: round((marker ? b.size * 5 : b.size) / b.cam.z), pts, ...(marker && { marker }) })
      const pts = [round(a.x), round(a.y)]
      // a "ponta" persegue o cursor: tira o tremido do mouse sem atrasar demais
      let tip = a, end = a, straight = false
      const show = (q: number[]) => { live.item = mk(q); draw() }
      show(pts)
      return {
        move(p, e) {
          straight = e.shiftKey
          if (straight) { end = snapAngle(a, p); return show([a.x, a.y, end.x, end.y].map(round)) }
          end = p
          for (const q of e.getCoalescedEvents?.() ?? []) step(world(q))
          step(p)
          show([...pts, round(p.x), round(p.y)])
        },
        up() {
          const q = straight ? [a.x, a.y, end.x, end.y].map(round) : [...pts, round(end.x), round(end.y)]
          live = {}
          b.change(i => [...i, { ...mk(q), id: uid() }])
        },
        cancel() { live = {} },
      }
      function step(p: Pt) {
        tip = { x: tip.x + (p.x - tip.x) * 0.45, y: tip.y + (p.y - tip.y) * 0.45 }
        const n = pts.length
        if (Math.hypot(tip.x - pts[n - 2], tip.y - pts[n - 1]) * b.cam.z > 1.5) pts.push(round(tip.x), round(tip.y))
      }
    }

    const erase = (a: Pt): Gesture => {
      let prev = a
      const rub = (p: Pt) => {
        const r = ERASER_R / b.cam.z, n = Math.ceil(Math.hypot(p.x - prev.x, p.y - prev.y) / r) || 1, gone = new Set<string>()
        for (let k = 0; k <= n; k++) {
          const q = { x: prev.x + ((p.x - prev.x) * k) / n, y: prev.y + ((p.y - prev.y) * k) / n }
          for (const i of b.items) if (i.type === 'stroke' && !gone.has(i.id) && nearStroke(i, q, r)) gone.add(i.id)
        }
        prev = p
        if (gone.size) b.set(b.items.filter(i => !gone.has(i.id)))
      }
      b.begin(); rub(a)
      return { move: rub, up: () => b.commit(), cancel: () => b.cancel() }
    }

    const shape = (a: Pt): Gesture => {
      const kind = b.tool as Shape['kind']
      const mk = (r: Rect): Shape => ({ id: uid(), type: 'shape', kind, color: b.color, size: Math.min(b.size, 8), text: '', ...r })
      let r: Rect | null = null
      return {
        move(p, e) {
          let q = p
          if (e.shiftKey) { const d = Math.max(Math.abs(p.x - a.x), Math.abs(p.y - a.y)); q = { x: a.x + d * Math.sign(p.x - a.x || 1), y: a.y + d * Math.sign(p.y - a.y || 1) } }
          r = rectOf(a, q); live.item = mk(r); draw()
        },
        up() {
          live = {}
          const s = mk(r && Math.max(r.w, r.h) > 8 / b.cam.z ? { ...r, w: Math.max(r.w, 10), h: Math.max(r.h, 10) } : { x: a.x - 80, y: a.y - 55, w: 160, h: 110 })
          b.tool = 'select'; b.sel = new Set([s.id]); b.change(i => [...i, s])
        },
        cancel() { live = {} },
      }
    }

    const byId = (id: string) => b.items.find(i => i.id === id)
    const connector = (a: Pt): Gesture => {
      const from = dropTarget(a)?.id
      let l: Line | null = null
      return {
        move(p, e) {
          const t = dropTarget(p)?.id, to = t !== from ? t : undefined, q = e.shiftKey && !to ? snapAngle(a, p) : p
          l = linkLine({ id: uid(), type: 'line', color: b.color, size: Math.min(b.size, 8), arrow: b.tool === 'arrow', x1: a.x, y1: a.y, x2: q.x, y2: q.y, from, to }, byId)
          live = { item: l, target: to ?? from }; draw()
        },
        up() {
          live = {}
          const s = l
          if (s && Math.hypot(s.x2 - s.x1, s.y2 - s.y1) > 8 / b.cam.z) { b.tool = 'select'; b.sel = new Set([s.id]); b.change(i => [...i, s]) } else draw()
        },
        cancel() { live = {} },
      }
    }

    const moveEnd = (l: Line, second: boolean): Gesture => {
      b.begin()
      return {
        move(p, e) {
          const t = dropTarget(p)?.id, other = second ? l.from : l.to, id = t !== other ? t : undefined
          const q = e.shiftKey && !id ? snapAngle(second ? { x: l.x1, y: l.y1 } : { x: l.x2, y: l.y2 }, p) : p
          b.patch(l.id, second ? { x2: q.x, y2: q.y, to: id } : { x1: q.x, y1: q.y, from: id })
          live = { target: id }
        },
        up() { live = {}; b.commit() }, cancel() { live = {}; b.cancel() },
      }
    }

    const resize = (h: number, r: Rect): Gesture => {
      const start = b.items, sel = b.selected, keep = sel.some(i => i.type !== 'note' && i.type !== 'shape')
      const ax = h % 2 ? r.x : r.x + r.w, ay = h > 1 ? r.y : r.y + r.h, dx = h % 2 ? 1 : -1, dy = h > 1 ? 1 : -1
      const min = 12
      b.begin()
      return {
        move(p, e) {
          let w = Math.max(min, (p.x - ax) * dx), hh = Math.max(min, (p.y - ay) * dy)
          if (keep || e.shiftKey) { const k = Math.max(w / Math.max(r.w, 1), hh / Math.max(r.h, 1)); w = r.w * k; hh = r.h * k }
          const to = { x: dx > 0 ? ax : ax - w, y: dy > 0 ? ay : ay - hh, w, h: hh }
          b.set(start.map(i => (b.sel.has(i.id) ? remap(i, r, to) : i)))
        },
        up: () => b.commit(), cancel: () => b.cancel(),
      }
    }

    const drag = (a: Pt, e: PointerEvent): Gesture => {
      let start: Item[] | null = null, r0: Rect, others: Rect[] = []
      return {
        move(p, ev) {
          let dx = p.x - a.x, dy = p.y - a.y
          if (!start) {
            if (Math.hypot(dx, dy) * b.cam.z < 4) return
            if (e.altKey) b.insert(b.selected, 0, 0)
            start = b.items; r0 = b.selRect()!
            const v = { x: b.cam.x, y: b.cam.y, w: b.view.w / b.cam.z, h: b.view.h / b.cam.z }
            others = start.filter(i => isBox(i) && !b.sel.has(i.id) && overlaps(i, v)).slice(-200).map(bounds)
            b.begin()
          }
          if (ev.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0 }
          live.guides = []
          if (!ev.ctrlKey) {
            const s = align({ ...r0, x: r0.x + dx, y: r0.y + dy }, others, 6 / b.cam.z)
            dx += s.dx; dy += s.dy; live.guides = s.guides
          }
          b.set(start.map(i => (b.sel.has(i.id) ? translate(i, dx, dy) : i)))
        },
        up() { live = {}; if (start) b.commit(); else draw() },
        cancel() { live = {}; if (start) b.cancel() },
      }
    }

    const marquee = (a: Pt, add: boolean): Gesture => {
      const keep = add ? [...b.sel] : []
      if (!add) b.select([])
      return {
        move(p) { const m = rectOf(a, p); live.marquee = m; b.select([...keep, ...b.items.filter(i => overlaps(bounds(i), m)).map(i => i.id)]) },
        up() { live = {}; draw() }, cancel() { live = {} },
      }
    }

    const select = (a: Pt, e: PointerEvent): Gesture | null => {
      const r = b.selRect()
      if (r) {
        const k = handles(b, r).findIndex(q => Math.hypot(q.x - a.x, q.y - a.y) <= 9 / b.cam.z)
        const one = b.selected[0]
        if (k >= 0) return b.sel.size === 1 && one.type === 'line' ? moveEnd(one, k === 1) : resize(k, r)
      }
      const t = topAt(b.items, a, tol())
      if (!t) return b.sel.size > 1 && r && inside(a, r) && !e.shiftKey ? drag(a, e) : marquee(a, e.shiftKey)
      if (e.shiftKey) { const s = new Set(b.sel); if (!s.delete(t.id)) s.add(t.id); b.select(s); return null }
      if (!b.sel.has(t.id)) b.select([t.id])
      return drag(a, e)
    }

    const down = (e: PointerEvent) => {
      e.preventDefault()
      ;(document.activeElement as HTMLElement | null)?.blur?.()
      if (gesture) return
      act.endEdit(b)
      const p = world(e)
      if (e.button === 1 || e.button === 2 || space || b.tool === 'pan') gesture = pan(e)
      else if (e.button !== 0) return
      else switch (b.tool) {
        case 'select': gesture = select(p, e); break
        case 'pen': case 'marker': gesture = draws(p); break
        case 'eraser': gesture = erase(p); break
        case 'note': return act.addNote(b, p.x - 90, p.y - 90)
        case 'text': return act.addText(b, p)
        case 'line': case 'arrow': gesture = connector(p); break
        default: gesture = shape(p)
      }
      if (gesture) ov.setPointerCapture(e.pointerId)
    }
    const move = (e: PointerEvent) => {
      mouse = local(e)
      const p = world(e)
      if (b.tool === 'eraser') { live.erase = p; draw() }
      gesture?.move(p, e)
    }
    const up = (e: PointerEvent) => { const s = gesture; gesture = null; s?.up?.(world(e), e) }
    const abort = () => { const s = gesture; gesture = null; s?.cancel?.(); draw() }
    const dbl = (e: MouseEvent) => {
      if (b.tool !== 'select' || e.button) return
      const p = world(e), t = topAt(b.items, p, tol())
      if (!t) act.addText(b, p)
      else if (act.canHoldText(t)) act.startEdit(b, t.id)
    }
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      if (gesture) return
      const u = e.deltaMode === 1 ? 33 : 1, p = local(e)
      if (e.shiftKey) b.setCam({ ...b.cam, x: b.cam.x + ((e.deltaX || e.deltaY) * u) / b.cam.z })
      else b.zoomAt(Math.exp(-Math.max(-150, Math.min(150, e.deltaY * u)) * 0.0016), p.x, p.y)
    }

    // ---- teclado e área de transferência
    const typing = (t: EventTarget | null) => t instanceof HTMLTextAreaElement || t instanceof HTMLInputElement
    const at = () => act.screenToWorld(b, mouse.x || b.view.w / 2, mouse.y || b.view.h / 2)
    const key = (e: KeyboardEvent) => {
      if (typing(e.target) || document.querySelector('[role=dialog]')) return
      const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey
      const ok = (f: () => void) => { e.preventDefault(); f() }
      if (k === 'escape') return ok(() => { if (gesture) abort(); else if (b.tool !== 'select') b.setTool('select'); else b.select([]) })
      if (gesture) { if (k !== 'shift') e.preventDefault(); return }
      if (mod) {
        if (k === 'z') return ok(() => (e.shiftKey ? b.redo() : b.undo()))
        if (k === 'y') return ok(() => b.redo())
        if (k === 'a') return ok(() => { b.tool = 'select'; b.select(b.items.map(i => i.id)) })
        if (k === 'c') return ok(() => act.copy(b))
        if (k === 'x') return ok(() => { act.copy(b); b.remove() })
        if (k === 'd') return ok(() => b.duplicate())
        if (k === '0') return ok(() => b.zoomAt(1 / b.cam.z))
        if (k === '=' || k === '+') return ok(() => b.zoomAt(1.25))
        if (k === '-') return ok(() => b.zoomAt(0.8))
        // o WebKit só dispara "paste" num campo editável, então o foco vai para um escondido
        if (k === 'v') { const t = pasted; trap.current!.focus(); setTimeout(() => { trap.current?.blur(); if (t === pasted) act.pasteFallback(b, at()) }, 150) }
        return
      }
      if (e.altKey) return
      if (k === ' ') return ok(() => { space = true; cursor() })
      if (k === 'delete' || k === 'backspace') return ok(() => b.remove())
      if (k === 'enter' && b.sel.size === 1 && act.canHoldText(b.selected[0])) return ok(() => act.startEdit(b, b.selected[0].id))
      if (k.startsWith('arrow') && b.sel.size) {
        const s = e.shiftKey ? 20 : 2, dx = k === 'arrowleft' ? -s : k === 'arrowright' ? s : 0, dy = k === 'arrowup' ? -s : k === 'arrowdown' ? s : 0
        return ok(() => b.update(b.sel, i => translate(i, dx, dy)))
      }
      if (e.shiftKey && e.code === 'Digit1') return ok(() => b.fit())
      if (k >= '1' && k <= '8') return ok(() => b.setColor(COLORS[+k - 1]))
      if (k === '[' || k === ']') return b.sel.size ? ok(() => b.order(k === ']')) : ok(() => b.setSize(Math.max(2, Math.min(16, b.size + (k === ']' ? 2 : -2)))))
      if (TOOL_KEYS[k] && !e.repeat) ok(() => b.setTool(TOOL_KEYS[k]))
    }
    const keyup = (e: KeyboardEvent) => { if (e.key === ' ') { space = false; cursor() } }
    const paste = (e: ClipboardEvent) => {
      if (typing(e.target) || document.querySelector('[role=dialog]')) return
      const files = [...(e.clipboardData?.files ?? [])], text = e.clipboardData?.getData('text/plain') ?? ''
      e.preventDefault()
      if (!files.length && !text) return
      pasted++
      if (files.length) act.addImages(b, files, at()); else act.pasteText(b, text, at())
    }
    const drop = (e: DragEvent) => { e.preventDefault(); const f = [...(e.dataTransfer?.files ?? [])]; if (f.length) act.addImages(b, f, world(e)) }
    const prevent = (e: Event) => e.preventDefault()
    const leave = () => { if (!gesture) { live.erase = undefined; draw() } }
    const blur = () => { space = false; cursor() }

    const ac = new AbortController(), s = { signal: ac.signal }
    ov.addEventListener('pointerdown', down, s); ov.addEventListener('pointermove', move, s); ov.addEventListener('pointerup', up, s)
    ov.addEventListener('pointercancel', abort, s); ov.addEventListener('pointerleave', leave, s); ov.addEventListener('dblclick', dbl, s)
    ov.addEventListener('contextmenu', prevent, s); host.addEventListener('wheel', wheel, { ...s, passive: false })
    window.addEventListener('keydown', key, s); window.addEventListener('keyup', keyup, s); window.addEventListener('blur', blur, s)
    document.addEventListener('paste', paste, s); window.addEventListener('dragover', prevent, s); window.addEventListener('drop', drop, s)
    cursor(); draw()
    return () => { ac.abort(); unsub(); ro.disconnect(); cancelAnimationFrame(raf); imageEvents.removeEventListener('load', redraw.current) }
  }, [b])

  useEffect(() => redraw.current(), [theme])
  return <><canvas ref={base} /><canvas ref={over} className="over" /><div ref={trap} className="trap" contentEditable suppressContentEditableWarning aria-hidden tabIndex={-1} /><Editor theme={theme} /></>
}

function handles(b: Board, r: Rect): Pt[] {
  const s = b.selected
  if (s.length === 1 && s[0].type === 'line') return [{ x: s[0].x1, y: s[0].y1 }, { x: s[0].x2, y: s[0].y2 }]
  return [{ x: r.x, y: r.y }, { x: r.x + r.w, y: r.y }, { x: r.x, y: r.y + r.h }, { x: r.x + r.w, y: r.y + r.h }]
}

/** Encaixa bordas e centros com os itens próximos e devolve as linhas-guia. */
function align(r: Rect, others: Rect[], tol: number) {
  const edges = (s: number, l: number) => [s, s + l / 2, s + l]
  let bx = tol, by = tol, dx = 0, dy = 0
  for (const q of others) {
    for (const a of edges(r.x, r.w)) for (const c of edges(q.x, q.w)) if (Math.abs(c - a) < bx) { bx = Math.abs(c - a); dx = c - a }
    for (const a of edges(r.y, r.h)) for (const c of edges(q.y, q.h)) if (Math.abs(c - a) < by) { by = Math.abs(c - a); dy = c - a }
  }
  const m = { ...r, x: r.x + dx, y: r.y + dy }, guides: [number, number, number, number][] = []
  for (const q of others) {
    const u = union([m, q])!
    if (bx < tol) for (const a of edges(m.x, m.w)) if (edges(q.x, q.w).some(c => Math.abs(c - a) < 0.01)) guides.push([a, u.y, a, u.y + u.h])
    if (by < tol) for (const a of edges(m.y, m.h)) if (edges(q.y, q.h).some(c => Math.abs(c - a) < 0.01)) guides.push([u.x, a, u.x + u.w, a])
  }
  return { dx, dy, guides }
}

function Editor({ theme }: { theme: Theme }) {
  const b = useBoard(), ref = useRef<HTMLTextAreaElement>(null)
  const i = b.items.find(i => i.id === b.editing)
  useEffect(() => { const t = ref.current; if (t) { t.focus(); t.select() } }, [b.editing])
  if (!i || !(i.type === 'note' || i.type === 'shape' || i.type === 'text')) return null
  const r = textBox(i), l = layout(i), { x, y, z } = b.cam, shape = i.type === 'shape', free = i.type === 'text'
  const off = shape ? Math.max(0, (r.h - l.h) / 2) : 0
  return (
    <textarea
      key={i.id} ref={ref} className="editor" value={i.text} spellCheck={false} aria-label="Texto do item"
      onChange={e => act.setText(b, i.id, e.target.value)}
      onBlur={() => { if (b.editing === i.id) act.endEdit(b) }}
      onKeyDown={e => {
        e.stopPropagation()
        if (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) { e.preventDefault(); act.endEdit(b) }
        if (e.key === 'Tab') { e.preventDefault(); act.nextNote(b, i.id) }
      }}
      style={{
        transform: `translate(${(r.x - x) * z}px, ${(r.y - y) * z}px) scale(${z})`,
        width: free ? r.w + i.fs : r.w, height: free ? r.h + 4 : r.h, paddingTop: off,
        font: `500 ${l.fs}px/${LH} ${FONT}`, textAlign: shape ? 'center' : 'left', whiteSpace: free ? 'pre' : 'pre-wrap',
        color: i.type === 'note' ? theme.noteText : shape ? theme.ink.ink : theme.ink[i.color],
      }}
    />
  )
}
