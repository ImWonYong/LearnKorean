import { useSyncExternalStore } from 'react'

/** 선생님 목소리. 읽을 말을 열쇠로 이 iPad의 IndexedDB에만 저장한다 */
let keys: ReadonlySet<string> = new Set()
const listeners = new Set<() => void>()
const setKeys = (next: Set<string>) => {
  keys = next
  listeners.forEach((f) => f())
}

let opening: Promise<IDBDatabase> | undefined
const open = () =>
  (opening ??= new Promise<IDBDatabase>((ok, fail) => {
    const r = indexedDB.open('learnkorean', 1)
    r.onupgradeneeded = () => r.result.createObjectStore('voice')
    r.onsuccess = () => ok(r.result)
    r.onerror = () => fail(r.error)
  }))

async function run<T>(mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const tx = (await open()).transaction('voice', mode)
  const req = work(tx.objectStore('voice'))
  return new Promise((ok, fail) => {
    tx.oncomplete = () => ok(req.result)
    tx.onerror = tx.onabort = () => fail(tx.error)
  })
}

run('readonly', (s) => s.getAllKeys())
  .then((all) => setKeys(new Set(all as string[])))
  .catch(() => {
    // 저장소를 쓸 수 없으면 기기 음성으로 읽는다
  })

export const hasRecording = (text: string) => keys.has(text)
export const getRecording = (text: string) =>
  run('readonly', (s) => s.get(text) as IDBRequest<ArrayBuffer | undefined>)

export async function saveRecording(text: string, sound: ArrayBuffer) {
  await run('readwrite', (s) => s.put(sound, text))
  setKeys(new Set(keys).add(text))
  // 오래 쓰지 않아도 지우지 말아 달라고 브라우저에 요청한다
  void navigator.storage?.persist?.()
}
export async function deleteRecording(text: string) {
  await run('readwrite', (s) => s.delete(text))
  const next = new Set(keys)
  next.delete(text)
  setKeys(next)
}

export const useRecordings = () =>
  useSyncExternalStore(
    (f) => {
      listeners.add(f)
      return () => listeners.delete(f)
    },
    () => keys,
  )
