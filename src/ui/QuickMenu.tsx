import { Circle, Diamond, type LucideIcon, Square } from 'lucide-react'
import { addLinked } from '../actions/links'
import { useBoard } from '../core/boardContext'
import type { ShapeKind } from '../core/types'
import { bounds, SIDES, sidePoint } from '../geometry'
import { Btn } from './Btn'

const LINKED: [ShapeKind, string, LucideIcon][] = [
  ['rect', 'Retângulo ligado', Square],
  ['ellipse', 'Elipse ligada', Circle],
  ['diamond', 'Losango ligado', Diamond],
]
export function QuickMenu() {
  const b = useBoard()
  const q = b.quick
  const i = q && b.items.find(i => i.id === q.id)
  if (!q || !i || b.editing || b.tool !== 'select') return null
  const p = sidePoint(bounds(i), q.side)
  const x = (p.x - b.cam.x) * b.cam.z
  const y = (p.y - b.cam.y) * b.cam.z
  let d = SIDES[q.side]
  const ox = x + d.x * 130
  const oy = y + d.y * 60
  if ((d.x && (ox < 0 || ox > b.view.w)) || (d.y && (oy < 0 || oy > b.view.h))) d = { x: -d.x, y: -d.y }
  return (
    <div
      className="quick"
      onPointerLeave={() => {
        b.quick = null
        b.emit()
      }}
      style={{
        left: x + d.x * 9,
        top: y + d.y * 9,
        transform: `translate(${(d.x - 1) * 50}%, ${(d.y - 1) * 50}%)`,
      }}
    >
      <div className="bar" role="toolbar" aria-label="Criar forma ligada">
        {LINKED.map(([k, label, Icon]) => (
          <Btn key={k} label={label} onClick={() => addLinked(b, q.id, q.side, k)}>
            <Icon size={18} />
          </Btn>
        ))}
      </div>
    </div>
  )
}
