import { expect, it, vi } from 'vitest'
import { fireEvent, render } from '@testing-library/react'
import { FixturesPage } from '../../src/components/FixturesPage'
import { BY_DATE, META } from '../../src/lib/fixtures'
import { bookDateLine, bookWeek, COVER_LIBRARY, posterBooks, restingBook } from '../../src/lib/lensSelectors'
import { matchdayLines } from '../../src/lib/matchdays'
import { COMPETITION_KEYS } from '../../src/lib/competitions'
import { wallGeometry, WALL_POSITIONS } from '../../src/lib/wallGeometry'
import { SPECIMEN_MONDAY } from './specimenSnapshot'
import { wideWindow } from './rig'
import { WallPhotographs } from '../../src/components/PosterRack'
import { getWallPhotograph } from '../../src/lib/photographs'

// One European week: two Champions League nights, a Europa night and a full weekend, so the
// wall has eight slides and every placard kind.
vi.mock('../../src/data/fixtures.json', async () => ({ default: (await import('./specimenSnapshot')).specimenSnapshot([0]).fixtures }))
vi.mock('../../src/data/meta.json', async () => ({ default: (await import('./specimenSnapshot')).specimenSnapshot([0]).meta }))

const all = new Set(COMPETITION_KEYS)
const books = () => posterBooks(bookWeek(SPECIMEN_MONDAY, BY_DATE, META.window), all)

function wall(width: number, height: number) {
  const restore = wideWindow(width, height)
  window.history.replaceState(null, '', '?date=' + SPECIMEN_MONDAY)
  const view = render(<FixturesPage today={SPECIMEN_MONDAY} lens="poster" />)
  const hung = (position: string) => view.container.querySelector<HTMLElement>('.wall-book[data-position="' + position + '"]')
  return { view, hung, restore }
}

it('hangs five books from 1280 px, in the Rack order, wrapping round the week', () => {
  const { view, hung, restore } = wall(1440, 900)
  try {
    expect(view.container.querySelector('.rack-faces')).toBeNull()
    const week = books()
    const slides = [...week.map(book => book.date), 'register']
    const rest = slides.indexOf(restingBook(week, SPECIMEN_MONDAY, SPECIMEN_MONDAY, new Date().toISOString()))
    const at = (offset: number) => slides[(rest + offset + slides.length) % slides.length]
    expect(WALL_POSITIONS.map(position => hung(position)?.dataset.date)).toEqual([at(-2), at(-1), at(0), at(1), at(2)])
    expect(view.container.querySelectorAll('.wall-book[data-position="outside"]')).toHaveLength(slides.length - 5)
    // Each book hangs where the growth table puts it.
    const geometry = wallGeometry(1440, 900)
    for (const position of WALL_POSITIONS) {
      const { left, top, width, height } = geometry.hangs[position]
      expect(hung(position)!.style.cssText).toBe(`left: ${left}px; top: ${top}px; width: ${width}px; height: ${height}px;`)
    }
    expect(view.container.querySelector<HTMLElement>('.gallery-wall')!.style.height).toBe('792px')
    // Only the centre opens; a neighbour is shown first.
    expect(hung('center')!.querySelector('.rack-face-hit')!.getAttribute('aria-label')).toMatch(/^Open /)
    expect(hung('right')!.querySelector('.rack-face-hit')!.getAttribute('aria-label')).toMatch(/^Show /)
    fireEvent.click(hung('right')!.querySelector('.rack-face-hit')!)
    expect(hung('center')!.dataset.date).toBe(at(1))
    expect(hung('far-left')!.dataset.date).toBe(at(-1))
  } finally { restore() }
})

it('prints every placard from the snapshot through the cover selectors', () => {
  const { hung, restore } = wall(1440, 900)
  try {
    const week = books()
    for (const position of ['far-left', 'left', 'right', 'far-right'] as const) {
      const slide = hung(position)!
      const placard = slide.querySelector('.wall-placard')!
      const book = week.find(item => item.date === slide.dataset.date)
      const far = position.startsWith('far')
      if (!book) {
        expect(placard.querySelector('h3')!.textContent).toBe('The Register')
        expect(placard.querySelector('.placard-sub')!.textContent).toBe('La Liga')
        continue
      }
      const [title, tagline] = COVER_LIBRARY[book.closed ? 'closed' : book.slot]
      const line = bookDateLine(book.date, book.shown, book.closed)
      expect(placard.querySelector('h3')!.textContent).toBe(title)
      expect([...placard.querySelectorAll('.book-date > span')].map(part => part.textContent))
        .toEqual([line.date, line.count, line.ending].filter(Boolean))
      expect([...placard.querySelectorAll('.matchday-line')].map(el => el.textContent!.replace(/ /g, ' ')))
        .toEqual(far ? [] : matchdayLines(book.shown).map(item => item.text))
      expect(placard.querySelector('.book-tagline')?.textContent).toBe(far ? undefined : tagline)
      // The words are on the placard under the frame, and none are on the photograph in it.
      expect(slide.querySelector('.book-frame')!.querySelector('picture')).not.toBeNull()
      expect(slide.querySelector('.book-frame')!.textContent).toBe('')
    }
  } finally { restore() }
})

// The cold read of PR 505, finding 8. jsdom lays nothing out, so the cover's words are made taller
// than the cover only once they are printed, as a browser draws a block no longer clipped away.
it('lets the phone cover\'s tagline give way when its photograph fails after the cover is drawn', async () => {
  const drawn = (element: HTMLElement) => !element.parentElement?.querySelector(':scope > picture')
  const tall = vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
    return this.matches('.book-scrim') && drawn(this) ? 520 : 0
  })
  const room = vi.spyOn(Element.prototype, 'clientHeight', 'get').mockImplementation(function (this: Element) {
    return this.matches('.book-cover') ? 480 : 0
  })
  const { view, restore } = wall(390, 844)
  try {
    const cover = view.container.querySelector<HTMLElement>('.gallery-wall[data-size="phone"] .wall-book[data-position="center"] .book-cover')!
    expect(cover.querySelector(':scope > picture')).not.toBeNull()
    expect(cover.dataset.tagline).toBeUndefined()
    fireEvent.error(cover.querySelector('img')!)
    await Promise.resolve()
    expect(cover.querySelector(':scope > picture')).toBeNull()
    expect(cover.dataset.tagline).toBe('gives-way')
  } finally { view.unmount(); restore(); tall.mockRestore(); room.mockRestore() }
})

it('drops the placard taglines under 900 px of height and keeps the Rack under 1280 px', () => {
  const short = wall(1440, 780)
  try {
    expect(short.view.container.querySelector('.wall-placard .book-tagline')).toBeNull()
    expect(short.view.container.querySelector<HTMLElement>('.gallery-wall')!.style.height).toBe('672px')
  } finally { short.restore() }
  short.view.unmount()
  const narrow = wall(1279, 800)
  try {
    expect(narrow.view.container.querySelector('.gallery-wall')).toBeNull()
    expect(narrow.view.container.querySelectorAll('.rack-faces .rack-slide').length).toBeGreaterThan(0)
  } finally { narrow.restore() }
})

it('hangs The Second Night in its own photograph on the wall', () => {
  const { view, restore } = wall(1440, 900)
  try {
    const week = books()
    const second = week.find(book => book.slot === 'secondNight')!
    const slide = view.container.querySelector('.wall-book[data-date="' + second.date + '"]')!
    // Its marker steps to it; then it hangs in the centre with its own plate.
    fireEvent.click(view.container.querySelectorAll('.rack-marker')[week.indexOf(second)]!)
    expect(slide.getAttribute('data-position')).toBe('center')
    expect(slide.querySelector('picture')!.getAttribute('data-photograph')).toBe('second-night')
    // Its landscape takes the wall once it has decoded.
    fireEvent.load(view.container.querySelector('picture[data-photograph="wall-second-night"] img')!)
    expect(view.container.querySelector('.wall-photograph[data-showing] picture')!.getAttribute('data-photograph')).toBe('wall-second-night')
  } finally { restore() }
})

const image = (view: ReturnType<typeof render>, name: string) =>
  view.container.querySelector<HTMLImageElement>(`picture[data-photograph="${name}"] img`)!

it('dissolves the wall between two photographs that never remount (G7-2)', () => {
  const files = (name: string) => getWallPhotograph(name as never)!
  const mon = files('mon'), tue = files('firstNight'), thu = files('europa'), sat = files('sat'), sun = files('sun')
  const view = render(<WallPhotographs first={mon} second={tue} />)
  const layers = () => [...view.container.querySelectorAll<HTMLElement>('.wall-photograph')]
  const state = () => layers().map(el => [el.querySelector('picture')?.dataset.photograph ?? null, el.style.opacity, el.dataset.showing])
  const [lower, upper] = layers()
  // On a page the next book's photograph has decoded during the hold, before any crossing.
  fireEvent.load(image(view, mon.name))
  fireEvent.load(image(view, tue.name))
  expect(state()).toEqual([[mon.name, '', ''], [tue.name, '0', undefined]])
  // Half way: the next book's photograph is half up, over the first at full strength.
  view.rerender(<WallPhotographs first={mon} second={tue} mix={.5} />)
  expect(state()).toEqual([[mon.name, '', ''], [tue.name, '0.5', '']])
  // The crossing ends: the photograph that came up is the one at rest, in the same element,
  // and the element under it takes the book after.
  view.rerender(<WallPhotographs first={tue} second={thu} />)
  expect(state()).toEqual([[thu.name, '', undefined], [tue.name, '1', '']])
  expect(layers()).toEqual([lower, upper])
  // The next crossing fades the upper one out over the lower: the same mix, the other way up.
  fireEvent.load(image(view, thu.name))
  view.rerender(<WallPhotographs first={tue} second={thu} mix={.25} />)
  expect(state()).toEqual([[thu.name, '', ''], [tue.name, '0.75', '']])
  view.rerender(<WallPhotographs first={thu} second={sat} />)
  expect(state()).toEqual([[thu.name, '', ''], [sat.name, '0', undefined]])
  // A step to a book that was not waiting loads its photograph in the element that is not
  // shown. Until it has decoded, the wall keeps the landscape it has.
  view.rerender(<WallPhotographs first={sun} second={mon} />)
  expect(state()).toEqual([[thu.name, '', ''], [sun.name, '0', undefined]])
  expect(layers()).toEqual([lower, upper])
})

it('keeps the decoded landscape until the one chosen decodes, through a failure and a second step', () => {
  const files = (name: string) => getWallPhotograph(name as never)!
  const mon = files('mon'), tue = files('firstNight'), wed = files('secondNight'), fri = files('fri'), sat = files('sat'), sun = files('sun')
  const view = render(<WallPhotographs first={mon} second={tue} />)
  const layers = () => [...view.container.querySelectorAll<HTMLElement>('.wall-photograph')]
  const shown = () => layers().filter(el => el.dataset.showing !== undefined)
    .map(el => [el.querySelector('picture')?.dataset.photograph ?? null, el.style.opacity || '1'])
  fireEvent.load(image(view, mon.name))
  expect(shown()).toEqual([[mon.name, '1']])
  // Friday is chosen from its marker. Its photograph is slow: Monday stays on the wall, and
  // Friday waits unseen, at full priority.
  view.rerender(<WallPhotographs first={fri} second={sat} />)
  expect(shown()).toEqual([[mon.name, '1']])
  expect(image(view, fri.name).getAttribute('fetchpriority')).toBe('high')
  expect(layers()[1]!.style.opacity).toBe('0')
  // It decodes, and only then is it the wall.
  fireEvent.load(image(view, fri.name))
  expect(shown()).toEqual([[fri.name, '1']])
  // A step to Sunday, then to Wednesday before Sunday arrives: Friday stays throughout, and
  // Sunday, overtaken, is never shown.
  view.rerender(<WallPhotographs first={sun} second={mon} />)
  expect(shown()).toEqual([[fri.name, '1']])
  view.rerender(<WallPhotographs first={wed} second={tue} />)
  expect(shown()).toEqual([[fri.name, '1']])
  expect(view.container.querySelector(`picture[data-photograph="${sun.name}"]`)).toBeNull()
  // Wednesday's photograph fails to load. The wall keeps Friday's rather than going blank.
  fireEvent.error(image(view, wed.name))
  expect(shown()).toEqual([[fri.name, '1']])
  // A step to Saturday, which decodes, takes the wall as usual.
  view.rerender(<WallPhotographs first={sat} second={sun} />)
  fireEvent.load(image(view, sat.name))
  expect(shown()).toEqual([[sat.name, '1']])
  // Stepping back to the book shown cancels nothing it needs: the other element takes the
  // next book again.
  view.rerender(<WallPhotographs first={sun} second={mon} />)
  view.rerender(<WallPhotographs first={sat} second={sun} />)
  expect(shown()).toEqual([[sat.name, '1']])
  expect(layers().map(el => el.querySelector('picture')?.dataset.photograph)).toContain(sun.name)
})

it('holds the decoded landscape through an automatic crossing until the next one decodes', () => {
  // Cold read finding 4, the crossing's half: the end of a crossing is not a decode.
  const files = (name: string) => getWallPhotograph(name as never)!
  const wed = files('secondNight'), thu = files('europa'), fri = files('fri'), sat = files('sat')
  const view = render(<WallPhotographs first={wed} second={thu} />)
  const layers = () => [...view.container.querySelectorAll<HTMLElement>('.wall-photograph')]
  const shown = () => layers().filter(el => el.dataset.showing !== undefined)
    .map(el => [el.querySelector('picture')?.dataset.photograph ?? null, el.style.opacity || '1'])
  fireEvent.load(image(view, wed.name))
  // Thursday's landscape is slow. The crossing runs without it, and nothing is mixed in.
  view.rerender(<WallPhotographs first={wed} second={thu} mix={.5} />)
  expect(shown()).toEqual([[wed.name, '1']])
  expect(layers()[1]!.style.opacity).toBe('0')
  // The crossing ends on Thursday. Wednesday's is still the wall, and Thursday's still loads.
  view.rerender(<WallPhotographs first={thu} second={fri} />)
  expect(shown()).toEqual([[wed.name, '1']])
  expect(image(view, thu.name)).not.toBeNull()
  // It decodes, and only then is it the wall; the element under it takes Friday.
  fireEvent.load(image(view, thu.name))
  expect(shown()).toEqual([[thu.name, '1']])
  expect(layers().map(el => el.querySelector('picture')?.dataset.photograph)).toEqual([fri.name, thu.name])
  // The other way up: Thursday's is the upper element, and a crossing fades it out over
  // Friday's. Friday's has not decoded, so Thursday's stays at full strength through the
  // crossing and the settle.
  view.rerender(<WallPhotographs first={thu} second={fri} mix={.75} />)
  expect(shown()).toEqual([[thu.name, '1']])
  view.rerender(<WallPhotographs first={fri} second={sat} />)
  expect(shown()).toEqual([[thu.name, '1']])
  // Friday's fails. The wall keeps Thursday's through the next crossing too, and takes
  // Saturday's once it has decoded.
  fireEvent.error(image(view, fri.name))
  view.rerender(<WallPhotographs first={fri} second={sat} mix={.5} />)
  expect(shown()).toEqual([[thu.name, '1']])
  view.rerender(<WallPhotographs first={sat} second={wed} />)
  expect(shown()).toEqual([[thu.name, '1']])
  fireEvent.load(image(view, sat.name))
  expect(shown()).toEqual([[sat.name, '1']])
})
