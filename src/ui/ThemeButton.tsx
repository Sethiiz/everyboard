import { Moon, Sun } from 'lucide-react'
import type { Look } from '../themes/look'
import { THEMES, TINT_NAMES, TINTS } from '../themes/palettes'
import { Btn } from './Btn'
import { usePopover } from './usePopover'

export function ThemeButton({ look, setLook }: { look: Look; setLook(l: Look): void }) {
  const { open, setOpen, ref } = usePopover()
  const { mode, tint } = look
  return (
    <div className="pop theme" ref={ref}>
      <Btn
        label={`${mode === 'dark' ? 'Mudar para o tema claro' : 'Mudar para o tema escuro'} (botão direito: cores)`}
        onClick={() => setLook({ ...look, mode: mode === 'dark' ? 'light' : 'dark' })}
        onContextMenu={() => setOpen(!open)}
      >
        {mode === 'dark' ? <Moon size={18} /> : <Sun size={18} />}
      </Btn>
      {open && (
        <fieldset className="bar tints" aria-label="Cor do tema">
          {TINTS.map(t => (
            <button
              key={t}
              type="button"
              className={t === tint[mode] ? 'on' : undefined}
              aria-pressed={t === tint[mode]}
              onMouseDown={e => e.preventDefault()}
              onClick={() => setLook({ ...look, tint: { ...tint, [mode]: t } })}
            >
              <i style={{ background: THEMES[mode][t].board, borderColor: THEMES[mode][t].accent }} />
              {TINT_NAMES[mode][t]}
            </button>
          ))}
        </fieldset>
      )}
    </div>
  )
}
