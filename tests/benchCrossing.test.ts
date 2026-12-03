import { expect, it } from 'vitest'
import { crossingDecodes, firstFrameWork, holdOf, mountOf, placeChecksOf, postPaintDecodes, splitAtLift, type BenchEntry } from './harness/benchCrossing'

const span = (startTime: number, duration: number, detail: unknown): BenchEntry => ({ startTime, duration, detail })

it('splits the frame that holds a lift at the lift’s timestamp', () => {
  // A lift 48 ms into a 50 ms interval: 48 ms of drag, 2 ms judged.
  expect(splitAtLift(1048, 1050, 50)).toEqual({ before: 48, after: 2 })
  // A lift stamped before the interval began leaves it all judged; one after it, all drag.
  expect(splitAtLift(990, 1050, 50)).toEqual({ before: 0, after: 50 })
  expect(splitAtLift(1060, 1050, 50)).toEqual({ before: 50, after: 0 })
})

it('charges the committing frame only with the work inside its bounds, and reports the frames before it as lead-in', () => {
  // Ticks at 0, 16 and 32: the commit lands 3 ms into frame 2.
  const ticks = [0, 16, 32]
  const entries = [span(10, 4, 'rack-draw'), span(20, 3, 'rack-draw'), span(14, 4, 'render'), span(19, 0, { step: 'mount', mount: 1 })]
  const work = firstFrameWork(ticks, 19, entries)
  expect(work).toMatchObject({ frameIndex: 2, frameMs: 16, committedAtMs: 3, frameEnd: 32, rackDrawMs: 3, renderMs: 2 })
  // The render span that crosses the boundary is split across it.
  expect(work.leadIn).toEqual({ frames: 1, rackDrawMs: 4, renderMs: 2 })
  expect(firstFrameWork([0, 16, 32], 5, entries)).toMatchObject({ frameIndex: 1, rackDrawMs: 4, renderMs: 2, leadIn: null })
})

it('reads the mounted batch’s own decode against the start: decoded, failed or still pending', () => {
  const mount = { step: 'mount', mount: 4, batch: 2, from: 1, to: 2, images: 8 }
  const prepare = (batch: number, at: number) => span(at, 1, { step: 'prepare', batch, from: 1, to: 2 })
  const decoded = (batch: number, at: number, end: number, failed = 0) => span(at, end - at, { step: 'prepare-decode', batch, images: 8, failed })
  // Batch 1 was discarded by a resize; its decode finished before the start but is not batch 2's.
  const entries = [prepare(1, 1000), decoded(1, 1000, 1100), prepare(2, 1200), span(2000, 0, mount)]
  expect(holdOf(entries, mount, 0, 2000)).toMatchObject({ stocks: 'prepared', holdPrepares: 2, holdPrepareMs: 2, holdDecode: 'pending', decodedBeforeStart: false })
  expect(holdOf([...entries, decoded(2, 1200, 2050)], mount, 0, 2000)).toMatchObject({ holdDecode: 'pending', decodedBeforeStart: false })
  expect(holdOf([...entries, decoded(2, 1200, 1500)], mount, 0, 2000)).toMatchObject({ holdDecode: 'decoded', holdDecodeFailures: 0, decodedBeforeStart: true })
  // Every plate's decode rejected.
  expect(holdOf([...entries, decoded(2, 1200, 1300, 8)], mount, 0, 2000)).toMatchObject({ holdDecode: 'failed', holdDecodeFailures: 8, decodedBeforeStart: false })
  // A preparation for another pair, or before the last crossing ended, is not this hold's.
  expect(holdOf([...entries, span(1300, 5, { step: 'prepare', batch: 3, from: 2, to: 3 })], mount, 1100, 2000)).toMatchObject({ holdPrepares: 1 })
  // A preparation between the last resting frame and the commit still counts.
  expect(holdOf([...entries, prepare(5, 1990)], mount, 0, 2000)).toMatchObject({ holdPrepares: 3 })
  expect(holdOf(entries, { step: 'mount', mount: 5, batch: 0, from: 1, to: 2, images: 8 }, 0, 2000)).toMatchObject({ stocks: 'measured', holdDecode: null, decodedBeforeStart: null })
  expect(mountOf(entries, 1900, 2016)).toEqual(mount)
})

it('reports every plate the mount inserted when the bench reports: completed waits, failures and pending', () => {
  const mount = { step: 'mount', mount: 7, images: 4 }
  const decode = (at: number, duration: number, ok: boolean, id = 7) => span(at, duration, { step: 'decode', mount: id, ok })
  // A 2 ms wait, a 2,000 ms wait, one asked 520 ms after the start, and one from another mount.
  const entries = [decode(40, 2, true), decode(40, 2000, true), decode(560, 1, true), decode(40, 1, true, 6)]
  expect(postPaintDecodes(entries, [mount])).toEqual({ stockImages: 4, decodeCompleted: 3, decodeFailed: 0, decodePending: 1, decodeWaitMs: 2000 })
  expect(postPaintDecodes([...entries, decode(40, 5, false)], [mount])).toMatchObject({ decodeFailed: 1, decodePending: 0, decodeWaitMs: 2000 })
  expect(postPaintDecodes([], [])).toEqual({ stockImages: 0, decodeCompleted: 0, decodeFailed: 0, decodePending: 0, decodeWaitMs: null })
})

it('reports an empty preparation as no stocks, keeping the hold’s work', () => {
  // No loaded image was eligible: the batch decoded nothing and the mount inserted no layer.
  const mount = { step: 'mount', mount: 3, batch: 4, from: 1, to: 2, images: 0 }
  const entries = [span(1000, 2, { step: 'prepare', batch: 4, from: 1, to: 2 }), span(1000, 3, { step: 'prepare-decode', batch: 4, images: 0, failed: 0 }), span(2000, 0, mount)]
  expect(holdOf(entries, mount, 0, 2000)).toEqual({ stocks: 'none', preparedStocks: false, holdPrepareMs: 2, holdPrepares: 1,
    holdDecode: null, holdDecodeFailures: null, decodedBeforeStart: null })
})

it('counts every mount of a crossing, with each mount’s own decodes', () => {
  // Mount 1's eight plates fail after paint; art goes and comes back, and mount 2's eight complete.
  const first = { step: 'mount', mount: 1, images: 8 }, second = { step: 'mount', mount: 2, images: 8 }
  const decode = (id: number, ok: boolean) => span(300, 4, { step: 'decode', mount: id, ok })
  const entries = [...Array.from({ length: 8 }, () => decode(1, false)), ...Array.from({ length: 8 }, () => decode(2, true))]
  const report = crossingDecodes(entries, [first, second])
  expect(report).toMatchObject({ stockImages: 16, decodeCompleted: 8, decodeFailed: 8, decodePending: 0, decodeWaitMs: 4 })
  expect(report.decodeMounts).toEqual([
    { mount: 1, step: 'mount', stockImages: 8, decodeCompleted: 0, decodeFailed: 8, decodePending: 0, decodeWaitMs: null },
    { mount: 2, step: 'mount', stockImages: 8, decodeCompleted: 8, decodeFailed: 0, decodePending: 0, decodeWaitMs: 4 },
  ])
})

it('totals each crossing’s raw place checks, including one after the committing frame’s end', () => {
  // Ticks at 0, 16 and 32; the commit lands in frame 1. One check straddles its
  // end, one falls wholly after it, and one belongs to a later crossing.
  const ticks = [0, 16, 32]
  const entries = [span(15.9, 0.7, 'place-check'), span(20, 0.4, 'place-check'), span(5, 1, 'render'), span(400, 0.1, 'place-check')]
  const work = firstFrameWork(ticks, 5, entries)
  // The first-frame breakdown keeps only the 0.1 ms inside frame 1.
  expect(work).toMatchObject({ frameIndex: 1, placeCheckMs: 0.1 })
  expect(firstFrameWork(ticks, 5, [span(20, 0.4, 'place-check')])).toMatchObject({ placeCheckMs: 0 })
  // The crossing's own total is the whole of both spans.
  expect(placeChecksOf(entries, 0, 32)).toEqual({ placeChecks: 2, placeCheckTotalMs: 1.1 })
  expect(placeChecksOf([span(20, 0.4, 'place-check')], 0, 32)).toEqual({ placeChecks: 1, placeCheckTotalMs: 0.4 })
  expect(placeChecksOf([], 0, 32)).toEqual({ placeChecks: 0, placeCheckTotalMs: 0 })
})
