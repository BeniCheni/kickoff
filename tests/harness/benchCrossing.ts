// The phone bench's per-crossing arithmetic, kept apart from the frame loop so
// that tests can place a lift, a commit or a decode between frame samples.

/** A `kickoff-bench-span` entry: a step name, or a step with what it belongs to. */
export type BenchEntry = { startTime: number; duration: number; detail: unknown }
type Detail = { step: string; batch?: number; mount?: number; from?: number; to?: number; images?: number; failed?: number; ok?: boolean }

export function detailOf(entry: BenchEntry): Detail {
  return typeof entry.detail === 'string' ? { step: entry.detail } : entry.detail as Detail
}

const round = (ms: number) => Number(ms.toFixed(3))

/**
 * The frame interval from `previous` to `at` that held a swipe's lift: the part
 * before the lift is drag, the part after it is judged and settles the Rack.
 */
export function splitAtLift(lift: number, at: number, delta: number) {
  const before = Math.min(delta, Math.max(0, lift - (at - delta)))
  return { before, after: delta - before }
}

// Work the first frame reports, by the step each span names.
const steps = { renderMs: 'render', widthReadMs: 'width', mountLayoutMs: 'mount-layout', mountInsertMs: 'mount-insert',
  ticketMs: 'ticket', rackDrawMs: 'rack-draw', sceneObserverMs: 'scene-observer', placeCheckMs: 'place-check' } as const

/** How much of each span falls inside [from, to). */
function within(entries: BenchEntry[], from: number, to: number) {
  const totals: Record<string, number> = {}
  for (const entry of entries) {
    const overlap = Math.min(entry.startTime + entry.duration, to) - Math.max(entry.startTime, from)
    if (overlap > 0) totals[detailOf(entry).step] = (totals[detailOf(entry).step] ?? 0) + overlap
  }
  return totals
}

/**
 * The frame that committed the crossing, from the rAF timestamps of the last
 * resting frame onwards, and the work inside its bounds. Work in the frames
 * before it, when the commit landed in a later frame, is the lead-in.
 */
export function firstFrameWork(ticks: number[], commit: number, entries: BenchEntry[]) {
  let at = 0
  while (at + 2 < ticks.length && ticks[at + 1]! <= commit) at++
  const start = ticks[at]!, end = ticks[at + 1]!
  const inFrame = within(entries, start, end)
  const leadIn = within(entries, ticks[0]!, start)
  const work = Object.fromEntries(Object.entries(steps).map(([field, step]) => [field, round(inFrame[step] ?? 0)])) as Record<keyof typeof steps, number>
  const leadInSteps = Object.fromEntries(Object.entries(steps).filter(([, step]) => leadIn[step]).map(([field, step]) => [field, round(leadIn[step]!)]))
  return { frameIndex: at + 1, frameMs: round(end - start), committedAtMs: round(commit - start), frameEnd: end, ...work,
    leadIn: at ? { frames: at, ...leadInSteps } : null }
}

/**
 * Every first-layout check of the hold's stock places in a crossing's window,
 * whole: `placeCheckMs` counts only the part inside the committing frame, so a
 * check after that frame's end reads 0 there. Read when the bench reports.
 */
export function placeChecksOf(entries: BenchEntry[], from: number, to: number) {
  const checks = entries.filter(entry => detailOf(entry).step === 'place-check' && entry.startTime >= from && entry.startTime < to)
  return { placeChecks: checks.length, placeCheckTotalMs: round(checks.reduce((sum, entry) => sum + entry.duration, 0)) }
}

/** The stocks a crossing mounted between its last resting frame and the end of its first frame. */
export function mountOf(entries: BenchEntry[], from: number, to: number) {
  return entries.map(entry => ({ entry, detail: detailOf(entry) }))
    .filter(({ entry, detail }) => detail.step === 'mount' && entry.startTime >= from && entry.startTime < to).at(-1)?.detail
}

/**
 * The hold's work for this pair since the last crossing ended, and how the
 * batch the crossing actually mounted stood when it started: decoded, still
 * pending or failed, or measured at the start because no batch held.
 */
export function holdOf(entries: BenchEntry[], mount: Detail | undefined, since: number, commit: number) {
  const prepares = entries.filter(entry => {
    const detail = detailOf(entry)
    return detail.step === 'prepare' && entry.startTime >= since && entry.startTime < commit
      && (!mount || (detail.from === mount.from && detail.to === mount.to))
  })
  const hold = { holdPrepareMs: round(prepares.reduce((sum, entry) => sum + entry.duration, 0)), holdPrepares: prepares.length }
  // A mount that inserted no image drew no stocks, whatever the hold prepared.
  if (!mount || !mount.images) return { stocks: 'none' as const, preparedStocks: false, ...hold, holdDecode: null, holdDecodeFailures: null, decodedBeforeStart: null }
  if (!mount.batch) return { stocks: 'measured' as const, preparedStocks: false, ...hold, holdDecode: null, holdDecodeFailures: null, decodedBeforeStart: null }
  const decoded = entries.find(entry => { const detail = detailOf(entry); return detail.step === 'prepare-decode' && detail.batch === mount.batch })
  const done = decoded && decoded.startTime + decoded.duration <= commit
  const failures = done ? detailOf(decoded).failed ?? 0 : null
  const holdDecode = !done ? 'pending' as const : failures ? 'failed' as const : 'decoded' as const
  return { stocks: 'prepared' as const, preparedStocks: true, ...hold, holdDecode, holdDecodeFailures: failures, decodedBeforeStart: holdDecode === 'decoded' }
}

/**
 * Each plate the crossing's mount inserted asks for a decode after the first
 * paint that carries it. Read when the bench reports: how many were mounted,
 * how many completed and their longest wait, and how many are pending or failed.
 */
export function postPaintDecodes(entries: BenchEntry[], mounts: Detail[]) {
  const ids = new Set(mounts.map(mount => mount.mount))
  const done = entries.filter(entry => { const detail = detailOf(entry); return detail.step === 'decode' && ids.has(detail.mount) })
  const completed = done.filter(entry => detailOf(entry).ok)
  const mounted = mounts.reduce((sum, mount) => sum + (mount.images ?? 0), 0)
  return { stockImages: mounted, decodeCompleted: completed.length, decodeFailed: done.length - completed.length,
    decodePending: mounted - done.length,
    // 0 means the plate had decoded by the time it was asked.
    decodeWaitMs: completed.length ? round(Math.max(...completed.map(entry => entry.duration))) : null }
}

/**
 * A crossing can mount more than once: a remeasure at its first layout, or art
 * that goes and comes back. The crossing's total covers every mount, and each
 * mount keeps its own counts.
 */
export function crossingDecodes(entries: BenchEntry[], mounts: Detail[]) {
  return { ...postPaintDecodes(entries, mounts),
    decodeMounts: mounts.map(mount => ({ mount: mount.mount, step: mount.step, ...postPaintDecodes(entries, [mount]) })) }
}
