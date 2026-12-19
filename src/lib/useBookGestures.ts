import { useEffect, type RefObject } from 'react'
import { restNear } from './plaqueScroller'
import { scrollingBox } from './usePlaqueScroller'

/** A wheel that has been still this long has stopped; a trackpad's last pushes are closer together. */
const STILL = 120
/** Less than this is a hand at rest or the tail of a push, not a move. */
const SLACK = 8

/**
 * Wherever the reader's hand is on the open book, the day's matches are what moves (the slice 1
 * brief's Check 3). One box scrolls (src/lib/usePlaqueScroller.ts), and a wheel, a finger or a
 * key on it is the browser's. One on the picture, the heading, the ticket or the boards around
 * them has nothing under it that scrolls, so it is handed to that box here. The ticket keeps
 * its click, Enter and Space, and the band above the book keeps everything.
 *
 * The box snaps from match to match, and a browser snaps it again after every step a script
 * takes, so the snap is let go for as long as the gesture lasts and then settled by the same
 * rule: the foot of the nearest match. `layout` is the book's. The sheet scrolls as one column,
 * so it needs none of this.
 */
export function useBookGestures(book: RefObject<HTMLElement | null>, box: RefObject<HTMLElement | null>, list: RefObject<HTMLElement | null>, layout: string): void {
  useEffect(() => {
    const root = book.current, outer = box.current, rows = list.current
    if (layout === 'sheet' || !root || !outer || !rows) return
    const leaf = outer.closest<HTMLElement>('.book-leaf')
    const active = () => scrollingBox(outer, rows)
    const beside = (target: EventTarget | null) => target instanceof Node && root.contains(target) && !active().contains(target)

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
    const settle = (aim: number) => {
      const to = hold()
      goal = restNear(rests(to), from, aim)
      if (Math.abs(to.scrollTop - goal) < 1) release()
      else if (document.documentElement.dataset.motion === 'on') {
        to.scrollTo({ top: goal, behavior: 'smooth' })
        timer = window.setTimeout(release, 700)
      } else {
        to.scrollTop = goal
        release()
      }
    }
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
    // has moved it has a `box`, which it took up at `top` and last left standing `at`.
    let finger: { id: number; y: number; box?: HTMLElement; top: number; at: number; carried?: boolean; trail: [at: number, y: number][] } | undefined
    let dragged = false
    /** The box a drag is moving. A window that changes under the finger can hand the scroll to another
     *  box, and the reader's place with it (src/lib/usePlaqueScroller.ts). How far the finger had moved
     *  the last one says nothing about this one, so the drag is carried on from the place it was given. */
    const follow = (drag: NonNullable<typeof finger>, y: number) => {
      const to = hold(), same = drag.box === to && Math.abs(to.scrollTop - drag.at) <= 1
      if (!same) Object.assign(drag, { carried: !!drag.box, box: to, top: to.scrollTop, at: to.scrollTop, y, trail: [] })
      // What is left of a drag once the window has changed is not a push on to the next match.
      if (!same || drag.carried) from = to.scrollTop
      return to
    }
    const onDown = (event: PointerEvent) => {
      dragged = false
      if (event.pointerType === 'mouse') return
      const first = finger
      finger = undefined
      // A second finger, wherever it lands, makes this the browser's pinch. The drag ends here, on a
      // match: the first finger is no longer followed, so nothing later would let its box go.
      if (first?.box) settle(follow(first, first.y).scrollTop)
      else if (!beside(event.target)) release()
      else if (!first && event.isPrimary) finger = { id: event.pointerId, y: event.clientY, top: 0, at: 0, trail: [] }
    }
    const onMove = (event: PointerEvent) => {
      if (finger?.id !== event.pointerId) return
      if (!finger.box && Math.abs(finger.y - event.clientY) < SLACK) return
      const to = follow(finger, event.clientY)
      to.scrollTop = finger.top + finger.y - event.clientY
      finger.at = to.scrollTop
      finger.trail = [...finger.trail.filter(([at]) => event.timeStamp - at < 100), [event.timeStamp, event.clientY]]
    }
    const onLift = (event: PointerEvent) => {
      if (finger?.id !== event.pointerId) return
      const drag = finger
      finger = undefined
      if (!drag.box) return
      dragged = event.type === 'pointerup'
      const to = follow(drag, event.clientY), [first, last] = [drag.trail[0]!, drag.trail.at(-1)!]
      const speed = dragged && !drag.carried && last[0] > first[0] && event.timeStamp - last[0] < 60 ? (first[1] - last[1]) / (last[0] - first[0]) : 0
      settle(to.scrollTop + speed * 300)
    }
    // A finger that moved the matches from the ticket has not pressed it.
    const onClick = (event: MouseEvent) => {
      if (dragged && event.detail) { event.preventDefault(); event.stopPropagation() }
      dragged = false
    }

    const boxes = leaf ? [leaf, outer, rows] : [outer, rows]
    for (const part of boxes) part.addEventListener('scrollend', arrived)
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
