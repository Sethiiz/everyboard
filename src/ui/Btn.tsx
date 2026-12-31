import type { MouseEvent, ReactNode } from 'react'

export function Btn({
  label,
  on,
  children,
  ...p
}: {
  label: string
  on?: boolean
  children: ReactNode
  onClick(): void
  onContextMenu?(e: MouseEvent): void
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      className={on ? 'btn on' : 'btn'}
      aria-label={label}
      title={label}
      aria-pressed={on}
      onMouseDown={e => e.preventDefault()}
      {...p}
    >
      {children}
    </button>
  )
}
