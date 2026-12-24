import layoutJson from './layout.json'
import { consonant, loweredVowel, MIXED, narrowYo, simpleVowel, type Box, type Stroke } from './strokes'

const CHO = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ']
const JUNG = [...'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ']
const JONG = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ']
const BELOW = 'ㅗㅛㅜㅠㅡ'

export interface Glyph {
  text: string
  strokes: Stroke[]
  /** 안내선 굵기(칸 크기 대비) */
  weight: number
}

const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h })

export const isSyllable = (ch: string) => /^[가-힣]$/.test(ch)

export function decompose(ch: string): { cho: string; jung: string; jong: string } {
  if (!isSyllable(ch)) throw new Error(`한글 글자가 아님: ${ch}`)
  const n = ch.charCodeAt(0) - 0xac00
  return {
    cho: CHO[Math.floor(n / 588)]!,
    jung: JUNG[Math.floor((n % 588) / 28)]!,
    jong: JONG[n % 28]!,
  }
}

/** drop: 받침이 있으면 오른쪽 모음의 가로획이 조금 내려온다 */
function vowelStrokes(j: string, below: Box, right: Box, drop = 0, afterGiyeok = false): Stroke[] {
  const mixed = MIXED[j]
  // '교'에서 ㄱ의 내려오는 획과 부딪치지 않게 세로획을 왼쪽으로 모은다
  if (j === 'ㅛ' && afterGiyeok) return narrowYo(below)
  if (mixed) return [...simpleVowel(mixed[0], below), ...(mixed[0] === 'ㅜ' ? loweredVowel(mixed[1], right) : simpleVowel(mixed[1], right, drop))]
  return BELOW.includes(j) ? simpleVowel(j, below) : simpleVowel(j, right, drop)
}

/** 낱자 하나를 칸 가운데에 크게 */
export function jamoGlyph(j: string): Glyph {
  let strokes: Stroke[]
  if (JUNG.includes(j)) {
    strokes = MIXED[j]
      ? vowelStrokes(j, box(0.1, 0.5, 0.46, 0.26), box(0.64, 0.12, 0.26, 0.76))
      : vowelStrokes(j, box(0.12, 0.34, 0.76, 0.34), box(0.3, 0.12, 0.42, 0.76))
  } else strokes = consonant(j, 'ㄲㄸㅃㅆㅉ'.includes(j) ? box(0.12, 0.2, 0.76, 0.6) : box(0.2, 0.2, 0.6, 0.6))
  const crowded = j in MIXED || 'ㄲㄸㅃㅆㅉㅒㅖ'.includes(j)
  return { text: j, strokes, weight: crowded ? 0.08 : 0.115 }
}

type Cell = number[] | null
/** [x, y, 너비, 높이] (천분율). 나눔고딕에서 잰 자모의 자리 */
const layout = layoutJson as unknown as {
  cho: Cell[][][]
  below: Cell[][][]
  right: Cell[][]
  jong: Cell[][]
}

/** 받침의 높이에 따라 초성 자리가 달라진다 (tools/measure_layout.py와 같은 분류) */
const jongClass = (j: string) => (!j ? 0 : j === 'ㄴ' ? 1 : 'ㄱㅋㅅ'.includes(j) ? 2 : 'ㅁㅂㅇㄷㅈㅍ'.includes(j) ? 3 : 'ㅊㅎ'.includes(j) ? 5 : 'ㄶㅀ'.includes(j) ? 6 : 4)

const at = (b: number[] | null | undefined): Box => {
  if (!b) return box(0, 0, 0, 0)
  const [x, y, w, h] = b.map((v) => v / 1000)
  return box(x!, y!, w!, h!)
}

export function syllableGlyph(ch: string): Glyph {
  const { cho, jung, jong } = decompose(ch)
  const [c, j, t] = [CHO.indexOf(cho), JUNG.indexOf(jung), JONG.indexOf(jong)]
  const k = jongClass(jong)
  const c0 = at(layout.cho[c]![j]![k])
  const below = at(layout.below[c]![j]![k])
  if ('ㅗㅛㅘㅙㅚ'.includes(jung) && !'ㄱㄲㅋㅅㅆㅈㅉㅊ'.includes(cho)) {
    // ㅗ의 세로획이 초성 안으로 들어가지 않게 한다
    const top = Math.max(below.y, c0.y + c0.h)
    below.h -= top - below.y
    below.y = top
  }
  const strokes = [
    ...consonant(cho, c0, BELOW.includes(jung) || jung in MIXED ? 'lean' : 'slant'),
    ...vowelStrokes(jung, below, at(layout.right[j]![t]), jong ? 0.08 : 0, 'ㄱㄲㅋ'.includes(cho)),
    ...(jong ? consonant(jong, at(layout.jong[t]![j])) : []),
  ]
  return { text: ch, strokes, weight: jong ? 0.06 : 0.07 }
}

export function glyphFor(ch: string): Glyph {
  return isSyllable(ch) ? syllableGlyph(ch) : jamoGlyph(ch)
}
