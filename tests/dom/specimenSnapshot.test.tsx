import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import rawFixtures from '../../src/data/fixtures.json'
import { FixturesPage } from '../../src/components/FixturesPage'
import { ProvenanceLine } from '../../src/components/ProvenanceLine'
import { StalenessBanner } from '../../src/components/StalenessBanner'
import { SYNCABLE } from '../../src/lib/competitions'
import { BY_DATE, FIXTURES, LAST_SYNC_DATE, META, SYNC_STAMP } from '../../src/lib/fixtures'
import { fixtureId } from '../../src/lib/schema'
import { addDays, brooklynDate, syncStamp } from '../../src/lib/time'
import { primeClock } from './rig'
import { SPECIMEN_MONDAY, SPECIMEN_SYNC, specimenSnapshot, specimenWeeks } from './specimenSnapshot'

// The specimen in the committed files' place, as every file that uses it installs it (#442, review
// finding 3): the reader below parses these files and derives everything else itself.
vi.mock('../../src/data/fixtures.json', async () => ({ default: (await import('./specimenSnapshot')).specimenSnapshot([0]).fixtures }))
vi.mock('../../src/data/meta.json', async () => ({ default: (await import('./specimenSnapshot')).specimenSnapshot([0]).meta }))

/** A Brooklyn calendar date by the platform's own zone data, not the app's helper. */
const nyDate = (iso: string) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date(iso))

let release: (() => void) | undefined
afterEach(() => { release?.(); release = undefined })

describe('the specimen snapshot', () => {
  it('holds 78 rows a week, none on the Monday, as its comment says', () => {
    const perDay = (weeks: number[]) => Array.from({ length: 21 }, (_, day) =>
      specimenWeeks(weeks).filter(f => nyDate(f.kickoffUtc) === addDays(SPECIMEN_MONDAY, day)).length)
    expect(perDay([0])).toEqual([0, 9, 9, 16, 4, 26, 14, ...Array(14).fill(0)])
    expect(specimenWeeks([0])).toHaveLength(78)
    expect(perDay([0, 2])).toEqual([0, 9, 9, 16, 4, 26, 14, ...Array(7).fill(0), 0, 9, 9, 16, 4, 26, 14])
  })

  it('carries the ids, counts, order and window a sync writes', () => {
    expect(rawFixtures).toHaveLength(78)
    expect(FIXTURES.map(f => f.id)).toEqual(FIXTURES.map(f => fixtureId(f.competition, f.source.sourceId)))
    expect(new Set(FIXTURES.map(f => f.id)).size).toBe(FIXTURES.length)
    expect(FIXTURES.map(f => f.id)).toEqual([...FIXTURES]
      .sort((a, b) => a.kickoffUtc.localeCompare(b.kickoffUtc) || a.id.localeCompare(b.id)).map(f => f.id))
    const tally = Object.fromEntries(SYNCABLE.map(({ key }) => [key, rawFixtures.filter(f => f.competition === key).length]))
    expect(Object.keys(META.counts)).toEqual(SYNCABLE.map(({ key }) => key))
    expect(META.counts).toEqual(tally)
    expect(META.counts.supercoppa).toBe(0)
    expect(META.total).toBe(rawFixtures.length)
    expect(META.window).toEqual({ from: '2029-12-07', to: '2030-06-05' })
    expect(FIXTURES.every(f => nyDate(f.kickoffUtc) >= META.window.from && nyDate(f.kickoffUtc) <= META.window.to)).toBe(true)
    expect(FIXTURES.every(f => Date.parse(f.source.fetchedAt) < Date.parse(META.lastSyncAt))).toBe(true)
  })

  it('is bucketed by the reader under each Brooklyn date, as the same row objects', () => {
    // One row a week kicks off on the next UTC date: 01:00 UTC on Mon 14 Jan 2030 is 8 PM on
    // Sunday the 13th in Brooklyn, so it belongs with Sunday and nowhere else (#442, review
    // finding 9). A key taken from the UTC date would file it under the Monday.
    const late = rawFixtures.filter(f => f.kickoffUtc.slice(0, 10) !== nyDate(f.kickoffUtc))
    expect(late.map(f => [f.kickoffUtc, nyDate(f.kickoffUtc)])).toEqual([['2030-01-14T01:00:00.000Z', '2030-01-13']])
    expect(BY_DATE.get('2030-01-13')!.map(f => f.id)).toContain(late[0]!.id)
    expect(BY_DATE.has('2030-01-14')).toBe(false)
    const grouped = new Map<string, string[]>()
    for (const f of rawFixtures) grouped.set(nyDate(f.kickoffUtc), [...(grouped.get(nyDate(f.kickoffUtc)) ?? []), f.id])
    expect([...BY_DATE.keys()].sort()).toEqual([...grouped.keys()].sort())
    for (const [date, ids] of grouped) expect(BY_DATE.get(date)!.map(f => f.id).sort()).toEqual([...ids].sort())
    const rows = new Set(FIXTURES)
    expect([...BY_DATE.values()].flat().every(f => rows.has(f))).toBe(true)
  })

  it('gives every page that prints provenance this sync, not the committed one', () => {
    expect(META.lastSyncAt).toBe(SPECIMEN_SYNC)
    expect(SYNC_STAMP).toBe(syncStamp(META.lastSyncAt))
    expect(SYNC_STAMP).toBe('2030-01-06 23:00 UTC')
    expect(LAST_SYNC_DATE).toBe(brooklynDate(META.lastSyncAt))
    expect(LAST_SYNC_DATE).toBe('2030-01-06')
    const line = render(<ProvenanceLine version="0.0.0" />)
    expect(line.container.textContent).toBe('v0.0.0 · 78 fixtures · SYNCED 2030-01-06 23:00 UTC')
    line.unmount()
    window.history.replaceState(null, '', '?date=' + SPECIMEN_MONDAY)
    const page = render(<FixturesPage today={SPECIMEN_MONDAY} lens="poster" />)
    expect(page.container.textContent).toContain('Fixtures from the snapshot synced 2030-01-06 23:00 UTC.')
    expect(page.container.querySelector('.provenance-sync')?.textContent).toBe(' · SYNCED 2030-01-06 23:00 UTC')
    page.unmount()
    window.history.replaceState(null, '', '/')
    release = primeClock(new Date(Date.parse(SPECIMEN_SYNC) + 25 * 3_600_000))
    render(<StalenessBanner />)
    expect(screen.getByText(/Last synced/).textContent).toContain('1 day ago (2030-01-06)')
  })

  it('refuses a snapshot no sync could write while the file loads, and the reader keeps its own', () => {
    expect(() => specimenSnapshot([0], 'not-an-instant')).toThrow()
    expect(() => specimenSnapshot([0], '2030-01-06')).toThrow()
    expect(() => specimenSnapshot([0, 0])).toThrow('repeats')
    expect(() => specimenSnapshot([0, 30])).toThrow('falls outside 2029-12-07..2030-06-05')
    expect(META.lastSyncAt).toBe(SPECIMEN_SYNC)
    expect(FIXTURES).toHaveLength(78)
  })
})
