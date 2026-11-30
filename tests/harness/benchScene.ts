import { startPoster as startScene } from '../../src/lib/posterScene'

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

export function decorationResult(clock: Performance, start: number, seen: boolean) {
  const stills = clock.getEntriesByName(governorMark, 'mark').map(entry => ({
    region: (entry as PerformanceMark).detail as string,
    elapsedMs: Number((entry.startTime - start).toFixed(3)),
  }))
  if (stills.length) return { decoration: 'stilled by the governor', governorStills: stills }
  return { decoration: seen ? 'live' : 'absent' }
}
