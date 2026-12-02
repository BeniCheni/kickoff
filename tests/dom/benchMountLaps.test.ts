import { afterEach, expect, it, vi } from 'vitest'
import { firstFrameWork, type BenchEntry } from '../harness/benchCrossing'

// The bench build's spans, recorded from the real mount with the bench flag on.
const spans: BenchEntry[] = []
vi.mock('../../src/lib/decorationFrames', async original => ({
  ...await original<typeof import('../../src/lib/decorationFrames')>(),
  inBench: true,
  benchSpan: (detail: unknown, start: number, end = performance.now()) => { spans.push({ startTime: start, duration: end - start, detail }) },
}))
const { stillCrossing } = await import('../../src/lib/stillCrossing')

let clock = 0
function rack() {
  const faces = document.createElement('div')
  faces.className = 'rack-faces'
  faces.setAttribute('data-art-capable', '')
  for (const [i, position] of ['left', 'center', 'right'].entries()) {
    const slide = document.createElement('div')
    slide.className = 'rack-slide'
    slide.dataset.position = position
    const picture = document.createElement('picture')
    const img = document.createElement('img')
    Object.defineProperties(img, {
      naturalWidth: { value: 1170 }, naturalHeight: { value: 1560 },
      currentSrc: { value: 'http://kickoff.test/photographs/' + i + '-1170.avif' }, complete: { value: true },
    })
    picture.append(img)
    slide.append(picture)
    faces.append(slide)
  }
  document.body.append(faces)
  return faces
}

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); document.body.innerHTML = ''; spans.length = 0 })

it('records each mount lap with its own start and end, so a frame boundary splits them where they ran', () => {
  vi.spyOn(performance, 'now').mockImplementation(() => clock)
  vi.stubGlobal('requestAnimationFrame', () => 0)
  vi.stubGlobal('ResizeObserver', undefined)
  // Each box read takes 1 ms and each stock's insertion 1 ms.
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(() => {
    clock += 1
    return { left: 0, top: 0, width: 300, height: 400, right: 300, bottom: 400, x: 0, y: 0, toJSON() {} } as DOMRect
  })
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(300)
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(400)
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(390)
  const faces = rack()
  const insert = faces.insertBefore.bind(faces)
  vi.spyOn(faces, 'insertBefore').mockImplementation(<T extends Node>(node: T, child: Node | null) => { clock += 1; return insert(node, child) as T })
  // The mount starts at 14 ms: layout reads run 14 to 18, the three insertions 18 to 21.
  clock = 14
  const end = stillCrossing(faces, 0, 1)
  expect(faces.querySelectorAll('.rack-still-stock')).toHaveLength(3)
  expect(clock).toBe(21)
  // Frames at 0, 16 and 32; the commit lands in frame 2.
  const work = firstFrameWork([0, 16, 32], 17, spans)
  expect(work).toMatchObject({ frameIndex: 2, mountLayoutMs: 2, mountInsertMs: 3 })
  expect(work.leadIn).toEqual({ frames: 1, mountLayoutMs: 2 })
  end()
})
