import { useMemo, useRef, useState } from 'react'
import { GlyphView } from './components/GlyphView'
import { LEVELS, parseWords, wordItem, type Level } from './lessons'
import { Practice } from './screens/Practice'
import { Recorder } from './screens/Recorder'
import { Settings } from './screens/Settings'
import { useSaved } from './store'

/** 학생이 실수로 들어가지 않도록 길게 눌러야 열린다 */
function HoldButton({ onHold }: { onHold: () => void }) {
  const timer = useRef(0)
  const [holding, setHolding] = useState(false)
  const stop = () => {
    clearTimeout(timer.current)
    setHolding(false)
  }
  return (
    <button
      className={`hold ${holding ? 'holding' : ''}`}
      onPointerDown={() => {
        setHolding(true)
        timer.current = window.setTimeout(onHold, 1200)
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onKeyDown={(e) => e.key === 'Enter' && onHold()}
    >
      선생님 설정 <small>길게 누르기</small>
    </button>
  )
}

const groupName = (level: Level, name: string) => (level.id === 'batchim' ? `${name} 받침` : name)

export function App() {
  const { done, words } = useSaved()
  const [levelId, setLevelId] = useState<Level['id'] | null>(null)
  const [groupIndex, setGroupIndex] = useState(0)
  const [itemIndex, setItemIndex] = useState<number | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [recording, setRecording] = useState(false)

  const levels = useMemo(() => {
    const mine = parseWords(words).map((w) => wordItem(w))
    return LEVELS.map((l) =>
      l.id === 'word' && mine.length ? { ...l, groups: [{ name: '우리 반 낱말', items: mine }, ...l.groups] } : l,
    )
  }, [words])

  if (recording) return <Recorder levels={levels} onBack={() => setRecording(false)} />
  if (settingsOpen) return <Settings onBack={() => setSettingsOpen(false)} onRecord={() => setRecording(true)} />

  const level = levels.find((l) => l.id === levelId)
  if (!level)
    return (
      <main className="home">
        <header>
          <h1>한글 따라 쓰기</h1>
          <HoldButton onHold={() => setSettingsOpen(true)} />
        </header>
        <div className="levels">
          {levels.map((l) => (
            <button key={l.id} onClick={() => { setLevelId(l.id); setGroupIndex(0) }}>
              <GlyphView glyph={l.cover} />
              <strong>{l.name}</strong>
              <span>{l.hint}</span>
            </button>
          ))}
        </div>
      </main>
    )

  const group = level.groups[groupIndex] ?? level.groups[0]!
  const following = level.groups[groupIndex + 1]
  if (itemIndex !== null)
    return (
      <Practice
        key={`${level.id}/${group.name}`}
        items={group.items}
        start={itemIndex}
        onBack={() => setItemIndex(null)}
        next={following && { name: groupName(level, following.name), go: () => { setGroupIndex(groupIndex + 1); setItemIndex(0) } }}
      />
    )

  return (
    <main className="list">
      <header>
        <button className="plain" onClick={() => setLevelId(null)}>처음으로</button>
        <h1>{level.name}</h1>
      </header>
      <nav className="tabs" aria-label="묶음">
        {level.groups.map((gr, i) => (
          <button key={gr.name} aria-pressed={gr === group} onClick={() => setGroupIndex(i)}>
            {groupName(level, gr.name)}
          </button>
        ))}
      </nav>
      <div className="items">
        {group.items.map((it, i) => (
          <button key={it.id} onClick={() => setItemIndex(i)} aria-label={`${it.label}, ${done[it.id] ?? 0}번 썼어요`}>
            {it.picture ? <span className="picture" aria-hidden="true">{it.picture}</span> : null}
            <span className="word">{it.glyphs.map((gl, k) => <GlyphView key={k} glyph={gl} />)}</span>
            <small>{done[it.id] ? `${done[it.id]}번 썼어요` : level.id === 'line' ? it.label : ' '}</small>
          </button>
        ))}
      </div>
    </main>
  )
}
