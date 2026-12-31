import type { Color } from '../core/types'

export type Mode = 'light' | 'dark'
export const TINTS = ['neutral', 'red', 'green', 'purple', 'blue', 'yellow'] as const
export type Tint = (typeof TINTS)[number]
export const TINT_NAMES: Record<Mode, Record<Tint, string>> = {
  light: {
    neutral: 'Branco',
    red: 'Vermelho claro',
    green: 'Verde claro',
    purple: 'Roxo claro',
    blue: 'Azul claro',
    yellow: 'Amarelo claro',
  },
  dark: {
    neutral: 'Preto',
    red: 'Vermelho escuro',
    green: 'Verde escuro',
    purple: 'Roxo escuro',
    blue: 'Azul escuro',
    yellow: 'Amarelo escuro',
  },
}

interface Ui {
  board: string
  panel: string
  page: string
  text: string
  muted: string
  line: string
  hover: string
  accent: string
  on: string
  danger: string
  onaccent: string
}
export interface Theme {
  dark: boolean
  board: string
  grid: string
  accent: string
  ink: Record<Color, string>
  note: Record<Color, string>
  noteText: string
  ui: Ui
}

const INK: Record<Mode, Pick<Theme, 'dark' | 'ink' | 'note' | 'noteText'>> = {
  light: {
    dark: false,
    noteText: '#1d2823',
    ink: {
      ink: '#1d2823',
      red: '#d23b35',
      orange: '#d9711c',
      yellow: '#c79a06',
      green: '#23875a',
      blue: '#2767c9',
      purple: '#7a49c4',
      pink: '#cc4488',
    },
    note: {
      ink: '#e4e9e6',
      red: '#ffc9c2',
      orange: '#ffd8ad',
      yellow: '#ffe98a',
      green: '#c3ebc9',
      blue: '#c4defb',
      purple: '#ddd0f8',
      pink: '#fbcfe3',
    },
  },
  dark: {
    dark: true,
    noteText: '#17211c',
    ink: {
      ink: '#f1f5f2',
      red: '#ff8d83',
      orange: '#ffb066',
      yellow: '#f7d95e',
      green: '#86dba0',
      blue: '#8fc1ff',
      purple: '#c6a8ff',
      pink: '#ff9dcb',
    },
    note: {
      ink: '#cfd8d3',
      red: '#f5b0a8',
      orange: '#f5c48f',
      yellow: '#f3da72',
      green: '#a8d9b1',
      blue: '#a9cbee',
      purple: '#c9b8ec',
      pink: '#ecb6d0',
    },
  },
}
const theme = (mode: Mode, grid: string, ui: Ui): Theme => ({
  ...INK[mode],
  board: ui.board,
  accent: ui.accent,
  grid,
  ui,
})

const light = (h: number, s: number) => {
  const c = (sat: number, l: number) => `hsl(${h} ${sat}% ${l}%)`
  return theme('light', c(s * 0.5, 81), {
    board: c(s, 95),
    panel: c(s, 99),
    page: c(s * 0.8, 91),
    text: c(25, 13),
    muted: c(18, 33),
    line: c(s * 0.5, 83),
    hover: c(s, 94),
    accent: c(65, 30),
    on: c(s, 87),
    danger: '#b52d27',
    onaccent: '#fff',
  })
}
const dark = (h: number, s: number) => {
  const c = (sat: number, l: number) => `hsl(${h} ${sat}% ${l}%)`
  return theme('dark', c(s * 0.7, 27), {
    board: c(s, 15),
    panel: c(s * 0.9, 20),
    page: c(s, 11),
    text: c(20, 95),
    muted: c(16, 74),
    line: c(s * 0.7, 31),
    hover: c(s * 0.8, 26),
    accent: c(65, 74),
    on: c(s * 0.8, 36),
    danger: '#ff9d94',
    onaccent: c(45, 11),
  })
}

export const THEMES: Record<Mode, Record<Tint, Theme>> = {
  light: {
    neutral: theme('light', '#d3dbd6', {
      board: '#fbfcfb',
      panel: '#ffffff',
      page: '#eef2ef',
      text: '#1d2823',
      muted: '#5a6a62',
      line: '#d5ddd8',
      hover: '#edf2ef',
      accent: '#1c7a58',
      on: '#d9eee4',
      danger: '#b52d27',
      onaccent: '#fff',
    }),
    red: light(4, 80),
    green: light(140, 50),
    purple: light(265, 75),
    blue: light(212, 80),
    yellow: light(48, 90),
  },
  dark: {
    neutral: theme('dark', '#333333', {
      board: '#121212',
      panel: '#1f1f1f',
      page: '#0a0a0a',
      text: '#f3f3f3',
      muted: '#a8a8a8',
      line: '#383838',
      hover: '#2c2c2c',
      accent: '#7fd6ae',
      on: '#444444',
      danger: '#ff9d94',
      onaccent: '#10271d',
    }),
    red: dark(4, 38),
    green: theme('dark', '#35493f', {
      board: '#1d3029',
      panel: '#283f36',
      page: '#172720',
      text: '#f1f5f2',
      muted: '#a9bbb1',
      line: '#40584d',
      hover: '#335045',
      accent: '#7fd6ae',
      on: '#3f6757',
      danger: '#ff9d94',
      onaccent: '#10271d',
    }),
    purple: dark(265, 32),
    blue: dark(215, 42),
    yellow: dark(46, 42),
  },
}
