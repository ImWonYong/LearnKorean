import { useEffect, useImperativeHandle, useRef, type Ref } from 'react'
import type { Glyph } from '../hangul/compose'
import type { Pt, Stroke } from '../hangul/strokes'
import { dist, resample, strokeLength, StrokeTracer } from '../hangul/tracer'
import type { Settings, Stage } from '../store'

export interface BoardHandle {
  demo: () => void
  reset: () => void
  /** 혼자 쓰기를 마치고 본보기를 겹쳐 본다 */
  compare: () => void
}
interface Props {
  ref?: Ref<BoardHandle>
  glyph: Glyph
  stage: Stage
  tolerance: Settings['tolerance']
  thickness: Settings['thickness']
  /** 다 쓰면 글자가 통통 뛴다 */
  lively: boolean
  onStroke: () => void
  /** helped: 길을 보여 주는 도움을 받았는지 */
  onDone: (helped: boolean) => void
  onInk: (hasInk: boolean) => void
}

const COLOR = {
  grid: '#f3c9bd',
  guide: '#e9e3d6',
  current: '#ffe08a',
  path: '#b98a00',
  ink: '#24439b',
  marker: '#e8452c',
}
const TOLERANCE = { max: 0.18, wide: 0.14, normal: 0.1, narrow: 0.065 }
const STAGE_TOLERANCE = { trace: 1, dots: 1.2, start: 1.5, free: 1 }
const THICKNESS = { thin: 0.75, normal: 1, thick: 1.25 }
/** 이만큼 다시 해보면 안내선을 보여 준다 */
const TRIES_BEFORE_HELP = 2
/** 이만큼(ms) 가만히 있으면 손가락이 갈 길을 움직여 보여 준다 */
const IDLE_HINT = 7000

export function WritingBoard({ ref, glyph, stage, tolerance, thickness, lively, ...events }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const handle = useRef<BoardHandle | null>(null)
  const cb = useRef(events)
  cb.current = events
  useImperativeHandle(
    ref,
    () => ({
      demo: () => handle.current?.demo(),
      reset: () => handle.current?.reset(),
      compare: () => handle.current?.compare(),
    }),
    [],
  )

  useEffect(() => {
    const el = canvas.current!
    const g = el.getContext('2d')!
    const strokes = glyph.strokes.map((s) => resample(s))
    const tol = TOLERANCE[tolerance] * STAGE_TOLERANCE[stage]
    const weight = glyph.weight * THICKNESS[thickness]
    const inkWeight = Math.min(weight, 0.07)

    let size = 0
    let current = 0
    let tries = 0
    let helped = false
    let hint: number | null = null
    let idle = 0
    let tracer = new StrokeTracer(glyph.strokes[0]!, tol)
    let finished: Stroke[] = []
    let comparing = false
    let demo: { stroke: number; at: number } | null = null
    let frame = 0
    /** 화면에 닿아 있는 손가락과 그 자취. spent: 획을 마쳐 뗄 때까지 쉬는 손가락 */
    const fingers = new Map<number, { ink: Stroke; spent: boolean; end?: Pt; from: number; kept: number }>()

    const path = (s: Stroke, color: string, w: number, dash: number[] = []) => {
      if (!s.length) return
      g.strokeStyle = color
      g.lineWidth = w * size
      g.lineCap = 'round'
      g.lineJoin = 'round'
      g.setLineDash(dash.map((d) => d * size))
      g.beginPath()
      s.forEach((p, i) => (i ? g.lineTo(p.x * size, p.y * size) : g.moveTo(p.x * size, p.y * size)))
      if (s.length === 1) g.lineTo(s[0]!.x * size + 0.1, s[0]!.y * size)
      g.stroke()
      g.setLineDash([])
    }
    const marker = (p: Pt, label?: string) => {
      g.fillStyle = COLOR.marker
      g.strokeStyle = '#fff'
      g.lineWidth = size * 0.008
      g.beginPath()
      g.arc(p.x * size, p.y * size, size * 0.036, 0, Math.PI * 2)
      g.fill()
      g.stroke()
      if (label) {
        g.fillStyle = '#fff'
        g.font = `700 ${size * 0.042}px system-ui, sans-serif`
        g.textAlign = 'center'
        g.textBaseline = 'middle'
        g.fillText(label, p.x * size, p.y * size + size * 0.002)
      }
    }
    const arrow = (s: Stroke) => {
      const tip = s[s.length - 1]!
      const back = s[Math.max(0, s.length - 5)]!
      const a = Math.atan2(tip.y - back.y, tip.x - back.x)
      const r = 0.032
      const wing = (d: number): Pt => ({ x: tip.x - r * Math.cos(a + d), y: tip.y - r * Math.sin(a + d) })
      path([wing(0.6), tip, wing(-0.6)], COLOR.path, 0.011)
    }

    const draw = () => {
      frame = 0
      if (!size) return
      g.clearRect(0, 0, size, size)
      path([{ x: 0.5, y: 0.015 }, { x: 0.5, y: 0.985 }], COLOR.grid, 0.004, [0.014, 0.016])
      path([{ x: 0.015, y: 0.5 }, { x: 0.985, y: 0.5 }], COLOR.grid, 0.004, [0.014, 0.016])

      if (demo) {
        for (const s of strokes) path(s, COLOR.guide, weight)
        for (let i = 0; i < demo.stroke; i++) path(strokes[i]!, COLOR.ink, weight)
        const s = strokes[demo.stroke]
        if (s) {
          const n = Math.min(s.length, Math.floor(demo.at) + 1)
          path(s.slice(0, n), COLOR.ink, weight)
          marker(s[n - 1]!, String(demo.stroke + 1))
        }
        return
      }

      g.save()
      if (dance !== null) pose()
      if (stage === 'free') {
        if (comparing) for (const s of strokes) path(s, COLOR.current, weight)
        for (const s of finished) path(s, COLOR.ink, inkWeight)
        for (const f of fingers.values()) path(f.ink, COLOR.ink, inkWeight)
        g.restore()
        return
      }

      const complete = current >= strokes.length
      const now = strokes[current]
      const help = stage === 'trace' || tries >= TRIES_BEFORE_HELP
      if (stage === 'trace' && !complete) for (const s of strokes) path(s, COLOR.guide, weight)
      if (stage === 'dots' && !complete) for (const s of strokes) path(s, '#a89f8c', 0.012, [0.001, 0.03])
      if (now && help) path(now, COLOR.current, weight)

      if (stage === 'trace') {
        for (let i = 0; i < current; i++) path(strokes[i]!, COLOR.ink, weight)
        if (now && tracer.started) path(tracer.pts.slice(0, tracer.idx + 1), COLOR.ink, weight)
      } else {
        for (const s of finished) path(s, COLOR.ink, inkWeight)
        for (const f of fingers.values()) if (!f.spent) path(f.ink, COLOR.ink, inkWeight)
      }
      g.restore()
      if (complete || !now) return
      if (help) {
        const rest = now.slice(tracer.idx)
        path(rest, COLOR.path, 0.009, [0.001, 0.024])
        arrow(now)
      }
      if (help || !tracer.started || !fingers.size) marker(tracer.target, String(current + 1))
      if (hint !== null) {
        const p = now[Math.min(now.length - 1, Math.floor(hint))]!
        g.globalAlpha = 0.55
        g.fillStyle = COLOR.marker
        g.beginPath()
        g.arc(p.x * size, p.y * size, size * 0.055, 0, Math.PI * 2)
        g.fill()
        g.globalAlpha = 1
      }
    }
    const redraw = () => {
      if (!frame) frame = requestAnimationFrame(draw)
    }

    let hintTimer = 0
    const stopHint = () => {
      clearTimeout(idle)
      cancelAnimationFrame(hintTimer)
      hint = null
    }
    /** 한동안 쓰지 않으면 다음에 갈 길을 보여 준다 */
    const waitForHint = () => {
      stopHint()
      if (stage === 'free') return
      idle = window.setTimeout(() => {
        const s = strokes[current]
        if (!s || demo || fingers.size) return
        let last = performance.now()
        hint = tracer.idx
        const run = (t: number) => {
          if (hint === null) return
          hint += Math.max(0, Math.min(50, t - last)) * 0.04
          last = t
          redraw()
          if (hint >= s.length) waitForHint()
          else hintTimer = requestAnimationFrame(run)
        }
        hintTimer = requestAnimationFrame(run)
      }, IDLE_HINT)
    }

    let danceTimer = 0
    /** 춤을 시작한 때. 글자 모양이 흐트러지지 않게 글자 전체가 함께 뛴다 */
    let dance: number | null = null
    let beat = 0
    const stopDance = () => {
      cancelAnimationFrame(danceTimer)
      dance = null
    }
    const startDance = () => {
      if (!lively) return
      stopDance()
      dance = performance.now()
      const run = (t: number) => {
        if (dance === null) return
        beat = Math.max(0, t - dance) / 1000
        redraw()
        danceTimer = requestAnimationFrame(run)
      }
      danceTimer = requestAnimationFrame(run)
    }
    /** 뛰어오르고, 닿을 때 살짝 눌리고, 좌우로 기운다 */
    const pose = () => {
      const warm = Math.min(1, beat / 0.25)
      const phase = (beat / 0.62) % 1
      const up = Math.sin(Math.PI * phase)
      const squash = warm * 0.09 * (1 - up) ** 3
      const small = 1 - 0.1 * warm
      g.translate(size * 0.5, size * (0.92 - 0.075 * up * warm))
      g.rotate(0.06 * warm * Math.sin((beat / 1.24) * Math.PI * 2))
      g.scale(small * (1 + squash), small * (1 - squash))
      g.translate(-size * 0.5, -size * 0.92)
    }

    let demoTimer = 0
    const stopDemo = () => {
      cancelAnimationFrame(demoTimer)
      demo = null
      waitForHint()
      redraw()
    }
    const startDemo = () => {
      stopHint()
      cancelAnimationFrame(demoTimer)
      let last = performance.now()
      let pause = 0
      demo = { stroke: 0, at: 0 }
      const run = (t: number) => {
        if (!demo) return
        const dt = Math.max(0, Math.min(50, t - last))
        last = t
        if (pause > 0) pause -= dt
        else if (demo.stroke >= strokes.length) return stopDemo()
        else {
          demo.at += dt * 0.045
          if (demo.at >= strokes[demo.stroke]!.length - 1) {
            demo = { stroke: demo.stroke + 1, at: 0 }
            pause = demo.stroke >= strokes.length ? 900 : 350
          }
        }
        redraw()
        demoTimer = requestAnimationFrame(run)
      }
      demoTimer = requestAnimationFrame(run)
    }
    const reset = () => {
      stopDemo()
      stopDance()
      current = 0
      tries = 0
      helped = false
      finished = []
      comparing = false
      fingers.clear()
      tracer = new StrokeTracer(glyph.strokes[0]!, tol)
      cb.current.onInk(false)
      redraw()
    }
    handle.current = {
      demo: startDemo,
      reset,
      compare: () => {
        stopDemo()
        comparing = true
        startDance()
        redraw()
        cb.current.onDone(false)
      },
    }

    const at = (e: PointerEvent): Pt => {
      const r = el.getBoundingClientRect()
      return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }
    }
    const follow = (id: number) => {
      const f = fingers.get(id)
      if (!f || !tracer.done) return
      finished.push(f.ink)
      helped ||= tries >= TRIES_BEFORE_HELP
      f.spent = true
      f.end = tracer.pts[tracer.pts.length - 1]
      current++
      tries = 0
      const next = glyph.strokes[current]
      if (next) cb.current.onStroke()
      if (next) tracer = new StrokeTracer(next, tol)
      else {
        startDance()
        cb.current.onDone(helped)
      }
    }
    const active = () => (stage === 'free' ? !comparing : current < strokes.length)

    const down = (e: PointerEvent) => {
      e.preventDefault()
      if (demo) stopDemo()
      stopHint()
      if (!active()) return
      try {
        el.setPointerCapture(e.pointerId)
      } catch {
        // 이미 떨어진 손가락
      }
      const p = at(e)
      fingers.set(e.pointerId, { ink: [p], spent: false, from: tracer.idx, kept: 0 })
      if (stage === 'free') cb.current.onInk(true)
      else {
        tracer.down(p)
        follow(e.pointerId)
      }
      redraw()
    }
    const move = (e: PointerEvent) => {
      const f = fingers.get(e.pointerId)
      if (!f) return
      if (f.spent) {
        // 획의 끝까지는 자취를 이어 그려 준다
        const p = at(e)
        if (f.end && dist(p, f.end) < 0.07) f.ink.push(p)
        else if (f.end && dist(f.ink[f.ink.length - 1]!, f.end) < 0.07) f.end = undefined
        return redraw()
      }
      const list = e.getCoalescedEvents?.() ?? []
      for (const q of list.length ? list : [e]) {
        const p = at(q)
        f.ink.push(p)
        if (stage === 'free') continue
        // 손바닥이 함께 닿아도 자취가 섞이지 않게 손가락마다 이어 잰다
        tracer.down(f.ink[f.ink.length - 2]!)
        const before = tracer.idx
        tracer.move(p)
        if (tracer.idx > before) f.kept = f.ink.length
        follow(e.pointerId)
        if (f.spent) break
      }
      redraw()
    }
    const up = (e: PointerEvent) => {
      const f = fingers.get(e.pointerId)
      if (!f) return
      fingers.delete(e.pointerId)
      if (stage === 'free') finished.push(f.ink)
      else if (stage !== 'trace' && !f.spent && fingers.size === 0) {
        // 나아간 데까지는 남겨 두고, 멈춘 자리에서 이어 쓴다. 전혀 나아가지 못하면 도움을 늘린다
        if (tracer.idx > f.from) finished.push(f.ink.slice(0, f.kept))
        else if (strokeLength(f.ink) > 0.05) tries++
      }
      if (!fingers.size && current < strokes.length) waitForHint()
      redraw()
    }
    const block = (e: Event) => e.preventDefault()

    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    el.addEventListener('touchstart', block, { passive: false })
    el.addEventListener('touchmove', block, { passive: false })

    const ro = new ResizeObserver(() => {
      const dpr = Math.min(3, window.devicePixelRatio || 1)
      size = el.clientWidth
      el.width = el.height = Math.round(size * dpr)
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      redraw()
    })
    ro.observe(el)
    waitForHint()

    return () => {
      ro.disconnect()
      stopHint()
      stopDance()
      cancelAnimationFrame(frame)
      cancelAnimationFrame(demoTimer)
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
      el.removeEventListener('touchstart', block)
      el.removeEventListener('touchmove', block)
      handle.current = null
    }
  }, [glyph, stage, tolerance, thickness, lively])

  return <canvas ref={canvas} className="board" role="img" aria-label={`${glyph.text} 쓰는 칸`} />
}
