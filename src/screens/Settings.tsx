import { useState } from 'react'
import { parseWords } from '../lessons'
import { setSetting, update, useSaved, type Settings as S } from '../store'
import { STAGES } from './Practice'

function Choice<K extends keyof S>(props: {
  name: K
  label: string
  hint: string
  options: { id: S[K]; name: string }[]
}) {
  const { settings } = useSaved()
  return (
    <section>
      <div>
        <h2>{props.label}</h2>
        <p>{props.hint}</p>
      </div>
      <div className="seg" role="group" aria-label={props.label}>
        {props.options.map((o) => (
          <button
            key={String(o.id)}
            aria-pressed={settings[props.name] === o.id}
            onClick={() => setSetting({ [props.name]: o.id } as Partial<S>)}
          >
            {o.name}
          </button>
        ))}
      </div>
    </section>
  )
}

const ON_OFF = [{ id: true, name: '켜기' }, { id: false, name: '끄기' }]

export function Settings({ onBack }: { onBack: () => void }) {
  const { words, done } = useSaved()
  const [asking, setAsking] = useState(false)
  const list = parseWords(words)
  const total = Object.values(done).reduce((a, b) => a + b, 0)
  return (
    <main className="settings">
      <header>
        <button className="plain" onClick={onBack}>처음으로</button>
        <h1>선생님 설정</h1>
      </header>
      <section className="tall">
        <div>
          <h2><label htmlFor="words">우리 반 낱말</label></h2>
          <p>띄어쓰기나 줄바꿈으로 나눠 적으면 낱말 단계 맨 앞에 나와요. 한 낱말은 여섯 글자까지예요.</p>
        </div>
        <textarea
          id="words"
          rows={3}
          value={words}
          placeholder="예: 학교 친구 급식"
          onChange={(e) => update({ words: e.target.value })}
        />
        <p role="status">{list.length ? `연습할 낱말 ${list.length}개: ${list.join(', ')}` : '아직 넣은 낱말이 없어요.'}</p>
      </section>
      <Choice name="stage" label="도움 단계" hint="오른쪽으로 갈수록 도움이 줄어요." options={STAGES} />
      <Choice name="lockStage" label="단계 단추 숨기기" hint="연습 중에 학생이 단계를 바꾸지 못하게 해요." options={ON_OFF} />
      <Choice
        name="tolerance" label="벗어나도 되는 정도" hint="손 움직임이 어려우면 넉넉하게 해 주세요."
        options={[{ id: 'wide', name: '넉넉하게' }, { id: 'normal', name: '보통' }, { id: 'narrow', name: '꼼꼼하게' }]}
      />
      <Choice
        name="thickness" label="글자 굵기" hint="따라 쓰는 길의 굵기예요."
        options={[{ id: 'thin', name: '가늘게' }, { id: 'normal', name: '보통' }, { id: 'thick', name: '굵게' }]}
      />
      <Choice name="sound" label="소리" hint="글자 읽기와 획 소리예요." options={ON_OFF} />
      <Choice name="stamp" label="칭찬 도장" hint="다 쓰면 도장을 찍어 줘요." options={ON_OFF} />
      <section>
        <div>
          <h2>연습 기록</h2>
          <p>지금까지 {total}번 썼어요. 이 iPad에만 저장돼요.</p>
        </div>
        {asking ? (
          <div className="seg">
            <button className="danger" onClick={() => { update({ done: {} }); setAsking(false) }}>모두 지우기</button>
            <button onClick={() => setAsking(false)}>그대로 두기</button>
          </div>
        ) : (
          <div className="seg"><button disabled={!total} onClick={() => setAsking(true)}>기록 지우기</button></div>
        )}
      </section>
    </main>
  )
}
