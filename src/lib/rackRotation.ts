/** Active milliseconds. The caller suspends this clock when the page or Rack is hidden.
 *  4 s and 5 s are ruling 3 of 7 Dec 2026; the crossing and its swap are the ones the
 *  flash gate measured, unchanged. */
export const FIRST_HOLD = 4000
export const HOLD = 5000
export const CROSS = 1800
export const SWAP = 1450
const HALF_FADE = 110

export function rackClock(now: () => number) {
  let accumulated = 0
  let since: number | null = null
  const read = () => accumulated + (since === null ? 0 : now() - since)
  return {
    read,
    seek(elapsed: number) { accumulated = elapsed; if (since !== null) since = now() },
    start() { since ??= now() },
    suspend() { accumulated = read(); since = null },
  }
}

export function crossingFrame(from: number, to: number, ms: number) {
  const outgoing = ms < SWAP + HALF_FADE
  const alpha = outgoing ? (SWAP + HALF_FADE - ms) / HALF_FADE : (ms - SWAP - HALF_FADE) / HALF_FADE
  return {
    from, to, progress: Math.min(1, ms / CROSS),
    marker: ms < SWAP ? from : to,
    text: outgoing ? from : to,
    opacity: Math.min(1, Math.max(0, alpha)),
  }
}

/** The Rack turns for as long as it runs: after the last book it crosses to the first and
 * keeps going. The first hold is on the starting book; every crossing goes to the next. */
export function loopFrame(ms: number, count: number, start: number) {
  if (count < 2) return { index: start, done: true, wait: 0 }
  if (ms < FIRST_HOLD) return { index: start, initial: true, done: false, wait: FIRST_HOLD - ms }
  const step = Math.floor((ms - FIRST_HOLD) / (CROSS + HOLD))
  const within = (ms - FIRST_HOLD) % (CROSS + HOLD)
  const from = (start + step) % count
  const to = (from + 1) % count
  if (within >= CROSS) return { index: to, done: false, wait: CROSS + HOLD - within }
  const crossing = crossingFrame(from, to, within)
  return { index: crossing.marker, done: false, wait: 0, crossing }
}

/** The active time at which a book has just arrived and its full hold begins. */
const FRESH_HOLD = FIRST_HOLD + CROSS

/** The first hold follows today's resting book until the first crossing fixes the start.
 * A chosen book is shown at once with a fresh hold, and the loop goes on from it. */
export function rackLoop(count: number, now: () => number) {
  const clock = rackClock(now)
  let origin: number | null = null
  function frame(rest: number) {
    const elapsed = clock.read()
    if (elapsed >= FIRST_HOLD) origin ??= rest
    return loopFrame(elapsed, count, origin ?? rest)
  }
  return {
    start: clock.start, suspend: clock.suspend, frame,
    select(index: number, rest: number) {
      if (count < 2) return frame(rest)
      origin = (index - 1 + count) % count
      clock.seek(FRESH_HOLD)
      return frame(rest)
    },
  }
}

/** A wrapping stock leaves at the edge. It must never pass through the incoming stock. */
export function stockLane(from: number, to: number, progress: number, count: number) {
  if (count === 3 && from === -1 && to === 1) return null
  const start = from === 2 && to === -1 ? -2 : from
  let end = to
  if (from === -1 && to === 2) end = -2
  if (count === 2 && from === 0 && to === 1) end = -1
  return start + (end - start) * progress
}
