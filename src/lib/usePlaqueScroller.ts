import { useLayoutEffect, type RefObject } from 'react'
import { plaqueScroller, SCROLLER, sheetOpening } from './plaqueScroller'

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
 * When a resize hands the scroll from one box to the other, the reader's place goes with it:
 * the first match in view before is put the same distance down the view after, before the
 * page is painted. A list still at its top had the heading in view too, so the plaque stays
 * at its own top unless that would take the first match out of view, and then it moves only
 * as far as that match needs. A book that has just opened, or another volume opened in the
 * same plaque, starts at the top and has no place to keep.
 *
 * On the phone larger type can leave the register less room than the match it opens on. There the
 * leaf scrolls instead, the picture with it, and only the ticket holds (Beni ruled "Scroll",
 * 18 Dec 2026). It opens on the first match, with the picture above. Whether it comes to that is
 * always asked of the book with its picture held, so that answer does not move either.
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
    /** As far as a box scrolls to bring a match's foot to its own, or the top of one too tall for it to its top. */
    const toShow = (on: HTMLElement, match: DOMRect) => Math.min(match.top - head(on), match.bottom - head(on) - on.clientHeight)
    let held: HTMLElement | undefined, sized = ''
    let place: { id?: string; down: number; atTop: boolean } | undefined
    const note = () => {
      held = scrolling()
      sized = size()
      const view = Math.max(head(held ?? box), head(rows)), all = matches()
      const first = all.find(match => match.getBoundingClientRect().top >= view - 1) ?? all.at(-1)
      place = held && first && { id: first.dataset.fixtureId, down: first.getBoundingClientRect().top - view, atTop: held.scrollTop <= 0 }
    }
    const keep = () => {
      const next = scrolling()
      if (!place || !next || next === held) return
      const { id, down, atTop } = place
      const match = matches().find(row => row.dataset.fixtureId === id)?.getBoundingClientRect()
      if (!match) return
      next.scrollTop += next !== rows && atTop ? toShow(next, match) : match.top - head(next) - down
    }
    const settle = () => {
      const at = leaf?.hasAttribute(SCROLLER) ? leaf.scrollTop : undefined
      leaf?.removeAttribute(SCROLLER)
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
      if (leaf && opening && opening.getBoundingClientRect().height > box.clientHeight) {
        leaf.setAttribute(SCROLLER, 'leaf')
        if (at !== undefined) leaf.scrollTop = at
      }
      keep()
      note()
    }
    for (const part of [box, rows]) part.scrollTop = 0
    settle()
    const opening = matches()[0]
    if (leaf && held === leaf && opening) {
      leaf.scrollTop = 0
      leaf.scrollTop = toShow(leaf, opening.getBoundingClientRect())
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
      leaf?.removeAttribute(SCROLLER)
    }
  }, [plaque, list, day])
}

/** Puts the sheet where `sheetOpening` says, once `day`, its heading, has taken focus. A book in one
 *  of B3's layouts is left alone. */
export function openSheet(day: HTMLElement): (() => void) | undefined {
  const sheet = day.closest<HTMLElement>('.opened-book:not([data-layout])')
  if (!sheet) return
  const at = sheet.scrollTop
  // Asked of the stylesheet's own widths and heights: a phone that draws a wide page smaller reports a larger window.
  const is = (query: string) => window.matchMedia?.(query).matches ?? false
  const stand = () => {
    const bar = sheet.getBoundingClientRect().top, head = bar - sheet.scrollTop
    const span = (part: Element) => {
      const { top, bottom } = part.getBoundingClientRect()
      return { top: top - head, bottom: bottom - head }
    }
    const warning = sheet.querySelector('.staleness')
    sheet.scrollTop = sheetOpening({
      at, port: sheet.clientHeight, back: sheet.querySelector<HTMLElement>('.book-back')!.offsetHeight, bar,
      narrow: is('(max-width: 359.98px)'), trim: is('(max-height: 640px)') ? WARNING_TRIM : 0,
      heading: span(day), warning: warning ? span(warning) : undefined,
      rows: [...sheet.querySelectorAll('[data-fixture-id]')].map(span),
    })
    return sheet.scrollTop
  }
  const stood = stand()
  // Type that arrives once the sheet is open makes a line a few pixels taller, and can put the match
  // at its foot out of view. The sheet looks once more, unless the reader has moved it.
  if (document.fonts?.status !== 'loading') return
  const again = () => { if (Math.abs(sheet.scrollTop - stood) < 8) stand() }
  document.fonts.addEventListener('loadingdone', again, { once: true })
  return () => document.fonts.removeEventListener('loadingdone', again)
}
