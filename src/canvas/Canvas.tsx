import { useEffect, useRef } from 'react'
import { useBoard } from '../core/boardContext'
import { imageEvents } from '../draw/images'
import { FONT } from '../draw/text'
import type { Theme } from '../themes/palettes'
import { Editor } from './Editor'
import { listenKeyboard } from './keyboard'
import { listenPointer } from './pointer'
import { Stage } from './stage'
import { listenTransfer } from './transfer'

export function Canvas({ theme }: { theme: Theme }) {
  const b = useBoard()
  const base = useRef<HTMLCanvasElement>(null)
  const over = useRef<HTMLCanvasElement>(null)
  const trap = useRef<HTMLDivElement>(null)
  const themeRef = useRef(theme)
  const stage = useRef<Stage | null>(null)

  useEffect(() => {
    const host = over.current?.parentElement
    if (!base.current || !over.current || !trap.current || !host) return
    const s = new Stage(b, base.current, over.current, themeRef)
    const ac = new AbortController()
    stage.current = s
    const unsubscribe = b.subscribe(() => {
      s.cursor()
      s.draw()
    })
    const observer = new ResizeObserver(() => {
      b.view = { w: host.clientWidth, h: host.clientHeight }
      b.emit()
    })
    observer.observe(host)
    imageEvents.addEventListener('load', s.redraw, { signal: ac.signal })
    document.fonts.load(`500 20px ${FONT}`).then(s.redraw)
    listenPointer(s, host, ac.signal)
    listenKeyboard(s, ac.signal, listenTransfer(s, trap.current, ac.signal))
    s.cursor()
    s.draw()
    return () => {
      ac.abort()
      unsubscribe()
      observer.disconnect()
      s.stop()
    }
  }, [b])

  useEffect(() => {
    themeRef.current = theme
    stage.current?.redraw()
  }, [theme])

  return (
    <>
      <canvas ref={base} />
      <canvas ref={over} className="over" />
      <div
        ref={trap}
        className="trap"
        contentEditable
        suppressContentEditableWarning
        aria-hidden
        tabIndex={-1}
      />
      <Editor theme={theme} />
    </>
  )
}
