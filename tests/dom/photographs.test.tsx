import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, within } from '@testing-library/react'
import { FixturesPage } from '../../src/components/FixturesPage'
import { QuietWeek } from '../../src/components/QuietWeek'
import { TablePage } from '../../src/components/TablePage'
import { META } from '../../src/lib/fixtures'
import * as photographs from '../../src/lib/photographs'
import * as standings from '../../src/lib/standings'
import { addDays } from '../../src/lib/time'

vi.mock('../../src/data/fixtures.json', async () => {
  const { edgeFixture } = await import('../fixtures/edgeFixtures')
  return { default: [
    edgeFixture({ id: 'synthetic:monday', kickoffUtc: '2030-01-14T20:00:00.000Z' }),
    edgeFixture({ id: 'synthetic:saturday', kickoffUtc: '2030-01-19T20:00:00.000Z' }),
  ] }
})
vi.mock('../../src/data/meta.json', async (original) => ({
  default: { ...(await original<{ default: typeof import('../../src/data/meta.json') }>()).default,
    window: { from: '2030-01-02', to: '2030-01-27' } },
}))

const active = new Set(['laliga'] as const)
const quiet = '2030-01-07'
const matchWeek = '2030-01-14'
const beyond = addDays(META.window.from, -7)
const generated = /generated photographs?\b|photograph\b[^.]*\bis generated/i

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  window.history.replaceState(null, '', '/')
})

function fixtures(date: string, lens: 'poster' | 'ledger' = 'poster') {
  window.history.replaceState(null, '', '?date=' + date)
  return render(<FixturesPage today={date} lens={lens} />).container
}

function assertPictures(root: HTMLElement) {
  const pictures = [...root.querySelectorAll('picture[data-photograph]')]
  expect(pictures.length).toBeGreaterThan(0)
  for (const picture of pictures) {
    // The picture brings no words with it (Beni, 20 Dec 2026); the page's foot has the disclosure.
    expect(picture.textContent).toBe('')
    expect(picture.nextElementSibling?.tagName).not.toBe('SMALL')
    expect(picture.querySelector('source[type="image/avif"]')?.getAttribute('srcset')).toContain('w')
    expect(picture.querySelector('source[type="image/webp"]')?.getAttribute('sizes')).toBeTruthy()
    const img = picture.querySelector('img')!
    expect(img.getAttribute('alt')).toBe('')
    expect(img.getAttribute('src')).toMatch(/\.webp$/)
    expect(Number(img.getAttribute('width'))).toBeGreaterThan(0)
    expect(Number(img.getAttribute('height'))).toBeGreaterThan(0)
    if (img.getAttribute('fetchpriority') !== 'high') {
      expect(img.getAttribute('loading')).toBe('lazy')
      expect(img.getAttribute('decoding')).toBe('async')
    }
  }
}

function assertNoPictures(root: HTMLElement, { foot = true } = {}) {
  expect(root.querySelector('picture')).toBeNull()
  const pageFoot = root.querySelector('.page-foot')
  if (foot) {
    expect(pageFoot, 'expected the page foot to remain without photographs').not.toBeNull()
    expect(pageFoot?.textContent).not.toMatch(generated)
  } else {
    expect(pageFoot).toBeNull()
  }
}

it('names the photographs on the Poster and gives only the resting cover priority', () => {
  const root = fixtures(matchWeek)
  assertPictures(root)
  expect(root.querySelector('.book-cover picture')).toBeTruthy()
  expect(root.querySelector('.part-plate picture')).toBeTruthy()
  expect(root.querySelectorAll('[fetchpriority=high]')).toHaveLength(1)
  expect(root.querySelector('.rack-slide[data-position=center] img')?.getAttribute('fetchpriority')).toBe('high')
  expect(root.querySelector('img[fetchpriority=high]')?.getAttribute('loading')).toBe('eager')
  expect(root.querySelector('.page-foot')?.textContent).toContain('Every photograph on this page is generated. Book titles and taglines, where shown, are ILLUSTRATIVE.')
  // The pattern the photograph-free pages are checked against has to know this sentence.
  expect(root.querySelector('.page-foot')?.textContent).toMatch(generated)
  fireEvent.click(within(root).getByRole('button', { name: /^Open / }))
  // The open book shows its own landscape (gallery PR 2): this week rests on Monday, and the
  // plaque hangs Monday's landscape, not any wall photograph.
  expect(root.querySelector('.opened-book')?.getAttribute('data-slot')).toBe('mon')
  expect(root.querySelector('.opened-book .opened-photograph picture')?.getAttribute('data-photograph')).toBe('wall-mon')
  expect(root.querySelector('.opened-book .opened-photograph')?.textContent).toBe('')
  expect(root.querySelector('.opened-book .part-plate')).toBeNull()
})

it('adds the quiet photograph only to a fully covered quiet week', () => {
  const root = fixtures(quiet)
  assertPictures(root)
  expect(root.querySelector('.quiet-art')?.textContent).toBe('')
  expect(root.querySelector('.page-foot')?.textContent).toContain('The photograph is generated.')
  expect(root.querySelector('.page-foot')?.textContent).toContain('Titles and taglines are ILLUSTRATIVE.')
  fireEvent.error(root.querySelector('.quiet-art img')!)
  assertNoPictures(root)
  expect(within(root).getByRole('heading', { name: 'A Quiet Week' })).toBeTruthy()
})

it('keeps fully and partly uncovered quiet covers and the Ledger on flat stock', () => {
  const root = fixtures(beyond)
  assertNoPictures(root)
  expect(within(root).getByRole('heading', { name: 'Beyond the Snapshot' })).toBeTruthy()
  const { container } = render(<QuietWeek start={beyond} today={beyond} active={active} now={META.lastSyncAt} coverage="partial" />)
  expect(container.querySelector('picture')).toBeNull()
  cleanup()
  assertNoPictures(fixtures(matchWeek, 'ledger'))
})

it('pairs the short Register window with its foot and falls back to flat stock on error', () => {
  const { container } = render(<TablePage />)
  assertPictures(container)
  expect(container.querySelector('.register-cover-art')?.textContent).toBe('')
  expect(container.querySelector('.register-cover-art img')?.getAttribute('sizes')).toBe('(min-width: 820px) 820px, 100vw')
  expect(container.querySelector('.page-foot')?.textContent).toContain('The photograph on the cover is generated. The title is ILLUSTRATIVE.')
  fireEvent.error(container.querySelector('.register-cover-art img')!)
  assertNoPictures(container)
  expect(within(container).getByText('The Register', { exact: true })).toBeTruthy()
  // Plain stock prints the title, and the foot still says it is made up (cold read, finding 2).
  const foot = [...container.querySelectorAll('.page-foot p.page-foot-copy')].map(line => line.textContent)
  expect(foot).toContain('The title is ILLUSTRATIVE.')
  expect(foot.join(' ')).not.toMatch(/photograph/i)
})

it('falls back when an image has already failed at mount', () => {
  vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockReturnValue(true)
  vi.spyOn(HTMLImageElement.prototype, 'naturalWidth', 'get').mockReturnValue(0)
  const { container } = render(<TablePage />)
  assertNoPictures(container)
  expect(container.querySelector('.register-cover-art')?.getAttribute('aria-hidden')).toBe('true')
})

it('keeps the empty Table on flat stock', () => {
  vi.spyOn(standings, 'tableFor').mockReturnValue([])
  const { container } = render(<TablePage />)
  expect(container.querySelector('[data-empty-table]')).toBeTruthy()
  assertNoPictures(container, { foot: false })
})

it('prints no photograph or related copy when the build has no photographs', () => {
  vi.spyOn(photographs, 'getPhotograph').mockReturnValue(undefined)
  assertNoPictures(fixtures(matchWeek))
  cleanup()
  assertNoPictures(fixtures(quiet))
  cleanup()
  assertNoPictures(render(<TablePage />).container)
})
