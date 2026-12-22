import { useLayoutEffect, type RefObject } from 'react'
import { SCROLLER } from './plaqueScroller'

/** What an enlarged title may be cut to, largest first. Half is as far as it goes: at 200% type,
 *  that is the size it prints at 100%. */
const CUTS = [1, .9, .8, .7, .6, .5]
/** And the ticket's one line. The longest week fits a 360 px phone at 110% of the line's own size,
 *  so at any enlargement the cut that fits leaves it no smaller than it prints at 100%. */
const LINE_CUTS = Array.from({ length: 14 }, (_, step) => (20 - step) / 20)
/** Kept between the ticket and the title under it, whose letters stand a little above their box. */
const GAP = 8

/**
 * Tells the stylesheet how big the open book's ticket is, as `--ticket-width` and
 * `--ticket-height` on the book. The ticket hangs outside the box that scrolls, so its paper
 * can grow with its text (a reader's 200% type makes it two lines of each) without the leaf
 * beneath knowing; the heading and the picture keep clear of it by these two figures. The
 * stylesheet's own values are the ticket at 100%, so nothing moves when they are confirmed
 * before the first paint.
 *
 * Then, in a book with no photograph, it finds the title the room that is left. No words are
 * drawn on a photograph (Beni, 20 Dec 2026), so a book that has one is never marked. On the page
 * and the spread the ticket lies over the title's leaf, and with larger type the two can ask for
 * more than it has. Where the title would run under the ticket, or off the leaf, the book is
 * marked `data-title="cut"` and the title prints at `--title-cut` of its size, the largest
 * that is clear. The tagline goes only if half is still too big (`data-title="alone"`), as it
 * does on the phone. At 100% the title is clear from a window 400 px tall up, so the book is
 * not marked. `day` is the book's date and its layout: each has its own title and ticket.
 *
 * Where the phone's leaf scrolls (src/lib/usePlaqueScroller.ts) the ticket is one line, so that a
 * match has the rest. A week with a year or two months in it can be too long for that beside
 * "Back to week", and then the whole line prints at `--line-cut` of its size, the largest that fits.
 * Its words never wrap, so it is their width that is measured, not a height two small lines share.
 */
export function useTicketRoom(book: RefObject<HTMLElement | null>, ticket: RefObject<HTMLElement | null>, day: string): void {
  useLayoutEffect(() => {
    const root = book.current, button = ticket.current
    if (!root || !button) return
    const front = root.querySelector('.book-front'), words = [...root.querySelectorAll('.front-title > *')]
    const clear = () => {
      const box = (part: Element) => part.getBoundingClientRect()
      const picture = box(front!), paper = box(button)
      const held = (a: DOMRect) => a.top >= picture.top && a.bottom <= picture.bottom
      const meet = (a: DOMRect, b: DOMRect, gap = 0) => a.left < b.right && a.right > b.left && a.top < b.bottom + gap && a.bottom > b.top
      // What is not drawn (a tagline left out) has no box, and nothing to keep clear.
      return words.filter(line => box(line).width).every(line => held(box(line)) && line.scrollWidth <= line.clientWidth
        && !meet(box(line), paper, line === words[0] ? GAP : 0))
    }
    const fit = () => {
      delete root.dataset.title
      root.style.removeProperty('--title-cut')
      if (!front || root.dataset.layout === 'phone' || front.querySelector('picture') || clear()) return
      for (const state of ['cut', 'alone']) for (const cut of CUTS) {
        root.dataset.title = state
        root.style.setProperty('--title-cut', String(cut))
        if (clear()) return
      }
    }
    const line = button.querySelector('.ticket-stock')
    const fitLine = () => {
      root.style.removeProperty('--line-cut')
      if (!line || !root.querySelector(`[${SCROLLER}='leaf']`)) return
      for (const cut of LINE_CUTS) {
        root.style.setProperty('--line-cut', String(cut))
        if (line.scrollWidth <= line.clientWidth) return
      }
    }
    const measure = () => {
      for (const [name, length] of [['--ticket-width', button.offsetWidth], ['--ticket-height', button.offsetHeight]] as const) {
        if (length) root.style.setProperty(name, length + 'px')
      }
      fit()
      fitLine()
    }
    measure()
    // The ticket grows with the type and the leaf with the window; a ticket of one line stays 44 px
    // tall, and only its words say the type has grown. The spread's ticket moves to the picture when
    // the register is what scrolls, and words set in their own face are another width.
    const sizes = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(measure)
    for (const part of [button, button.querySelector('.ticket-back'), root.querySelector('.book-leaf')]) if (part) sizes?.observe(part)
    const moves = new MutationObserver(fit), plaque = root.querySelector('.book-plaque')
    if (plaque) moves.observe(plaque, { attributeFilter: [SCROLLER] })
    // A photograph that fails to load leaves the leaf, and the title is drawn in its place.
    if (front) moves.observe(front, { childList: true, subtree: true })
    document.fonts?.addEventListener('loadingdone', measure)
    return () => {
      sizes?.disconnect()
      moves.disconnect()
      document.fonts?.removeEventListener('loadingdone', measure)
      delete root.dataset.title
      for (const name of ['--ticket-width', '--ticket-height', '--title-cut', '--line-cut']) root.style.removeProperty(name)
    }
  }, [book, ticket, day])
}
