import { useLayoutEffect, type RefObject } from 'react'
import { plaqueScroller, SCROLLER } from './plaqueScroller'

/**
 * Measures the plaque and says which box scrolls. The room is not a window height: the
 * band above the plaque grows when it wraps, the heading grows by a staleness notice or a
 * tagline on two lines, a day has one match or thirty, and a row is 68 px or 98. The figures are layout sizes,
 * which read the same in either state, so the answer does not move when it is applied.
 * `day` is the book's date: another volume opens in the same plaque, and is measured again.
 */
export function usePlaqueScroller(plaque: RefObject<HTMLElement | null>, list: RefObject<HTMLElement | null>, day: string): void {
  useLayoutEffect(() => {
    const box = plaque.current, rows = list.current
    if (!box || !rows) return
    const settle = () => {
      const rest = box.scrollHeight - rows.offsetHeight
      const whole = rows.scrollHeight + rows.offsetHeight - rows.clientHeight
      const second = rows.querySelectorAll('[data-fixture-id]')[1]
      const pair = second ? Math.ceil(second.getBoundingClientRect().bottom - rows.getBoundingClientRect().top + rows.scrollTop) : 0
      const next = plaqueScroller(box.clientHeight, rest, whole, pair)
      if (next === 'plaque') { if (box.getAttribute(SCROLLER) !== next) box.setAttribute(SCROLLER, next) }
      else if (box.hasAttribute(SCROLLER)) box.removeAttribute(SCROLLER)
    }
    settle()
    if (typeof ResizeObserver === 'undefined') return
    // The window, the band, the notice and the day's rows all change one of these boxes.
    const observer = new ResizeObserver(settle)
    for (const part of [box, ...box.children]) observer.observe(part)
    return () => observer.disconnect()
  }, [plaque, list, day])
}
