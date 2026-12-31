import type { Item } from '../core/types'
import type { Theme } from '../themes/palettes'
import { drawImage, drawNote, drawShape } from './boxes'
import { drawLine, drawStroke } from './lines'
import type { View } from './pieces'
import { place } from './place'
import { drawText } from './text'

export function drawItem(c: CanvasRenderingContext2D, i: Item, t: Theme, v: View, editing?: string) {
  const p = place(i, v)
  c.lineCap = c.lineJoin = 'round'
  switch (i.type) {
    case 'stroke':
      return drawStroke(c, i, t, p)
    case 'line':
      return drawLine(c, i, t, p)
    case 'note':
      return drawNote(c, i, t, p, editing)
    case 'shape':
      return drawShape(c, i, t, p, editing)
    case 'image':
      return drawImage(c, i, t, p)
    case 'text':
      if (editing !== i.id) drawText(c, i, t.ink[i.color], v)
  }
}
