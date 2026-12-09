import { expect, it } from 'vitest'
import { decorationResult } from '../harness/benchScene'
import { firstSecond } from '../../src/lib/decorativeTime'

// A Performance stand-in holding the marks the bench build writes: the
// governor's samples (posterScene) and its still (benchScene's stills Set).
function clock(marks: { name: string; startTime: number; detail: string }[]) {
  return { getEntriesByName: (name: string) => marks.filter(mark => mark.name === name) } as unknown as Performance
}

it('reports the first second the governor judged: its p95 and each frame over 17.5 ms, with any pointer down', () => {
  // A 17 ms rhythm from 100 ms, with a swipe pressed at 400 ms and lifted at 520 ms,
  // during which three frames run 40 ms; one more 20 ms frame later, with no pointer.
  const times = [100]
  while (times.at(-1)! - 100 < 1000) {
    const at = times.at(-1)!
    times.push(at + (at >= 400 && at < 520 ? 40 : at >= 800 && at < 817 ? 20 : 17))
  }
  const judge = firstSecond()
  const verdicts = times.map(at => judge(at))
  expect(verdicts.at(-1)).toBe('still')
  const governor = 'rack-99'
  const result = decorationResult(clock([
    ...times.map(startTime => ({ name: 'kickoff-bench-governor', startTime, detail: governor })),
    // An earlier, unrelated governor for the same region that passed.
    { name: 'kickoff-bench-governor', startTime: 10, detail: 'rack-5' }, { name: 'kickoff-bench-governor', startTime: 27, detail: 'rack-5' },
    { name: 'bench-governor-still', startTime: times.at(-1)! + .5, detail: 'rack' },
  ]), 50, true, [[400, 520]])
  expect(result.decoration).toBe('stilled by the governor')
  const still = result.governorStills![0]!
  expect(still.region).toBe('rack')
  expect(still.firstSecond).toMatchObject({ startedMs: 50, samples: times.length - 1, p95Ms: 40 })
  const over = still.firstSecond!.overBudget
  expect(over.map(frame => [frame.durationMs, frame.pointerDown])).toEqual([[40, true], [40, true], [40, true], [20, false]])
  expect(over[0]).toMatchObject({ endMs: 396, fromGovernorStartMs: 346 })
})

it('reads no first second when the governor left no samples', () => {
  const result = decorationResult(clock([{ name: 'bench-governor-still', startTime: 900, detail: 'part' }]), 0, true)
  expect(result.governorStills).toEqual([{ region: 'part', elapsedMs: 900, firstSecond: null }])
})

it('reports a governor that never finished its first second as partial, with no p95', () => {
  // Pass 1 #12: two marks, 10 and 35 ms, and the region gone. The governor was still running.
  const judge = firstSecond()
  expect([judge(10), judge(35)]).toEqual(['running', 'running'])
  const partial = decorationResult(clock([10, 35].map(startTime => ({ name: 'kickoff-bench-governor', startTime, detail: 'rack-0' }))), 0, true)
  expect(partial.decoration).toBe('live')
  expect(partial.governors).toHaveLength(1)
  expect(partial.governors[0]).toMatchObject({ region: 'rack', complete: false, partialMs: 25, samples: 1 })
  expect(partial.governors[0]).not.toHaveProperty('p95Ms')
  expect(partial.governors[0]).not.toHaveProperty('worstMs')
  // A completed second at a steady 16.7 ms is judged, and reported with its p95.
  const times = [10]
  while (times.at(-1)! - 10 < 1000) times.push(times.at(-1)! + 16.7)
  const steady = firstSecond()
  expect(times.map(at => steady(at)).at(-1)).toBe('pass')
  const complete = decorationResult(clock(times.map(startTime => ({ name: 'kickoff-bench-governor', startTime, detail: 'rack-1' }))), 0, true)
  const judged = complete.governors[0]!
  expect(judged).toMatchObject({ region: 'rack', complete: true, samples: times.length - 1 })
  expect(judged.complete && judged.p95Ms).toBeCloseTo(16.7, 3)
})

it('keeps a governor that left a single mark, with no measured interval and no p95', () => {
  // Pass 2.5 #22: one rack-0 mark at 10 ms and the region gone. The report must say so, not drop it.
  const result = decorationResult(clock([{ name: 'kickoff-bench-governor', startTime: 10, detail: 'rack-0' }]), 0, true)
  expect(result.governors).toHaveLength(1)
  expect(result.governors[0]).toMatchObject({ region: 'rack', startedMs: 10, samples: 0, complete: false, partialMs: 0, overBudget: [] })
  expect(result.governors[0]).not.toHaveProperty('p95Ms')
  expect(result.governors[0]).not.toHaveProperty('worstMs')
})

it('calls a first second complete exactly when the governor judged it, at the floating-point edge', () => {
  // Pass 2.5 #21: 61 frames from 24.1 ms at 60 Hz, rounded as Chrome rounds them. The intervals
  // sum to 1000, so the governor judges, but the last mark less the first is 999.9999999999999.
  const times = Array.from({ length: 61 }, (_, i) => Math.round((24.1 + i * 1000 / 60) * 10) / 10)
  expect(times.at(-1)! - times[0]!).toBeLessThan(1000)
  const judge = firstSecond()
  expect(times.map(at => judge(at)).at(-1)).toBe('pass')
  const result = decorationResult(clock(times.map(startTime => ({ name: 'kickoff-bench-governor', startTime, detail: 'rack-0' }))), 0, true)
  const judged = result.governors[0]!
  expect(judged).toMatchObject({ region: 'rack', complete: true, samples: 60 })
  expect(judged).not.toHaveProperty('partialMs')
  expect(judged.complete && judged.p95Ms).toBeCloseTo(16.7, 3)
})
