import { Grid3x3 } from 'lucide-react'
import { useBoard } from '../core/boardContext'
import { context2d } from '../core/canvas2d'
import { type Look, themeOf } from '../themes/look'
import { THEMES } from '../themes/palettes'
import { Btn } from './Btn'
import { ColorDots } from './Swatches'
import { usePopover } from './usePopover'

function hex(color: string) {
  const c = context2d()
  c.fillStyle = color
  return String(c.fillStyle)
}

export function GridButton({ look, setLook }: { look: Look; setLook(l: Look): void }) {
  const b = useBoard()
  const { open, setOpen, ref } = usePopover()
  const { mode } = look
  const value = hex(themeOf(look).grid)
  const pick = (c?: string) => {
    setLook({ ...look, grid: { ...look.grid, [mode]: c } })
    if (c && b.background === 'plain') b.setBackground('dots')
  }
  return (
    <div className="pop" ref={ref}>
      <Btn
        label="Trocar fundo: pontos, grade ou liso (botão direito: cor)"
        onContextMenu={() => setOpen(!open)}
        onClick={() =>
          b.setBackground(({ dots: 'grid', grid: 'plain', plain: 'dots' } as const)[b.background])
        }
      >
        <Grid3x3 size={18} />
      </Btn>
      {open && (
        <fieldset className="bar gridpick" aria-label="Cor dos pontos e da grade">
          <div>
            <ColorDots
              colors={THEMES[mode].neutral.ink}
              on={(_, v) => v === value}
              onPick={(_, v) => pick(v)}
            />
          </div>
          <label>
            Outra cor
            <input type="color" value={value} onChange={e => pick(e.target.value)} />
          </label>
          <button
            type="button"
            className="text"
            disabled={!look.grid[mode]}
            onMouseDown={e => e.preventDefault()}
            onClick={() => pick()}
          >
            Voltar à cor do tema
          </button>
        </fieldset>
      )}
    </div>
  )
}
