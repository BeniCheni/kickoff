import { useEffectEvent, useId, useLayoutEffect, useRef, type RefObject } from 'react'
import { bookCalendar } from '../lib/time'
import { catalogueNumber, COVER_LIBRARY, matchCount, nextKickoffId, staleLiveIds, type MatchdayBook } from '../lib/lensSelectors'
import { FIXTURES, totalOn } from '../lib/fixtures'
import { getOpenedPhotograph } from '../lib/photographs'
import { usePlaqueScroller } from '../lib/usePlaqueScroller'
import { BookCover } from './BookCover'
import { BookDateLine } from './BookDateLine'
import { FixtureRows } from './FixtureRow'
import { MatchdayLines } from './MatchdayLines'
import { Photograph } from './Photograph'
import { StalenessBanner } from './StalenessBanner'

/** Scale only the empty stock. The separate live cover translates without scaling its type. */
export function OpeningShell({ book, now, bounds, target, finish }: {
  book: MatchdayBook; now: string; bounds: DOMRect; target: RefObject<HTMLDivElement | null>; finish: () => void
}) {
  const stock = useRef<HTMLDivElement>(null)
  const ink = useRef<HTMLDivElement>(null)
  const complete = useEffectEvent(finish)
  useLayoutEffect(() => {
    const dest = target.current!.getBoundingClientRect()
    const dx = dest.left - bounds.left
    const dy = dest.top - bounds.top
    const duration = 220
    const timing = { duration, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' as const }
    const shell = stock.current?.animate?.([
      { transform: 'none' },
      { transform: `translate(${dx}px, ${dy}px) scale(${dest.width / Math.max(1,bounds.width)}, ${156 / Math.max(1,bounds.height)})` },
    ], timing)
    const glyphs = ink.current?.animate?.([
      { transform: 'none', opacity: 1 }, { transform: `translate(${dx}px, ${dy}px)`, opacity: 0 },
    ], timing)
    if (shell) shell.onfinish = () => complete()
    const timer = shell ? undefined : window.setTimeout(() => complete(), duration)
    return () => { window.clearTimeout(timer); shell?.cancel(); glyphs?.cancel() }
  }, [bounds, target])
  const box = { left: bounds.left, top: bounds.top, width: bounds.width, height: bounds.height }
  return <div aria-hidden="true" className="book-growth">
    <div ref={stock} className="opening-stock" style={box} />
    <div ref={ink} className="opening-ink" style={box}><BookCover book={book} now={now} league="" /></div>
  </div>
}

/** The back line names the book Back returns the page to, the one on the wall or Rack when
 *  this one was opened; where that cannot be known it says only where the reader goes. */
function backLine(book?: MatchdayBook) {
  if (!book) return '‹ Back to the week'
  const day = Number(book.date.slice(8))
  const suffix = day >= 11 && day <= 13 ? 'th' : ({1: 'st', 2: 'nd', 3: 'rd'}[day % 10] ?? 'th')
  const title = COVER_LIBRARY[book.closed ? 'closed' : book.slot][0]
  return `‹ ${bookCalendar(book.date).weekday} the ${day}${suffix} · ${matchCount(book.shown.length).toLowerCase()} · in ${title}`
}

/**
 * The open book (boards G4a to G4d). From 840 px the book's landscape fills the window and
 * the plaque sits beside it on the cover scrim; under that it is a sheet below the band.
 * One tree draws both, and the stylesheet chooses. Every line is the cover's or the day's
 * own: the date line, the hidden count, the matchday line and the rows are the components
 * the week prints, fed the same book. A stale snapshot says so here too, because the
 * banner on the page is behind the photograph.
 */
export function OpenedBook({ book, back, now, close }: {
  book: MatchdayBook; back?: MatchdayBook; now: string; close: () => void
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  const plaque = useRef<HTMLElement>(null), list = useRef<HTMLDivElement>(null)
  const title = useId()
  usePlaqueScroller(plaque, list, book.date)
  useLayoutEffect(() => { heading.current?.focus() }, [book.date])
  // Escape is the page's: it closes the book from the moment it starts to open.
  const slot = book.closed ? 'closed' : book.slot
  const [name, tagline] = COVER_LIBRARY[slot]
  const photograph = getOpenedPhotograph(slot)
  const hidden = totalOn(book.date) - book.shown.length
  const weekday = bookCalendar(book.date).weekday
  return <div className="opened-book" data-stock="black" data-slot={slot}>
    <div className="sheet-grab" aria-hidden="true"><i /></div>
    {photograph && <div className="opened-photograph"><Photograph files={photograph} caption="ART · ILLUSTRATIVE" priority /></div>}
    <section ref={plaque} className="book-plaque" data-week-date={book.date} aria-labelledby={title}>
      <button type="button" className="book-back" onClick={close}>{backLine(back)}</button>
      <div className="plaque-head">
        <StalenessBanner />
        <h3 id={title} className="book-title">{name}</h3>
        <BookDateLine date={book.date} shown={book.shown} closed={book.closed} showMixedUnset />
        {!!hidden && <p className="week-hidden">{hidden} hidden by filters</p>}
        <p className="book-tagline">{tagline}</p>
        <div className="this-volume">
          <span>— THIS VOLUME</span>
          <h2 ref={heading} tabIndex={-1}>{weekday}</h2>
        </div>
        <MatchdayLines fixtures={book.shown.slice(0, 1)} />
      </div>
      {/* A long day scrolls here, inside the window, so the keyboard has to reach it. In a
          plaque too short for that the plaque scrolls instead, and the keys reach it from here. */}
      <div ref={list} className="plaque-scroll" tabIndex={0} role="group" aria-label={weekday + ', every match'}>
        <FixtureRows fixtures={book.shown} lens="poster" nowUtcIso={now}
          next={nextKickoffId(FIXTURES, now)} stale={staleLiveIds(FIXTURES, now)} />
      </div>
      <p className="book-imprint">FERGIE TIME BOOKS<span>{catalogueNumber(book.date)}</span></p>
    </section>
  </div>
}
