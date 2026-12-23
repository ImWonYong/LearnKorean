/** iPad에 들어 있는 한국어 음성으로 읽는다 */
export function speak(text: string) {
  try {
    const synth = window.speechSynthesis
    synth.cancel()
    const u = new SpeechSynthesisUtterance(text)
    u.lang = 'ko-KR'
    u.rate = 0.8
    synth.speak(u)
  } catch {
    // 음성을 지원하지 않는 기기
  }
}

let ctx: AudioContext | undefined
/** 획 하나를 마쳤을 때 나는 작은 소리 */
export function tick() {
  try {
    ctx ??= new AudioContext()
    void ctx.resume()
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    const t = ctx.currentTime
    o.frequency.value = 660
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.12, t + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25)
    o.connect(g).connect(ctx.destination)
    o.start(t)
    o.stop(t + 0.26)
  } catch {
    // 소리 없이 계속
  }
}
