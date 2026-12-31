import { type Mode, THEMES, type Theme, TINTS, type Tint } from './palettes'

export interface Look {
  mode: Mode
  tint: Record<Mode, Tint>
  grid: Partial<Record<Mode, string>>
}
const looks = new WeakMap<Look, Theme>()
export function themeOf(l: Look): Theme {
  let t = looks.get(l)
  if (!t) {
    t = THEMES[l.mode][l.tint[l.mode]]
    const grid = l.grid[l.mode]
    if (grid) t = { ...t, grid }
    looks.set(l, t)
  }
  return t
}
export function loadLook(): Look {
  const m = localStorage.getItem('lousa:theme')
  const mode =
    m === 'light' || m === 'dark' ? m : matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  const tint: Look['tint'] = { light: 'neutral', dark: 'green' }
  const grid: Look['grid'] = {}
  try {
    const t = JSON.parse(localStorage.getItem('lousa:tint') ?? '{}')
    for (const k of ['light', 'dark'] as const) if (TINTS.includes(t[k])) tint[k] = t[k]
    const g = JSON.parse(localStorage.getItem('lousa:grid') ?? '{}')
    for (const k of ['light', 'dark'] as const) if (/^#[0-9a-f]{6}$/i.test(g[k])) grid[k] = g[k]
  } catch (e) {
    console.warn('Preferência de tema ilegível', e)
  }
  return { mode, tint, grid }
}
export function applyLook(l: Look) {
  const { dataset, style } = document.documentElement
  dataset.theme = l.mode
  for (const [k, v] of Object.entries(themeOf(l).ui)) style.setProperty(`--${k}`, v)
  localStorage.setItem('lousa:theme', l.mode)
  localStorage.setItem('lousa:tint', JSON.stringify(l.tint))
  localStorage.setItem('lousa:grid', JSON.stringify(l.grid))
}
