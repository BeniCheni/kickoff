import { useCallback, useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { COMPETITION_KEYS, COMPETITIONS, type CompetitionKey } from '../lib/competitions'
import { addDays, niceDate, startOfWeek } from '../lib/time'
import { useUrlState } from '../lib/useUrlState'
import { returnTargets, settledTarget, type Opener } from '../lib/bookFocus'
import { useBookLayout } from '../lib/bookLayout'
import { encodeDate, encodeOnly, parseDateParam, parseOnlyParam } from '../lib/urlCodecs'
import type { Motion } from '../lib/motion'
import type { Lens } from '../lib/lens'
import { bookWeek, nextMatchdaySelection, posterBooks, restingBook, shelfGaps, weekCoverage } from '../lib/lensSelectors'
import { useNow } from '../lib/useNow'
import { BY_DATE, FIXTURES, META, SYNC_STAMP } from '../lib/fixtures'
import { getPhotograph } from '../lib/photographs'
import { PageFoot } from './PageFoot'
import { NextUpStrip } from './NextUpStrip'
import { QuietWeek } from './QuietWeek'
import { OpenedBook, OpeningShell } from './OpenedBook'
import { BookShelf } from './BookShelf'
import { PosterRack } from './PosterRack'
import { WeekRow } from './WeekRow'
import { posterDecoration } from '../lib/decorationFrames'
import { FilterBar } from './FilterBar'
import { WeekView } from './WeekView'
import { NextLine } from './NextLine'
import { DriftSeat, handDriftFocus, RACK_HEIRS, TheDrift } from './TheDrift'
import { ProvenanceLine } from './ProvenanceLine'
import { markSmokeOff } from '../lib/drift'
import { deskWindow, useWallWindow } from '../lib/useWallWindow'
import { WALL_SLIDES, type WallGeometry } from '../lib/wallGeometry'

/**
 * An open book is one history entry and no URL parameter (G4-1). The entry's state names the
 * book, so the browser's Back lands on the same URL with the book closed, and Forward opens
 * it again. A Step 0 link arrives with no such state and opens as it always did.
 */
const BOOK_ENTRY = 'kickoffBook'
function entryBook(): string | null {
  const state: unknown = window.history.state
  const date = state && typeof state === 'object' ? (state as Record<string, unknown>)[BOOK_ENTRY] : null
  return typeof date === 'string' ? date : null
}
function entryState(date: string | null): Record<string, unknown> | null {
  const { [BOOK_ENTRY]: _was, ...rest } = (window.history.state ?? {}) as Record<string, unknown>
  if (date !== null) return { ...rest, [BOOK_ENTRY]: date }
  return Object.keys(rest).length ? rest : null
}
function here() { return window.location.pathname + window.location.search + window.location.hash }

/** `centre` is the book on the wall or Rack when the reader opened this one: Back returns the
 *  page to it, so the back line names it. Null when that cannot be known (a book opened from its
 *  history entry, or from the Register), and the line says only "Back to the week". */
type Reading = { date: string; source: HTMLButtonElement | null; bounds: DOMRect | null; opening: boolean; centre: string | null }

/** The settled band's height: the two plates' 130 px between 12 px margins (board G1b). On a
 *  phone it is the two rows' 88 px between 8 px margins, under the top safe area (G5d); the
 *  band's own measured height is what the page reads, and this is only the fallback. */
const SETTLED_BAND = 154

const leftDesk = () => !deskWindow()

/**
 * Over the gallery wall the band has no ground: its parts sit on plates, inset by the hang
 * margin from 1512 px and by 24 px under it (`WallGeometry.inset`). Once the wall has scrolled away under it, the band
 * settles to cover black. The band belongs to the shell, so the page says so on <html>,
 * where the stylesheet reads it, and hands back the band's element for the parts that this
 * page prints inside it.
 */
function useBandOverWall(wall: WallGeometry | null, hang: string) {
  const [band, setBand] = useState<HTMLElement | null>(null)
  const settled = useRef<() => void>(undefined)
  useLayoutEffect(() => {
    if (!wall) return
    const root = document.documentElement
    root.dataset.band = 'wall'
    root.style.setProperty('--wall-inset', wall.inset + 'px')
    // The plates need the wall behind them. Before the wall reaches the top of the window
    // (the stale-data banner stands above it) and after its foot has passed under the band,
    // the band is on its own ground. A new week or filter rehangs the wall under the same
    // window, so each settle reads the wall that hangs now, never one that has gone.
    // On a phone the wall hangs under the top safe area, the Rack's own top padding, so it
    // has arrived when it stands that far down.
    const settle = () => {
      const hung = document.querySelector('.gallery-wall')
      const rect = hung?.getBoundingClientRect()
      const safe = hung?.parentElement ? Number.parseFloat(getComputedStyle(hung.parentElement).paddingTop) || 0 : 0
      const foot = document.querySelector<HTMLElement>('.imprint-band')?.offsetHeight || SETTLED_BAND
      root.toggleAttribute('data-band-settled', !rect || rect.top > safe || rect.bottom < foot)
    }
    settled.current = settle
    settle()
    window.addEventListener('scroll', settle, { passive: true })
    const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(settle)
    watch?.observe(document.body)
    setBand(document.querySelector<HTMLElement>('.imprint-band'))
    return () => {
      settled.current = undefined
      window.removeEventListener('scroll', settle)
      watch?.disconnect()
      delete root.dataset.band
      root.removeAttribute('data-band-settled')
      root.style.removeProperty('--wall-inset')
      setBand(null)
    }
  }, [wall])
  // The wall a new week or filter hangs settles the band at once, before any scroll.
  useLayoutEffect(() => { settled.current?.() }, [hang])
  return band
}

// Kept out of both disk entry graphs. Wait through a paint before even loading WebGL.
function PosterDecoration() {
  useEffect(() => {
    let live = true
    let stop: (() => void) | undefined
    const root = document.querySelector('.poster-rack, .quiet-week')?.parentElement
    // Without these the scene can never draw, so the smoke is off for the visit, and The
    // Drift, waiting on the scene's word, says so.
    if (!window.IntersectionObserver) { markSmokeOff(document.documentElement); return }
    if (!root) return
    // IO is delivered after layout. A visible region first draws on the following frame.
    void import('../lib/posterScene').then(({ startPoster }) => {
      if (live) stop = startPoster(root)
    }).catch(() => {
      // The designed page is already drawn if the chunk is unavailable; only the smoke is off.
      markSmokeOff(document.documentElement)
    })
    return () => { live = false; stop?.() }
  }, [])
  return null
}

const ALL = new Set(COMPETITION_KEYS)
const FICTION_FOOT = 'Titles and taglines are ILLUSTRATIVE.'

/**
 * The fixtures calendar — everything below the persistent header/tabs when the Fixtures
 * tab is active. Its navigation state (`date`, `only`) stays in the URL, so it survives
 * a hop to the Table tab and back.
 */
export function FixturesPage({ today, lens, motion, toggleMotion, onRegister, version }: {
  today: string; lens: Lens; motion?: Motion; toggleMotion?: (() => void) | null; onRegister?: () => void
  /** The shell's version, for the ProvenanceLine the phone wall prints under its markers (G5-3). */
  version?: string
}) {
  const encodeAnchor = useCallback((v: string) => encodeDate(v, today), [today])
  const decodeAnchor = useCallback((s: string) => parseDateParam(s, today), [today])
  const [anchor, setAnchor] = useUrlState<string>(
    'date', today,
    encodeAnchor, decodeAnchor,
  )

  // today ticks (useNow, in App) — when it rolls to a new day, follow it, but only while
  // nothing is pinned: a `?date=` in the URL is navigation, not a stale default, and a
  // reload keeps it too. The test is the URL, not "anchor === the day that just ended" —
  // that version dropped a pin on yesterday's date at the second midnight (browser-proven:
  // ?date=2026-09-12 lost its param at the 12th→13th rollover), and the next Sunday→Monday
  // would then have dragged the reader into a week they never asked for.
  const [reading, setReading] = useState<Reading | null>(null)
  const returnFocus = useRef<{ source: HTMLButtonElement | null; date: string } | null>(null)
  // The target focus went back to when a book closed, until the page's scroll has settled.
  const landed = useRef<{ opener: Opener; target: HTMLElement } | null>(null)
  const contents = useRef<HTMLDivElement>(null)
  const landing = useRef<HTMLDivElement>(null)
  // True from the back line or Escape until the Back it asked the browser for arrives.
  const leaving = useRef(false)
  const prevToday = useRef(today)
  useEffect(() => {
    if (prevToday.current === today || reading) return
    prevToday.current = today
    if (!new URLSearchParams(window.location.search).has('date')) setAnchor(today)
  }, [today, setAnchor, reading])
  const [active, setActive] = useUrlState<ReadonlySet<CompetitionKey>>(
    'only', ALL,
    encodeOnly,
    parseOnlyParam,
  )

  const onToggle = useCallback(
    (key: CompetitionKey) => {
      const next = new Set(active)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      setActive(next)
    },
    [active, setActive],
  )
  const onSetGroup = useCallback(
    (group: string, on: boolean) => {
      const next = new Set(active)
      for (const k of COMPETITION_KEYS) {
        if (COMPETITIONS[k].group === group) on ? next.add(k) : next.delete(k)
      }
      setActive(next)
    },
    [active, setActive],
  )

  const weekStart = startOfWeek(anchor)
  const { nowUtcIso } = useNow()
  const week = useMemo(() => bookWeek(weekStart, BY_DATE, META.window), [weekStart])
  const books = useMemo(() => lens === 'poster' ? posterBooks(week, active) : [], [week, active, lens])
  const nextBook = useMemo(() => lens === 'poster' ? posterBooks(bookWeek(addDays(weekStart, 7), BY_DATE, META.window), active)[0]
    : undefined, [weekStart, active, lens])
  const [quietPhotographFailed, setQuietPhotographFailed] = useState(false)
  const quiet = lens === 'poster' && week.every(day => day.total === 0)
  const coverage = quiet ? weekCoverage(week) : undefined
  let posterFoot = [FICTION_FOOT]
  if (!quiet && getPhotograph('register')) {
    // No words are drawn on the photographs, so what titles and taglines the page shows depends on
    // the window: the shelf's spines, the wall's placards and the open book.
    posterFoot = ['Every photograph on this page is generated. Book titles and taglines, where shown, are ILLUSTRATIVE.']
  } else if (coverage === 'full' && getPhotograph('quiet') && !quietPhotographFailed) {
    posterFoot = ['The photograph is generated.', FICTION_FOOT]
  }
  const nothingAhead = useMemo(() => lens === 'poster' && !nextMatchdaySelection(FIXTURES, today, nowUtcIso).date,
    [lens, today, nowUtcIso])
  const rackNote = !quiet && !books.length ? 'Filters hide every matchday book this week.'
    : nothingAhead ? `No further kickoffs in the snapshot through ${niceDate(META.window.to)}.` : null
  const resting = restingBook(books, weekStart, today, nowUtcIso)
  // The wall hangs on the Poster's Fixtures tab from 1280 px, in a week whose Rack has five
  // slides or more (the books and the Register). A shorter week keeps the band as 1279 px has it.
  const wall = useWallWindow()
  const hang = weekStart + ':' + books.map(book => book.date).join(',')
  const hung = lens === 'poster' && !quiet && books.length + 1 >= WALL_SLIDES ? wall : null
  const band = useBandOverWall(hung, hang)
  // Under 600 px the wall is the phone's (G5): its band is four plates with no next-kickoff
  // line (G5-3), and The Drift and the ProvenanceLine sit in the controls under the wall.
  const desk = hung?.size === 'desk'
  // The band's Drift is there only over the desk wall. Narrowing the window takes it away:
  // to the Rack under 1280 px, or to the phone's wall under 600, where The Drift sits beside
  // Pause. A reader whose focus was on one of its settings keeps it on the same setting there,
  // or on Pause where there is no Drift (the resting marker where Pause cannot be pressed).
  // Anyone who had left it by then is not moved (`DriftSeat`).
  const bandDrift = !!band && desk
  const bandDriftTookFocus = useRef(false)
  useLayoutEffect(() => {
    const took = bandDriftTookFocus.current
    bandDriftTookFocus.current = false
    const lost = !document.activeElement || document.activeElement === document.body
    if (took && lost) handDriftFocus(['.rack-controls .the-drift [role="radio"][tabindex="0"]', ...RACK_HEIRS])
  }, [bandDrift])
  const book = books.find(item => item.date === reading?.date)
  const opened = book && !reading?.opening ? book : undefined
  // The layout B3 draws at this width, or the sheet where it draws none (src/lib/bookLayout.ts).
  const bookLayout = useBookLayout()
  useEffect(() => {
    if (reading && !book) {
      // The book left the week under the reader (a filter, a lens). Its entry is an
      // ordinary one again; nothing is traversed, because the URL has already moved.
      setReading(null)
      if (entryBook() !== null) window.history.replaceState(entryState(null), '', here())
    } else if (reading?.opening && motion !== 'on') setReading({ ...reading, opening: false })
  }, [book, reading, motion])
  // The history entry is the record of an open book: Back to an entry without one closes it,
  // and an entry that names a book of this week (Forward, a reload, a return from the Table)
  // shows it open.
  // A closed book gives focus back before the browser has put the page's scroll back, which
  // it does when the Back arrives. So the page looks once more after that: focus goes to the
  // first of the opener, the book's cover and its spine that shows in the window, and where
  // none shows the focused one is brought in by the least scroll. A reader who has moved
  // focus on is left alone (#474 review, finding 13).
  const settle = useEffectEvent(() => {
    const was = landed.current
    landed.current = null
    if (!was || reading || document.activeElement !== was.target) return
    const { target, reveal } = settledTarget(was.opener, was.target)
    if (target !== was.target) target.focus({ preventScroll: true })
    else if (reveal) target.scrollIntoView?.({ block: 'nearest' })
  })
  const follow = useEffectEvent(() => {
    const date = entryBook()
    if (leaving.current) {
      leaving.current = false
      // A book opened while that Back was still on its way takes its own entry now.
      if (reading && date === null) window.history.pushState(entryState(reading.date), '', here())
      // The Back that Escape or the back line asked for has arrived, and the browser puts the
      // entry's scroll back with it: look again at where focus landed.
      requestAnimationFrame(settle)
      return
    }
    if (date === null) {
      if (reading) { returnFocus.current = reading; setReading(null) }
    } else if (date !== reading?.date) {
      if (books.some(item => item.date === date)) setReading({ date, source: null, bounds: null, opening: false, centre: null })
      else window.history.replaceState(entryState(null), '', here())
    }
  })
  useEffect(() => {
    follow()
    const onPop = () => follow()
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])
  // While a book is open the page behind it is locked and out of reach; the band is not.
  const isOpen = !!opened
  useLayoutEffect(() => {
    const host = contents.current
    if (!isOpen || !host?.parentElement) return
    const root = document.documentElement
    const rest = [...host.parentElement.children].filter(node => node !== host && !node.hasAttribute('inert'))
    for (const node of rest) node.setAttribute('inert', '')
    root.setAttribute('data-book-open', '')
    return () => {
      for (const node of rest) node.removeAttribute('inert')
      root.removeAttribute('data-book-open')
    }
  }, [isOpen])
  useLayoutEffect(() => {
    const opener = returnFocus.current
    if (reading || !opener) return
    // Follow an unpinned rollover before restoring focus: the old shelf will unmount.
    if (prevToday.current !== today && !new URLSearchParams(location.search).has('date')) return
    // The control that opened the book takes focus as it always has, and that is the end of
    // it: the reader pressed it where it stood, and the page comes back to where it was.
    // Without it (a book opened from its history entry, or a layout that changed while it was
    // open) the book's cover or spine takes focus, and the page is not moved until its scroll
    // has settled.
    for (const target of returnTargets(opener)) {
      target.focus({ preventScroll: target !== opener.source })
      if (document.activeElement !== target) continue
      if (target !== opener.source) landed.current = { opener, target }
      break
    }
    returnFocus.current = null
    // With a Back on its way the look waits for it (`follow`); otherwise it is the next frame.
    requestAnimationFrame(() => { if (!leaving.current) settle() })
  }, [reading, today, anchor])
  function open(book: { date: string }, source: HTMLButtonElement) {
    const face = source.closest('.rack-slide, .wall-book') ?? contents.current?.parentElement?.querySelector(':is(.rack-slide, .wall-book)[data-position="center"]')
    const bounds = (face ?? source).getBoundingClientRect()
    const visible = bounds.bottom > 0 && bounds.top < window.innerHeight && bounds.right > 0 && bounds.left < window.innerWidth
    // A change of volume goes back where the first one would have: the Back is the same.
    const hung = face?.getAttribute('data-date')
    const centre = reading ? reading.centre : books.some(item => item.date === hung) ? hung! : null
    setReading({ date: book.date, source, bounds, opening: motion === 'on' && !reading && visible, centre })
    // Exactly one entry for an open book, at the URL the page already has. Changing volume
    // keeps that entry, and a Back still on its way is left to arrive first.
    if (leaving.current) return
    if (entryBook() === null) window.history.pushState(entryState(book.date), '', here())
    else window.history.replaceState(entryState(book.date), '', here())
  }
  function close() {
    returnFocus.current = reading
    setReading(null)
    // The back line and Escape close the book as Back does: they take the entry with them.
    if (entryBook() !== null) { leaving.current = true; window.history.back() }
  }
  // Escape closes the book as Back does, from the moment its entry is pushed: while it is
  // still growing out of the wall as well as once it is open.
  const reads = !!reading
  const leave = useEffectEvent(close)
  useLayoutEffect(() => {
    if (!reads) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      event.preventDefault()
      leave()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [reads])
  function navigate(date: string) { setReading(null); setAnchor(date) }
  const nav = (dir: number) => navigate(addDays(anchor, dir * 7))
  const [filtersOpen, setFiltersOpen] = useState(false)

  return (
    <>
      {posterDecoration && lens === 'poster' && motion === 'on' && <PosterDecoration />}
      {band && desk && createPortal(<NextLine today={today} now={nowUtcIso} active={active} />, band)}
      {/* After the band's own controls in the document, so Tab reaches it next (G8). */}
      {band && desk && createPortal(<DriftSeat tookFocus={bandDriftTookFocus} within=".imprint-band .the-drift" left={leftDesk}>
        <TheDrift motion={motion ?? 'off'} /></DriftSeat>, band)}
      {/* The hero is the one lens axis that changes the tree: Ledger's Next-up strip,
          and the Poster's anchored week of books. */}
      {quiet ? <QuietWeek start={weekStart} today={today} active={active} now={nowUtcIso}
        coverage={coverage} showPhotograph={!quietPhotographFailed} onPhotographError={() => setQuietPhotographFailed(true)} /> : lens === 'poster' ? (
        <PosterRack key={hang}
          books={books} resting={resting} now={nowUtcIso} motion={motion} toggleMotion={toggleMotion}
          opening={reading?.opening} locked={!!opened} onOpen={open} onRegister={onRegister}
          drift={<TheDrift motion={motion ?? 'off'} compact />}
          provenance={version === undefined ? undefined : <ProvenanceLine version={version} />} />
      ) : lens === 'ledger' ? (
        <NextUpStrip today={today} active={active} />
      ) : null}

      {lens === 'poster' && rackNote && <p className="rack-note">{rackNote}</p>}
      <WeekRow start={weekStart} today={today} lens={lens} count={active.size} expanded={filtersOpen}
        onNavigate={nav} onToday={() => navigate(today)} onFilters={() => setFiltersOpen(!filtersOpen)} />
      <FilterBar active={active} lens={lens} open={filtersOpen} onToggle={onToggle}
        onSetGroup={onSetGroup} onShowAll={() => setActive(ALL)} />

      {!quiet && (lens === 'poster' ? <div ref={contents}>
        {reading?.opening && reading.bounds && book && <>
          <div ref={landing} className="book-landing" data-layout={bookLayout === 'sheet' ? undefined : bookLayout} aria-hidden="true" />
          <OpeningShell key={book.date} book={book} now={nowUtcIso} bounds={reading.bounds}
            target={landing} finish={() => setReading({ ...reading, opening: false })} />
        </>}
        {opened ? <OpenedBook book={opened} back={books.find(item => item.date === reading?.centre)} now={nowUtcIso} today={today} layout={bookLayout} close={close} />
          : <WeekView weekStart={weekStart} active={active} today={today} lens={lens} />}
      </div> : <WeekView weekStart={weekStart} active={active} today={today} lens={lens} />)}

      {lens === 'poster' && !quiet &&
        <BookShelf books={books} resting={opened?.date ?? resting} next={nextBook} gaps={opened ? [] : shelfGaps(week)} onOpen={open} onNext={navigate} />}

      <PageFoot kind={lens === 'ledger' ? 'ledger' : 'poster'}
        more={lens === 'poster' ? posterFoot : []}>
        {lens === 'ledger'
          ? 'Always verify in the book before staking.'
          : `Fixtures from the snapshot synced ${SYNC_STAMP}. Times are Brooklyn unless marked local. Always verify in the book before staking.`}
      </PageFoot>
    </>
  )
}
