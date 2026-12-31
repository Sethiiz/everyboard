import { useBoard } from '../core/boardContext'
import { COLORS, type Color } from '../core/types'
import { type Mode, THEMES } from '../themes/palettes'
import { Btn } from './Btn'

const COLOR_NAMES: Record<Color, string> = {
  ink: 'Padrão',
  red: 'Vermelho',
  orange: 'Laranja',
  yellow: 'Amarelo',
  green: 'Verde',
  blue: 'Azul',
  purple: 'Roxo',
  pink: 'Rosa',
}

interface DotsProps {
  colors: Record<Color, string>
  on(c: Color, value: string): boolean
  onPick(c: Color, value: string): void
  hint?(n: number): string
}

export function ColorDots({ colors, on, onPick, hint }: DotsProps) {
  return COLORS.map((c, n) => (
    <button
      key={c}
      type="button"
      className={on(c, colors[c]) ? 'swatch on' : 'swatch'}
      style={{ background: colors[c] }}
      aria-label={COLOR_NAMES[c]}
      title={COLOR_NAMES[c] + (hint?.(n) ?? '')}
      aria-pressed={on(c, colors[c])}
      onMouseDown={e => e.preventDefault()}
      onClick={() => onPick(c, colors[c])}
    />
  ))
}

export function Swatches({ value, note, mode }: { value?: Color; note?: boolean; mode: Mode }) {
  const b = useBoard()
  const t = THEMES[mode].neutral
  return (
    <ColorDots
      colors={note ? t.note : t.ink}
      on={c => c === value}
      onPick={c => b.setColor(c)}
      hint={n => ` (${n + 1})`}
    />
  )
}

export function Sizes({ value }: { value?: number }) {
  const b = useBoard()
  return (
    <>
      {[2, 4, 8, 14].map((s, k) => (
        <Btn
          key={s}
          label={['Fino', 'Médio', 'Grosso', 'Muito grosso'][k]}
          on={value === s}
          onClick={() => b.setSize(s)}
        >
          <i className="dot" style={{ width: s + 3, height: s + 3 }} />
        </Btn>
      ))}
    </>
  )
}
