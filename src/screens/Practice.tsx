import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { GlyphView } from '../components/GlyphView'
import { WordShow } from '../components/WordShow'
import { WritingBoard, type BoardHandle } from '../components/WritingBoard'
import type { Item } from '../lessons'
import { PRAISE, speak, stopSpeaking, tick } from '../sound'
import { markDone, setSetting, useSaved, type Stage } from '../store'

export const STAGES: { id: Stage; name: string; invite: string }[] = [
  { id: 'trace', name: '따라 쓰기', invite: '이번에는 길을 따라 써 볼까요?' },
  { id: 'dots', name: '점선', invite: '이번에는 점선을 따라 써 볼까요?' },
  { id: 'start', name: '시작점', invite: '이번에는 시작점만 보고 써 볼까요?' },
  { id: 'free', name: '혼자 쓰기', invite: '이번에는 혼자서 써 볼까요?' },
]
/** 말이 끝나고 다음으로 넘어가기까지 쉬는 시간(ms) */
const REST = { slow: 3000, normal: 1000 }
/** 낱말과 그림이 움직이는 장면을 볼 시간(ms) */
const SHOW = 1200
const calm = matchMedia('(prefers-reduced-motion: reduce)')
/** 이만큼을 도움 없이 쓰면 다음 단계로 간다 */
const PASS = 0.8

interface Summary {
  invite: string
  button: string
  go: () => void
  /** 더 할 것이 없으면 저절로 넘어가지 않는다 */
  last?: boolean
}
interface Props {
  items: Item[]
  start: number
  onBack: () => void
  /** 다음 묶음. 마지막 묶음이면 없다 */
  next?: { name: string; go: () => void }
}

export function Practice({ items, start, onBack, next: nextGroup }: Props) {
  const { settings } = useSaved()
  const [index, setIndex] = useState(start)
  const [part, setPart] = useState(0)
  const [stage, setStage] = useState(settings.stage)
  const [round, setRound] = useState(0)
  const [done, setDone] = useState(false)
  const [ink, setInk] = useState(false)
  const [waiting, setWaiting] = useState(0)
  /** 곧 저절로 넘어간다. 말하는 동안에도 멈출 수 있게 미리 알린다 */
  const [leaving, setLeaving] = useState(false)
  const [summary, setSummary] = useState<Summary | null>(null)
  const board = useRef<BoardHandle>(null)
  /** 이번 묶음의 성적. 화면에는 보여 주지 않는다 */
  const tally = useRef({ seen: 0, written: 0, well: 0, helped: false })
  /** 말하기나 기다리기를 그만두면 바뀌는 번호 */
  const turn = useRef(0)

  const item = items[index]!
  const glyph = item.glyphs[part]!
  const lastPart = part === item.glyphs.length - 1
  const isWord = item.glyphs.length > 1
  const lively = settings.motion && !calm.matches
  const show = lively && lastPart && (isWord || !!item.picture)

  const say = useCallback((t: string) => (settings.sound ? speak(t) : Promise.resolve()), [settings.sound])
  const hold = () => {
    turn.current++
    setWaiting(0)
    setLeaving(false)
  }
  /** 할 말을 다 한 뒤 잠깐 쉬고 저절로 넘어간다 */
  const sayThenGo = async (text: string, extra = 0) => {
    const mine = ++turn.current
    setLeaving(settings.auto !== 'off')
    await say(text)
    if (mine !== turn.current || settings.auto === 'off') return
    setWaiting(REST[settings.auto] + extra)
  }

  useEffect(() => {
    if (!summary) void say(item.say)
    // 새 글자를 열 때 한 번만 읽는다
  }, [item, round, summary, say])
  useEffect(() => {
    const box = turn
    return () => {
      box.current++
      stopSpeaking()
    }
  }, [])

  const clear = () => {
    hold()
    setDone(false)
    setInk(false)
  }
  /** 이 묶음을 처음부터 */
  const restart = (s: Stage) => {
    clear()
    setSummary(null)
    tally.current = { seen: 0, written: 0, well: 0, helped: false }
    setStage(s)
    setIndex(0)
    setPart(0)
    setRound((r) => r + 1)
  }

  const finishGroup = () => {
    clear()
    const { seen, written, well } = tally.current
    if (!written) return onBack()
    const at = STAGES.findIndex((s) => s.id === stage)
    const up = STAGES[at + 1]
    let s: Summary
    if (settings.autoStage && well / seen < PASS)
      s = { invite: '한 번 더 써 볼까요?', button: '한 번 더 쓰기', go: () => restart(stage) }
    else if (settings.autoStage && up)
      s = { invite: up.invite, button: '계속하기', go: () => restart(up.id) }
    else if (nextGroup)
      s = { invite: `다음 묶음: ${nextGroup.name}`, button: '다음 묶음', go: nextGroup.go }
    else s = { invite: '여기까지 모두 다 썼어요.', button: '마치기', go: onBack, last: true }
    setSummary(s)
    if (s.last) void say(PRAISE)
    else void sayThenGo(PRAISE, 1500)
  }

  const finish = (helped: boolean) => {
    const t = tally.current
    t.helped ||= helped
    setDone(true)
    if (lastPart) {
      markDone(item.id)
      t.written++
      if (!t.helped) t.well++
    }
    void sayThenGo(lastPart ? item.say : glyph.text, show ? SHOW : 0)
  }
  const next = () => {
    clear()
    if (done && !lastPart) return setPart(part + 1)
    tally.current.seen++
    tally.current.helped = false
    if (index === items.length - 1) return finishGroup()
    setPart(0)
    setIndex(index + 1)
  }
  const again = () => {
    // 다 쓴 것을 다시 쓸 때는 먼저 쓴 것을 셈에서 뺀다
    if (done && lastPart) {
      tally.current.written--
      if (!tally.current.helped) tally.current.well--
    }
    clear()
    board.current?.reset()
  }

  const go = useRef<() => void>(next)
  go.current = summary ? summary.go : next
  useEffect(() => {
    if (!waiting) return
    const id = setTimeout(() => go.current(), waiting)
    return () => clearTimeout(id)
  }, [waiting])

  const waitStyle = { '--wait': `${waiting}ms` } as CSSProperties
  const goClass = waiting ? 'go waiting' : 'go'
  const pause = leaving && <button onClick={hold}>잠깐 멈추기</button>

  if (summary)
    return (
      <main className="summary">
        {settings.stamp && <div className="stamp" aria-hidden="true">참<br />잘했어요</div>}
        <h1>다 썼어요!</h1>
        <div className={lively ? 'parade lively' : 'parade'} aria-hidden="true">
          {items.map((it, i) => (
            <span key={it.id} style={{ animationDelay: `${i * 0.08}s` }}>
              {it.glyphs.map((g, k) => <GlyphView key={k} glyph={g} />)}
            </span>
          ))}
        </div>
        <p role="status">{summary.invite}</p>
        <div>
          <button className="plain" onClick={onBack}>그만하기</button>
          {pause}
          <button className={goClass} style={waitStyle} onClick={summary.go}>{summary.button}</button>
        </div>
      </main>
    )

  return (
    <main className="practice">
      <header>
        <button className="plain" onClick={onBack}>목록</button>
        <div className="title">
          {item.picture && <span className="picture" aria-hidden="true">{item.picture}</span>}
          {isWord ? (
            <h1 className="parts" aria-label={item.label}>
              {item.glyphs.map((g, i) => (
                <span key={i} className={i === part ? 'now' : i < part ? 'past' : ''}>
                  <GlyphView glyph={g} />
                </span>
              ))}
            </h1>
          ) : (
            <h1>{item.label}</h1>
          )}
        </div>
        <button className="plain" onClick={() => { hold(); void speak(item.say) }}>소리 듣기</button>
      </header>

      <div className={lively ? 'paper arrive' : 'paper'} key={`${item.id}/${part}/${round}`}>
        <WritingBoard
          ref={board}
          glyph={glyph}
          stage={stage}
          tolerance={settings.tolerance}
          thickness={settings.thickness}
          lively={lively}
          onStroke={() => settings.sound && tick()}
          onDone={finish}
          onInk={setInk}
        />
        {done && show && <WordShow item={item} late={stage === 'free'} />}
        {done && lastPart && settings.stamp && (
          <div className="stamp" aria-hidden="true">참<br />잘했어요</div>
        )}
      </div>

      <aside>
        {!settings.lockStage && (
          <div className="stages" role="group" aria-label="도움 단계">
            {STAGES.map((s) => (
              <button
                key={s.id}
                aria-pressed={stage === s.id}
                onClick={() => {
                  again()
                  setStage(s.id)
                  setSetting({ stage: s.id })
                }}
              >
                {s.name}
              </button>
            ))}
          </div>
        )}
        <div className="middle">
          <p className="status" role="status">
            {done ? '다 썼어요!' : stage === 'free' ? '칸에 써 보세요' : '빨간 점에서 시작해요'}
          </p>
          {pause}
        </div>
        <div className="actions">
          <button
            onClick={() => {
              again()
              board.current?.demo()
            }}
          >
            쓰는 순서 보기
          </button>
          <button onClick={again}>다시 쓰기</button>
          {stage === 'free' && !done ? (
            <button className="go" disabled={!ink} onClick={() => board.current?.compare()}>
              다 썼어요
            </button>
          ) : (
            <button className={done ? goClass : ''} style={waitStyle} onClick={next}>
              {done && !lastPart ? '다음 글자' : index < items.length - 1 || done ? '다음' : '마치기'}
            </button>
          )}
        </div>
      </aside>
    </main>
  )
}
