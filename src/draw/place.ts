import type { Item, Rect } from '../core/types'
import { bounds } from '../geometry'
import { DEEP, type View } from './pieces'

export interface Placed {
  v: View
  b: Rect
  k: number
  u: number
  x: number
  y: number
  w: number
  h: number
  deep: boolean
  toX(x: number): number
  toY(y: number): number
}

export function place(i: Item, v: View): Placed {
  const b = bounds(i)
  const { k } = v
  const toX = (x: number) => (x - v.x) * k
  const toY = (y: number) => (y - v.y) * k
  const w = b.w * k
  const h = b.h * k
  return {
    v,
    b,
    k,
    u: i.k ?? 1,
    x: toX(b.x),
    y: toY(b.y),
    w,
    h,
    toX,
    toY,
    deep: Math.max(w, h, 'size' in i ? i.size * k : 0) > DEEP,
  }
}
