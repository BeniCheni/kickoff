import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { FixturesPage } from '../../src/components/FixturesPage'
import { BY_DATE } from '../../src/lib/fixtures'
import { addDays, bookCalendar, startOfWeek } from '../../src/lib/time'
import { restingBook, type MatchdayBook } from '../../src/lib/lensSelectors'
import { act, fireEvent } from '@testing-library/react'
import { CoverBand } from '../../src/components/CoverBand'
import { edgeFixture, cannotClose } from '../fixtures/edgeFixtures'
import { BookShelf } from '../../src/components/BookShelf'
import { PosterPart } from '../../src/components/PosterPart'
import { PosterWeek } from '../../src/components/PosterWeek'
import type { Fixture } from '../../src/lib/schema'

// Two tests below need weeks of a shape no sync promises: a Champions League night, and an
// empty week before a matchday. Two specimen weeks with an empty one between take the
// committed files' place for this file (#402); every other case brings its own rows.
vi.mock('../../src/data/fixtures.json', async () => ({ default: (await import('./specimenSnapshot')).specimenSnapshot([0, 2]).fixtures }))
vi.mock('../../src/data/meta.json', async () => ({ default: (await import('./specimenSnapshot')).specimenSnapshot([0, 2]).meta }))

describe('Poster day-header wiring', () => {
  it('renders the extracted TBC segment without promoting filler times', () => {
    const fixtures: Fixture[] = Array.from({ length: 3 }, (_, i) => ({
      id: `pl:synthetic-${i}`, competition: 'pl',
      home: { name: `Home ${i}` }, away: { name: `Away ${i}` },
      kickoffUtc: '2026-09-05T19:00:00.000Z', venueTz: 'Europe/London',
      status: 'scheduled', timeConfidence: 'round_placeholder',
      source: { provider: 'espn', sourceId: `synthetic-${i}`, fetchedAt: '2026-09-05T12:00:00.000Z' },
    }))
    render(<PosterWeek days={[{ date: '2026-09-05', isToday: true, shown: fixtures, total: fixtures.length }]} />)
    expect(screen.getByText('3 MATCHES')).toBeTruthy()
    expect(screen.getByText('SAT 5 SEP')).toBeTruthy()
    expect(screen.getByText('FIRST KICKOFF NOT SET').dataset.voice).toBe('amber')
    expect(screen.queryByText(/3:00 PM/)).toBeNull()
  })
})

describe('the lower band', () => {
  const now = '2026-11-22T20:15:00Z'
  it('prints each stored final, including the shootout, with no invented result', () => {
    const view = render(<CoverBand shown={cannotClose} now={now} />)
    expect([...view.container.querySelectorAll('.band-result')].map(el => el.textContent)).toEqual(['2–1 FT', '2–1 AET', '3–3 (2–4) PENS'])
    expect(view.container.querySelector('[data-band-fixture="abandoned"]')).toBeNull()
    expect(view.container.querySelector('.band-summary')).toBeNull()
    view.rerender(<CoverBand shown={[edgeFixture({ status: 'full_time' })]} now={now} />)
    expect(screen.getByText('FT').textContent).toBe('FT')
  })
  it('caps unique kickoffs at three and keeps the count open when a remaining match is scheduled', () => {
    const day = Array.from({ length: 5 }, (_, i) => edgeFixture({
      id: 'held-' + i, kickoffUtc: '2026-11-22T' + (14 + i) + ':00:00Z',
      status: i === 4 ? 'scheduled' : 'full_time',
    }))
    const view = render(<CoverBand shown={day} now={now} />)
    expect(view.container.querySelectorAll('[data-band-fixture]')).toHaveLength(3)
    expect(screen.getByText('+ 2 more, from 12:00 PM ET')).toBeTruthy()
  })
  it('keeps a live score in ink and the last seen score with KICKED OFF', () => {
    const f = edgeFixture({ status: 'in_play', result: { home: 1, away: 0 } })
    const view = render(<CoverBand shown={[f]} now={now} />)
    expect(screen.getByText('LIVE').dataset.voice).toBe('alarm')
    expect(screen.getByText('LIVE').parentElement?.textContent).toBe('1–0 LIVE')
    view.rerender(<CoverBand shown={[f]} now="2026-11-23T02:00:00Z" />)
    expect(screen.getByText('1–0 KICKED OFF').dataset.voice).toBe('amber')
    view.rerender(<CoverBand shown={[{ ...f, status: 'scheduled' }]} now={now} />)
    expect(screen.getByText('KICKED OFF').textContent).toBe('KICKED OFF')
  })
  it('names unique instants across groups, stopping before the first tie, and accounts for unset kickoffs separately', () => {
    const later = edgeFixture({ id: 'later', competition: 'ucl' })
    const first = edgeFixture({ id: 'first', kickoffUtc: '2026-11-22T14:30:00Z' })
    const same = { ...later, id: 'same', kickoffUtc: '2026-11-22T20:00:00Z' }
    const unset = edgeFixture({ id: 'unset', timeConfidence: 'round_placeholder', kickoffUtc: '2026-11-22T10:00:00Z' })
    const view = render(<CoverBand shown={[later, unset, same, first]} now="2026-11-21T12:00:00Z" />)
    expect([...view.container.querySelectorAll('[data-band-fixture]')].map(el => el.getAttribute('data-band-fixture'))).toEqual(['first'])
    expect(screen.getByText('+ 2 more, from 3:00 PM ET')).toBeTruthy()
    expect(screen.getByText('1 kickoff, time not yet set by the league').dataset.voice).toBe('amber')
    expect(screen.getByText('9:30 AM ET')).toBeTruthy()
    expect(screen.getByText('15:30 local')).toBeTruthy()
    expect(view.container.textContent).not.toContain('5:00 AM')
    view.rerender(<CoverBand shown={[{ ...later, status: 'full_time' }, { ...same, status: 'after_extra_time' }]} now={now} />)
    expect(screen.getByText('+ 2 more results')).toBeTruthy()
    expect(view.container.querySelector('[data-band-fixture]')).toBeNull()
  })
})

it('reads the Rack week, shown counts and Register league from URL state, including popstate', () => {
  const uclDate = [...BY_DATE].find(([, day]) => day.some(f => f.competition === 'ucl'))![0]
  const monday = startOfWeek(uclDate)
  const query = '?date=' + monday + '&only=ucl&league=pl'
  window.history.replaceState(null, '', query)
  const view = render(<FixturesPage today={addDays(monday, 14)} lens="poster" />)
  const expected = Array.from({ length: 7 }, (_, i) => addDays(monday, i)).filter(d => BY_DATE.get(d)?.some(f => f.competition === 'ucl'))
  const slides = () => [...view.container.querySelectorAll<HTMLElement>('.rack-slide')]
  expect(slides().map(el => el.dataset.date)).toEqual([...expected, 'register'])
  for (const el of slides().slice(0, -1)) {
    const count = BY_DATE.get(el.dataset.date!)!.filter(f => f.competition === 'ucl').length
    // The whole count token, so a wrong number cannot end in the right digits (#442, review finding 5).
    expect(el.querySelectorAll('.book-date > span')[1]?.textContent).toBe(count + (count === 1 ? ' MATCH' : ' MATCHES'))
  }
  expect(slides().at(-1)?.textContent).toContain('Premier League')
  const rack = screen.getByRole('region', { name: 'The Rack' })
  expect(rack.getAttribute('aria-roledescription')).toBe('carousel')
  for (const [i, slide] of slides().entries()) {
    const name = slide.getAttribute('aria-label')!
    expect(slide.getAttribute('role')).toBe('group')
    expect(slide.getAttribute('aria-roledescription')).toBe('slide')
    if (i < expected.length) {
      const title = slide.querySelector('.book-title')!.textContent
      expect(name).toBe(`${title}, ${bookCalendar(expected[i]!).longDate}, ${i + 1} of ${expected.length + 1}`)
    } else expect(name).toBe('The Register, Premier League table')
    expect(screen.getByRole('button', { name }).getAttribute('aria-current')).toBe(
      slide.dataset.position === 'center' ? 'true' : null)
  }
  act(() => {
    window.history.replaceState(null, '', query.replace('only=ucl', 'only='))
    window.dispatchEvent(new PopStateEvent('popstate'))
  })
  expect(slides().map(el => el.dataset.date)).toEqual(['register'])
  expect(screen.getByRole('button', { name: 'The Register, Premier League table' }).getAttribute('aria-current')).toBe('true')
  window.history.replaceState(null, '', '/')
})

it('rests on the next eligible matchday this week, the first open book elsewhere, or the last closed one', () => {
  const books: MatchdayBook[] = ['2026-11-23', '2026-11-24', '2026-11-25'].map(date => ({
    date, shown: [edgeFixture({ kickoffUtc: date + 'T20:00:00Z' })], closed: false, slot: 'midweek',
  }))
  const now = '2026-11-24T21:00:00Z'
  expect(restingBook(books, '2026-11-23', '2026-11-24', now)).toBe('2026-11-25')
  books[0]!.closed = true
  expect(restingBook(books, '2026-11-23', '2026-11-30', now)).toBe('2026-11-24')
  expect(restingBook(books.map(b => ({ ...b, closed: true })), '2026-11-23', '2026-11-30', now)).toBe('2026-11-25')
})

it.each([4, 5, 6, 26])('opens every shown row in place when a part contains %i matches', count => {
  const fixtures = Array.from({ length: count }, (_, i) => edgeFixture({ id: 'row-' + i }))
  const view = render(<PosterPart date="2026-11-21" shown={fixtures} hidden={3} closed={false} part={2} />)
  expect(screen.getByText('PART TWO')).toBeTruthy()
  const ids = () => [...view.container.querySelectorAll<HTMLElement>('[data-fixture-id]')].map(el => el.dataset.fixtureId)
  expect(ids()).toEqual(fixtures.slice(0, count >= 6 ? 4 : count).map(f => f.id))
  if (count <= 5) return expect(screen.queryByRole('button')).toBeNull()
  const button = screen.getByRole('button', { name: 'More stories · ' + (count - 4) + ' MATCHES · SAT · SHOW' })
  expect(button.getAttribute('aria-expanded')).toBe('false')
  fireEvent.click(button)
  expect(button.getAttribute('aria-expanded')).toBe('true')
  expect(button.textContent).toContain('HIDE')
  expect(ids()).toEqual(fixtures.map(f => f.id))
  expect(view.container.querySelectorAll('.stadium-clock')).toHaveLength(count)
  fireEvent.click(button)
  expect(ids()).toHaveLength(4)
})

it('keeps an all-hidden today in one dated account and skips it in the part numbers', () => {
  const fixture = edgeFixture()
  const view = render(<PosterWeek days={[
    { date: '2026-11-21', total: 1, shown: [fixture], isToday: false },
    { date: '2026-11-22', total: 2, shown: [], isToday: true },
    { date: '2026-11-23', total: 1, shown: [fixture], isToday: false },
  ]} />)
  expect([...view.container.querySelectorAll('.part-plate span')].map(el => el.textContent)).toEqual(['PART ONE', 'PART TWO'])
  const hidden = view.container.querySelector('.poster-hidden')!
  expect(hidden.querySelector('.book-date')?.textContent).toBe('SUN 22 NOV · 0 MATCHES')
  expect(hidden.querySelector('.week-hidden')?.textContent).toBe('2 hidden by filters')
  expect(hidden.querySelector('.part-plate, [data-fixture-id]')).toBeNull()
  expect(view.container.textContent).not.toMatch(/today/i)
})

it('keeps only visible date spines and labels the next week with its filtered count', () => {
  const book: MatchdayBook = { date: '2026-11-20', slot: 'fri', closed: false, shown: [edgeFixture()] }
  const view = render(<BookShelf books={[book]} resting={book.date} next={{ ...book, date: '2026-11-23' }}
    gaps={['MON 16 – THU 19 · no books this week']} />)
  // The words a spine may squeeze are their own elements, so each line is read whole.
  const whole = (selector: string, text: string) => (_: string, el: Element | null) => !!el?.matches(selector) && el.textContent === text
  expect(screen.getByText(whole('.spine-head small', 'NOW READING')).closest('[data-date]')?.getAttribute('data-date')).toBe(book.date)
  expect(screen.getByText('1 MATCH')).toBeTruthy()
  expect(screen.getByText(whole('.spine-next', 'Next week · Mon 23 Nov · 1 match'))).toBeTruthy()
  expect(screen.getByText('MON 16 – THU 19 · no books this week')).toBeTruthy()
  expect(screen.getByRole('button', { name: /NOW READING/ }).getAttribute('data-date')).toBe(book.date)
  expect(screen.getByRole('button', { name: /Next week/ }).getAttribute('data-upcoming')).toBe('true')
  view.rerender(<BookShelf books={[]} resting="register" next={book} gaps={[]} />)
  expect(view.container.querySelector('.book-spine')).toBeNull()
  expect(screen.getByText('All matchday books are hidden by filters.')).toBeTruthy()
})

it('gives a genuinely empty week its quiet edition, a real next-volume link and the illustrative foot', () => {
  const dates = [...BY_DATE.keys()].sort()
  const next = dates.find((date, i) => i > 0 && startOfWeek(date) > addDays(startOfWeek(dates[i - 1]!), 7))!
  const start = addDays(startOfWeek(next), -7)
  window.history.replaceState(null, '', '?date=' + start + '&league=pl')
  const view = render(<FixturesPage today={start} lens="poster" />)
  expect(screen.getByText('A Quiet Week')).toBeTruthy()
  expect(screen.getByText('Nothing on the rack this week')).toBeTruthy()
  expect(screen.getByText('A no-bet week is a successful outcome.')).toBeTruthy()
  const link = screen.getByRole('link', { name: 'NEXT VOLUME ›' }) as HTMLAnchorElement
  expect(new URL(link.href).searchParams.get('date')).toBe(next)
  expect(new URL(link.href).searchParams.get('league')).toBe('pl')
  expect(view.container.querySelector('.poster-rack, .week-gap, .book-shelf')).toBeNull()
  expect(screen.getByText('Titles and taglines are ILLUSTRATIVE.')).toBeTruthy()
  window.history.replaceState(null, '', '/')
})

it('prints the mixed-day unset count under the FIRST date line in the part', () => {
  const shown = [edgeFixture(), edgeFixture({ id: 'unset', timeConfidence: 'round_placeholder' })]
  const { container } = render(<PosterWeek days={[{ date: '2026-11-22', total: 2, shown, isToday: false }]} />)
  const date = container.querySelector('.part-date .book-date')!
  expect(date.textContent).toContain('FIRST 3:00 PM ET')
  expect(date.nextElementSibling?.textContent).toBe('1 kickoff, time not yet set by the league')
  expect(date.nextElementSibling?.getAttribute('data-voice')).toBe('amber')
})

it('prints the exact plural unset total on the cover band', () => {
  const shown = ['one', 'two'].map(id => edgeFixture({ id, timeConfidence: 'tbd' }))
  render(<CoverBand shown={shown} now="2026-11-21T00:00:00Z" />)
  expect(screen.getByText('2 kickoffs, times not yet set by the league').dataset.voice).toBe('amber')
})

it('keeps a placeholder clock off the spine', () => {
  const book: MatchdayBook = { date: '2026-11-22', slot: 'sun', closed: false,
    shown: [edgeFixture({ timeConfidence: 'round_placeholder' })] }
  const { container } = render(<BookShelf books={[book]} resting={book.date} gaps={[]} />)
  expect(container.querySelector('.book-spine')?.textContent).not.toMatch(/\d{1,2}:\d{2}/)
})

it('keeps both fixtures anonymous in an alphabetical tie at the first kickoff', () => {
  const shown = ['Alpha', 'Zulu'].map(name => edgeFixture({ id: name, home: { name } }))
  const { container } = render(<CoverBand shown={shown} now="2026-11-21T00:00:00Z" />)
  expect(container.querySelector('[data-band-fixture]')).toBeNull()
  expect(screen.getByText('+ 2 more, from 3:00 PM ET')).toBeTruthy()
})

it('prints the Brooklyn day note separately in the muted voice', () => {
  const shown = [edgeFixture({ venueTz: 'America/Los_Angeles', kickoffUtc: '2026-11-22T05:30:00.000Z' })]
  const { container } = render(<CoverBand shown={shown} now="2026-11-21T00:00:00Z" />)
  expect(container.querySelector('.band-clocks [data-voice="pitch"]')?.textContent).toBe('12:30 AM ET')
  expect(container.querySelector('.band-clocks small[data-voice="muted"]')?.textContent).toBe('(Sun, next day)')
})
