import { storage } from '../storage'

type Source = ImageBitmap | HTMLImageElement
interface Entry {
  blob: Blob
  side: number
  levels: Source[]
  full?: ImageBitmap
  pending?: Promise<void>
  used: number
}

const PREVIEW = 1024
const BUDGET = 64e6
const REST = 200
const images = new Map<string, Entry | 'loading' | 'error'>()
const waiting = new Map<string, Promise<void>>()
const wanted = new Map<string, Entry>()
let rest = 0
let clock = 0
let holds = 0

export const imageEvents = new EventTarget()
const changed = () => imageEvents.dispatchEvent(new Event('load'))
const MIME: Record<string, string> = { jpg: 'jpeg', svg: 'svg+xml' }
const sideOf = (s: Source) =>
  s instanceof ImageBitmap ? Math.max(s.width, s.height) : Number.POSITIVE_INFINITY

function close(e: Entry | 'loading' | 'error' | undefined) {
  if (typeof e !== 'object') return
  e.full?.close()
  for (const l of e.levels) if (l instanceof ImageBitmap) l.close()
}
export function clearImages() {
  for (const e of images.values()) close(e)
  images.clear()
  waiting.clear()
  wanted.clear()
}

async function shrink(from: Blob | ImageBitmap, w: number, h: number, side: number) {
  const k = side / Math.max(w, h)
  return createImageBitmap(from, {
    resizeWidth: Math.max(1, Math.round(w * k)),
    resizeHeight: Math.max(1, Math.round(h * k)),
    resizeQuality: 'high',
  })
}

async function open(src: string): Promise<Entry> {
  const ext = src.split('.').pop() ?? 'png'
  const type = `image/${MIME[ext] ?? ext}`
  const b64 = await storage.readAsset(src)
  const el = new Image()
  await new Promise((ok, no) => {
    el.onload = ok
    el.onerror = no
    el.src = `data:${type};base64,${b64}`
  })
  const { naturalWidth: w, naturalHeight: h } = el
  const side = Math.max(w, h)
  const blob = new Blob([Uint8Array.from(atob(b64), c => c.charCodeAt(0))], { type })
  if (ext === 'svg') return { blob, side: 0, levels: [el], used: 0 }
  try {
    const top = side > PREVIEW ? await shrink(blob, w, h, PREVIEW) : await createImageBitmap(blob)
    const levels = [top]
    for (let s = Math.min(side, PREVIEW) / 2; s >= 128; s /= 2)
      levels.unshift(await shrink(levels[0], w, h, s))
    return { blob, side, levels, used: 0 }
  } catch {
    return { blob, side: 0, levels: [el], used: 0 }
  }
}

function request(src: string) {
  let p = waiting.get(src)
  if (p) return p
  images.set(src, 'loading')
  const own: Promise<void> = open(src)
    .catch(() => 'error' as const)
    .then(e => {
      if (waiting.get(src) !== own) return close(e)
      images.set(src, e)
      changed()
    })
  p = own
  waiting.set(src, p)
  return p
}

function enlarge(src: string, e: Entry) {
  e.pending ??= createImageBitmap(e.blob)
    .then(full => {
      if (images.get(src) !== e) return full.close()
      e.full = full
      e.pending = undefined
      changed()
    })
    .catch(err => console.warn(`Não consegui abrir "${src}" no tamanho original`, err))
  return e.pending
}

function enlargeWanted() {
  for (const [src, e] of wanted) enlarge(src, e)
  wanted.clear()
}

const needsFull = (e: Entry, px: number) => e.side > PREVIEW && px > PREVIEW

export function loadImage(src: string, px: number): Source | 'loading' | 'error' {
  const e = images.get(src)
  if (!e) {
    request(src)
    return 'loading'
  }
  if (typeof e === 'string') return e
  if (needsFull(e, px)) {
    e.used = ++clock
    if (e.full) return e.full
    wanted.set(src, e)
    clearTimeout(rest)
    rest = window.setTimeout(enlargeWanted, REST)
  }
  return e.levels.find(l => sideOf(l) >= px) ?? e.levels[e.levels.length - 1]
}

export const imageClock = () => clock
export function trimImages(since: number) {
  for (const [src, e] of wanted) if (e.used <= since) wanted.delete(src)
  if (holds) return
  const old = [...images.values()].filter((e): e is Entry => typeof e === 'object' && !!e.full)
  let total = old.reduce((n, e) => n + (e.full ? e.full.width * e.full.height : 0), 0)
  for (const e of old.sort((a, b) => a.used - b.used)) {
    if (total <= BUDGET || e.used > since || !e.full) return
    total -= e.full.width * e.full.height
    e.full.close()
    e.full = undefined
  }
}

export async function withImages(list: { src: string; px: number }[], draw: () => void) {
  holds++
  try {
    for (const { src, px } of list) {
      await request(src)
      const e = images.get(src)
      if (typeof e === 'object' && needsFull(e, px) && !e.full) await enlarge(src, e)
    }
    draw()
  } finally {
    holds--
  }
}
