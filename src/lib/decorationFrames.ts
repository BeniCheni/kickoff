import { frameClock, strongScheduler } from './decorativeTime'

declare const __KICKOFF_DECORATION__: boolean
export const onlineDecoration = typeof __KICKOFF_DECORATION__ === 'undefined' || __KICKOFF_DECORATION__
declare const __KICKOFF_BENCH_CANDIDATES__: boolean
declare const __KICKOFF_HARNESS__: boolean
export const inBench = typeof __KICKOFF_BENCH_CANDIDATES__ !== 'undefined' && __KICKOFF_BENCH_CANDIDATES__
  && location.pathname.startsWith('/tests/harness/')
export const posterDecoration = onlineDecoration && !(inBench && new URLSearchParams(location.search).has('layerOff'))
const harnessBuild = typeof __KICKOFF_BENCH_CANDIDATES__ !== 'undefined' && __KICKOFF_BENCH_CANDIDATES__
  || typeof __KICKOFF_HARNESS__ !== 'undefined' && __KICKOFF_HARNESS__
export const benchCandidates = harnessBuild && location.pathname.startsWith('/tests/harness/') && new URLSearchParams(location.search).has('candidates')
export const frames = /* @__PURE__ */ frameClock(callback => window.requestAnimationFrame(callback), id => window.cancelAnimationFrame(id))
export const strong = /* @__PURE__ */ strongScheduler()

/** PR 6 sleeps on a timer during holds. During crossings it samples the page's frame. */
export function nextFrame(callback: () => void) {
  const stop = frames.subscribe(() => { stop(); callback() })
  return stop
}

/**
 * Bench build only: the phone bench reads these spans to say what ran in a
 * crossing's first frame. Every caller guards with `if (inBench)`, so the
 * Vite builds drop the call and its names. Next leaves the define unset, so
 * its chunks keep them, inert: `inBench` is false there.
 */
export function benchSpan(detail: string | { step: string } & Record<string, unknown>, start: number, end = performance.now()) {
  performance.measure('kickoff-bench-span', { start, end, detail })
}
