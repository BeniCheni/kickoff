import { fireEvent, render, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import rawFixtures from '../../src/data/fixtures.json'
import rawMeta from '../../src/data/meta.json'
import { WeekView } from '../../src/components/WeekView'
import { COMPETITIONS, COMPETITION_KEYS, type CompetitionKey } from '../../src/lib/competitions'
import { BY_DATE } from '../../src/lib/fixtures'
import { isFinal } from '../../src/lib/lensSelectors'
import type { Fixture } from '../../src/lib/schema'
import { addDays, weekdayShort } from '../../src/lib/time'
import { edgeFixture } from '../fixtures/edgeFixtures'

/**
 * Both weekly views against the committed snapshot itself (#442, review finding 1). The weekly
 * account files read specimen weeks, which can show what the views do with rows but not that
 * the app's date index kept every row a sync wrote. This file reads the files the sync wrote,
 * with no mock and no install, groups their rows by Brooklyn date with the platform's own zone
 * data instead of the app's index, and holds the index and both rendered views to that, in
 * whatever window the latest sync wrote: a week with a finished row when the snapshot has one,
 * and the empty presentation when it has no rows at all. Each case says by its name and the
 * runner's skip which of the two it is. The expected rows are the raw JSON, typed by a cast and
 * never run through the app's schema or any other parser of the app's, so a parser that drops
 * rows on the way to the index cannot drop them from the expectation too (#442, review
 * finding 11).
 */
type Index = Map<string, Fixture[]>
const nyDate = (iso: string) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date(iso))
const mondayOf = (date: string) => addDays(date, -((new Date(`${date}T12:00:00Z`).getUTCDay() + 6) % 7))
const groupByBrooklynDate = (list: readonly Fixture[]): Index => {
  const index: Index = new Map()
  for (const row of list) index.set(nyDate(row.kickoffUtc), [...(index.get(nyDate(row.kickoffUtc)) ?? []), row])
  return index
}
const weekRows = (index: Index, monday: string) => Array.from({ length: 7 }, (_, i) => index.get(addDays(monday, i)) ?? []).flat()
/**
 * A finished row is a result: full time, after extra time or after penalties, as the app's own
 * isFinal reads it. A postponed, cancelled, suspended, abandoned or live row is not one, and
 * counts no more than a scheduled row (#442, review finding 10).
 */
const finished = (index: Index, monday: string) => weekRows(index, monday).filter(isFinal).length

/**
 * The week to read: one with a finished row whenever the snapshot holds one, then one fully
 * inside the window, then the most finished rows, then the most rows, the earliest on a tie.
 * Finished rows come first (#442, review finding 8): a window that opens midweek can hold all
 * its results in the part-covered opening week, as a sync on Thu 31 Dec 2026 or Mon 4 Jan 2027
 * writes it, and near a season's end a lone final can be the only one.
 */
function pickWeek(index: Index, from: string, to: string): string | undefined {
  const rank = (monday: string) => [Number(finished(index, monday) > 0), Number(monday >= from && addDays(monday, 6) <= to), finished(index, monday), weekRows(index, monday).length]
  const outranks = (a: number[], b: number[]) => { const i = a.findIndex((n, j) => n !== b[j]); return i >= 0 && a[i]! > b[i]! }
  return [...new Set([...index.keys()].map(mondayOf))].sort()
    .reduce<string | undefined>((best, monday) => best === undefined || outranks(rank(monday), rank(best)) ? monday : best, undefined)
}

const rows = rawFixtures as Fixture[]
const { from, to } = rawMeta.window
const byDate = groupByBrooklynDate(rows)
const week = pickWeek(byDate, from, to)
const emptyWeek = mondayOf(from) < from ? addDays(mondayOf(from), 7) : mondayOf(from)
const short = (date: string) => `${weekdayShort(date).toUpperCase()} ${Number(date.slice(8))}`
const gapFor = (container: HTMLElement, date: string) =>
  [...container.querySelectorAll<HTMLElement>('p.week-gap')].find(el => el.textContent!.includes(short(date)))

it('indexes every row the sync wrote under its Brooklyn date, and nothing else', () => {
  expect([...BY_DATE.keys()].sort()).toEqual([...byDate.keys()].sort())
  for (const [date, list] of byDate) expect((BY_DATE.get(date) ?? []).map(f => f.id).sort()).toEqual(list.map(row => row.id).sort())
  expect([...BY_DATE.values()].flat()).toHaveLength(rows.length)
})

it.skipIf(rows.length === 0)('reads a week with a finished row whenever the snapshot holds one', () => {
  expect(finished(byDate, week!) > 0).toBe(rows.some(isFinal))
})

const row = (id: string, kickoffUtc: string, status: Fixture['status']) => edgeFixture({ id, competition: 'pl', kickoffUtc, status })

it('picks the part-covered opening week when only it holds a finished row', () => {
  // A window from Tue 1 Dec 2026, as a sync on Thu 31 Dec writes it: its one result is on
  // Sat 5 Dec, in the week of Mon 30 Nov, and the fully covered weeks after it hold only
  // scheduled rows, more of them (#442, review finding 8).
  const opening = [row('pl:a', '2026-12-05T15:00:00.000Z', 'full_time')]
  const later = [row('pl:b', '2026-12-12T15:00:00.000Z', 'scheduled'), row('pl:c', '2026-12-13T15:00:00.000Z', 'scheduled')]
  expect(pickWeek(groupByBrooklynDate([...opening, ...later]), '2026-12-01', '2027-05-30')).toBe('2026-11-30')
  // A finished row in a fully covered week too: that week is read.
  expect(pickWeek(groupByBrooklynDate([...opening, ...later, row('pl:d', '2026-12-12T18:00:00.000Z', 'full_time')]), '2026-12-01', '2027-05-30')).toBe('2026-12-07')
  // No finished row anywhere: the fully covered week with the most rows.
  expect(pickWeek(groupByBrooklynDate(later), '2026-12-01', '2027-05-30')).toBe('2026-12-07')
})

it('counts only a result as finished, so the opening week outranks one that holds a postponed row', () => {
  // The same window from Tue 1 Dec 2026: its one result is on Sat 5 Dec, in the part-covered
  // opening week, and the fully covered week of Mon 7 Dec holds a row that is not a result
  // beside a scheduled one (#442, review finding 10).
  const opening = row('pl:a', '2026-12-05T15:00:00.000Z', 'full_time')
  for (const status of ['postponed', 'cancelled', 'suspended', 'abandoned', 'in_play'] as const) {
    const later = [row('pl:b', '2026-12-12T15:00:00.000Z', status), row('pl:c', '2026-12-13T15:00:00.000Z', 'scheduled')]
    expect(pickWeek(groupByBrooklynDate([opening, ...later]), '2026-12-01', '2027-05-30'), status).toBe('2026-11-30')
  }
  // A result after extra time or on penalties is one: the fully covered week that holds it is read.
  for (const status of ['after_extra_time', 'after_penalties'] as const) {
    const later = [row('pl:b', '2026-12-12T15:00:00.000Z', status), row('pl:c', '2026-12-13T15:00:00.000Z', 'scheduled')]
    expect(pickWeek(groupByBrooklynDate([opening, ...later]), '2026-12-01', '2027-05-30'), status).toBe('2026-12-07')
  }
})

describe.each(['poster', 'ledger'] as const)('the %s week of the committed snapshot', lens => {
  it.skipIf(rows.length === 0).each([
    ['every competition', COMPETITION_KEYS],
    ['the domestic leagues', COMPETITION_KEYS.filter(key => COMPETITIONS[key].group === 'domestic')],
    ['no competition', []],
  ] as [string, CompetitionKey[]][])('shows each row the sync wrote, with %s shown', (_name, keys) => {
    const active = new Set(keys)
    const { container } = render(<WeekView weekStart={week!} today={addDays(week!, -1)} lens={lens} active={active} />)
    let count = 0
    const breakdown: string[] = []
    for (let offset = 0; offset < 7; offset++) {
      const date = addDays(week!, offset)
      const day = byDate.get(date) ?? []
      const expected = day.filter(row => active.has(row.competition)).map(row => row.id)
      const covered = date >= from && date <= to
      if (day.length === 0) {
        const gap = gapFor(container, date)!
        expect(gap.textContent).toMatch(covered ? / — NO FIXTURES$/ : / — OUTSIDE THE SNAPSHOT$/)
        expect(gap.querySelectorAll('[data-fixture-id]')).toHaveLength(0)
        continue
      }
      const section = container.querySelector<HTMLElement>(`section[data-week-date="${date}"]`)!
      const more = within(section).queryByRole('button', { name: /More stories/ })
      if (more) fireEvent.click(more)
      const ids = [...section.querySelectorAll<HTMLElement>('[data-fixture-id]')].map(row => row.dataset.fixtureId)
      expect(ids.sort()).toEqual([...expected].sort())
      const hidden = day.length - expected.length
      expect(section.querySelector('.week-hidden')?.textContent ?? '').toBe(hidden ? `${hidden} hidden by filters` : '')
      if (lens === 'poster') {
        const token = section.querySelectorAll(':scope .book-date > span')[1]!
        expect(token.textContent).toBe(`${expected.length} ${expected.length === 1 ? 'MATCH' : 'MATCHES'}`)
      } else {
        expect(section.querySelector('.ledger-date')!.textContent).toBe(
          `${weekdayShort(date)} ${Number(date.slice(8))} · ${expected.length} ${expected.length === 1 ? 'match' : 'matches'}`)
        expect(Number(section.dataset.hidden)).toBe(hidden)
      }
      if (expected.length) breakdown.push(`${short(date).split(' ')[0]} ${expected.length}`)
      count += expected.length
    }
    expect(container.querySelectorAll('[data-fixture-id]')).toHaveLength(count)
    const outside = Array.from({ length: 7 }, (_, i) => addDays(week!, i)).filter(date => date < from || date > to).length
    if (lens === 'ledger') expect(container.querySelector('.week-count')!.textContent).toBe(outside === 7 ? 'END OF WEEK · OUTSIDE THE SNAPSHOT' : [
      `END OF WEEK · ${count} ${count === 1 ? 'FIXTURE' : 'FIXTURES'}`, ...breakdown,
      ...(outside ? [`${outside} ${outside === 1 ? 'DAY' : 'DAYS'} OUTSIDE THE SNAPSHOT`] : []),
    ].join(' · '))
  })

  it.runIf(rows.length === 0)('shows a week of a snapshot with no rows as empty', () => {
    const { container } = render(<WeekView weekStart={emptyWeek} today={addDays(emptyWeek, -1)} lens={lens} active={new Set(COMPETITION_KEYS)} />)
    expect(container.querySelectorAll('[data-fixture-id], section')).toHaveLength(0)
    for (let offset = 0; offset < 7; offset++) expect(gapFor(container, addDays(emptyWeek, offset))?.textContent).toMatch(/ — NO FIXTURES$/)
    expect(container.textContent).not.toMatch(/hidden by filters/)
    if (lens === 'ledger') expect(container.querySelector('.week-count')!.textContent).toBe('END OF WEEK · 0 FIXTURES')
  })
})
