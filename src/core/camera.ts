import type { Pt } from './types'

export interface Camera {
  x: number
  y: number
  z: number
}

const key = (name: string) => `lousa:cam:${name}`

export function loadCamera(name: string): Camera | null {
  try {
    const c = JSON.parse(localStorage.getItem(key(name)) ?? 'null')
    return Number.isFinite(c?.x) && Number.isFinite(c.y) && Number.isFinite(c.z) && c.z > 0
      ? { x: c.x, y: c.y, z: c.z }
      : null
  } catch {
    return null
  }
}

export function saveCamera(name: string, cam: Camera) {
  try {
    localStorage.setItem(key(name), JSON.stringify(cam))
  } catch (e) {
    console.warn('Não consegui guardar a posição do quadro', e)
  }
}

export const screenToWorld = (cam: Camera, sx: number, sy: number): Pt => ({
  x: cam.x + sx / cam.z,
  y: cam.y + sy / cam.z,
})
