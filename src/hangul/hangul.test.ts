import { describe, expect, it } from 'vitest'
import { LEVELS, parseWords } from '../lessons'
import { decompose, glyphFor, syllableGlyph } from './compose'
import { StrokeTracer, dist, strokeLength } from './tracer'

const count = (c: string) => glyphFor(c).strokes.length
const line = [{ x: 0.1, y: 0.5 }, { x: 0.9, y: 0.5 }]

describe('획', () => {
  it('자모의 획수가 맞다', () => {
    const want: Record<string, number> = {
      ㄱ: 1, ㄴ: 1, ㄷ: 2, ㄹ: 3, ㅁ: 3, ㅂ: 4, ㅅ: 2, ㅇ: 1, ㅈ: 2, ㅊ: 3, ㅋ: 2, ㅌ: 3, ㅍ: 4, ㅎ: 3,
      ㅏ: 2, ㅑ: 3, ㅓ: 2, ㅕ: 3, ㅗ: 2, ㅛ: 3, ㅜ: 2, ㅠ: 3, ㅡ: 1, ㅣ: 1,
      ㅃ: 8, ㅐ: 3, ㅔ: 3, ㅘ: 4, ㅞ: 5, ㅢ: 2,
    }
    for (const [j, n] of Object.entries(want)) expect([j, count(j)]).toEqual([j, n])
  })
  it('글자를 나눈다', () => {
    expect(decompose('닭')).toEqual({ cho: 'ㄷ', jung: 'ㅏ', jong: 'ㄺ' })
    expect(decompose('가')).toEqual({ cho: 'ㄱ', jung: 'ㅏ', jong: '' })
  })
  it('모든 한글 11,172자를 칸 안에 그리고 끝까지 따라 쓸 수 있는 획으로 만든다', () => {
    const bad: string[] = []
    for (let c = 0xac00; c <= 0xd7a3; c++) {
      const ch = String.fromCharCode(c)
      for (const s of syllableGlyph(ch).strokes) {
        const ok = s.every((p) => p.x >= 0.04 && p.x <= 0.96 && p.y >= 0.04 && p.y <= 0.96)
        if (!ok || strokeLength(s) < 0.05) {
          bad.push(ch)
          break
        }
      }
    }
    expect(bad.join('')).toBe('')
  })
})

describe('따라 쓰기', () => {
  it('모든 연습의 모든 획을 시작부터 끝까지 따라가면 완성된다', () => {
    for (const l of LEVELS) for (const g of l.groups) for (const it of g.items) for (const gl of it.glyphs)
      for (const s of gl.strokes) for (const tol of [0.06, 0.1, 0.27]) {
        const t = new StrokeTracer(s, tol)
        s.forEach((p, i) => (i ? t.move(p) : t.down(p)))
        if (!t.done) throw new Error(`${it.label}: 완성되지 않음 (${tol})`)
      }
  })
  it('어떤 획도 톡 누르는 것만으로는 완성되지 않는다', () => {
    for (const l of LEVELS) for (const g of l.groups) for (const it of g.items) for (const gl of it.glyphs)
      for (const s of gl.strokes) for (const q of s) {
        const t = new StrokeTracer(s, 0.27)
        t.down(q); t.move(q); t.move(q)
        if (t.done) throw new Error(`${it.label}: 누르기만 했는데 완성됨`)
      }
  })
  it('거꾸로 그으면 나아가지 않는다', () => {
    const t = new StrokeTracer(line, 0.1)
    t.down(line[1]!)
    t.move({ x: 0.4, y: 0.5 })
    expect(t.idx).toBe(0)
  })
  it('벗어났다가 멈춘 곳으로 돌아오면 이어서 쓴다', () => {
    const t = new StrokeTracer(line, 0.1)
    t.down(line[0]!); t.move({ x: 0.5, y: 0.5 }); t.move({ x: 0.5, y: 0.9 })
    const { idx, target } = t
    expect(dist(target, { x: 0.5, y: 0.5 })).toBeLessThan(0.12)
    t.down({ x: 0.9, y: 0.5 })
    expect(t.idx).toBe(idx)
    t.down({ x: 0.5, y: 0.5 }); t.move(line[1]!)
    expect(t.done).toBe(true)
  })
  it('조금 흔들려도 완성된다', () => {
    const t = new StrokeTracer(line, 0.1)
    t.down({ x: 0.1, y: 0.55 })
    for (let i = 1; i <= 40; i++) t.move({ x: 0.1 + i * 0.02, y: 0.5 + 0.07 * Math.sin(i) })
    expect(t.done).toBe(true)
  })
  it('동그라미는 한 바퀴를 돌아야 완성된다', () => {
    const s = glyphFor('ㅇ').strokes[0]!
    const t = new StrokeTracer(s, 0.15)
    t.down(s[0]!)
    expect(t.done).toBe(false)
    s.slice(0, 30).forEach((p) => t.move(p))
    expect(t.done).toBe(false)
  })
})

it('교사가 넣은 낱말에서 한글만 고른다', () => {
  expect(parseWords('민수, 학교\n abc 학교 ㅋㅋ 선생님')).toEqual(['민수', '학교', '선생님'])
})
