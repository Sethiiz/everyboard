import type { Pt } from '../../core/types'

const STEP = 4
const MAX_TAU = 220

export class Lag {
  tip: Pt
  private mid: Pt
  private target: Pt
  private time: number
  private readonly tau: number

  constructor(start: Pt, time: number, level: number) {
    this.tip = this.mid = this.target = start
    this.time = time
    this.tau = Math.max(1, MAX_TAU * (level / 100) ** 1.5)
  }

  advance(to: Pt, time: number, each: (p: Pt) => void) {
    const dt = Math.min(1000, Math.max(0, time - this.time))
    const from = this.target
    const n = Math.ceil(dt / STEP)
    const f = n && 1 - Math.exp(-dt / n / this.tau)
    for (let k = 1; k <= n; k++) {
      this.target = { x: from.x + ((to.x - from.x) * k) / n, y: from.y + ((to.y - from.y) * k) / n }
      this.mid = ease(this.mid, this.target, f)
      this.tip = ease(this.tip, this.mid, f)
      each(this.tip)
    }
    this.target = to
    this.time = Math.max(this.time, time)
  }

  get gap() {
    const d = (p: Pt) => Math.hypot(this.target.x - p.x, this.target.y - p.y)
    return Math.max(d(this.tip), d(this.mid))
  }

  finish(near: number, each: (p: Pt) => void) {
    for (let n = 0; n < 20 && this.gap > near; n++) this.advance(this.target, this.time + this.tau, each)
  }
}

const ease = (a: Pt, b: Pt, f: number): Pt => ({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f })
