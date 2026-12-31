import { storage } from '../storage'

const images = new Map<string, HTMLImageElement | 'loading' | 'error'>()
export const imageEvents = new EventTarget()
export const clearImages = () => images.clear()
const MIME: Record<string, string> = { jpg: 'jpeg', svg: 'svg+xml' }
export function loadImage(src: string) {
  const im = images.get(src)
  if (im) return im
  images.set(src, 'loading')
  const done = (v: HTMLImageElement | 'error') => {
    images.set(src, v)
    imageEvents.dispatchEvent(new Event('load'))
  }
  storage
    .readAsset(src)
    .then(b64 => {
      const el = new Image()
      const ext = src.split('.').pop() ?? 'png'
      el.onload = () => done(el)
      el.onerror = () => done('error')
      el.src = `data:image/${MIME[ext] ?? ext};base64,${b64}`
    })
    .catch(() => done('error'))
  return 'loading' as const
}
