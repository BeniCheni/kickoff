import { expect, it } from 'vitest'
import { firstSecond, frameClock, strongScheduler } from '../src/lib/decorativeTime'

it('shares one callback and starts each visible playhead at zero without catch-up', () => {
  const pending = new Map<number, (at: number) => void>()
  let id = 0
  const clock = frameClock(cb => { pending.set(++id, cb); return id }, key => { pending.delete(key) })
  function step(at: number) {
    expect(pending.size).toBe(1)
    const cb = [...pending.values()][0]!
    pending.clear()
    cb(at)
  }
  const a: number[] = [], b: number[] = []
  const off = clock.subscribe(ms => a.push(ms))
  step(12)
  const end = clock.subscribe(ms => b.push(ms))
  step(20); off(); step(30); end()
  expect(pending.size).toBe(0)
  expect(a).toEqual([0,8]); expect(b).toEqual([0,10])
  const resume = clock.subscribe(ms => b.push(ms))
  step(10000); resume()
  expect(b.at(-1)).toBe(0)
})

it('arbitrates pending events in board order and leaves a 400 ms quiet interval', () => {
  const s = strongScheduler()
  const auto = s.request('auto',1800), burst = s.request('burst',1100), opening = s.request('opening',220)
  s.advance(10); expect(opening.progress(10)).toBe(0)
  s.advance(230); expect(opening.done()).toBe(true)
  s.advance(629); expect(s.busy()).toBe(false)
  s.advance(630); expect(burst.progress(630)).toBe(0)
  burst.cancel(700); s.advance(1099); expect(s.busy()).toBe(false)
  s.advance(1100); expect(auto.progress(1100)).toBe(0)
})

it.each([[16.7,'pass'],[33.4,'still']] as const)('measures a full first second at %s ms', (interval, expected) => {
  const sample = firstSecond()
  for (let i=0; i*interval<1000; i++) expect(sample(i*interval)).toBe('running')
  expect(sample(Math.ceil(1000/interval)*interval)).toBe(expected)
  expect(sample(90000)).toBe(expected)
})

it.each([
  ['whole milliseconds', (n: number) => Math.floor(n * 1000 / 60), 'pass'],
  ['tenths of a millisecond', (n: number) => Math.round(n * 10000 / 60) / 10, 'pass'],
  ['three dropped frames', (n: number) => (n + Math.min(n, 3)) * 1000 / 60, 'still'],
  ['30 Hz', (n: number) => n * 1000 / 30, 'still'],
] as const)('judges the first second on %s stamps', (_, stamp, expected) => {
  const sample = firstSecond()
  let frame = 0
  while (stamp(frame) < 1000) expect(sample(stamp(frame++))).toBe('running')
  expect(sample(stamp(frame))).toBe(expected)
})
