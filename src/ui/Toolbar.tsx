import {
  ArrowUpRight,
  Circle,
  Diamond,
  Eraser,
  Hand,
  Highlighter,
  ImagePlus,
  type LucideIcon,
  MousePointer2,
  Pen,
  Redo2,
  Slash,
  Square,
  StickyNote,
  Type,
  Undo2,
} from 'lucide-react'
import { useRef } from 'react'
import { endEdit } from '../actions/edit'
import { addImages } from '../actions/images'
import { useBoard } from '../core/boardContext'
import { screenToWorld } from '../core/camera'
import type { Tool } from '../core/types'
import type { Mode } from '../themes/palettes'
import { Btn } from './Btn'
import { Smoothing } from './Smoothing'
import { Sizes, Swatches } from './Swatches'

const TOOLS: [Tool, string, string, LucideIcon][][] = [
  [
    ['select', 'Selecionar', 'V', MousePointer2],
    ['pan', 'Mover o quadro', 'H', Hand],
  ],
  [
    ['pen', 'Caneta', 'P', Pen],
    ['marker', 'Marca-texto', 'M', Highlighter],
    ['eraser', 'Borracha', 'E', Eraser],
  ],
  [
    ['note', 'Post-it', 'N', StickyNote],
    ['text', 'Texto', 'T', Type],
  ],
  [
    ['rect', 'Retângulo', 'R', Square],
    ['ellipse', 'Elipse', 'O', Circle],
    ['diamond', 'Losango', 'D', Diamond],
    ['line', 'Linha', 'L', Slash],
    ['arrow', 'Seta', 'A', ArrowUpRight],
  ],
]

export function Toolbar({ mode }: { mode: Mode }) {
  const b = useBoard()
  const file = useRef<HTMLInputElement>(null)
  const colored = !['select', 'pan', 'eraser'].includes(b.tool)
  const sized = colored && b.tool !== 'note' && b.tool !== 'text'
  return (
    <div className="bottom">
      {colored && (
        <div className="bar" role="toolbar" aria-label="Opções da ferramenta">
          <Swatches
            mode={mode}
            note={b.tool === 'note' || (b.tool === 'marker' && mode === 'light')}
            value={b.tool === 'marker' ? b.markerColor : b.tool === 'note' ? b.noteColor : b.color}
          />
          {sized && (
            <>
              <hr />
              <Sizes value={b.size} />
            </>
          )}
          {(b.tool === 'pen' || b.tool === 'marker') && (
            <>
              <hr />
              <Smoothing />
            </>
          )}
        </div>
      )}
      <div className="bar main" role="toolbar" aria-label="Ferramentas">
        {TOOLS.map((g, k) => (
          <div className="group" key={g[0][0]}>
            {k > 0 && <hr />}
            {g.map(([t, label, key, Icon]) => (
              <Btn
                key={t}
                label={`${label} (${key})`}
                on={b.tool === t}
                onClick={() => {
                  endEdit(b)
                  b.setTool(t)
                }}
              >
                <Icon size={20} />
              </Btn>
            ))}
          </div>
        ))}
        <Btn label="Imagem" onClick={() => file.current?.click()}>
          <ImagePlus size={20} />
        </Btn>
        <input
          ref={file}
          type="file"
          hidden
          multiple
          accept="image/png,image/jpeg,image/gif,image/webp,image/svg+xml"
          onChange={e => {
            addImages(b, [...(e.target.files ?? [])], screenToWorld(b.cam, b.view.w / 2, b.view.h / 2))
            e.target.value = ''
          }}
        />
        <hr />
        <Btn label="Desfazer (Ctrl+Z)" disabled={!b.canUndo} onClick={() => b.undo()}>
          <Undo2 size={20} />
        </Btn>
        <Btn label="Refazer (Ctrl+Y)" disabled={!b.canRedo} onClick={() => b.redo()}>
          <Redo2 size={20} />
        </Btn>
      </div>
    </div>
  )
}
