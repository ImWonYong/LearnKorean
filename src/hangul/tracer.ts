import type { Pt, Stroke } from './strokes'

export const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y)

export const strokeLength = (s: Stroke) => {
  let n = 0
  for (let i = 1; i < s.length; i++) n += dist(s[i - 1]!, s[i]!)
  return n
}

/** 획을 일정한 간격의 점으로 다시 나눈다 */
export function resample(s: Stroke, gap = 0.01): Stroke {
  const total = strokeLength(s)
  const n = Math.max(2, Math.round(total / gap))
  const out: Stroke = [s[0]!]
  const step = total / n
  let acc = 0
  let next = step
  for (let i = 1; i < s.length; i++) {
    const a = s[i - 1]!
    const b = s[i]!
    const d = dist(a, b)
    while (d > 0 && next <= acc + d + 1e-9 && out.length < n) {
      const t = (next - acc) / d
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })
      next += step
    }
    acc += d
  }
  out.push(s[s.length - 1]!)
  return out
}

/**
 * 손가락이 획을 따라가는 정도를 잰다.
 * - 시작점 근처에서 출발해야 하고, 앞으로만 나아간다.
 * - 길에서 벗어나도 틀린 것으로 치지 않는다. 멈춘 자리에서 기다린다.
 */
export class StrokeTracer {
  readonly pts: Stroke
  readonly length: number
  idx = 0
  started = false
  private last: Pt | null = null
  private readonly tol: number
  private readonly gap: number

  constructor(stroke: Stroke, tolerance: number) {
    this.pts = resample(stroke)
    this.length = strokeLength(stroke)
    this.gap = this.length / (this.pts.length - 1)
    // 짧은 획은 끝점만 눌러도 완성되지 않도록 허용 범위를 줄인다
    this.tol = Math.min(tolerance, this.length * 0.5)
  }

  get done() {
    const left = (this.pts.length - 1 - this.idx) * this.gap
    return this.started && left <= Math.min(this.tol * 0.6, this.length * 0.15)
  }

  /** 다음에 손가락을 둘 자리 */
  get target(): Pt {
    return this.pts[this.idx]!
  }

  down(p: Pt) {
    this.last = null
    this.move(p)
  }

  move(p: Pt) {
    const from = this.last ?? p
    const steps = Math.max(1, Math.ceil(dist(from, p) / 0.01))
    for (let i = 1; i <= steps && !this.done; i++) {
      const t = i / steps
      this.sample({ x: from.x + (p.x - from.x) * t, y: from.y + (p.y - from.y) * t })
    }
    this.last = p
  }

  reset() {
    this.idx = 0
    this.started = false
    this.last = null
  }

  private sample(p: Pt) {
    if (!this.started) {
      if (dist(p, this.pts[0]!) > this.tol) return
      this.started = true
    }
    const reach = Math.min(this.tol * 1.5, this.length * 0.4)
    const end = Math.min(this.pts.length - 1, this.idx + Math.ceil(reach / this.gap))
    let best = -1
    let bestD = this.tol
    for (let i = this.idx; i <= end; i++) {
      const d = dist(p, this.pts[i]!)
      if (d <= bestD) {
        bestD = d
        best = i
      }
    }
    if (best > this.idx) this.idx = best
  }
}
