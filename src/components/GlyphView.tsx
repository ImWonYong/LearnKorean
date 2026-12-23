import type { Glyph } from '../hangul/compose'

/** 획 데이터로 그린 작은 글자 그림 */
export function GlyphView({ glyph }: { glyph: Glyph }) {
  return (
    <svg className="glyph" viewBox="0 0 1 1" aria-hidden="true">
      {glyph.strokes.map((s, i) => (
        <polyline
          key={i}
          points={s.map((p) => `${p.x.toFixed(3)},${p.y.toFixed(3)}`).join(' ')}
          strokeWidth={glyph.weight * 0.9}
        />
      ))}
    </svg>
  )
}
