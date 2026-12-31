import { useEffect, useRef, useState } from 'react'

export function usePopover() {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    const prevent = (e: Event) => e.preventDefault()
    el?.addEventListener('contextmenu', prevent)
    return () => el?.removeEventListener('contextmenu', prevent)
  }, [])
  useEffect(() => {
    if (!open) return
    const out = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        setOpen(false)
      }
    }
    window.addEventListener('pointerdown', out, true)
    window.addEventListener('keydown', esc, true)
    return () => {
      window.removeEventListener('pointerdown', out, true)
      window.removeEventListener('keydown', esc, true)
    }
  }, [open])
  return { open, setOpen, ref }
}
