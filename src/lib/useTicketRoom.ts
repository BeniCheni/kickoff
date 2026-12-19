import { useLayoutEffect, type RefObject } from 'react'
import { SCROLLER } from './plaqueScroller'

/** What an enlarged title, or the ticket's week, may be cut to, largest first. Half is as far as
 *  it goes: at 200% type, that is the size it prints at 100%. */
const CUTS = [1, .9, .8, .7, .6, .5]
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
 * Then it finds the picture's title the room that is left. On the page and the spread the
 * ticket and the disclosure lie over the picture, and with larger type they and the title can
 * ask for more than it has. Where the title would run under either, or off the picture, the book
 * is marked `data-title="cut"` and the title prints at `--title-cut` of its size, the largest
 * that is clear. The tagline goes only if half is still too big (`data-title="alone"`), as it
 * does on the phone. At 100% the title is clear from a window 400 px tall up, so the book is
 * not marked. `day` is the book's date and its layout: each has its own title and ticket.
 *
 * Where the phone's leaf scrolls (src/lib/usePlaqueScroller.ts) the ticket is one line, so that a
 * match has the rest. A week with a year or two months in it can be too long for that beside
 * "Back to week", and prints at `--week-cut` of its size, the largest that keeps to the line.
 */
export function useTicketRoom(book: RefObject<HTMLElement | null>, ticket: RefObject<HTMLElement | null>, day: string): void {
  useLayoutEffect(() => {
    const root = book.current, button = ticket.current
    if (!root || !button) return
    const front = root.querySelector('.book-front'), words = [...root.querySelectorAll('.front-title > *')]
    const disclosure = root.querySelector('.photograph-caption')
    const clear = () => {
      const box = (part: Element) => part.getBoundingClientRect()
      const picture = box(front!), paper = box(button)
      const held = (a: DOMRect) => a.top >= picture.top && a.bottom <= picture.bottom
      const meet = (a: DOMRect, b: DOMRect, gap = 0) => a.left < b.right && a.right > b.left && a.top < b.bottom + gap && a.bottom > b.top
      // What is not drawn (a tagline left out) has no box, and nothing to keep clear.
      const note = disclosure && box(disclosure).width ? box(disclosure) : undefined
      if (note && (!held(note) || meet(note, paper))) return false
      return words.filter(line => box(line).width).every(line => held(box(line)) && line.scrollWidth <= line.clientWidth
        && !meet(box(line), paper, line === words[0] ? GAP : 0) && !(note && meet(box(line), note)))
    }
    const fit = () => {
      delete root.dataset.title
      root.style.removeProperty('--title-cut')
      if (!front || root.dataset.layout === 'phone' || clear()) return
      for (const state of ['cut', 'alone']) for (const cut of CUTS) {
        root.dataset.title = state
        root.style.setProperty('--title-cut', String(cut))
        if (clear()) return
      }
    }
    const week = button.querySelector('.ticket-week'), back = button.querySelector('.ticket-back')
    const fitWeek = () => {
      root.style.removeProperty('--week-cut')
      if (!week || !back || !root.querySelector(`[${SCROLLER}='leaf']`)) return
      const tall = (part: Element) => part.getBoundingClientRect().height
      for (const cut of CUTS) {
        root.style.setProperty('--week-cut', String(cut))
        if (tall(week) <= tall(back) && week.scrollWidth <= week.clientWidth) return
      }
    }
    const measure = () => {
      for (const [name, length] of [['--ticket-width', button.offsetWidth], ['--ticket-height', button.offsetHeight]] as const) {
        if (length) root.style.setProperty(name, length + 'px')
      }
      fit()
      fitWeek()
    }
    measure()
    // The ticket grows with the type and the leaf with the window. The spread's ticket moves to the
    // picture when the register is what scrolls, and a title set in its own face is another width.
    const sizes = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(measure)
    for (const part of [button, root.querySelector('.book-leaf')]) if (part) sizes?.observe(part)
    const moves = new MutationObserver(fit), plaque = root.querySelector('.book-plaque')
    if (plaque) moves.observe(plaque, { attributeFilter: [SCROLLER] })
    document.fonts?.addEventListener('loadingdone', fit)
    return () => {
      sizes?.disconnect()
      moves.disconnect()
      document.fonts?.removeEventListener('loadingdone', fit)
      delete root.dataset.title
      for (const name of ['--ticket-width', '--ticket-height', '--title-cut', '--week-cut']) root.style.removeProperty(name)
    }
  }, [book, ticket, day])
}
