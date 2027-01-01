import { useLayoutEffect, type RefObject } from 'react'
import { HANDOVER, matchesBefore, PICTURE_FIRST, plaqueScroller, SCROLLER, sheetOpening } from './plaqueScroller'

/** The least the phone's picture is, in a short window, in a book with no editions (src/shell.css). */
const PICTURE_LEAST = 60

/** What the sheet's warning gives up in a window 640 px tall or less (src/shell.css). */
const WARNING_TRIM = 18

/** The box that scrolls, as the page has marked the book. */
export function scrollingBox(plaque: HTMLElement, list: HTMLElement): HTMLElement {
  return plaque.closest<HTMLElement>(`[${SCROLLER}='leaf']`) ?? (plaque.hasAttribute(SCROLLER) ? plaque : list)
}

/**
 * Measures the box the open book scrolls in and says which box scrolls. The box is the plaque
 * on the sheet and the register in the layouts B3 draws, never the picture above or beside it
 * (src/components/OpenedBook.tsx). The room is not a window height: the band above grows when it
 * wraps, the heading grows by a staleness notice or a tagline on two lines, a day has one match
 * or thirty, and a row is 68 px or 98. The figures read the same in either state, so the answer does not move when it is applied.
 * `day` is the book's date and its layout: another volume opens in the same plaque, and a
 * window that crosses a width B3 draws lays the book out again, and either is measured again.
 *
 * When a resize hands the scroll from one box to the other, the reader's match goes with it, before the
 * page is painted and whether or not a hand is on the book. That is the first match whole in view, or,
 * where none is, the one that fills it. The box that takes the scroll rests at the last of its resting
 * places that still shows that match whole, so its snap has nowhere else to take it (issue 522). A match
 * too tall for that box goes to its top (Beni ruled "At its top", 26 Dec 2026). A box still at its top had
 * the heading in view too, so there the plaque stays at its own top unless that would take the match out of
 * view, and then it moves only as far as that match needs. The match stays the reader's until they scroll,
 * whatever else a taller box shows whole above it on the way. A book that has just opened, or another
 * volume opened in the same plaque, starts at the top and has no place to keep. Each time it hands the
 * scroll over it says so there and then (`HANDOVER`), so a wheel or a finger that is moving the matches
 * goes on from the place it gave (src/lib/useBookGestures.ts), even where the scroll comes back to the box it left.
 *
 * On the phone larger type can leave the register less room than the match it opens on. There the
 * leaf scrolls instead, the picture with it, and only the ticket holds (Beni ruled "Scroll",
 * 18 Dec 2026). It opens on the first match, with the picture above. Whether it comes to that is
 * always asked of the book with its picture held, so that answer does not move either.
 *
 * A book with editions (src/components/Editions.tsx) has a taller picture and a strip under it, so a
 * window as short as 400 px leaves its register no room at normal type either. That one opens on the
 * picture and the strip, with the matches one scroll below. Where a book without editions would have
 * scrolled its leaf in the same window, the type is what is large, and the rule above holds.
 */
export function usePlaqueScroller(plaque: RefObject<HTMLElement | null>, list: RefObject<HTMLElement | null>, day: string): void {
  useLayoutEffect(() => {
    const box = plaque.current, rows = list.current
    if (!box || !rows) return
    const leaf = box.closest<HTMLElement>("[data-layout='phone'] .book-leaf")
    const matches = () => [...rows.querySelectorAll<HTMLElement>('[data-fixture-id]')]
    const head = (node: HTMLElement) => node.getBoundingClientRect().top + node.clientTop
    // Under 840 px the plaque clips nothing: the sheet around both boxes scrolls, not either.
    const scrolling = () => {
      const on = scrollingBox(box, rows)
      return on !== leaf && getComputedStyle(box).overflowY === 'visible' ? undefined : on
    }
    const size = () => [leaf?.clientHeight, box.clientWidth, box.clientHeight, box.scrollHeight, rows.clientHeight, rows.scrollHeight].join()
    /** As far as a box scrolls to bring the foot of a part to its own. */
    const toFoot = (on: HTMLElement, part: DOMRect) => part.bottom - head(on) - on.clientHeight
    /** The same for a match, or as far as the top of one too tall for the box. */
    const toShow = (on: HTMLElement, match: DOMRect) => Math.min(match.top - head(on), toFoot(on, match))
    let sized = ''
    /** The reader's match, and the box and the scroll they were on it at. */
    let place: { id?: string; on: HTMLElement; at: number; atTop: boolean } | undefined
    const note = () => {
      const on = scrolling()
      sized = size()
      if (place && place.on === on && Math.abs(on.scrollTop - place.at) < 1) return
      const top = Math.max(head(on ?? box), head(rows)), foot = head(on ?? box) + (on ?? box).clientHeight, all = matches()
      const find = (is: (match: DOMRect) => boolean) => all.find(match => is(match.getBoundingClientRect()))
      const first = find(match => match.top >= top - 1 && match.bottom <= foot + 1) ?? find(match => match.bottom > (top + foot) / 2) ?? all.at(-1)
      place = on && first && { id: first.dataset.fixtureId, on, at: on.scrollTop, atTop: on.scrollTop <= 0 }
    }
    const keep = () => {
      const next = scrolling(), was = place
      if (!was || !next || next === was.on) return
      const match = matches().find(row => row.dataset.fixtureId === was.id)?.getBoundingClientRect()
      if (match) {
        const feet = next !== rows && was.atTop ? [] : [...next.querySelectorAll('[data-fixture-id], .book-counterfoil')].map(part => toFoot(next, part.getBoundingClientRect()))
        next.scrollTop += Math.max(toShow(next, match), ...feet.filter(foot => foot <= match.top - head(next) + .5))
      }
      place = match && { id: was.id, on: next, at: next.scrollTop, atTop: next.scrollTop <= 0 }
      box.dispatchEvent(new Event(HANDOVER))
    }
    const settle = () => {
      const at = leaf?.hasAttribute(SCROLLER) ? leaf.scrollTop : undefined
      for (const name of [SCROLLER, PICTURE_FIRST]) leaf?.removeAttribute(name)
      // In the 64ths of a pixel a browser lays out in: the totals it rounds differ by one between
      // the two states, and at the limit the answer would then depend on the state it made.
      const px = (length: number) => Math.round(length * 64) / 64
      const own = rows.getBoundingClientRect()
      const rest = px(own.top - head(box) + box.scrollTop + box.lastElementChild!.getBoundingClientRect().bottom - own.bottom)
      const whole = rows.scrollHeight + rows.offsetHeight - rows.clientHeight
      const second = rows.querySelectorAll('[data-fixture-id]')[1]
      const pair = second ? Math.ceil(px(second.getBoundingClientRect().bottom - own.top + rows.scrollTop)) : 0
      const next = plaqueScroller(box.clientHeight, rest, whole, pair)
      if (next === 'plaque') { if (box.getAttribute(SCROLLER) !== next) box.setAttribute(SCROLLER, next) }
      else if (box.hasAttribute(SCROLLER)) box.removeAttribute(SCROLLER)
      const opening = leaf && next === 'plaque' ? matches()[0] : undefined
      const tall = opening?.getBoundingClientRect().height ?? 0
      if (leaf && tall > box.clientHeight) {
        leaf.toggleAttribute(PICTURE_FIRST, !!leaf.closest('[data-editions]') && tall <= leaf.clientHeight - PICTURE_LEAST && !!window.matchMedia?.('(max-height: 640px)').matches)
        leaf.setAttribute(SCROLLER, 'leaf')
        if (at !== undefined) leaf.scrollTop = at
      }
      keep()
      note()
    }
    for (const part of [box, rows]) part.scrollTop = 0
    settle()
    const opening = matches()[0]
    if (leaf && place?.on === leaf && opening) {
      leaf.scrollTop = 0
      if (!leaf.hasAttribute(PICTURE_FIRST)) leaf.scrollTop = toShow(leaf, opening.getBoundingClientRect())
      note()
    }
    if (typeof ResizeObserver === 'undefined') return
    // Noted as the reader scrolls, so that a resize finds the place as it was before it. A taller
    // window pulls a box back from its end and that scrolls too, before the resize is settled here.
    const scrolled = () => { if (size() === sized) note() }
    const boxes = leaf ? [leaf, box, rows] : [box, rows]
    for (const part of boxes) part.addEventListener('scroll', scrolled, { passive: true })
    // The window, the band, the notice and the day's rows all change one of these boxes.
    const observer = new ResizeObserver(settle)
    for (const part of leaf ? [leaf, box, ...box.children] : [box, ...box.children]) observer.observe(part)
    return () => {
      observer.disconnect()
      for (const part of boxes) part.removeEventListener('scroll', scrolled)
      for (const name of [SCROLLER, PICTURE_FIRST]) leaf?.removeAttribute(name)
    }
  }, [plaque, list, day])
}

/**
 * The header this one replaced, over an open sheet: how tall it was, how tall it was `at` the moment focus
 * took place, and how far it reached past the window's edge, which made the page and the sheet as much
 * wider. It was 98 px and its sync line, and the page's foot still prints that line in the same type, so
 * the line is laid out there at the header's width and read. Over the wall under 360 px wide the header
 * had no sync line, and was 104 px at any size of type, but a page that opened a book as it arrived
 * (`early`) had not yet measured it without.
 */
function headerBefore(narrow: boolean, early: boolean): { height: number; at: number; past: number } {
  const walled = narrow && !!document.querySelector('.gallery-wall')
  if (walled && !early) return { height: 104, at: 104, past: 0 }
  const sync = document.querySelector<HTMLElement>('.page-foot .provenance')
  if (!sync) return { height: 118, at: 118, past: 0 }
  sync.style.width = `${document.documentElement.clientWidth - 32}px`
  const at = 98 + sync.getBoundingClientRect().height
  sync.style.width = ''
  // The stamp never breaks, so it is one line tall, 18 px at 100% type. Past 181% the header's buttons
  // reached out of the window, by a line fitted to that header at every percent up to 233, in whole
  // pixels as Chrome counts a page's width.
  const type = sync.lastElementChild!.getBoundingClientRect().height / 18
  return { height: walled ? 104 : at, at, past: narrow ? 0 : Math.max(0, Math.ceil(36.3 * type - 65.95)) }
}

/** Puts the sheet where `sheetOpening` says, once `day`, its heading, has taken focus. A book in one
 *  of B3's layouts is left alone. `early` is a book the page opened as it arrived. */
export function openSheet(day: HTMLElement, early = false): (() => void) | undefined {
  const sheet = day.closest<HTMLElement>('.opened-book:not([data-layout])')
  if (!sheet) return
  const at = sheet.scrollTop
  // Asked of the stylesheet's own widths and heights: a phone that draws a wide page smaller reports a larger window.
  const is = (query: string) => window.matchMedia?.(query).matches ?? false
  const stand = () => {
    const { top: bar, bottom: foot, width } = sheet.getBoundingClientRect(), port = sheet.clientHeight, narrow = is('(max-width: 359.98px)')
    const span = (part: Element, down = 0) => {
      const { top, bottom } = part.getBoundingClientRect(), head = bar - sheet.scrollTop - down
      return { top: top - head, bottom: bottom - head }
    }
    const matches = [...sheet.querySelectorAll('[data-fixture-id]')], warning = sheet.querySelector('.staleness')
    const before = () => {
      const old = headerBefore(narrow, early)
      // A page wider than its window is drawn smaller, and is as much taller, to the next whole pixel.
      const tall = Math.ceil(foot * (1 + old.past / width) - .01)
      // What stands over the heading was taller too: the warning, and the photograph once the bar is past 104 px.
      const down = (is('(max-height: 640px)') ? WARNING_TRIM : 0) + (narrow ? Math.max(0, bar - 104) : 0)
      if (old.past) sheet.style.right = `${-old.past}px`
      const count = matchesBefore({ port: tall - old.height, room: tall - old.at, heading: span(day, down), rows: matches.map(row => span(row, down)) })
      sheet.style.right = ''
      return count
    }
    sheet.scrollTop = sheetOpening({ at, port, back: sheet.querySelector<HTMLElement>('.book-back')!.offsetHeight,
      before: warning ? before() : 0, warning: warning ? span(warning) : undefined, rows: matches.map(row => span(row)) })
    return sheet.scrollTop
  }
  const stood = stand()
  // Type that arrives once the sheet is open makes a line a few pixels taller, and can put the match
  // at its foot out of view. The sheet looks once more, unless the reader has scrolled it first, by any
  // amount. Until then the browser is kept from moving it itself as its lines grow (scroll anchoring),
  // so that a sheet that stands elsewhere is one the reader has moved.
  if (document.fonts?.status !== 'loading') return
  const moved = () => Math.abs(sheet.scrollTop - stood) >= 1
  const leave = () => {
    document.fonts.removeEventListener('loadingdone', again)
    sheet.removeEventListener('scroll', scrolled)
    sheet.style.removeProperty('overflow-anchor')
  }
  const again = () => { if (!moved()) stand(); leave() }
  const scrolled = () => { if (moved()) leave() }
  sheet.style.setProperty('overflow-anchor', 'none')
  document.fonts.addEventListener('loadingdone', again)
  sheet.addEventListener('scroll', scrolled, { passive: true })
  return leave
}
