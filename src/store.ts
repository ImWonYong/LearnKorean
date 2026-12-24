import { useSyncExternalStore } from 'react'

export type Stage = 'trace' | 'dots' | 'start' | 'free'
export interface Settings {
  stage: Stage
  lockStage: boolean
  tolerance: 'max' | 'wide' | 'normal' | 'narrow'
  thickness: 'thin' | 'normal' | 'thick'
  sound: boolean
  stamp: boolean
  /** 다 쓰면 저절로 다음 글자로 */
  auto: 'off' | 'slow' | 'normal'
  /** 한 묶음을 잘 쓰면 저절로 다음 도움 단계로 */
  autoStage: boolean
  /** 다 쓴 글자와 그림이 움직이기 */
  motion: boolean
  rate: 'slowest' | 'slow' | 'normal'
  /** 고른 기기 음성의 voiceURI. 비어 있으면 알아서 고른다 */
  voice: string
}
export interface Saved {
  settings: Settings
  done: Record<string, number>
  words: string
}

const KEY = 'learnkorean.v1'
const EMPTY: Saved = {
  settings: { stage: 'trace', lockStage: false, tolerance: 'wide', thickness: 'normal', sound: true, stamp: true, auto: 'normal', autoStage: true, motion: true, rate: 'slow', voice: '' },
  done: {},
  words: '',
}

function load(): Saved {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Saved>
    return { ...EMPTY, ...s, settings: { ...EMPTY.settings, ...s.settings } }
  } catch {
    return EMPTY
  }
}

let state = load()
const listeners = new Set<() => void>()

export function update(patch: Partial<Saved>) {
  state = { ...state, ...patch }
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    // 저장이 막힌 환경에서도 연습은 계속할 수 있다
  }
  listeners.forEach((f) => f())
}
export const setSetting = (patch: Partial<Settings>) =>
  update({ settings: { ...state.settings, ...patch } })
export const markDone = (id: string) =>
  update({ done: { ...state.done, [id]: (state.done[id] ?? 0) + 1 } })

export const getSettings = () => state.settings

export const useSaved = () =>
  useSyncExternalStore(
    (f) => {
      listeners.add(f)
      return () => listeners.delete(f)
    },
    () => state,
  )
