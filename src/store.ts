import { useSyncExternalStore } from 'react'

export type Stage = 'trace' | 'dots' | 'start' | 'free'
export interface Settings {
  stage: Stage
  lockStage: boolean
  tolerance: 'wide' | 'normal' | 'narrow'
  thickness: 'thin' | 'normal' | 'thick'
  sound: boolean
  stamp: boolean
}
export interface Saved {
  settings: Settings
  done: Record<string, number>
  words: string
}

const KEY = 'learnkorean.v1'
const EMPTY: Saved = {
  settings: { stage: 'trace', lockStage: false, tolerance: 'wide', thickness: 'normal', sound: true, stamp: true },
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

export const useSaved = () =>
  useSyncExternalStore(
    (f) => {
      listeners.add(f)
      return () => listeners.delete(f)
    },
    () => state,
  )
