import { browser } from './browser'
import { disk } from './disk'

export type { BoardInfo } from './types'
export const isTauri = '__TAURI_INTERNALS__' in window
export const storage = isTauri ? disk : browser
