import { COVER_LIBRARY, type MatchdayBook } from '../lib/lensSelectors'
import { BookDateLine } from './BookDateLine'
import { MatchdayLines } from './MatchdayLines'

/**
 * The card under a neighbour on the gallery wall (board G1). A near placard carries the
 * title, the date line, the matchday line and the tagline; a far one the title and the date
 * line. Every line is the cover's own component, fed the same book.
 */
export function WallPlacard({ book, league, far, taglines }: {
  book: MatchdayBook | null; league: string; far: boolean; taglines: boolean
}) {
  const slot = book ? book.closed ? 'closed' : book.slot : 'register'
  const [title, tagline] = COVER_LIBRARY[slot]
  return <div className="wall-placard" data-stock="black" data-far={far || undefined}>
    <h3>{title}</h3>
    {book ? <BookDateLine {...book} /> : <p className="placard-sub">{league}</p>}
    {book && !far && <MatchdayLines fixtures={book.shown} />}
    {!far && taglines && <p className="book-tagline">{tagline}</p>}
  </div>
}
