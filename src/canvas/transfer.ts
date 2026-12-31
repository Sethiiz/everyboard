import { pasteFallback, pasteText } from '../actions/clipboard'
import { addImages } from '../actions/images'
import { screenToWorld } from '../core/camera'
import { typing } from './keyboard'
import type { Stage } from './stage'

const FALLBACK_MS = 150

export function listenTransfer(s: Stage, trap: HTMLElement, signal: AbortSignal) {
  const { b } = s
  let pasted = 0
  const at = () => screenToWorld(b.cam, s.mouse.x || b.view.w / 2, s.mouse.y || b.view.h / 2)

  const paste = (e: ClipboardEvent) => {
    if (typing(e.target)) return
    const files = [...(e.clipboardData?.files ?? [])]
    const text = e.clipboardData?.getData('text/plain') ?? ''
    e.preventDefault()
    if (!files.length && !text) return
    pasted++
    if (files.length) addImages(b, files, at())
    else pasteText(b, text, at())
  }
  const drop = (e: DragEvent) => {
    e.preventDefault()
    const files = [...(e.dataTransfer?.files ?? [])]
    if (files.length) addImages(b, files, s.world(e))
  }
  document.addEventListener('paste', paste, { signal })
  window.addEventListener('dragover', e => e.preventDefault(), { signal })
  window.addEventListener('drop', drop, { signal })

  return () => {
    const before = pasted
    trap.focus()
    setTimeout(() => {
      trap.blur()
      if (before === pasted) pasteFallback(b, at())
    }, FALLBACK_MS)
  }
}
