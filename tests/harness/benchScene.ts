import { startPoster as startScene } from '../../src/lib/posterScene'
import { firstSecond, frameStats } from '../../src/lib/decorativeTime'

const governorMark = 'bench-governor-still'

// Each fresh bench iframe owns a visit. The scene writes a region kind only
// when its first-second test fails. Context refusal and loss write "all".
const visitStills = new class extends Set<string> {
  override add(kind: string) {
    if (kind !== 'all' && !this.has(kind)) {
      performance.mark(governorMark, { startTime: performance.now(), detail: kind })
    }
    return super.add(kind)
  }
}()

export function startPoster(root: HTMLElement) {
  const measuring = location.pathname.startsWith('/tests/harness/')
    && new URLSearchParams(location.search).get('bench') === 'frame'
  return measuring ? startScene(root, undefined, visitStills) : startScene(root)
}

const round = (ms: number) => Number(ms.toFixed(3))

type LongFrameScript = { invoker?: string; invokerType?: string; sourceURL?: string; sourceFunctionName?: string; duration: number; forcedStyleAndLayoutDuration?: number }
type LongFrame = PerformanceEntry & { blockingDuration?: number; renderStart?: number; styleAndLayoutStart?: number; scripts?: LongFrameScript[] }

/** Each governor's own samples through its first second, by the name posterScene gives it. */
function governorSamples(clock: Performance) {
  const governors = new Map<string, number[]>()
  for (const entry of clock.getEntriesByName('kickoff-bench-governor', 'mark')) {
    const name = (entry as PerformanceMark).detail as string
    governors.set(name, [...governors.get(name) ?? [], entry.startTime])
  }
  return governors
}

/** The first second as the governor judged it: its p95, each frame over 17.5 ms with its
 *  time and whether a pointer was down, and (in Chrome) the long animation frames that
 *  overlapped it, with the scripts that ran in each. The governor judges once its frame
 *  intervals add to a second, so the samples are replayed through firstSecond() itself
 *  rather than measured end to end, which can fall a rounding short (#449 Pass 2.5, #21).
 *  A region that went away sooner left a partial run: it is reported with its span and
 *  without a p95, which would read as a verdict the governor never reached (#449 Pass 1, #12). */
function firstSecondReport(samples: number[], start: number, pointers: readonly (readonly [number, number])[], longFrames: readonly PerformanceEntry[]) {
  const intervals = samples.slice(1).map((end, i) => ({ begin: samples[i]!, end, durationMs: end - samples[i]! }))
  const stats = frameStats(intervals.map(frame => frame.durationMs))
  const from = samples[0]!, to = samples.at(-1)!
  const script = (entry: LongFrameScript) => ({ invoker: entry.invoker, type: entry.invokerType,
    source: entry.sourceURL?.replace(/^https?:\/\/[^/]+/, '').replace(/\?.*$/, ''), fn: entry.sourceFunctionName || undefined,
    durationMs: round(entry.duration), forcedLayoutMs: entry.forcedStyleAndLayoutDuration ? round(entry.forcedStyleAndLayoutDuration) : undefined })
  const judge = firstSecond()
  const complete = samples.map(at => judge(at)).at(-1) !== 'running'
  return {
    startedMs: round(from - start), samples: intervals.length,
    ...(complete ? { complete, p95Ms: round(stats.p95), worstMs: round(stats.worst) } : { complete, partialMs: round(to - from) }),
    overBudget: intervals.filter(frame => frameStats([frame.durationMs]).overBudget).map(frame => ({
      endMs: round(frame.end - start), fromGovernorStartMs: round(frame.end - from), durationMs: round(frame.durationMs),
      pointerDown: pointers.some(([down, up]) => down < frame.end && up > frame.begin),
    })),
    longFrames: (longFrames as LongFrame[]).filter(entry => entry.startTime < to && entry.startTime + entry.duration > from).map(entry => ({
      startMs: round(entry.startTime - start), fromGovernorStartMs: round(entry.startTime - from), durationMs: round(entry.duration),
      blockingMs: round(entry.blockingDuration ?? 0),
      renderMs: entry.renderStart ? round(entry.startTime + entry.duration - entry.renderStart) : 0,
      styleAndLayoutMs: entry.styleAndLayoutStart ? round(entry.startTime + entry.duration - entry.styleAndLayoutStart) : 0,
      scripts: (entry.scripts ?? []).filter(s => s.duration >= 1).map(script),
    })),
  }
}

/**
 * What lifted a still: the governor's own samples through its first second
 * (posterScene marks them in the bench build), the p95 it judged, and each frame
 * over 17.5 ms with its time and whether a pointer was down during it. The
 * governor's rule is firstSecond() in decorativeTime.ts; this only reads it back.
 */
function firstSecondOf(clock: Performance, region: string, stilledAt: number, start: number, pointers: readonly (readonly [number, number])[], longFrames: readonly PerformanceEntry[]) {
  const samples = [...governorSamples(clock)].filter(([name]) => name.startsWith(region + '-')).map(([, times]) => times)
    .filter(times => times.at(-1)! <= stilledAt).sort((a, b) => a.at(-1)! - b.at(-1)!).at(-1)
  if (!samples || samples.length < 2) return { firstSecond: null }
  return { firstSecond: firstSecondReport(samples, start, pointers, longFrames) }
}

/** Every governor that left a mark, stilled or not, so a live run reports its p95 too. One
 *  whose region went away after a single mark stays in, partial with no interval (#449 Pass 2.5, #22). */
function governorsOf(clock: Performance, start: number, pointers: readonly (readonly [number, number])[], longFrames: readonly PerformanceEntry[]) {
  return [...governorSamples(clock)].map(([name, times]) => ({
    region: name.slice(0, name.lastIndexOf('-')),
    ...firstSecondReport(times, start, pointers, longFrames),
  }))
}

export function decorationResult(clock: Performance, start: number, seen: boolean, pointers: readonly (readonly [number, number])[] = [], longFrames: readonly PerformanceEntry[] = []) {
  const governors = governorsOf(clock, start, pointers, longFrames)
  const stills = clock.getEntriesByName(governorMark, 'mark').map(entry => ({
    region: (entry as PerformanceMark).detail as string,
    elapsedMs: Number((entry.startTime - start).toFixed(3)),
    ...firstSecondOf(clock, (entry as PerformanceMark).detail as string, entry.startTime, start, pointers, longFrames),
  }))
  if (stills.length) return { decoration: 'stilled by the governor', governorStills: stills, governors }
  return { decoration: seen ? 'live' : 'absent', governors }
}
