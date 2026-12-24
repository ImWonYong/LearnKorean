import type { Item } from '../lessons'
import { GlyphView } from './GlyphView'

/** 다 쓴 낱말의 그림과 글자가 움직이는 장면 */
export function WordShow({ item, late }: { item: Item; late: boolean }) {
  return (
    <div className={late ? 'show late' : 'show'} aria-hidden="true">
      {item.picture && <span className={`actor ${item.motion ?? 'hop'}`}>{item.picture}</span>}
      <div className="letters">
        {item.glyphs.map((g, i) => (
          <span key={i} style={{ animationDelay: `${i * 0.16}s` }}>
            <GlyphView glyph={g} />
          </span>
        ))}
      </div>
    </div>
  )
}
