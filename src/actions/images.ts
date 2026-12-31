import type { Board } from '../core/board'
import { type Pt, uid } from '../core/types'
import { storage } from '../storage'

const EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/gif': 'gif',
  'image/webp': 'webp',
  'image/svg+xml': 'svg',
}
const readUrl = (f: File) =>
  new Promise<string>((ok, no) => {
    const r = new FileReader()
    r.onload = () => ok(r.result as string)
    r.onerror = () => no(r.error)
    r.readAsDataURL(f)
  })
export async function addImages(b: Board, files: File[], at: Pt) {
  for (const f of files) {
    const ext = EXT[f.type]
    if (!ext) {
      b.notice = `Não consigo abrir "${f.name}": use PNG, JPG, GIF, WebP ou SVG.`
      b.emit()
      continue
    }
    try {
      const url = await readUrl(f)
      const im = new Image()
      im.src = url
      await im.decode()
      const src = await storage.writeAsset(url.slice(url.indexOf(',') + 1), ext)
      const iw = im.naturalWidth || 300
      const ih = im.naturalHeight || 200
      const u = b.unit
      const k = Math.min(1, 520 / Math.max(iw, ih)) * u
      const w = iw * k
      const h = ih * k
      b.insert(
        [
          {
            id: uid(),
            type: 'image',
            color: 'ink',
            src,
            x: at.x - w / 2,
            y: at.y - h / 2,
            w,
            h,
            ...(u !== 1 && { k: u }),
          },
        ],
        0,
        0,
      )
      at = { x: at.x + 40 * u, y: at.y + 40 * u }
    } catch (e) {
      b.notice = `Não consegui adicionar a imagem: ${e}`
      b.emit()
    }
  }
}
