import { glyphFor, isSyllable, type Glyph } from './hangul/compose'
import { circle, type Pt, type Stroke } from './hangul/strokes'

export type Motion = 'hop' | 'fly' | 'drive' | 'sway'

export interface Item {
  id: string
  label: string
  /** 소리 내어 읽을 말 */
  say: string
  picture?: string
  /** 그림이 움직이는 모습 */
  motion?: Motion
  glyphs: Glyph[]
}
export interface Group {
  name: string
  items: Item[]
}
export type LevelId = 'line' | 'consonant' | 'vowel' | 'syllable' | 'batchim' | 'word'
export interface Level {
  id: LevelId
  name: string
  hint: string
  cover: Glyph
  groups: Group[]
}

const p = (...n: number[]): Stroke => {
  const out: Pt[] = []
  for (let i = 0; i < n.length; i += 2) out.push({ x: n[i]!, y: n[i + 1]! })
  return out
}
const wave = Array.from({ length: 61 }, (_, i) => ({
  x: 0.1 + (0.8 * i) / 60,
  y: 0.5 - 0.17 * Math.sin((i / 60) * Math.PI * 4),
}))
const spiral = Array.from({ length: 121 }, (_, i) => {
  const t = i / 120
  const a = -Math.PI / 2 + t * Math.PI * 4.5
  const r = 0.03 + 0.36 * t
  return { x: 0.5 + r * Math.cos(a), y: 0.5 + r * Math.sin(a) }
})

const shape = (id: string, label: string, ...strokes: Stroke[]): Item => ({
  id: `line:${id}`,
  label,
  say: label,
  glyphs: [{ text: label, strokes, weight: 0.12 }],
})

const LINES: Group[] = [
  {
    name: '곧은 선',
    items: [
      shape('h', '가로선', p(0.12, 0.5, 0.88, 0.5)),
      shape('v', '세로선', p(0.5, 0.12, 0.5, 0.88)),
      shape('h3', '가로선 세 개', p(0.15, 0.22, 0.85, 0.22), p(0.15, 0.5, 0.85, 0.5), p(0.15, 0.78, 0.85, 0.78)),
      shape('v3', '세로선 세 개', p(0.22, 0.15, 0.22, 0.85), p(0.5, 0.15, 0.5, 0.85), p(0.78, 0.15, 0.78, 0.85)),
      shape('d1', '왼쪽으로 빗금', p(0.8, 0.15, 0.2, 0.85)),
      shape('d2', '오른쪽으로 빗금', p(0.2, 0.15, 0.8, 0.85)),
    ],
  },
  {
    name: '꺾은 선과 굽은 선',
    items: [
      shape('zig', '뾰족한 산', p(0.1, 0.72, 0.3, 0.28, 0.5, 0.72, 0.7, 0.28, 0.9, 0.72)),
      shape('wave', '물결', wave),
      shape('circle', '동그라미', circle(0.5, 0.5, 0.35, 0.35)),
      shape('spiral', '달팽이', spiral),
    ],
  },
  {
    name: '모양',
    items: [
      shape('square', '네모', p(0.18, 0.18, 0.18, 0.82), p(0.18, 0.18, 0.82, 0.18, 0.82, 0.82), p(0.18, 0.82, 0.82, 0.82)),
      shape('triangle', '세모', p(0.5, 0.15, 0.14, 0.82), p(0.5, 0.15, 0.86, 0.82), p(0.14, 0.82, 0.86, 0.82)),
    ],
  },
]

const NAMES: Record<string, string> = {
  ㄱ: '기역', ㄴ: '니은', ㄷ: '디귿', ㄹ: '리을', ㅁ: '미음', ㅂ: '비읍', ㅅ: '시옷',
  ㅇ: '이응', ㅈ: '지읒', ㅊ: '치읓', ㅋ: '키읔', ㅌ: '티읕', ㅍ: '피읖', ㅎ: '히읗',
  ㄲ: '쌍기역', ㄸ: '쌍디귿', ㅃ: '쌍비읍', ㅆ: '쌍시옷', ㅉ: '쌍지읒',
}
const VOWELS = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'
/** 모음은 'ㅇ'을 붙인 소리로 읽는다 (ㅏ → 아) */
const vowelSound = (j: string) => String.fromCharCode(0xac00 + 11 * 588 + VOWELS.indexOf(j) * 28)

const jamo = (chars: string): Item[] =>
  [...chars].map((c) => ({
    id: `jamo:${c}`,
    label: c,
    say: NAMES[c] ?? vowelSound(c),
    glyphs: [glyphFor(c)],
  }))
/** 뜻이 하나로 분명한 글자에만 그림을 붙인다 */
const PICTURES: Record<string, string> = {
  책: '📕', 약: '💊', 산: '⛰️', 문: '🚪', 손: '✋', 돈: '💰', 신: '👟', 달: '🌙', 물: '💧', 별: '⭐', 발: '🦶', 불: '🔥',
  곰: '🐻', 봄: '🌸', 밥: '🍚', 집: '🏠', 입: '👄', 컵: '🥤', 옷: '👕', 붓: '🖌️', 공: '⚽', 빵: '🍞', 종: '🔔',
}
const SWAY = '산문달별불봄종'
const syllables = (chars: string): Item[] =>
  [...chars].map((c) => ({
    id: `syl:${c}`,
    label: c,
    say: c,
    picture: PICTURES[c],
    motion: SWAY.includes(c) ? 'sway' : 'hop',
    glyphs: [glyphFor(c)],
  }))

export const wordItem = (word: string, picture?: string, motion?: Motion): Item => ({
  id: `word:${word}`,
  label: word,
  say: word,
  picture,
  motion,
  glyphs: [...word].map(glyphFor),
})

/** 교사가 입력한 글에서 쓸 수 있는 낱말만 고른다 */
export const parseWords = (text: string): string[] => [
  ...new Set(
    text
      .normalize('NFC')
      .split(/[\s,./]+/)
      .filter((w) => w.length > 0 && w.length <= 6 && [...w].every(isSyllable)),
  ),
]

const byVowel = (v: string): string => {
  const j = VOWELS.indexOf(v)
  return [0, 2, 3, 5, 6, 7, 9, 11, 12, 14, 15, 16, 17, 18]
    .map((c) => String.fromCharCode(0xac00 + c * 588 + j * 28))
    .join('')
}

const words = (list: string): Item[] =>
  list.split(' ').map((s) => {
    const [w, pic, motion] = s.split(':')
    return wordItem(w!, pic, motion as Motion | undefined)
  })

export const LEVELS: Level[] = [
  { id: 'line', name: '선 긋기', hint: '손가락 풀기', cover: LINES[1]!.items[1]!.glyphs[0]!, groups: LINES },
  {
    id: 'consonant', name: '자음', hint: '기역, 니은, 디귿', cover: glyphFor('ㄱ'),
    groups: [
      { name: '기본 자음', items: jamo('ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ') },
      { name: '쌍자음', items: jamo('ㄲㄸㅃㅆㅉ') },
    ],
  },
  {
    id: 'vowel', name: '모음', hint: '아, 야, 어, 여', cover: glyphFor('ㅏ'),
    groups: [
      { name: '기본 모음', items: jamo('ㅏㅑㅓㅕㅗㅛㅜㅠㅡㅣ') },
      { name: '어려운 모음', items: jamo('ㅐㅔㅒㅖㅘㅝㅙㅞㅚㅟㅢ') },
    ],
  },
  {
    id: 'syllable', name: '글자', hint: '받침 없는 글자', cover: glyphFor('나'),
    groups: [...'ㅏㅑㅓㅕㅗㅛㅜㅠㅡㅣ'].map((v) => ({ name: v, items: syllables(byVowel(v)) })),
  },
  {
    id: 'batchim', name: '받침 글자', hint: '받침 있는 글자', cover: glyphFor('산'),
    groups: [
      ['ㄱ', '국박떡목약책'], ['ㄴ', '산문눈손돈신'], ['ㄹ', '달물별발말불'], ['ㅁ', '곰밤봄잠김솜'],
      ['ㅂ', '밥집입컵탑삽'], ['ㅅ', '옷맛못빗붓깃'], ['ㅇ', '공강방콩빵종'],
    ].map(([name, s]) => ({ name: name!, items: syllables(s!) })),
  },
  {
    id: 'word', name: '낱말', hint: '그림 보고 쓰기', cover: glyphFor('집'),
    groups: [
      { name: '받침 없는 낱말', items: words('아이:👶 오이:🥒 우유:🥛 나비:🦋:fly 나무:🌳:sway 포도:🍇:sway 사과:🍎 토끼:🐰 모자:👒 기차:🚂:drive 바나나:🍌 코끼리:🐘') },
      { name: '받침 있는 낱말', items: words('곰:🐻 물:💧 집:🏠 달:🌙:sway 별:⭐:sway 책:📕 공:⚽ 딸기:🍓 수박:🍉 가방:🎒 당근:🥕 고양이:🐱 강아지:🐶 자동차:🚗:drive') },
    ],
  },
]
