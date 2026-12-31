import { copy } from '../actions/clipboard'
import { canHoldText, startEdit } from '../actions/edit'
import type { Board } from '../core/board'
import { COLORS, type Tool } from '../core/types'
import { translate } from '../geometry'
import { abort } from './pointer'
import type { Stage } from './stage'

const TOOL_KEYS: Record<string, Tool> = {
  v: 'select',
  h: 'pan',
  p: 'pen',
  m: 'marker',
  e: 'eraser',
  n: 'note',
  t: 'text',
  r: 'rect',
  o: 'ellipse',
  d: 'diamond',
  l: 'line',
  a: 'arrow',
}

export const typing = (t: EventTarget | null) =>
  t instanceof HTMLTextAreaElement || t instanceof HTMLInputElement

const WITH_CTRL: Record<string, (b: Board, shift: boolean) => void> = {
  z: (b, shift) => (shift ? b.redo() : b.undo()),
  y: b => b.redo(),
  a: b => {
    b.tool = 'select'
    b.select(b.items.map(i => i.id))
  },
  c: copy,
  x: b => {
    copy(b)
    b.remove()
  },
  d: b => b.duplicate(),
  '0': b => b.zoomAt(1 / b.cam.z),
  '=': b => b.zoomAt(1.25),
  '+': b => b.zoomAt(1.25),
  '-': b => b.zoomAt(0.8),
}

const ARROWS: Record<string, [number, number]> = {
  arrowleft: [-1, 0],
  arrowright: [1, 0],
  arrowup: [0, -1],
  arrowdown: [0, 1],
}

function cancelOrLeave(s: Stage) {
  if (s.gesture) abort(s)
  else if (s.b.tool !== 'select') s.b.setTool('select')
  else s.b.select([])
}

function brackets(b: Board, front: boolean) {
  if (b.sel.size) b.order(front)
  else b.setSize(Math.max(2, Math.min(16, b.size + (front ? 2 : -2))))
}

function plainKey(s: Stage, e: KeyboardEvent, k: string): (() => void) | undefined {
  const { b } = s
  if (k === ' ')
    return () => {
      s.space = true
      s.cursor()
    }
  if (k === 'delete' || k === 'backspace') return () => b.remove()
  if (k === 'enter' && b.sel.size === 1 && canHoldText(b.selected[0]))
    return () => startEdit(b, b.selected[0].id)
  if (ARROWS[k] && b.sel.size) {
    const d = (e.shiftKey ? 20 : 2) * b.unit
    const [x, y] = ARROWS[k]
    return () => b.update(b.sel, i => translate(i, x * d, y * d))
  }
  if (e.shiftKey && e.code === 'Digit1') return () => b.fit()
  if (k >= '1' && k <= '8') return () => b.setColor(COLORS[+k - 1])
  if (k === '[' || k === ']') return () => brackets(b, k === ']')
  if (TOOL_KEYS[k] && !e.repeat) return () => b.setTool(TOOL_KEYS[k])
}

export function listenKeyboard(s: Stage, signal: AbortSignal, pasteSoon: () => void) {
  const { b } = s
  const mods = (e: KeyboardEvent) => {
    if (!['Shift', 'Control', 'Alt'].includes(e.key) || !s.gesture?.mods) return
    e.preventDefault()
    s.gesture.mods(e)
  }
  const down = (e: KeyboardEvent) => {
    if (typing(e.target)) return
    const k = e.key.toLowerCase()
    const run = (f?: () => void) => {
      if (!f) return
      e.preventDefault()
      f()
    }
    if (k === 'escape') return run(() => cancelOrLeave(s))
    if (s.gesture) {
      mods(e)
      if (k !== 'shift') e.preventDefault()
      return
    }
    if (e.ctrlKey || e.metaKey) {
      if (k === 'v') return pasteSoon()
      const f = Object.hasOwn(WITH_CTRL, k) ? WITH_CTRL[k] : undefined
      return run(f && (() => f(b, e.shiftKey)))
    }
    if (k === 'alt') return e.preventDefault()
    if (!e.altKey) run(plainKey(s, e, k))
  }
  const release = () => {
    s.space = false
    s.cursor()
  }
  const up = (e: KeyboardEvent) => {
    mods(e)
    if (e.key === 'Alt') e.preventDefault()
    if (e.key === ' ') release()
  }
  window.addEventListener('keydown', down, { signal })
  window.addEventListener('keyup', up, { signal })
  window.addEventListener('blur', release, { signal })
}
