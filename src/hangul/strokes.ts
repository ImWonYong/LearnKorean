/** 획 데이터. 모든 좌표는 0~1 상자 기준이며 y는 아래로 커진다. */
export interface Pt {
  x: number
  y: number
}
export type Stroke = Pt[]
export interface Box {
  x: number
  y: number
  w: number
  h: number
}

const line = (...n: number[]): Stroke => {
  const out: Stroke = []
  for (let i = 0; i < n.length; i += 2) out.push({ x: n[i]!, y: n[i + 1]! })
  return out
}

/** 2차 베지어 곡선 */
const curve = (a: Pt, c: Pt, b: Pt, steps = 24): Stroke =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps
    const u = 1 - t
    return {
      x: u * u * a.x + 2 * u * t * c.x + t * t * b.x,
      y: u * u * a.y + 2 * u * t * c.y + t * t * b.y,
    }
  })

/** 위에서 시작해 시계 반대 방향으로 도는 원 */
export const circle = (cx: number, cy: number, rx: number, ry: number, steps = 60): Stroke =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = -Math.PI / 2 - (i / steps) * Math.PI * 2
    return { x: cx + rx * Math.cos(a), y: cy + ry * Math.sin(a) }
  })

export const place = (strokes: Stroke[], b: Box): Stroke[] =>
  strokes.map((s) => s.map((p) => ({ x: b.x + p.x * b.w, y: b.y + p.y * b.h })))

const GIYEOK = line(0, 0, 1, 0, 1, 1)
/** '가'처럼 오른쪽에 모음이 올 때 왼쪽으로 휘는 ㄱ */
const GIYEOK_SLANT: Stroke = [
  { x: 0, y: 0 },
  ...curve({ x: 1, y: 0 }, { x: 0.95, y: 0.65 }, { x: 0.15, y: 1 }),
]
const JIEUT = (top: number): Stroke[] => {
  const h = 1 - top
  return [
    [{ x: 0.02, y: top }, ...curve({ x: 0.96, y: top }, { x: 0.6, y: top + h * 0.6 }, { x: 0, y: 1 })],
    line(0.6, top + h * 0.48, 1, 1),
  ]
}

const BASIC: Record<string, Stroke[]> = {
  ㄱ: [GIYEOK],
  ㄴ: [line(0, 0, 0, 1, 1, 1)],
  ㄷ: [line(0, 0, 1, 0), line(0, 0, 0, 1, 1, 1)],
  ㄹ: [line(0, 0, 1, 0, 1, 0.5), line(0, 0.5, 1, 0.5), line(0, 0.5, 0, 1, 1, 1)],
  ㅁ: [line(0, 0, 0, 1), line(0, 0, 1, 0, 1, 1), line(0, 1, 1, 1)],
  ㅂ: [line(0, 0, 0, 1), line(1, 0, 1, 1), line(0, 0.5, 1, 0.5), line(0, 1, 1, 1)],
  ㅅ: [
    curve({ x: 0.5, y: 0 }, { x: 0.42, y: 0.65 }, { x: 0, y: 1 }),
    line(0.46, 0.42, 1, 1),
  ],
  ㅇ: [circle(0.5, 0.5, 0.5, 0.5)],
  ㅈ: JIEUT(0),
  ㅊ: [line(0.3, 0, 0.7, 0), ...JIEUT(0.27)],
  ㅋ: [GIYEOK, line(0, 0.48, 1, 0.48)],
  ㅌ: [line(0, 0, 1, 0), line(0, 0.5, 1, 0.5), line(0, 0, 0, 1, 1, 1)],
  ㅍ: [line(0, 0, 1, 0), line(0.28, 0, 0.28, 1), line(0.72, 0, 0.72, 1), line(0, 1, 1, 1)],
  ㅎ: [line(0.3, 0, 0.7, 0), line(0, 0.25, 1, 0.25), circle(0.5, 0.73, 0.36, 0.27)],

  ㅏ: [line(0.3, 0, 0.3, 1), line(0.3, 0.48, 1, 0.48)],
  ㅑ: [line(0.3, 0, 0.3, 1), line(0.3, 0.35, 1, 0.35), line(0.3, 0.63, 1, 0.63)],
  ㅓ: [line(0, 0.48, 0.7, 0.48), line(0.7, 0, 0.7, 1)],
  ㅕ: [line(0, 0.35, 0.7, 0.35), line(0, 0.63, 0.7, 0.63), line(0.7, 0, 0.7, 1)],
  ㅗ: [line(0.5, 0, 0.5, 1), line(0, 1, 1, 1)],
  ㅛ: [line(0.32, 0, 0.32, 1), line(0.68, 0, 0.68, 1), line(0, 1, 1, 1)],
  ㅜ: [line(0, 0, 1, 0), line(0.5, 0, 0.5, 1)],
  ㅠ: [line(0, 0, 1, 0), line(0.32, 0, 0.32, 1), line(0.68, 0, 0.68, 1)],
  ㅡ: [line(0, 0.5, 1, 0.5)],
  ㅣ: [line(0.5, 0, 0.5, 1)],
  ㅐ: [line(0.1, 0, 0.1, 1), line(0.1, 0.48, 0.85, 0.48), line(0.85, 0, 0.85, 1)],
  ㅒ: [
    line(0.1, 0, 0.1, 1),
    line(0.1, 0.35, 0.85, 0.35),
    line(0.1, 0.63, 0.85, 0.63),
    line(0.85, 0, 0.85, 1),
  ],
  ㅔ: [line(0, 0.48, 0.45, 0.48), line(0.45, 0, 0.45, 1), line(1, 0, 1, 1)],
  ㅖ: [
    line(0, 0.35, 0.45, 0.35),
    line(0, 0.63, 0.45, 0.63),
    line(0.45, 0, 0.45, 1),
    line(1, 0, 1, 1),
  ],
}

/** 두 낱자를 나란히 쓰는 쌍자음과 겹받침 */
const PAIRS: Record<string, [string, string]> = {
  ㄲ: ['ㄱ', 'ㄱ'], ㄸ: ['ㄷ', 'ㄷ'], ㅃ: ['ㅂ', 'ㅂ'], ㅆ: ['ㅅ', 'ㅅ'], ㅉ: ['ㅈ', 'ㅈ'],
  ㄳ: ['ㄱ', 'ㅅ'], ㄵ: ['ㄴ', 'ㅈ'], ㄶ: ['ㄴ', 'ㅎ'], ㄺ: ['ㄹ', 'ㄱ'], ㄻ: ['ㄹ', 'ㅁ'],
  ㄼ: ['ㄹ', 'ㅂ'], ㄽ: ['ㄹ', 'ㅅ'], ㄾ: ['ㄹ', 'ㅌ'], ㄿ: ['ㄹ', 'ㅍ'], ㅀ: ['ㄹ', 'ㅎ'],
  ㅄ: ['ㅂ', 'ㅅ'],
}

/** 아래 모음 + 오른쪽 모음으로 된 모음 */
export const MIXED: Record<string, [string, string]> = {
  ㅘ: ['ㅗ', 'ㅏ'], ㅙ: ['ㅗ', 'ㅐ'], ㅚ: ['ㅗ', 'ㅣ'],
  ㅝ: ['ㅜ', 'ㅓ'], ㅞ: ['ㅜ', 'ㅔ'], ㅟ: ['ㅜ', 'ㅣ'], ㅢ: ['ㅡ', 'ㅣ'],
}

export function consonant(j: string, box: Box, slant = false): Stroke[] {
  const pair = PAIRS[j]
  if (pair) {
    const w = box.w * 0.42
    return [
      ...consonant(pair[0], { ...box, w }, slant),
      ...consonant(pair[1], { ...box, x: box.x + box.w - w, w }, slant),
    ]
  }
  if (j === 'ㅇ') {
    // 상자가 납작해도 동그라미가 지나치게 눌리지 않게 한다
    const w = Math.min(box.w, box.h * 1.3)
    const h = Math.min(box.h, box.w * 1.3)
    return place(BASIC.ㅇ!, { x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h })
  }
  let s = BASIC[j]
  if (!s) throw new Error(`모르는 자음: ${j}`)
  if (slant && j === 'ㄱ') s = [GIYEOK_SLANT]
  if (slant && j === 'ㅋ') s = [GIYEOK_SLANT, line(0, 0.5, 0.78, 0.46)]
  return place(s, box)
}

export function simpleVowel(j: string, box: Box): Stroke[] {
  const s = BASIC[j]
  if (!s) throw new Error(`모르는 모음: ${j}`)
  return place(s, box)
}

/** ㅝ, ㅞ의 오른쪽 부분은 가로획이 ㅜ보다 아래에 온다 */
export function loweredVowel(j: string, box: Box): Stroke[] {
  if (j === 'ㅓ') return place([line(0, 0.74, 0.7, 0.74), line(0.7, 0, 0.7, 1)], box)
  if (j === 'ㅔ')
    return place([line(0, 0.74, 0.45, 0.74), line(0.45, 0, 0.45, 1), line(1, 0, 1, 1)], box)
  return simpleVowel(j, box)
}
