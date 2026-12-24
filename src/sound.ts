import { useEffect, useState } from 'react'
import { getRecording, hasRecording } from './recordings'
import { getSettings } from './store'

/** 다 쓰면 하는 칭찬. 선생님 목소리로 녹음할 수 있다 */
export const PRAISE = '참 잘했어요'

const RATE = { slowest: 0.35, slow: 0.55, normal: 0.8 }
/** iPad에 한국어로도 들어 있는, 기계음이 아주 강한 음성들 */
const ROBOTIC = /^(eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)\b/i

const quality = (v: SpeechSynthesisVoice) => {
  const name = `${v.name} ${v.voiceURI}`
  return /premium|프리미엄|고급/i.test(name) ? 3 : /enhanced|향상|고품질/i.test(name) ? 2 : /yuna|유나/i.test(name) ? 1 : 0
}

/** 쓸 만한 한국어 음성. 자연스러운 것부터 */
export function koreanVoices(): SpeechSynthesisVoice[] {
  try {
    return window.speechSynthesis
      .getVoices()
      .filter((v) => /^ko/i.test(v.lang) && !ROBOTIC.test(v.name))
      .sort((a, b) => quality(b) - quality(a))
  } catch {
    return []
  }
}

export function useKoreanVoices() {
  const [voices, setVoices] = useState(koreanVoices)
  useEffect(() => {
    const load = () => setVoices(koreanVoices())
    const synth = window.speechSynthesis
    synth?.addEventListener?.('voiceschanged', load)
    return () => synth?.removeEventListener?.('voiceschanged', load)
  }, [])
  return voices
}

const wait = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms))

let ctx: AudioContext | undefined
const audio = () => {
  ctx ??= new AudioContext()
  if (ctx.state !== 'running') void ctx.resume()
  return ctx
}

/** 무음 모드에서도 녹음이 들리게 한다. 마이크를 쓸 때는 풀어야 한다 */
export function setAudioMode(mode: 'playback' | 'auto') {
  const session = (navigator as { audioSession?: { type: string } }).audioSession
  if (session) session.type = mode
}

// iPad는 화면을 한 번 만진 뒤에만 소리를 낼 수 있다. 첫 손짓에 미리 풀어 둔다
addEventListener(
  'pointerup',
  () => {
    try {
      setAudioMode('playback')
      audio()
    } catch {
      // 소리 없이 계속
    }
  },
  { once: true },
)

let turn = 0
let playing: AudioBufferSourceNode | undefined
/** 말하는 동안 치워지면 끝났다는 신호가 오지 않아 붙잡아 둔다 */
let utterance: SpeechSynthesisUtterance | undefined

export function stopSpeaking() {
  turn++
  try {
    playing?.stop()
  } catch {
    // 이미 끝난 소리
  }
  playing = undefined
  try {
    const synth = window.speechSynthesis
    if (synth.speaking || synth.pending) synth.cancel()
  } catch {
    // 음성을 지원하지 않는 기기
  }
}

async function playRecording(text: string, mine: number) {
  const data = await getRecording(text)
  if (!data) return false
  const c = audio()
  const buffer = await c.decodeAudioData(data.slice(0))
  if (mine !== turn) return true
  const src = c.createBufferSource()
  src.buffer = buffer
  src.connect(c.destination)
  playing = src
  const ended = new Promise<void>((ok) => (src.onended = () => ok()))
  src.start()
  await Promise.race([ended, wait(buffer.duration * 1000 + 1500)])
  return true
}

/** 선생님 녹음이 있으면 녹음으로, 없으면 기기 음성으로 읽는다. 다 읽으면 끝난다 */
export async function speak(text: string): Promise<void> {
  const synth = window.speechSynthesis as SpeechSynthesis | undefined
  const busy = !!synth && (synth.speaking || synth.pending)
  stopSpeaking()
  const mine = turn
  if (hasRecording(text)) {
    try {
      if (await playRecording(text, mine)) return
    } catch {
      // 녹음을 못 틀면 기기 음성으로
    }
  }
  if (!synth) return
  // Safari는 멈춘 직후에 시킨 말을 빠뜨리곤 한다
  if (busy) await wait(120)
  if (mine !== turn) return
  const { voice, rate } = getSettings()
  const voices = koreanVoices()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'ko-KR'
  u.rate = RATE[rate]
  const chosen = voices.find((v) => v.voiceURI === voice) ?? voices[0]
  if (chosen) u.voice = chosen
  utterance = u
  let over = false
  u.onend = u.onerror = () => (over = true)
  try {
    synth.speak(u)
  } catch {
    return
  }
  // iPad는 끝났다는 신호를 빠뜨리기도 해서, 말하고 있는지도 직접 살핀다
  const begun = performance.now()
  let heard = false
  while (!over && mine === turn && performance.now() - begun < 2500 + text.length * 900) {
    await wait(60)
    if (synth.speaking) heard = true
    else if (heard || performance.now() - begun > 900) break
  }
  if (utterance === u) utterance = undefined
}

/** 획 하나를 마쳤을 때 나는 작은 소리 */
export function tick() {
  try {
    const c = audio()
    const o = c.createOscillator()
    const g = c.createGain()
    const t = c.currentTime
    o.frequency.value = 660
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.12, t + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25)
    o.connect(g).connect(c.destination)
    o.start(t)
    o.stop(t + 0.26)
  } catch {
    // 소리 없이 계속
  }
}
