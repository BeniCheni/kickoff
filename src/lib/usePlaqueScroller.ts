import { useLayoutEffect, type RefObject } from 'react'
import { plaqueScroller, SCROLLER } from './plaqueScroller'

/**
 * Measures the box the open book scrolls in and says which box scrolls. The box is the plaque
 * on the sheet and the register on the spread; on the phone leaf and the page it is the whole
 * leaf, picture included (src/components/OpenedBook.tsx). The room is not a window height: the
 * band above grows when it wraps, the heading grows by a staleness notice or a
 * tagline on two lines, a day has one match or thirty, and a row is 68 px or 98. The figures read the
 * same in either state, so the answer does not move when it is applied.
 * `day` is the book's date and its layout: another volume opens in the same plaque, and a
 * window that crosses a width B3 draws lays the book out again, and either is measured again.
 *
 * When a resize hands the scroll from one box to the other, the reader's place goes with it:
 * the first match in view before is put the same distance down the view after, before the
 * page is painted. A list still at its top had the heading in view too, so the plaque stays
 * at its own top unless that would take the first match out of view, and then it moves only
 * as far as that match needs. A book that has just opened, or another volume opened in the
 * same plaque, starts at the top and has no place to keep.
 */
export function usePlaqueScroller(plaque: RefObject<HTMLElement | null>, list: RefObject<HTMLElement | null>, day: string): void {
  useLayoutEffect(() => {
    const box = plaque.current, rows = list.current
    if (!box || !rows) return
    const matches = () => [...rows.querySelectorAll<HTMLElement>('[data-fixture-id]')]
    const head = (node: HTMLElement) => node.getBoundingClientRect().top + node.clientTop
    // Under 840 px the plaque clips nothing: the sheet around both boxes scrolls, not either.
    const scrolling = () => getComputedStyle(box).overflowY === 'visible' ? undefined : box.hasAttribute(SCROLLER) ? box : rows
    const size = () => [box.clientWidth, box.clientHeight, box.scrollHeight, rows.clientHeight, rows.scrollHeight].join()
    let held: HTMLElement | undefined, sized = ''
    let place: { id?: string; down: number; atTop: boolean } | undefined
    const note = () => {
      held = scrolling()
      sized = size()
      const view = Math.max(head(box), head(rows)), all = matches()
      const first = all.find(match => match.getBoundingClientRect().top >= view - 1) ?? all.at(-1)
      place = held && first && { id: first.dataset.fixtureId, down: first.getBoundingClientRect().top - view, atTop: held.scrollTop <= 0 }
    }
    const keep = () => {
      const next = scrolling()
      if (!place || !next || next === held) return
      const { id, down, atTop } = place
      const match = matches().find(row => row.dataset.fixtureId === id)?.getBoundingClientRect()
      if (!match) return
      next.scrollTop += next === box && atTop ? match.bottom - head(box) - box.clientHeight : match.top - head(next) - down
    }
    const settle = () => {
      // In the 64ths of a pixel a browser lays out in: the totals it rounds differ by one between
      // the two states, and at the limit the answer would then depend on the state it made.
      const px = (length: number) => Math.round(length * 64) / 64
      const own = rows.getBoundingClientRect()
      // Everything above the list in the box, and what follows the list in its own column: the
      // imprint or the counterfoil. On the phone leaf the list is last, and that part is nothing.
      const rest = px(own.top - head(box) + box.scrollTop + rows.parentElement!.lastElementChild!.getBoundingClientRect().bottom - own.bottom)
      const whole = rows.scrollHeight + rows.offsetHeight - rows.clientHeight
      const second = rows.querySelectorAll('[data-fixture-id]')[1]
      const pair = second ? Math.ceil(px(second.getBoundingClientRect().bottom - own.top + rows.scrollTop)) : 0
      const next = plaqueScroller(box.clientHeight, rest, whole, pair)
      if (next === 'plaque') { if (box.getAttribute(SCROLLER) !== next) box.setAttribute(SCROLLER, next) }
      else if (box.hasAttribute(SCROLLER)) box.removeAttribute(SCROLLER)
      keep()
      note()
    }
    for (const part of [box, rows]) part.scrollTop = 0
    settle()
    if (typeof ResizeObserver === 'undefined') return
    // Noted as the reader scrolls, so that a resize finds the place as it was before it. A taller
    // window pulls a box back from its end and that scrolls too, before the resize is settled here.
    const scrolled = () => { if (size() === sized) note() }
    for (const part of [box, rows]) part.addEventListener('scroll', scrolled, { passive: true })
    // The window, the band, the notice and the day's rows all change one of these boxes. The
    // list's own column is watched too: on the phone leaf and the page it lies in the box
    // without a box of its own.
    const observer = new ResizeObserver(settle)
    for (const part of new Set([box, ...box.children, ...rows.parentElement!.children])) observer.observe(part)
    return () => {
      observer.disconnect()
      for (const part of [box, rows]) part.removeEventListener('scroll', scrolled)
    }
  }, [plaque, list, day])
}
