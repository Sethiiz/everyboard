import { useEffect, useRef } from 'react'
import { thumbnail } from '../actions/export'
import { parse } from '../core/file'
import { imageEvents } from '../draw/images'
import { type BoardInfo, storage } from '../storage'
import type { Theme } from '../themes/palettes'

export function Thumb({ info, theme }: { info: BoardInfo; theme: Theme }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    let off = false
    let draw: (() => void) | undefined
    const io = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting) return
      io.disconnect()
      try {
        const [s] = await storage.read(info.name)
        const { items } = parse(s)
        await document.fonts.ready
        draw = () => {
          if (!off) thumbnail(canvas, items, theme)
        }
        if (off) return
        draw()
        imageEvents.addEventListener('load', draw)
      } catch (e) {
        console.warn(`Sem miniatura para "${info.name}"`, e)
      }
    })
    io.observe(canvas)
    return () => {
      off = true
      io.disconnect()
      if (draw) imageEvents.removeEventListener('load', draw)
    }
  }, [info.name, theme])
  return <canvas ref={ref} width={520} height={320} />
}
