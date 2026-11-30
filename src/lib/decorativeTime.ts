// All times are active milliseconds. A new subscriber's first sample has no history.
export function frameClock(request: (callback: (at: number) => void) => number, cancel: (id: number) => void) {
  type Playhead = { previous?: number; elapsed: number; draw: (elapsed: number, at: number) => void }
  const clients = new Set<Playhead>()
  let pending: number | undefined
  function schedule() {
    if (clients.size && pending === undefined) pending = request(frame)
  }
  function frame(at: number) {
    pending = undefined
    for (const client of [...clients]) {
      if (!clients.has(client)) continue
      client.elapsed += at - (client.previous ?? at)
      client.previous = at
      client.draw(client.elapsed, at)
    }
    schedule()
  }
  return {
    subscribe(draw: Playhead['draw']) {
      const client: Playhead = { elapsed: 0, draw }
      clients.add(client)
      schedule()
      return () => {
        clients.delete(client)
        if (!clients.size && pending !== undefined) {
          cancel(pending)
          pending = undefined
        }
      }
    },
  }
}

const priorities = ['opening', 'swipe', 'burst', 'glitch', 'foil', 'auto'] as const
export type StrongEffect = typeof priorities[number]
export function strongScheduler() {
  type Ticket = { effect: StrongEffect; duration: number; started?: number }
  const waiting = new Set<Ticket>()
  let active: Ticket | undefined
  let quietUntil = -Infinity
  function release(ticket: Ticket, at: number) {
    waiting.delete(ticket)
    if (active !== ticket) return
    active = undefined
    quietUntil = at + 400
  }
  function advance(at: number) {
    if (active && at >= active.started! + active.duration) release(active, active.started! + active.duration)
    if (active || at < quietUntil) return
    for (const priority of priorities) {
      const next = [...waiting].find(ticket => ticket.effect === priority)
      if (!next) continue
      waiting.delete(next)
      next.started = at
      active = next
      break
    }
  }
  return {
    request(effect: StrongEffect, duration: number) {
      const ticket: Ticket = { effect, duration }
      waiting.add(ticket)
      return {
        progress: (at: number) => active === ticket ? (at - ticket.started!) / duration : undefined,
        done: () => ticket.started !== undefined && active !== ticket,
        cancel: (at: number) => release(ticket, at),
      }
    },
    advance,
    busy: () => active !== undefined,
  }
}

export const FRAME_BUDGET_MS = 17.5

export function frameStats(samples: readonly number[]) {
  const sorted = [...samples].sort((a,b) => a-b)
  const percentile = (fraction: number) => sorted[Math.ceil(sorted.length * fraction) - 1] ?? 0
  // DOMHighResTimeStamp subtraction can put an exact 16.7 just over the mark.
  return { frames: sorted.length, median: percentile(.5), p95: percentile(.95), worst: percentile(1),
    over16: sorted.filter(x => x > 16.700001).length, overBudget: sorted.filter(x => x > FRAME_BUDGET_MS).length,
    over33: sorted.filter(x => x > 33.400001).length }
}

export function firstSecond() {
  let previous: number | undefined
  let elapsed = 0
  const samples: number[] = []
  let verdict: 'running' | 'pass' | 'still' = 'running'
  return (at: number) => {
    if (verdict !== 'running') return verdict
    if (previous !== undefined) {
      samples.push(at - previous)
      elapsed += at - previous
    }
    previous = at
    if (elapsed >= 1000) verdict = frameStats(samples).p95 <= FRAME_BUDGET_MS ? 'pass' : 'still'
    return verdict
  }
}
