import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import { BY_DATE, FIXTURES } from '../../src/lib/fixtures'
import type { Fixture } from '../../src/lib/schema'
import { COMPETITION_KEYS } from '../../src/lib/competitions'
import { brooklynDate, startOfWeek } from '../../src/lib/time'
import { LIVE_WINDOW_MS, posterBooks, restingBook } from '../../src/lib/lensSelectors'
import { WeekView } from '../../src/components/WeekView'
import { NextUpStrip } from '../../src/components/NextUpStrip'
import { PosterRack } from '../../src/components/PosterRack'
import { primeClock, wake } from './rig'

// A specimen week in the committed files' place, loaded by the reader before the pristine copy
// below is taken. The cases pick rows by position or by a league-set kickoff with no result,
// and override them in memory; in the close season a valid sync can hold no such row, nor a
// day with two (#402).
vi.mock('../../src/data/fixtures.json', async () => ({ default: (await import('./specimenSnapshot')).specimenSnapshot([0]).fixtures }))
vi.mock('../../src/data/meta.json', async () => ({ default: (await import('./specimenSnapshot')).specimenSnapshot([0]).meta }))

let release: (() => void) | undefined
const pristine = structuredClone(FIXTURES)
const originals = FIXTURES.map((f) => ({ ...f }))
afterEach(() => {
  cleanup()
  release?.()
  release = undefined
  // Object.assign alone leaves behind any key a test added (a `result` on a fixture that had
  // none); strip those first so the restore is the original object, not a superset of it.
  FIXTURES.forEach((f, i) => {
    const original = originals[i]!
    for (const key of Object.keys(f)) if (!(key in original)) delete (f as unknown as Record<string, unknown>)[key]
    Object.assign(f, original)
  })
  expect(FIXTURES).toEqual(pristine)
})
const active = new Set(COMPETITION_KEYS)

/**
 * Brooklyn's clock for an instant, worked out here from the UTC kickoff and not through the
 * app's own time helpers, so a row that prints the wrong minute cannot agree with itself.
 */
function brooklynClock(utcIso: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).formatToParts(new Date(utcIso))
  const part = (type: string) => parts.find((p) => p.type === type)!.value
  return `${part('hour')}:${part('minute')} ${part('dayPeriod')}`
}

/**
 * The row for one exact-time fixture: found by its stable id, then held to what a reader sees
 * in it. The id alone lets a row print another fixture's clubs or another minute and still
 * answer (the review of #431, finding 8), so the row must also print this fixture's home and
 * away pairing and the Brooklyn time of its UTC kickoff.
 */
function fixtureRowFor(fixture: Fixture) {
  const row = document.querySelector<HTMLElement>(`[data-fixture-id="${fixture.id}"]`)
  if (!row) throw new Error(`Missing fixture row ${fixture.id}`)
  const scope = within(row)
  expect(scope.getByText(`${fixture.home.name} v ${fixture.away.name}`)).toBeTruthy()
  expect(scope.getByText(brooklynClock(fixture.kickoffUtc))).toBeTruthy()
  return row
}

describe('synthetic frozen snapshot through the real selector and clock wiring', () => {
  for (const lens of ['poster', 'ledger'] as const) {
    it(`${lens} week: LIVE expires through parent selection, without changing the snapshot`, () => {
      const fixture = FIXTURES.find((f) => f.timeConfidence === 'exact' && !f.result)!
      fixture.status = 'in_play'
      fixture.result = { home: 1, away: 0 } // ILLUSTRATIVE; in-memory only.
      const kickoff = Date.parse(fixture.kickoffUtc)
      const today = brooklynDate(fixture.kickoffUtc)
      release = primeClock(new Date(kickoff + LIVE_WINDOW_MS))
      render(<WeekView weekStart={startOfWeek(today)} active={active} today={today} lens={lens} />)
      const row = fixtureRowFor(fixture)
      const scope = within(row)
      expect(scope.getByText('LIVE')).toBeTruthy()
      wake(new Date(kickoff + LIVE_WINDOW_MS + 1))
      // The app's existing clock floors to minutes; the pure selector tests pin +1ms.
      expect(scope.getByText('LIVE')).toBeTruthy()
      wake(new Date(kickoff + LIVE_WINDOW_MS + 60_000))
      expect(scope.queryByText('LIVE')).toBeNull()
      const pill = scope.getByText('KICKED OFF')
      expect(pill.dataset.voice).toBe('amber')
      expect(pill.closest('[data-hot]')).toBeNull()
      expect(scope.getByText('1–0').dataset.voice).toBe('amber')
      expect(fixture.status).toBe('in_play')
      // After LIVE expires the same row still prints this fixture's clubs and Brooklyn time.
      expect(fixtureRowFor(fixture)).toBe(row)
      expect(row.querySelector('button, [aria-expanded]')).toBeNull()
      expect(scope.getByText(/local$/)).toBeTruthy()
    })
  }

  it('two in-play rows on one kickoff: the document-wide query throws, the row-scoped one resolves each row', () => {
    // The input is fixed by construction, not by what the sync last wrote: the snapshot's first
    // Brooklyn date carrying two league-set kickoffs, whatever their stored states, both
    // overridden in memory. A pair picked by `status` or `result` moves with every sync, and on
    // a Sunday-evening snapshot — or with a postponed row anywhere in the file — the second pick
    // lands in another week and no row renders (docs/v0.2.6-ideas.md row 28, the review of #33).
    const day = [...BY_DATE.values()]
      .map((list) => list.filter((f) => f.timeConfidence === 'exact'))
      .find((list) => list.length >= 2)!
    const preexisting = day[0]!
    const fixture = day[1]!
    preexisting.status = 'in_play'
    preexisting.result = { home: 0, away: 0 }
    fixture.status = 'in_play'
    fixture.result = { home: 1, away: 0 }
    fixture.kickoffUtc = preexisting.kickoffUtc // the time no longer discriminates; only the clubs do
    const kickoff = Date.parse(preexisting.kickoffUtc)
    const today = brooklynDate(preexisting.kickoffUtc)
    release = primeClock(new Date(kickoff + LIVE_WINDOW_MS))
    render(<WeekView weekStart={startOfWeek(today)} active={active} today={today} lens="ledger" />)
    // The query row 28 broke on must still be ambiguous here, or this case proves nothing.
    expect(() => screen.getByText('LIVE')).toThrow(/multiple elements/)
    // Same kickoff, so the two rows print one Brooklyn time; the pairings must tell them apart.
    expect(`${fixture.home.name} v ${fixture.away.name}`).not.toBe(`${preexisting.home.name} v ${preexisting.away.name}`)
    const row = fixtureRowFor(fixture)
    const other = fixtureRowFor(preexisting)
    expect(row).not.toBe(other)
    expect(within(row).queryByText(`${preexisting.home.name} v ${preexisting.away.name}`)).toBeNull()
    expect(within(other).queryByText(`${fixture.home.name} v ${fixture.away.name}`)).toBeNull()
    const scope = within(row)
    expect(scope.getByText('LIVE')).toBeTruthy()
    expect(scope.getByText('1–0')).toBeTruthy()
    expect(within(fixtureRowFor(preexisting)).getByText('0–0')).toBeTruthy()
    wake(new Date(kickoff + LIVE_WINDOW_MS + 60_000))
    expect(() => screen.getByText('KICKED OFF')).toThrow(/multiple elements/)
    expect(scope.queryByText('LIVE')).toBeNull()
    expect(scope.getByText('KICKED OFF').dataset.voice).toBe('amber')
    // Past LIVE each row is still its own fixture: its clubs, its Brooklyn time, its score.
    expect(fixtureRowFor(fixture)).toBe(row)
    expect(fixtureRowFor(preexisting)).toBe(other)
    expect(scope.getByText('1–0')).toBeTruthy()
    expect(within(other).getByText('0–0')).toBeTruthy()
  })
})

// The ticker's DOM case was the only one that rendered a hero with a league-unset NEXT. With it
// gone, a hero that printed the filler instant as a clock passed every test in both suites
// (PR #320 review). The two surviving heroes carry the rule now, on the same real selectors
// (`upcoming`, `planSlate`) and the same clock.
describe('an unset kickoff is never a clock on a hero', () => {
  const CLOCK = /\d{1,2}:\d{2}/

  /** Only the snapshot's first `count` rows stay scheduled, all on one league-unset instant.
   *  Picked by position and overridden in memory, never by `status` or `result`. */
  function placeholderDay(count: number) {
    FIXTURES.forEach((f) => { f.status = 'cancelled' })
    const day = FIXTURES.slice(0, count)
    for (const f of day) {
      f.status = 'scheduled'
      f.timeConfidence = 'round_placeholder'
      f.kickoffUtc = day[0]!.kickoffUtc // ILLUSTRATIVE; a filler instant, in memory only.
      delete f.result
    }
    return day
  }

  it('Ledger: every Next-up card reads TBC, and the overflow line names no time', () => {
    const day = placeholderDay(5)
    const filler = day[0]!.kickoffUtc
    // Primed on the filler instant itself: the day still holds, the minute means nothing.
    release = primeClock(new Date(filler))
    const { container } = render(<NextUpStrip today={brooklynDate(filler)} active={active} />)
    const slots = screen.getAllByText('TBC')
    expect(slots).toHaveLength(4)
    for (const slot of slots) {
      expect(slot.className).toContain('italic')
      expect(slot.dataset.voice).toBe('amber')
    }
    expect(container.textContent).toContain(`+1 more today · ${day[4]!.home.name} v ${day[4]!.away.name}`)
    expect(container.textContent).not.toMatch(CLOCK)
  })

  it('Poster: the slate row reads TBC, and the sub-line counts it without a FIRST or KICKOFF time', () => {
    const [only] = placeholderDay(1)
    release = primeClock(new Date(only!.kickoffUtc))
    const date = brooklynDate(only!.kickoffUtc)
    const books = posterBooks([{ date, fixtures: [only!] }], active)
    const { container } = render(<PosterRack books={books} resting={date} now={only!.kickoffUtc} />)
    expect(screen.getByText('FIRST KICKOFF NOT SET').dataset.voice).toBe('amber')
    expect(screen.getByText('1 kickoff, time not yet set by the league').dataset.voice).toBe('amber')
    expect(screen.getByText('1 MATCH')).toBeTruthy()
    expect(container.querySelector('[data-band-fixture]')).toBeNull()
    expect(container.textContent).not.toMatch(CLOCK)
  })
})

// The ticker's "NEXT carries its Brooklyn date" cases went with it. The same rule on the two
// heroes that remain: a kickoff after Brooklyn midnight's UTC date is still tomorrow here.
it('a later-day NEXT carries its Brooklyn day on both heroes, not the UTC or stadium date', () => {
  FIXTURES.forEach((f) => { f.status = 'cancelled' })
  const next = FIXTURES[0]!
  next.status = 'scheduled'
  next.timeConfidence = 'exact'
  next.kickoffUtc = '2026-09-07T00:30:00.000Z' // ILLUSTRATIVE; Sun 6 Sep, 8:30 PM in Brooklyn.
  delete next.result
  release = primeClock(new Date('2026-09-05T23:00:00.000Z')) // Sat 5 Sep, 7:00 PM in Brooklyn.
  const ledger = render(<NextUpStrip today="2026-09-05" active={active} />)
  expect(screen.getByText('Tomorrow')).toBeTruthy()
  expect(ledger.container.textContent).toContain('8:30')
  expect(ledger.container.textContent).not.toMatch(/2 days|Today/)
  ledger.unmount()
  const date = brooklynDate(next.kickoffUtc)
  const books = posterBooks([{ date, fixtures: [next] }], active)
  const now = '2026-09-05T23:00:00.000Z'
  const resting = restingBook(books, startOfWeek(date), '2026-09-05', now)
  const poster = render(<PosterRack books={books} resting={resting} now={now} />)
  expect(poster.container.querySelector('[data-position="center"]')?.getAttribute('data-date')).toBe('2026-09-06')
  expect(screen.getByText('SUN 6 SEP')).toBeTruthy()
  expect(poster.container.textContent).toContain('FIRST 8:30 PM ET')
})
