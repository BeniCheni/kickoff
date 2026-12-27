import { useEffect, type RefObject } from 'react'
import { HANDOVER, restNear } from './plaqueScroller'
import { scrollingBox } from './usePlaqueScroller'

/** A wheel that has been still this long has stopped; a trackpad's last pushes are closer together. */
const STILL = 120
/** Less than this is a hand at rest or the tail of a push, not a move. */
const SLACK = 8
/** And this much more of a drag, once the window has handed the scroll over under it, is a finger on its way up. */
const LEFTOVER = 24
/** What can stand inside the box that scrolls beside its matches. The stylesheet takes a finger's up and down
 *  on these from the browser wherever the scroll is (src/shell.css), so a drag that starts on one is moved here. */
const PARTS = '.book-front, .plaque-head, .staleness, .book-counterfoil'

/**
 * Wherever the reader's hand is on the open book, the day's matches are what moves (the slice 1
 * brief's Check 3). One box scrolls (src/lib/usePlaqueScroller.ts), and a wheel, a finger or a
 * key on it is the browser's. One on the picture, the heading, the ticket or the boards around
 * them has nothing under it that scrolls, so it is handed to that box here. A finger on the picture or
 * the heading is handed over even where the box holds them too, as a browser that had begun to pan one
 * box would not go on with another. The ticket keeps its click, Enter and Space, and the band above the
 * book keeps everything.
 *
 * The box snaps from match to match, and a browser snaps it again after every step a script
 * takes, so the snap is let go for as long as the gesture lasts and then settled by the same
 * rule: the foot of the nearest match. A window that changes under the hand can move the scroll to
 * another box. That box is given a place it can rest at, with the reader's match whole, and what is left
 * of the gesture starts there. `layout` is the book's. The sheet scrolls as one column,
 * so it needs none of this.
 */
export function useBookGestures(book: RefObject<HTMLElement | null>, box: RefObject<HTMLElement | null>, list: RefObject<HTMLElement | null>, layout: string): void {
  useEffect(() => {
    const root = book.current, outer = box.current, rows = list.current
    if (layout === 'sheet' || !root || !outer || !rows) return
    const leaf = outer.closest<HTMLElement>('.book-leaf')
    const active = () => scrollingBox(outer, rows)
    const beside = (target: EventTarget | null) => target instanceof Node && root.contains(target) && !active().contains(target)
    /** Where a finger's up and down is moved here: beside the box, and on what stands in it beside the matches. */
    const drags = (target: EventTarget | null) => beside(target) || (target instanceof Element && !!target.closest(PARTS))

    let held: HTMLElement | undefined, from = 0, goal: number | undefined
    let timer: number | undefined
    const release = () => {
      window.clearTimeout(timer)
      held?.style.removeProperty('scroll-snap-type')
      held = goal = undefined
    }
    /** The box, with its snap let go. `from` is where this gesture found it, or where the last one was taking it. */
    const hold = () => {
      const to = active()
      if (held !== to) { release(); held = to; from = to.scrollTop; to.style.setProperty('scroll-snap-type', 'none') }
      else if (goal !== undefined) { from = goal; goal = undefined }
      window.clearTimeout(timer)
      return to
    }
    /** The stylesheet's resting places: each match's foot, and the counterfoil's where the register scrolls.
     *  Where the leaf does, also what it carries over the matches, and the top of any part taller than it is. */
    const rests = (to: HTMLElement) => {
      const top = to.getBoundingClientRect().top + to.clientTop - to.scrollTop, room = to.clientHeight
      const more = to === leaf ? ', .book-front, .plaque-head, .staleness' : to === outer ? ', .book-counterfoil' : ''
      return [...to.querySelectorAll('[data-fixture-id]' + more)].flatMap(part => {
        const own = part.getBoundingClientRect()
        return to === leaf && own.height > room ? [own.top - top, own.bottom - top - room] : [own.bottom - top - room]
      }).map(rest => Math.min(to.scrollHeight - room, Math.max(0, rest)))
    }
    const rest = (at: number) => {
      const to = hold()
      goal = at
      if (Math.abs(to.scrollTop - goal) < 1) release()
      else if (document.documentElement.dataset.motion === 'on') {
        to.scrollTo({ top: goal, behavior: 'smooth' })
        timer = window.setTimeout(release, 700)
      } else {
        to.scrollTop = goal
        release()
      }
    }
    const settle = (aim: number) => { const to = hold(); rest(restNear(rests(to), from, aim)) }
    const arrived = () => { if (held && goal !== undefined && Math.abs(held.scrollTop - goal) < 1) release() }

    const onWheel = (event: WheelEvent) => {
      if (!beside(event.target)) { release(); return }
      if (event.defaultPrevented || event.ctrlKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return
      event.preventDefault()
      const to = hold()
      to.scrollTop += event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? to.clientHeight : 1)
      timer = window.setTimeout(() => settle(Math.abs(to.scrollTop - from) < SLACK ? from : to.scrollTop), STILL)
    }

    const onKey = (event: KeyboardEvent) => {
      const { key, target } = event
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || (event.shiftKey && key !== ' ')) return
      if (target !== document.body && !beside(target)) return
      // Space is the ticket's own key, as it is any button's.
      if (key === ' ' && target instanceof HTMLButtonElement) return
      const to = active(), page = to.clientHeight * .875
      const step = key === 'ArrowDown' ? 40 : key === 'ArrowUp' ? -40 : key === 'PageDown' ? page : key === 'PageUp' ? -page
        : key === ' ' ? event.shiftKey ? -page : page : key === 'Home' ? -to.scrollHeight : key === 'End' ? to.scrollHeight : 0
      if (!step) return
      event.preventDefault()
      hold()
      settle(from + step)
    }

    // A finger. The stylesheet keeps the browser from panning these parts itself (`touch-action`),
    // so every move arrives here; the matches follow it, and go on as far as it threw them. Once it
    // is moving them, the box stood at `top` with the finger at `y`. `last` is where the finger was last
    // seen, and `given` says a window has handed the scroll over under it.
    let finger: { id: number; x: number; y: number; last: number; moving?: boolean; top?: number; given?: boolean; trail: [at: number, y: number][] } | undefined
    let dragged = false
    /** Ends a drag that was moving at `speed`. What is left of one after a handover is neither a throw nor
     *  a push on to the next match: a little of it leaves the matches just where they were given, and more
     *  takes them to the match nearest where it ends. */
    const leave = (drag: NonNullable<typeof finger>, speed = 0) => {
      const to = hold()
      if (!drag.given) settle(to.scrollTop + speed * 300)
      else if (Math.abs(drag.y - drag.last) <= LEFTOVER) rest(from)
      else settle(from = to.scrollTop)
    }
    /** The window has handed the scroll to another box and put the reader's place in it, this moment
     *  (src/lib/usePlaqueScroller.ts). A settle that was on its way goes with the box it was for. A finger
     *  counts from where it was last seen, and takes up the box it was given when it next moves. */
    const onHandover = () => {
      release()
      if (finger) finger = { ...finger, y: finger.last, top: undefined, given: true, trail: [] }
    }
    const onDown = (event: PointerEvent) => {
      dragged = false
      if (event.pointerType === 'mouse') return
      const first = finger
      finger = undefined
      // A second finger, wherever it lands, makes this the browser's pinch. The drag ends here, on a
      // match: the first finger is no longer followed, so nothing later would let its box go.
      if (first?.moving) leave(first)
      else if (!drags(event.target)) release()
      else if (!first && event.isPrimary) finger = { id: event.pointerId, x: event.clientX, y: event.clientY, last: event.clientY, trail: [] }
    }
    const onMove = (event: PointerEvent) => {
      if (finger?.id !== event.pointerId) return
      finger.last = event.clientY
      if (!finger.moving) {
        // Further across than down is the browser's own pan, which brings in the rest of a long name.
        if (Math.abs(finger.y - finger.last) < Math.max(SLACK, Math.abs(finger.x - event.clientX))) return
        finger.moving = true
        // The push that starts a drag moves nothing, but the first after a handover counts in full.
        if (!finger.given) finger.y = finger.last
      }
      const to = hold()
      finger.top ??= to.scrollTop
      to.scrollTop = finger.top + finger.y - finger.last
      finger.trail = [...finger.trail.filter(([at]) => event.timeStamp - at < 100), [event.timeStamp, finger.last]]
    }
    const onLift = (event: PointerEvent) => {
      if (finger?.id !== event.pointerId) return
      const drag = finger, first = drag.trail[0], last = drag.trail.at(-1)
      finger = undefined
      if (!drag.moving) return
      dragged = event.type === 'pointerup'
      leave(drag, dragged && first && last && last[0] > first[0] && event.timeStamp - last[0] < 60 ? (first[1] - last[1]) / (last[0] - first[0]) : 0)
    }
    // A finger that moved the matches from the ticket has not pressed it.
    const onClick = (event: MouseEvent) => {
      if (dragged && event.detail) { event.preventDefault(); event.stopPropagation() }
      dragged = false
    }

    const boxes = leaf ? [leaf, outer, rows] : [outer, rows]
    for (const part of boxes) part.addEventListener('scrollend', arrived)
    outer.addEventListener(HANDOVER, onHandover)
    root.addEventListener('wheel', onWheel, { passive: false })
    document.addEventListener('keydown', onKey)
    root.addEventListener('pointerdown', onDown)
    root.addEventListener('pointermove', onMove)
    root.addEventListener('pointerup', onLift)
    root.addEventListener('pointercancel', onLift)
    root.addEventListener('click', onClick, true)
    return () => {
      release()
      for (const part of boxes) part.removeEventListener('scrollend', arrived)
      outer.removeEventListener(HANDOVER, onHandover)
      root.removeEventListener('wheel', onWheel)
      document.removeEventListener('keydown', onKey)
      root.removeEventListener('pointerdown', onDown)
      root.removeEventListener('pointermove', onMove)
      root.removeEventListener('pointerup', onLift)
      root.removeEventListener('pointercancel', onLift)
      root.removeEventListener('click', onClick, true)
    }
  }, [book, box, list, layout])
}
