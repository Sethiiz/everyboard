import { BringToFront, Copy, PaintBucket, SendToBack, Trash2 } from 'lucide-react'
import { useBoard } from '../core/boardContext'
import type { Mode } from '../themes/palettes'
import { Btn } from './Btn'
import { Swatches } from './Swatches'

export function SelectionBar({ mode }: { mode: Mode }) {
  const b = useBoard()
  const r = b.selRect()
  const s = b.selected
  if (!r || b.editing || b.quick || b.tool !== 'select') return null
  const colors = new Set(s.map(i => i.color))
  const shapes = s.filter(i => i.type === 'shape')
  const { x, y, z } = b.cam
  const top = (r.y - y) * z - 58
  const half = 270
  const left = Math.max(half, Math.min(b.view.w - half, (r.x + r.w / 2 - x) * z))
  return (
    <div
      className="bar floating"
      role="toolbar"
      aria-label="Seleção"
      style={{ left, top: top > 64 ? top : Math.min(b.view.h - 150, Math.max(64, (r.y + r.h - y) * z + 14)) }}
    >
      {s.some(i => i.type !== 'image') && (
        <>
          <Swatches
            mode={mode}
            note={s.every(i => i.type === 'note')}
            value={colors.size === 1 ? [...colors][0] : undefined}
          />
          <hr />
        </>
      )}
      {shapes.length > 0 && (
        <Btn
          label="Preencher"
          on={shapes.every(i => i.type === 'shape' && i.fill)}
          onClick={() => {
            const f = !shapes.every(i => i.type === 'shape' && i.fill)
            b.update(b.sel, i => (i.type === 'shape' ? { ...i, fill: f } : i))
          }}
        >
          <PaintBucket size={18} />
        </Btn>
      )}
      <Btn label="Trazer para a frente (])" onClick={() => b.order(true)}>
        <BringToFront size={18} />
      </Btn>
      <Btn label="Enviar para trás ([)" onClick={() => b.order(false)}>
        <SendToBack size={18} />
      </Btn>
      <Btn label="Duplicar (Ctrl+D)" onClick={() => b.duplicate()}>
        <Copy size={18} />
      </Btn>
      <Btn label="Excluir (Delete)" onClick={() => b.remove()}>
        <Trash2 size={18} />
      </Btn>
    </div>
  )
}
