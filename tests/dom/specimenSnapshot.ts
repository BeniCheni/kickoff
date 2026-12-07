import rawStandings from '../../src/data/standings.json'
import { SYNCABLE, type CompetitionKey } from '../../src/lib/competitions'
import { fixtureId, fixturesFileSchema, metaSchema, type Fixture, type SyncMeta } from '../../src/lib/schema'
import { addDays, brooklynDate } from '../../src/lib/time'
import { edgeFixture } from '../fixtures/edgeFixtures'

/**
 * Specimen weeks no sync wrote, as the files a sync would write for them (#402). A test file that
 * needs weeks of a shape no valid snapshot promises (two Champions League nights, a day of 26
 * kickoffs, an empty week before a matchday, a league-set kickoff still to come) puts this pair
 * in place of the committed fixtures.json and meta.json with `vi.mock`, before anything imports
 * the reader:
 *
 *   vi.mock('../../src/data/fixtures.json', async () => ({ default: (await import('./specimenSnapshot')).specimenSnapshot([0]).fixtures }))
 *   vi.mock('../../src/data/meta.json', async () => ({ default: (await import('./specimenSnapshot')).specimenSnapshot([0]).meta }))
 *
 * The real reader (src/lib/fixtures.ts) then does all the rest as it does for a published
 * snapshot: it parses the rows, builds BY_DATE, and derives LAST_SYNC_DATE and SYNC_STAMP from
 * this meta, so a full page shows this sync's stamp beside these rows. Nothing is changed in
 * memory, so there is nothing to put back. Standings stay the committed file, and meta repeats
 * its degradation marker, as scripts/sync.ts writes the three together.
 *
 * This module imports no reader: a mock factory loads it while the reader's own import waits.
 */

/** The first specimen Monday, and a sync on the Sunday evening before it whose window holds every specimen week. */
export const SPECIMEN_MONDAY = '2030-01-07'
export const SPECIMEN_SYNC = '2030-01-06T23:00:00.000Z'

/** Day of the week (0 is Monday), competition and kickoffs: one European week, with its Monday empty. */
const SPECIMEN_DAYS: readonly (readonly [number, CompetitionKey, number])[] = [
  [1, 'ucl', 9], [2, 'ucl', 9], [3, 'uel', 9], [3, 'uecl', 6], [3, 'supercopa', 1],
  [4, 'bundesliga', 1], [4, 'ligue1', 1], [4, 'laliga', 1], [4, 'seriea', 1],
  [5, 'pl', 7], [5, 'bundesliga', 6], [5, 'laliga', 5], [5, 'seriea', 4], [5, 'ligue1', 4],
  [6, 'pl', 2], [6, 'bundesliga', 2], [6, 'laliga', 3], [6, 'seriea', 4], [6, 'ligue1', 3],
]
const SPECIMEN_ZONES: Partial<Record<CompetitionKey, string>> = {
  pl: 'Europe/London', laliga: 'Europe/Madrid', seriea: 'Europe/Rome', bundesliga: 'Europe/Berlin', ligue1: 'Europe/Paris', supercopa: 'Asia/Riyadh',
}

/**
 * One matchday week for each offset in `weeks` (0 is SPECIMEN_MONDAY's week, 1 the next): two
 * Champions League nights of 9, a Thursday of 16 (the other European cups and a supercup), a
 * Friday of 4, a Saturday of 26 kickoffs in five leagues and a Sunday of 14, so 78 rows a week
 * and none on the Monday (tests/dom/specimenSnapshot.test.tsx pins these numbers). An offset
 * left out is a week with no fixtures. Every row is scheduled at a league-set time between a
 * pair of specimen clubs of its own, and its id is the writer's, `fixtureId(competition,
 * sourceId)`, so no id or name repeats. `fetchedAt` is the provider's read. Sunday's last Ligue 1
 * kickoff is at 01:00 UTC on the Monday, 8 PM on the Sunday in Brooklyn, so each week has one row
 * whose UTC date is not its Brooklyn date, and a date index keyed by UTC files it a day late
 * (#442, review finding 9).
 */
export function specimenWeeks(weeks: readonly number[], fetchedAt = SPECIMEN_SYNC): Fixture[] {
  let club = 0
  return weeks.flatMap((week) => SPECIMEN_DAYS.flatMap(([day, competition, count]) => {
    const date = addDays(SPECIMEN_MONDAY, week * 7 + day)
    return Array.from({ length: count }, (_, i) => {
      club += 2
      const sourceId = `specimen-${date}-${i}`
      const lateSunday = day === 6 && competition === 'ligue1' && i === count - 1
      return edgeFixture({
        id: fixtureId(competition, sourceId), competition,
        kickoffUtc: lateSunday ? `${addDays(date, 1)}T01:00:00.000Z` : `${date}T${12 + (i % 9)}:${i % 2 ? '30' : '00'}:00.000Z`,
        venue: 'Specimen Ground', venueTz: SPECIMEN_ZONES[competition] ?? 'Europe/Amsterdam',
        home: { name: `Specimen ${club - 1}`, sourceId: `specimen-club-${club - 1}` },
        away: { name: `Specimen ${club}`, sourceId: `specimen-club-${club}` },
        source: { provider: 'espn', sourceId, fetchedAt },
      })
    })
  }))
}

/**
 * The fixtures.json and meta.json a sync at `syncedAt` would write for `specimenWeeks(weeks)`:
 * the instant is checked first, the provider reads ten minutes before it, every row passes the
 * real fixture schema with a unique writer-shaped id and a Brooklyn date inside the window, rows
 * in UTC then id order, a count for every syncable competition in the writer's order (zero
 * included), the total, the window 30 Brooklyn days back and 150 forward (scripts/sync.ts), and
 * standings' degradation marker. Anything a sync could not write throws here, while the test
 * file is still loading, and no test runs on it.
 */
export function specimenSnapshot(weeks: readonly number[], syncedAt = SPECIMEN_SYNC): { fixtures: Fixture[]; meta: SyncMeta } {
  const lastSyncAt = metaSchema.shape.lastSyncAt.parse(syncedAt)
  const today = brooklynDate(lastSyncAt)
  const window = { from: addDays(today, -30), to: addDays(today, 150) }
  const fetchedAt = new Date(Date.parse(lastSyncAt) - 10 * 60_000).toISOString()
  const fixtures = fixturesFileSchema.parse(specimenWeeks(weeks, fetchedAt))
    .sort((a, b) => a.kickoffUtc.localeCompare(b.kickoffUtc) || a.id.localeCompare(b.id))
  const counts: Record<string, number> = Object.fromEntries(SYNCABLE.map(({ key }) => [key, 0]))
  const ids = new Set<string>()
  for (const fixture of fixtures) {
    const date = brooklynDate(fixture.kickoffUtc)
    if (fixture.id !== fixtureId(fixture.competition, fixture.source.sourceId)) throw new Error(`${fixture.id} is not the writer's id`)
    if (ids.has(fixture.id)) throw new Error(`${fixture.id} repeats`)
    if (!(fixture.competition in counts)) throw new Error(`${fixture.competition} is not a syncable competition`)
    if (date < window.from || date > window.to) throw new Error(`${fixture.id} falls outside ${window.from}..${window.to}`)
    ids.add(fixture.id)
    counts[fixture.competition]! += 1
  }
  const { degraded } = rawStandings as { degraded?: CompetitionKey[] }
  const meta = metaSchema.parse({
    lastSyncAt, provider: 'espn', window, counts, total: fixtures.length, standingsDegraded: degraded ?? [],
  })
  return { fixtures, meta }
}
