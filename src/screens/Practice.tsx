import { useEffect, useRef, useState } from 'react'
import { GlyphView } from '../components/GlyphView'
import { WritingBoard, type BoardHandle } from '../components/WritingBoard'
import type { Item } from '../lessons'
import { speak, tick } from '../sound'
import { markDone, setSetting, useSaved, type Stage } from '../store'

export const STAGES: { id: Stage; name: string }[] = [
  { id: 'trace', name: '따라 쓰기' },
  { id: 'dots', name: '점선' },
  { id: 'start', name: '시작점' },
  { id: 'free', name: '혼자 쓰기' },
]

interface Props {
  items: Item[]
  index: number
  onIndex: (i: number) => void
  onBack: () => void
}

export function Practice({ items, index, onIndex, onBack }: Props) {
  const { settings } = useSaved()
  const item = items[index]!
  const [part, setPart] = useState(0)
  const [done, setDone] = useState(false)
  const [ink, setInk] = useState(false)
  const board = useRef<BoardHandle>(null)
  const glyph = item.glyphs[part]!
  const lastPart = part === item.glyphs.length - 1
  const isWord = item.glyphs.length > 1

  const say = (t: string) => settings.sound && speak(t)
  const clear = () => {
    setDone(false)
    setInk(false)
  }
  useEffect(() => {
    if (settings.sound) speak(item.say)
    // 새 글자를 열 때 한 번만 읽는다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item])

  const go = (i: number) => {
    clear()
    setPart(0)
    onIndex(i)
  }
  const finish = () => {
    setDone(true)
    if (lastPart) markDone(item.id)
    say(lastPart ? item.say : glyph.text)
  }
  const next = () => {
    if (done && !lastPart) {
      clear()
      setPart(part + 1)
    } else if (index < items.length - 1) go(index + 1)
    else onBack()
  }
  const again = () => {
    clear()
    board.current?.reset()
  }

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
        <button className="plain" onClick={() => speak(item.say)}>소리 듣기</button>
      </header>

      <div className="paper">
        <WritingBoard
          key={`${item.id}/${part}`}
          ref={board}
          glyph={glyph}
          stage={settings.stage}
          tolerance={settings.tolerance}
          thickness={settings.thickness}
          onStroke={() => settings.sound && tick()}
          onDone={finish}
          onInk={setInk}
        />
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
                aria-pressed={settings.stage === s.id}
                onClick={() => {
                  clear()
                  setSetting({ stage: s.id })
                }}
              >
                {s.name}
              </button>
            ))}
          </div>
        )}
        <p className="status" role="status">
          {done ? '다 썼어요!' : settings.stage === 'free' ? '칸에 써 보세요' : '빨간 점에서 시작해요'}
        </p>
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
          {settings.stage === 'free' && !done ? (
            <button className="go" disabled={!ink} onClick={() => board.current?.compare()}>
              다 썼어요
            </button>
          ) : (
            <button className={done ? 'go' : ''} onClick={next}>
              {done && !lastPart ? '다음 글자' : index < items.length - 1 ? '다음' : '마치기'}
            </button>
          )}
        </div>
      </aside>
    </main>
  )
}
