import type { Pt } from '../../core/types'

export type Mods = Pick<KeyboardEvent, 'shiftKey' | 'ctrlKey' | 'altKey'>

export interface Gesture {
  move(p: Pt, e: PointerEvent): void
  up?(p: Pt, e: PointerEvent): void
  cancel?(): void
  mods?(e: Mods): void
}
