import { startPoster as startScene } from '../../src/lib/posterScene'
import { frameStats } from '../../src/lib/decorativeTime'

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

/**
 * What lifted a still: the governor's own samples through its first second
 * (posterScene marks them in the bench build), the p95 it judged, and each frame
 * over 17.5 ms with its time and whether a pointer was down during it. The
 * governor's rule is firstSecond() in decorativeTime.ts; this only reads it back.
 */
function firstSecondOf(clock: Performance, region: string, stilledAt: number, start: number, pointers: readonly (readonly [number, number])[]) {
  const governors = new Map<string, number[]>()
  for (const entry of clock.getEntriesByName('kickoff-bench-governor', 'mark')) {
    const name = (entry as PerformanceMark).detail as string
    if (!name.startsWith(region + '-')) continue
    governors.set(name, [...governors.get(name) ?? [], entry.startTime])
  }
  const samples = [...governors.values()].filter(times => times.at(-1)! <= stilledAt)
    .sort((a, b) => a.at(-1)! - b.at(-1)!).at(-1)
  if (!samples || samples.length < 2) return { firstSecond: null }
  const intervals = samples.slice(1).map((end, i) => ({ begin: samples[i]!, end, durationMs: end - samples[i]! }))
  const stats = frameStats(intervals.map(frame => frame.durationMs))
  return { firstSecond: {
    startedMs: round(samples[0]! - start), samples: intervals.length, p95Ms: round(stats.p95), worstMs: round(stats.worst),
    overBudget: intervals.filter(frame => frameStats([frame.durationMs]).overBudget).map(frame => ({
      endMs: round(frame.end - start), fromGovernorStartMs: round(frame.end - samples[0]!), durationMs: round(frame.durationMs),
      pointerDown: pointers.some(([down, up]) => down < frame.end && up > frame.begin),
    })),
  } }
}

export function decorationResult(clock: Performance, start: number, seen: boolean, pointers: readonly (readonly [number, number])[] = []) {
  const stills = clock.getEntriesByName(governorMark, 'mark').map(entry => ({
    region: (entry as PerformanceMark).detail as string,
    elapsedMs: Number((entry.startTime - start).toFixed(3)),
    ...firstSecondOf(clock, (entry as PerformanceMark).detail as string, entry.startTime, start, pointers),
  }))
  if (stills.length) return { decoration: 'stilled by the governor', governorStills: stills }
  return { decoration: seen ? 'live' : 'absent' }
}
