import { endEdit, nextNote, setText } from '../actions/edit'
import { useBoard } from '../core/boardContext'
import { FONT, LH, layout, nominal, textBox } from '../draw/text'
import type { Theme } from '../themes/palettes'

function focusAll(t: HTMLTextAreaElement | null) {
  t?.focus()
  t?.select()
}

export function Editor({ theme }: { theme: Theme }) {
  const b = useBoard()
  const i = b.items.find(i => i.id === b.editing)
  if (!i || !(i.type === 'note' || i.type === 'shape' || i.type === 'text')) return null
  const r = textBox(i)
  const l = layout(i)
  const { x, y, z } = b.cam
  const s = l.fs / nominal(i, l.fs)
  const shape = i.type === 'shape'
  const free = i.type === 'text'
  const off = shape ? Math.max(0, (r.h - l.h) / 2) : 0
  return (
    <textarea
      key={i.id}
      ref={focusAll}
      className="editor"
      value={i.text}
      spellCheck={false}
      aria-label="Texto do item"
      onChange={e => setText(b, i.id, e.target.value)}
      onBlur={() => {
        if (b.editing === i.id) endEdit(b)
      }}
      onKeyDown={e => {
        e.stopPropagation()
        if (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) {
          e.preventDefault()
          endEdit(b)
        }
        if (e.key === 'Tab') {
          e.preventDefault()
          nextNote(b, i.id)
        }
      }}
      style={{
        transform: `translate(${(r.x - x) * z}px, ${(r.y - y) * z}px) scale(${z * s})`,
        width: (free ? r.w + i.fs : r.w) / s,
        height: r.h / s + (free ? 4 : 0),
        paddingTop: off / s,
        font: `500 ${l.fs / s}px/${LH} ${FONT}`,
        textAlign: shape ? 'center' : 'left',
        whiteSpace: free ? 'pre' : 'pre-wrap',
        color: i.type === 'note' ? theme.noteText : shape ? theme.ink.ink : theme.ink[i.color],
      }}
    />
  )
}
