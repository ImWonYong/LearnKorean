import { useEffect, useRef, useState } from 'react'
import type { Level } from '../lessons'
import { deleteRecording, saveRecording, useRecordings } from '../recordings'
import { PRAISE, setAudioMode, speak, stopSpeaking } from '../sound'

/** 한 번에 녹음할 수 있는 가장 긴 시간 */
const LIMIT = 6000

export function Recorder({ levels, onBack }: { levels: Level[]; onBack: () => void }) {
  const saved = useRecordings()
  const [tab, setTab] = useState(0)
  const [active, setActive] = useState<string | null>(null)
  const [error, setError] = useState('')
  const stream = useRef<MediaStream | null>(null)
  const recorder = useRef<MediaRecorder | null>(null)

  useEffect(
    () => () => {
      stopSpeaking()
      if (recorder.current?.state === 'recording') recorder.current.stop()
      stream.current?.getTracks().forEach((t) => t.stop())
      setAudioMode('playback')
    },
    [],
  )

  const tabs = [
    { name: '칭찬', texts: [{ say: PRAISE, label: '' }] },
    ...levels.map((l) => ({
      name: l.name,
      texts: l.groups.flatMap((g) => g.items.map((i) => ({ say: i.say, label: i.label === i.say ? '' : i.label }))),
    })),
  ]

  const start = async (say: string) => {
    stopSpeaking()
    setError('')
    setActive(say)
    try {
      setAudioMode('auto')
      if (!stream.current?.active) stream.current = await navigator.mediaDevices.getUserMedia({ audio: true })
      const r = new MediaRecorder(stream.current)
      const chunks: Blob[] = []
      r.ondataavailable = (e) => chunks.push(e.data)
      const timer = setTimeout(() => r.state === 'recording' && r.stop(), LIMIT)
      r.onstop = async () => {
        clearTimeout(timer)
        setActive(null)
        try {
          await saveRecording(say, await new Blob(chunks, { type: r.mimeType }).arrayBuffer())
          void speak(say)
        } catch {
          setError('녹음을 저장하지 못했어요. iPad의 저장 공간을 확인해 주세요.')
        }
      }
      recorder.current = r
      r.start()
    } catch {
      setActive(null)
      setError('마이크를 쓸 수 없어요. iPad 설정에서 이 앱(또는 Safari)의 마이크를 허용해 주세요.')
    }
  }

  return (
    <main className="recorder">
      <header>
        <button className="plain" onClick={onBack}>설정으로</button>
        <h1>목소리 녹음</h1>
      </header>
      <p>녹음한 말은 컴퓨터 음성 대신 나와요. 필요한 것만 녹음해도 되고, 이 iPad에만 저장돼요.</p>
      {error && <p className="error" role="alert">{error}</p>}
      <nav className="tabs" aria-label="단계">
        {tabs.map((t, i) => (
          <button key={t.name} aria-pressed={i === tab} disabled={!!active} onClick={() => setTab(i)}>{t.name}</button>
        ))}
      </nav>
      <ul>
        {tabs[tab]!.texts.map(({ say, label }) => (
          <li key={say} className={saved.has(say) ? 'has' : ''}>
            <strong>{label && <span>{label}</span>} {say}</strong>
            {active === say ? (
              <button className="danger" onClick={() => recorder.current?.state === 'recording' && recorder.current.stop()}>
                말한 뒤 누르기
              </button>
            ) : (
              <button disabled={!!active} onClick={() => start(say)}>{saved.has(say) ? '다시 녹음' : '녹음'}</button>
            )}
            {saved.has(say) && active !== say && (
              <>
                <button disabled={!!active} onClick={() => speak(say)}>듣기</button>
                <button disabled={!!active} onClick={() => deleteRecording(say)}>지우기</button>
              </>
            )}
          </li>
        ))}
      </ul>
    </main>
  )
}
