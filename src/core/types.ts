export type Color = 'ink' | 'red' | 'orange' | 'yellow' | 'green' | 'blue' | 'purple' | 'pink'
export type ShapeKind = 'rect' | 'ellipse' | 'diamond'
interface Base {
  id: string
  color: Color
  k?: number
}
interface Box extends Base {
  x: number
  y: number
  w: number
  h: number
}
export interface Stroke extends Base {
  type: 'stroke'
  pts: number[]
  size: number
  marker?: boolean
}
export interface Note extends Box {
  type: 'note'
  text: string
}
export interface Text extends Box {
  type: 'text'
  text: string
  fs: number
}
export interface Shape extends Box {
  type: 'shape'
  kind: ShapeKind
  text: string
  size: number
  fill?: boolean
}
export interface Img extends Box {
  type: 'image'
  src: string
}
export interface Line extends Base {
  type: 'line'
  x1: number
  y1: number
  x2: number
  y2: number
  size: number
  arrow?: boolean
  from?: string
  to?: string
  bend?: [number, number]
}
export type Item = Stroke | Note | Text | Shape | Img | Line
export type BoxItem = Note | Text | Shape | Img
export type Background = 'dots' | 'grid' | 'plain'
export interface BoardFile {
  app: 'lousa'
  version: 1
  background: Background
  items: Item[]
}
export type Rect = { x: number; y: number; w: number; h: number }
export type Pt = { x: number; y: number }
export type Tool =
  'select' | 'pan' | 'pen' | 'marker' | 'eraser' | 'note' | 'text' | 'line' | 'arrow' | ShapeKind
export const COLORS: Color[] = ['ink', 'red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink']
export const uid = () => crypto.randomUUID().replaceAll('-', '').slice(0, 16)
