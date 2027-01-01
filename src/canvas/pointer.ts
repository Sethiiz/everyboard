import { addNote, addText, canHoldText, endEdit, startEdit } from '../actions/edit'
import { topAt } from '../geometry'
import { bendAt, setQuick, sideAt, track } from './dots'
import { erase, ink } from './gestures/ink'
import { connector } from './gestures/lines'
import { pan } from './gestures/pan'
import { select } from './gestures/select'
import { shape } from './gestures/shape'
import type { Gesture } from './gestures/types'
import type { Stage } from './stage'

function begin(s: Stage, e: PointerEvent): Gesture | null {
  const { b } = s
  if (e.button === 1 || e.button === 2 || s.space || b.tool === 'pan') return pan(s, e)
  if (e.button !== 0) return null
  const p = s.world(e)
  switch (b.tool) {
    case 'select':
      return select(s, p, e)
    case 'pen':
    case 'marker':
      return ink(s, p, e.timeStamp)
    case 'eraser':
      return erase(s, p)
    case 'note':
      addNote(b, p.x - 90 * b.unit, p.y - 90 * b.unit)
      return null
    case 'text':
      addText(b, p)
      return null
    case 'line':
    case 'arrow':
      return connector(s, p)
    default:
      return shape(s, p)
  }
}

export function abort(s: Stage) {
  const g = s.gesture
  s.gesture = null
  g?.cancel?.()
  s.draw()
}

export function listenPointer(s: Stage, host: HTMLElement, signal: AbortSignal) {
  const { b, ov } = s
  const on = <K extends keyof HTMLElementEventMap>(type: K, f: (e: HTMLElementEventMap[K]) => void) =>
    ov.addEventListener(type, f, { signal })

  on('pointerdown', e => {
    e.preventDefault()
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    if (s.gesture) return
    endEdit(b)
    s.gesture = begin(s, e)
    if (!s.gesture) return
    ov.setPointerCapture(e.pointerId)
    setQuick(s, null)
  })
  on('pointermove', e => {
    s.mouse = s.local(e)
    const p = s.world(e)
    if (b.tool === 'eraser') {
      s.live.erase = p
      s.draw()
    }
    if (s.gesture) s.gesture.move(p, e)
    else track(s, p)
  })
  on('pointerup', e => {
    const g = s.gesture
    s.gesture = null
    g?.up?.(s.world(e), e)
    track(s, s.world(e))
    s.draw()
  })
  on('pointercancel', () => abort(s))
  on('pointerleave', e => {
    if (s.gesture) return
    s.live.erase = undefined
    if (!(e.relatedTarget instanceof Element && e.relatedTarget.closest('.quick'))) {
      s.hover = undefined
      setQuick(s, null)
    }
    s.draw()
  })
  on('dblclick', e => {
    if (b.tool !== 'select' || e.button) return
    const p = s.world(e)
    const line = bendAt(s, p)
    const t = topAt(b.items, p, s.tol)
    if (line) {
      if (line.bend) b.update(new Set([line.id]), i => ({ ...i, bend: undefined }))
    } else if (sideAt(s, p)) return
    else if (!t) addText(b, p)
    else if (canHoldText(t)) startEdit(b, t.id)
  })
  on('contextmenu', e => e.preventDefault())

  const wheel = (e: WheelEvent) => {
    e.preventDefault()
    if (s.gesture) return
    setQuick(s, null)
    const u = e.deltaMode === 1 ? 33 : 1
    const p = s.local(e)
    if (e.shiftKey) b.setCam({ ...b.cam, x: b.cam.x + ((e.deltaX || e.deltaY) * u) / b.cam.z })
    else b.zoomAt(Math.exp(-Math.max(-150, Math.min(150, e.deltaY * u)) * 0.0016), p.x, p.y)
  }
  host.addEventListener('wheel', wheel, { signal, passive: false })
}
