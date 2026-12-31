import { type Background, COLORS, type Item } from './types'

type Raw = Record<string, unknown>

const TYPES = ['stroke', 'note', 'text', 'shape', 'image', 'line']
const KINDS = ['rect', 'ellipse', 'diamond']
const BACKGROUNDS = ['dots', 'grid', 'plain']

const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const size = (v: unknown) => num(v) && v >= 0
const positive = (v: unknown) => num(v) && v > 0
const str = (v: unknown): v is string => typeof v === 'string'
const optional = (v: unknown, ok: (v: unknown) => boolean) => v === undefined || ok(v)
const bool = (v: unknown) => typeof v === 'boolean'
const box = (i: Raw) => num(i.x) && num(i.y) && size(i.w) && size(i.h)
const points = (v: unknown) => Array.isArray(v) && v.length >= 2 && v.length % 2 === 0 && v.every(num)
const pair = (v: unknown) => Array.isArray(v) && v.length === 2 && v.every(num)
const fileName = (v: unknown) => str(v) && /^[^/\\]+$/.test(v)

const CHECKS: Record<string, (i: Raw) => boolean> = {
  stroke: i => points(i.pts) && size(i.size) && optional(i.marker, bool),
  note: i => box(i) && str(i.text),
  text: i => box(i) && str(i.text) && positive(i.fs),
  shape: i =>
    box(i) && str(i.text) && size(i.size) && KINDS.includes(i.kind as string) && optional(i.fill, bool),
  image: i => box(i) && fileName(i.src),
  line: i =>
    [i.x1, i.y1, i.x2, i.y2].every(num) &&
    size(i.size) &&
    optional(i.arrow, bool) &&
    optional(i.from, str) &&
    optional(i.to, str) &&
    optional(i.bend, pair),
}

export const knownType = (v: unknown) => TYPES.includes((v as Raw | null)?.type as string)

export function isItem(v: unknown): v is Item {
  if (!knownType(v)) return false
  const i = v as Raw
  return (
    str(i.id) &&
    i.id !== '' &&
    COLORS.includes(i.color as never) &&
    optional(i.k, positive) &&
    CHECKS[i.type as string](i)
  )
}

export const isBackground = (v: unknown): v is Background => BACKGROUNDS.includes(v as string)
