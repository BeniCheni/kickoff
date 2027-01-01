/** Six stroke glyphs are the whole vocabulary. Filters and chevron wait for the
 *  week row. No icon library and no emoji. */

export const GLYPHS = ['sync', 'pause', 'play', 'moon', 'filters', 'chevron'] as const
export type GlyphName = (typeof GLYPHS)[number]

const stroke = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.75,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
}

export function Glyph({ name }: { name: GlyphName }) {
  return (
    <svg className={`glyph glyph-${name}`} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {name === 'sync' && (
        <g {...stroke}>
          <path d="M19.4 12.2a7.4 7.4 0 0 1-12.6 5.1" />
          <path d="M4.6 11.8a7.4 7.4 0 0 1 12.6-5.1" />
          <path d="M16.1 4.4h3.7V8.1" />
          <path d="M7.9 19.6H4.2V15.9" />
        </g>
      )}
      {name === 'pause' && (
        <g {...stroke}>
          <path d="M8 5.5v13" />
          <path d="M16 5.5v13" />
        </g>
      )}
      {name === 'play' && (
        <path {...stroke} d="M8.5 6.2v11.6L18 12 8.5 6.2z" />
      )}
      {name === 'moon' && (
        <path {...stroke} d="M15.2 4.6A6.8 6.8 0 1 0 19 15.6 5.5 5.5 0 0 1 15.2 4.6z" />
      )}
      {name === 'filters' && (
        <g {...stroke}>
          <path d="M4 7h16M4 12h16M4 17h16" />
          <circle cx="9" cy="7" r="1.7" />
          <circle cx="15" cy="12" r="1.7" />
          <circle cx="10" cy="17" r="1.7" />
        </g>
      )}
      {name === 'chevron' && (
        <path {...stroke} d="M6 9.5 12 15.5 18 9.5" />
      )}
    </svg>
  )
}

/** Marks the chosen setting, so it is told by its shape as well as by its colour. */
export function Tick() {
  return <svg className="glyph drift-tick" viewBox="0 0 12 12" aria-hidden="true" focusable="false"><path d="M2.5 6.2l2.3 2.3 4.7-5" /></svg>
}
