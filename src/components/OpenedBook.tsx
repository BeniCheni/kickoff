import { useEffect, useEffectEvent, useId, useLayoutEffect, useRef, useState, type ComponentType, type RefObject } from 'react'
import type { BookLayout } from '../lib/bookLayout'
import { bookCalendar, startOfWeek, weekdayShort, weekRange } from '../lib/time'
import { catalogueNumber, COVER_LIBRARY, matchCount, nextKickoffId, staleLiveIds, type MatchdayBook } from '../lib/lensSelectors'
import { FIXTURES, totalOn } from '../lib/fixtures'
import { getOpenedPhotograph } from '../lib/photographs'
import { SCROLLER } from '../lib/plaqueScroller'
import { useBookGestures } from '../lib/useBookGestures'
import { openSheet, usePlaqueScroller } from '../lib/usePlaqueScroller'
import { useTicketRoom } from '../lib/useTicketRoom'
import { BookCover } from './BookCover'
import { BookDateLine } from './BookDateLine'
import { FixtureRows } from './FixtureRow'
import { MatchdayLines } from './MatchdayLines'
import { Photograph } from './Photograph'
import { StalenessBanner } from './StalenessBanner'

/**
 * What a feature brings to the open Sunday book (Living Editions, step 3: src/components/Editions.tsx).
 * The page is handed it (src/App.tsx) and this book knows no more of it than this. In B3's layouts it
 * draws what stands beside the register: the picture's leaf, and the red half of the phone's ticket bar.
 * It is null while it is still on its way, and the leaf then keeps its room, so nothing moves.
 */
export interface BookEditions {
  /** Told when the book opens; what it gives back is told when the book closes. */
  opened: () => () => void
  Front: ComponentType<{ titleId: string; title: string; tagline: string; catalogue: string; matches: number }>
  Stub: ComponentType
}
/** An edition belongs to a title, "The Tower Counts", so to every Sunday book that still carries it. */
export const hasEditions = (book: MatchdayBook): boolean => !book.closed && book.slot === 'sun'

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
    // The sheet's landing is a line under the band, and the cover grows to 156 px there. The page
    // and the spread land on their picture, so the cover grows to the picture's size.
    const height = dest.height || 156
    const shell = stock.current?.animate?.([
      { transform: 'none' },
      { transform: `translate(${dx}px, ${dy}px) scale(${dest.width / Math.max(1,bounds.width)}, ${height / Math.max(1,bounds.height)})` },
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

/**
 * What in the open book is made up, printed on its own paper and never on the picture (Beni,
 * "Add a line", 21 Dec 2026): the page's foot says it too, but the page is locked while a book is
 * open. All three sentences are in the document, and the stylesheet shows only those true of what
 * the book shows at that moment: the photograph's while it is there (it leaves when it fails to
 * load), and the title's, or the title's and the tagline's, while they are printed in its place.
 * What is not shown is not drawn, so a screen reader is not told about it either.
 */
function Disclosure() {
  return <p className="book-disclosure">
    <span className="disclose-photo">The photograph is generated. </span>
    <span className="disclose-title">The title is ILLUSTRATIVE.</span>
    <span className="disclose-tagline">The title and tagline are ILLUSTRATIVE.</span>
  </p>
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
 * The counterfoil at the foot of the register (B3's `vw4Qx` and `F6BMp`): the catalogue
 * number, one punch for each match the book shows, and which of them are in view. A match is
 * in view when the whole of its row shows in the box that scrolls; where none does, any part
 * of one counts. Nothing here is a control.
 */
function Counterfoil({ catalogue, total, box, list }: {
  catalogue: string; total: number; box: RefObject<HTMLElement | null>; list: RefObject<HTMLElement | null>
}) {
  const [range, setRange] = useState<readonly [number, number]>([1, total])
  useEffect(() => {
    const outer = box.current, rows = list.current
    if (!outer || !rows) return
    const measure = () => {
      const own = rows.getBoundingClientRect(), frame = outer.getBoundingClientRect()
      const top = Math.max(own.top, frame.top), bottom = Math.min(own.bottom, frame.bottom)
      const all = [...rows.querySelectorAll('[data-fixture-id]')].map(row => row.getBoundingClientRect())
      let seen = all.flatMap((row, index) => row.top >= top - 1 && row.bottom <= bottom + 1 ? [index] : [])
      if (!seen.length) seen = all.flatMap((row, index) => row.bottom > top && row.top < bottom ? [index] : [])
      const next = seen.length ? [seen[0]! + 1, seen.at(-1)! + 1] as const : [1, total] as const
      setRange(was => was[0] === next[0] && was[1] === next[1] ? was : next)
    }
    measure()
    for (const part of [outer, rows]) part.addEventListener('scroll', measure, { passive: true })
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(measure)
    for (const part of [outer, rows]) observer?.observe(part)
    return () => {
      observer?.disconnect()
      for (const part of [outer, rows]) part.removeEventListener('scroll', measure)
    }
  }, [box, list, total])
  const [first, last] = range
  return <p className="book-counterfoil">
    <span className="counterfoil-catalogue">{catalogue}</span>
    <span className="counterfoil-index" aria-hidden="true">
      {Array.from({ length: total }, (_, index) => <i key={index} data-seen={index + 1 >= first && index + 1 <= last ? '' : undefined} />)}
    </span>
    <span className="counterfoil-range">{first === last ? first : first + '–' + last} of {total}</span>
  </p>
}

/**
 * The open book (boards G4a to G4d, and B3 for the widths it draws). `layout` is the window's
 * (src/lib/bookLayout.ts). The sheet is the book as it shipped before Living Editions: under
 * 360 px and from 600 to 819, where B3 draws nothing, it is drawn as it always was. The phone
 * leaf, the page and the spread are B3's Inside Jacket with no edition in it: the picture, the
 * day's heading, the list, and the dated ticket that closes the book. B3 prints the title, the
 * tagline, the disclosure and the imprint on the picture; Beni ruled no words on any photograph
 * (20 Dec 2026), so they are drawn only where the book has no photograph, and the title names
 * the book either way. The disclosure is a line of the leaf's paper under the picture.
 *
 * In each of them one box scrolls (src/lib/usePlaqueScroller.ts): the list, under a heading
 * that holds, or, where the heading and two rows do not fit, the register that holds them
 * both. The picture is outside the register, so it stays
 * in view at any scroll, and so does the ticket, which nothing covers. A wheel, a finger or a
 * scrolling key on any of them moves that box (src/lib/useBookGestures.ts). One case gives the
 * picture up: where larger type leaves a phone's register no room for a single match, the whole
 * leaf scrolls and only the ticket holds, on one line.
 * Every line is the cover's or the day's own: the date line, the hidden count, the matchday
 * line and the rows are the components the week prints, fed the same book.
 */
export function OpenedBook({ book, back, now, today, layout = 'sheet', early = false, editions, close }: {
  book: MatchdayBook; back?: MatchdayBook; now: string; today: string; layout?: BookLayout; early?: boolean; editions?: BookEditions | null; close: () => void
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  const plaque = useRef<HTMLElement>(null), list = useRef<HTMLDivElement>(null)
  const root = useRef<HTMLDivElement>(null), exit = useRef<HTMLButtonElement>(null)
  const title = useId()
  const edited = editions !== undefined && layout !== 'sheet' && hasEditions(book)
  const drawn = book.date + ' ' + layout + (edited ? ' editions' : '')
  // The ticket's size first: the heading keeps clear of it, so it is part of what is measured.
  useTicketRoom(root, exit, drawn)
  usePlaqueScroller(plaque, list, drawn)
  useBookGestures(root, plaque, list, layout)
  // Where the phone's leaf is what scrolls it has opened on the first match, and stays there.
  useLayoutEffect(() => {
    const day = heading.current
    day?.focus({ preventScroll: !!day.closest(`[${SCROLLER}='leaf']`) })
    return day ? openSheet(day, early) : undefined
  }, [book.date, early])
  // A window that crosses a width B3 draws redraws the book, and the heading it held focus on
  // goes with it. Focus that fell to the page's body comes back to the new heading.
  useLayoutEffect(() => {
    if (!document.activeElement || document.activeElement === document.body) heading.current?.focus({ preventScroll: true })
  }, [layout])
  // In every layout, so that a draft outlives a window too narrow for it, and never the book.
  useEffect(() => editions?.opened(), [editions, book.date])
  // Escape is the page's: it closes the book from the moment it starts to open.
  const slot = book.closed ? 'closed' : book.slot
  const [name, tagline] = COVER_LIBRARY[slot]
  const photograph = getOpenedPhotograph(slot)
  const hidden = totalOn(book.date) - book.shown.length
  const weekday = bookCalendar(book.date).weekday
  const rows = <div ref={list} className="plaque-scroll" tabIndex={0} role="group" aria-label={weekday + ', every match'}>
    <FixtureRows fixtures={book.shown} lens="poster" nowUtcIso={now}
      next={nextKickoffId(FIXTURES, now)} stale={staleLiveIds(FIXTURES, now)} />
  </div>
  if (layout === 'sheet') return <div className="opened-book" data-stock="black" data-slot={slot}>
    <div className="sheet-grab" aria-hidden="true"><i /></div>
    {photograph && <div className="opened-photograph"><Photograph files={photograph} priority /></div>}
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
      {rows}
      {/* At the foot of the sheet, which scrolls as one column: under the picture it pushed the
          heading the book focuses on opening off a short window, and the sheet scrolled to it. */}
      <Disclosure />
      <p className="book-imprint">FERGIE TIME BOOKS<span>{catalogueNumber(book.date)}</span></p>
    </section>
  </div>
  const catalogue = catalogueNumber(book.date)
  // The week Back returns to is the book's own: the page behind always shows the week it is in.
  const week = weekRange(startOfWeek(book.date), today)
  // One control, the ribbon included. It follows the list, so Tab reaches the exit after the day.
  const ticket = <button ref={exit} type="button" className="book-ticket" onClick={close}>
    <span className="ticket-stock">
      <span className="ticket-back">Back to week</span>
      <span className="ticket-week">{week}</span>
    </span>
    <span className="ticket-close"><i aria-hidden="true" />{layout === 'phone' ? null : 'Close'}</span>
  </button>
  return <div ref={root} className="opened-book" data-stock="black" data-slot={slot} data-layout={layout} data-editions={edited ? '' : undefined}>
    <section className="book-leaf" data-stock="paper" data-week-date={book.date} aria-labelledby={title}>
      {edited ? editions ? <editions.Front titleId={title} title={name} tagline={tagline} catalogue={catalogue} matches={book.shown.length} />
        : <div className="book-front" /> : <div className="book-front">
        {photograph && <div className="opened-photograph"><Photograph files={photograph} priority /></div>}
        <div className="front-title">
          <h3 id={title} className="book-title">{name}</h3>
          {layout !== 'phone' && <p className="book-tagline">{tagline}</p>}
        </div>
        {layout === 'spread' && <p className="book-imprint">FERGIE TIME BOOKS<span>{catalogue}</span></p>}
        <Disclosure />
      </div>}
      <div ref={plaque as RefObject<HTMLDivElement | null>} className="book-plaque">
        <div className="plaque-head">
          <div className="this-volume">
            {layout !== 'phone' && <span>— THIS VOLUME</span>}
            <h2 ref={heading} tabIndex={-1}>{weekday}</h2>
          </div>
          <BookDateLine date={book.date} shown={book.shown} closed={book.closed} showMixedUnset />
          {!!hidden && <p className="week-hidden">{hidden} hidden by filters</p>}
          <MatchdayLines fixtures={book.shown.slice(0, 1)} />
        </div>
        {/* B3 prints a stale snapshot's warning under the heading's rule, over the first row. */}
        <StalenessBanner />
        {rows}
        {layout !== 'phone' && <Counterfoil catalogue={catalogue} total={book.shown.length} box={plaque} list={list} />}
      </div>
    </section>
    {layout === 'phone'
      ? <div className="book-pass">
        {edited && editions ? <editions.Stub /> : <p className="pass-stub">FERGIE TIME BOOKS<span>{catalogue} / {weekdayShort(book.date)}</span></p>}
        {ticket}
      </div>
      : ticket}
  </div>
}
