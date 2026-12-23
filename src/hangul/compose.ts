import { consonant, loweredVowel, MIXED, simpleVowel, type Box, type Stroke } from './strokes'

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

function vowelStrokes(j: string, below: Box, right: Box): Stroke[] {
  const mixed = MIXED[j]
  if (mixed) return [...simpleVowel(mixed[0], below), ...loweredVowel(mixed[1], right)]
  return simpleVowel(j, BELOW.includes(j) ? below : right)
}

/** 낱자 하나를 칸 가운데에 크게 */
export function jamoGlyph(j: string): Glyph {
  let strokes: Stroke[]
  if (JUNG.includes(j)) {
    strokes = MIXED[j]
      ? vowelStrokes(j, box(0.1, 0.5, 0.46, 0.26), box(0.64, 0.12, 0.26, 0.76))
      : vowelStrokes(j, box(0.12, 0.34, 0.76, 0.34), box(0.3, 0.12, 0.42, 0.76))
  } else strokes = consonant(j, box(0.2, 0.2, 0.6, 0.6))
  const crowded = j in MIXED || 'ㄲㄸㅃㅆㅉㅒㅖ'.includes(j)
  return { text: j, strokes, weight: crowded ? 0.08 : 0.115 }
}

export function syllableGlyph(ch: string): Glyph {
  const { cho, jung, jong } = decompose(ch)
  const mixed = jung in MIXED
  const below = BELOW.includes(jung)
  let c: Box, vb: Box, vr: Box
  let f = box(0.24, 0.66, 0.52, 0.25)
  if (jong) {
    vb = mixed ? box(0.08, 0.36, 0.5, 0.15) : box(0.09, 0.36, 0.82, 0.16)
    vr = mixed ? box(0.66, 0.07, 0.25, 0.5) : box(0.58, 0.07, 0.3, 0.5)
    c = below ? box(0.29, 0.07, 0.42, 0.22) : mixed ? box(0.14, 0.07, 0.38, 0.22) : box(0.11, 0.12, 0.37, 0.36)
  } else {
    vb = mixed ? box(0.08, 0.58, 0.5, 0.2) : box(0.09, 0.58, 0.82, 0.26)
    vr = mixed ? box(0.68, 0.08, 0.24, 0.84) : box(0.57, 0.08, 0.34, 0.84)
    c = below ? box(0.27, 0.12, 0.46, 0.36) : mixed ? box(0.13, 0.13, 0.4, 0.34) : box(0.09, 0.25, 0.38, 0.46)
  }
  if (jong && !below && !mixed) f = box(0.26, 0.66, 0.56, 0.25)
  const strokes = [
    ...consonant(cho, c, !below && !mixed),
    ...vowelStrokes(jung, vb, vr),
    ...(jong ? consonant(jong, f) : []),
  ]
  return { text: ch, strokes, weight: jong ? 0.06 : 0.075 }
}

export function glyphFor(ch: string): Glyph {
  return isSyllable(ch) ? syllableGlyph(ch) : jamoGlyph(ch)
}
