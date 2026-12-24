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

/** 위에서 시작해 시계 반대 방향으로 도는 원 */
export const circle = (cx: number, cy: number, rx: number, ry: number, steps = 60): Stroke =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = -Math.PI / 2 - (i / steps) * Math.PI * 2
    return { x: cx + rx * Math.cos(a), y: cy + ry * Math.sin(a) }
  })

export const place = (strokes: Stroke[], b: Box): Stroke[] =>
  strokes.map((s) => s.map((p) => ({ x: b.x + p.x * b.w, y: b.y + p.y * b.h })))

/** 점들을 부드럽게 잇는 곡선 (Catmull-Rom) */
const smooth = (...n: number[]): Stroke => {
  const p = line(...n)
  const out: Stroke = [p[0]!]
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b, c, d] = [p[i - 1] ?? p[i]!, p[i]!, p[i + 1]!, p[i + 2] ?? p[i + 1]!]
    for (let k = 1; k <= 6; k++) {
      const t = k / 6
      const at = (v: 'x' | 'y') =>
        0.5 * (2 * b[v] + (c[v] - a[v]) * t + (2 * a[v] - 5 * b[v] + 4 * c[v] - d[v]) * t * t +
          (3 * b[v] - a[v] - 3 * c[v] + d[v]) * t * t * t)
      out.push({ x: at('x'), y: at('y') })
    }
  }
  return out
}

const GIYEOK = line(0, 0, 1, 0, 1, 1)
/** '가'처럼 오른쪽에 모음이 올 때 왼쪽으로 휘는 ㄱ */
const GIYEOK_SLANT: Stroke = [
  { x: 0.05, y: 0 },
  ...smooth(1, 0, 0.985, 0.12, 0.94, 0.28, 0.835, 0.445, 0.68, 0.61, 0.455, 0.78, 0, 1),
]
/** '고', '과'처럼 아래에 모음이 올 때 살짝 기우는 ㄱ */
const GIYEOK_LEAN: Stroke = [{ x: 0, y: 0 }, ...smooth(1, 0, 0.99, 0.4, 0.93, 1)]
/** ㅈ의 몸통. top은 가로획의 높이 */
const JIEUT = (top: number): Stroke[] => {
  const y = (v: number) => top + (1 - top) * v
  return [
    [{ x: 0.06, y: top }, ...smooth(0.86, y(0), 0.79, y(0.2), 0.69, y(0.39), 0.54, y(0.575), 0.35, y(0.755), 0, y(1))],
    smooth(0.6, y(0.5), 0.72, y(0.665), 0.85, y(0.79), 1, y(0.93)),
  ]
}

const BASIC: Record<string, Stroke[]> = {
  ㄱ: [GIYEOK],
  ㄴ: [line(0, 0, 0, 1, 1, 1)],
  ㄷ: [line(0, 0, 1, 0), line(0, 0, 0, 1, 1, 1)],
  ㄹ: [line(0, 0, 1, 0, 1, 0.5), line(0, 0.5, 1, 0.5), line(0, 0.5, 0, 1, 1, 1)],
  ㅁ: [line(0, 0, 0, 1), line(0, 0, 1, 0, 1, 1), line(0, 1, 1, 1)],
  ㅂ: [line(0, 0, 0, 1), line(1, 0, 1, 1), line(0, 0.48, 1, 0.48), line(0, 1, 1, 1)],
  ㅅ: [
    smooth(0.52, 0, 0.51, 0.19, 0.48, 0.38, 0.41, 0.56, 0.29, 0.74, 0.15, 0.88, 0, 1),
    smooth(0.48, 0.4, 0.58, 0.57, 0.71, 0.73, 0.85, 0.86, 1, 0.97),
  ],
  ㅇ: [circle(0.5, 0.5, 0.5, 0.5)],
  ㅈ: JIEUT(0),
  ㅊ: [line(0.25, 0, 0.68, 0), ...JIEUT(0.26)],
  ㅋ: [GIYEOK, line(0, 0.46, 1, 0.46)],
  ㅌ: [line(0, 0, 1, 0), line(0, 0.49, 1, 0.49), line(0, 0, 0, 1, 1, 1)],
  ㅍ: [line(0, 0, 1, 0), line(0.28, 0, 0.28, 1), line(0.72, 0, 0.72, 1), line(0, 1, 1, 1)],
  ㅎ: [line(0.27, 0, 0.73, 0), line(0, 0.27, 1, 0.27), circle(0.5, 0.74, 0.39, 0.26)],

  // 오른쪽 모음은 세로획의 위아래가, 아래 모음은 가로획의 양끝이 상자에 닿는다
  ㅏ: [line(0, 0, 0, 1), line(0, 0.44, 1, 0.44)],
  ㅑ: [line(0, 0, 0, 1), line(0, 0.31, 1, 0.31), line(0, 0.6, 1, 0.6)],
  ㅓ: [line(0, 0.42, 1, 0.42), line(1, 0, 1, 1)],
  ㅕ: [line(0, 0.26, 1, 0.26), line(0, 0.58, 1, 0.58), line(1, 0, 1, 1)],
  ㅗ: [line(0.5, 0, 0.5, 1), line(0, 1, 1, 1)],
  ㅛ: [line(0.28, 0, 0.28, 1), line(0.72, 0, 0.72, 1), line(0, 1, 1, 1)],
  ㅜ: [line(0, 0, 1, 0), line(0.5, 0, 0.5, 1)],
  ㅠ: [line(0, 0, 1, 0), line(0.31, 0, 0.31, 1), line(0.69, 0, 0.69, 1)],
  ㅡ: [line(0, 0.5, 1, 0.5)],
  ㅣ: [line(0.5, 0, 0.5, 1)],
  ㅐ: [line(0, 0, 0, 1), line(0, 0.45, 1, 0.45), line(1, 0, 1, 1)],
  ㅒ: [line(0, 0, 0, 1), line(0, 0.32, 1, 0.32), line(0, 0.59, 1, 0.59), line(1, 0, 1, 1)],
  ㅔ: [line(0, 0.42, 0.5, 0.42), line(0.5, 0, 0.5, 1), line(1, 0, 1, 1)],
  ㅖ: [line(0, 0.26, 0.5, 0.26), line(0, 0.57, 0.5, 0.57), line(0.5, 0, 0.5, 1), line(1, 0, 1, 1)],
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

/** slant: 오른쪽 모음 앞, lean: 아래 모음 위 */
export type Tilt = 'none' | 'lean' | 'slant'

export function consonant(j: string, box: Box, tilt: Tilt = 'none'): Stroke[] {
  const pair = PAIRS[j]
  if (j === 'ㅆ' || j === 'ㅉ') {
    // 앞 글자의 오른쪽 획은 뒤 글자에 닿기 전에 멈춘다
    const one = BASIC[pair![0]]!
    const first = [...one.slice(0, -1), one[one.length - 1]!.slice(0, 13)]
    // 두 가로획이 한 줄로 이어져 보이지 않게 사이를 둔다
    const second = j === 'ㅉ' ? [[{ x: 0.3, y: 0 }, ...one[0]!.slice(1)], one[1]!] : one
    return [
      ...place(first, { ...box, w: box.w * 0.56 }),
      ...place(second, { ...box, x: box.x + box.w * 0.38, w: box.w * 0.62 }),
    ]
  }
  if (j === 'ㄲ' && tilt === 'slant')
    return [
      ...place([GIYEOK_SLANT], { ...box, w: box.w * 0.46, h: box.h * 0.88 }),
      ...place([[{ x: 0.32, y: 0 }, ...GIYEOK_SLANT.slice(1)]], { ...box, x: box.x + box.w * 0.42, w: box.w * 0.58 }),
    ]
  if (pair) {
    const w = box.w * (j === 'ㅃ' ? 0.41 : 0.44)
    return [
      ...consonant(pair[0], { ...box, w }, tilt),
      ...consonant(pair[1], { ...box, x: box.x + box.w - w, w }, tilt),
    ]
  }
  if (j === 'ㅇ') {
    // 상자가 납작해도 동그라미가 지나치게 눌리지 않게 한다
    const w = Math.min(box.w, box.h * 2.2)
    const h = Math.min(box.h, box.w * 1.3)
    return place(BASIC.ㅇ!, { x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h })
  }
  let s = BASIC[j]
  if (!s) throw new Error(`모르는 자음: ${j}`)
  if (tilt === 'slant' && j === 'ㄱ') s = [GIYEOK_SLANT]
  if (tilt === 'lean' && j === 'ㄱ') s = [GIYEOK_LEAN]
  if (tilt === 'lean' && j === 'ㅋ') s = [GIYEOK_LEAN, line(0, 0.46, 0.98, 0.46)]
  if (tilt === 'slant' && j === 'ㅋ') s = [GIYEOK_SLANT, line(0, 0.42, 0.85, 0.42)]
  return place(s, box)
}

export function simpleVowel(j: string, box: Box, drop = 0): Stroke[] {
  let s = BASIC[j]
  if (!s) throw new Error(`모르는 모음: ${j}`)
  if (drop) s = s.map((k) => (k[0]!.y === k[1]!.y ? k.map((p) => ({ ...p, y: p.y + drop })) : k))
  return place(s, box)
}

export const narrowYo = (box: Box) =>
  place([line(0.26, 0, 0.26, 1), line(0.54, 0, 0.54, 1), line(0, 1, 1, 1)], box)

/** ㅝ, ㅞ의 오른쪽 부분은 가로획이 ㅜ보다 아래에 온다 */
export function loweredVowel(j: string, box: Box): Stroke[] {
  if (j === 'ㅓ') return place([line(0, 0.75, 1, 0.75), line(1, 0, 1, 1)], box)
  if (j === 'ㅔ')
    return place([line(0, 0.74, 0.5, 0.74), line(0.5, 0, 0.5, 1), line(1, 0, 1, 1)], box)
  return simpleVowel(j, box)
}
