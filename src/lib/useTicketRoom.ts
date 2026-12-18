import { useLayoutEffect, type RefObject } from 'react'

/**
 * Tells the stylesheet how big the open book's ticket is, as `--ticket-width` and
 * `--ticket-height` on the book. The ticket hangs outside the box that scrolls, so its paper
 * can grow with its text (a reader's 200% type makes it two lines of each) without the leaf
 * beneath knowing; the heading and the picture keep clear of it by these two figures. The
 * stylesheet's own values are the ticket at 100%, so nothing moves when they are confirmed
 * before the first paint. `layout` is the book's: another layout draws another ticket.
 */
export function useTicketRoom(book: RefObject<HTMLElement | null>, ticket: RefObject<HTMLElement | null>, layout: string): void {
  useLayoutEffect(() => {
    const root = book.current, button = ticket.current
    if (!root || !button) return
    const measure = () => {
      for (const [name, length] of [['--ticket-width', button.offsetWidth], ['--ticket-height', button.offsetHeight]] as const) {
        if (length) root.style.setProperty(name, length + 'px')
      }
    }
    measure()
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(measure)
    observer?.observe(button)
    return () => {
      observer?.disconnect()
      for (const name of ['--ticket-width', '--ticket-height']) root.style.removeProperty(name)
    }
  }, [book, ticket, layout])
}
