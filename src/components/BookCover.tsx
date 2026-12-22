import { catalogueNumber, COVER_LIBRARY, type MatchdayBook } from '../lib/lensSelectors'
import { BookDateLine } from './BookDateLine'
import { CoverBand } from './CoverBand'
import { MatchdayLines } from './MatchdayLines'
import { getPhotograph, type PhotographFiles } from '../lib/photographs'
import { Photograph } from './Photograph'

/** A cover with its photograph shows the photograph alone: its words stay in the document, for its
 *  heading and a screen reader, and shell.css draws them only on the plain stock of a cover that
 *  has no photograph (an offline build, or a picture that failed to load).
 *  `hung` is the photograph the gallery wall hangs in this cover, at the cover's own size. */
export function BookCover({ book, now, league, priority, hung }: {
  book: MatchdayBook | null; now: string; league: string; priority?: boolean; hung?: PhotographFiles
}) {
  const slot = book ? book.closed ? 'closed' : book.slot : 'register'
  const [title, tagline] = COVER_LIBRARY[slot]
  const photograph = hung ?? getPhotograph(slot)
  return <div className="book-cover" data-stock="black" data-slot={slot}>
    {photograph && <Photograph files={photograph} priority={priority} />}
    <div className="book-scrim">
      <div className="book-title-block">
        <h2 className="book-title">{title}</h2>
        {book ? <>
          <BookDateLine {...book} />
          <MatchdayLines fixtures={book.shown} />
        </> : <p className="book-date">{league}</p>}
        <p className="book-tagline">{tagline}</p>
        {book && <CoverBand shown={book.shown} now={now} />}
      </div>
      <p className="book-imprint">FERGIE TIME BOOKS{book && <span>{catalogueNumber(book.date)}</span>}</p>
    </div>
  </div>
}
