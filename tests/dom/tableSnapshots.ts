import { LEAGUE_TABLES, ZONES_SEASON, type CompetitionKey } from '../../src/lib/competitions'
import { BY_DATE, FIXTURES, META, sortForDisplay } from '../../src/lib/fixtures'
import { fixturesFileSchema, type Fixture, type StandingRow } from '../../src/lib/schema'
import { STANDINGS } from '../../src/lib/standings'
import { addDays, brooklynDate } from '../../src/lib/time'
import { edgeFixture } from '../fixtures/edgeFixtures'

/**
 * Snapshots a sync can legitimately write that the committed files may not hold on the day a
 * test runs. Each is set in module memory, and `holdSnapshot` puts the committed one back. No
 * generated file is read from or written to here.
 *
 * Two facts decide what the Table draws and neither is the code's: whether the provider still
 * supplies a Champions League table (once the league phase ends it returns none, and the sync
 * records `ucl` as degraded in both files), and how many finished results a club has inside
 * the window. A test of what the Table does may not lean on either being so today (the review
 * of PR #352, finding 2). The same holds for the Fixtures side (#402): which competitions, days
 * and kickoff states a rolling 181-day window holds moves with every sync, and the standings
 * season turns over on 1 July.
 */
export function holdSnapshot(): () => void {
  const leagues = { ...STANDINGS.leagues }
  const hadDegraded = 'degraded' in STANDINGS
  const degraded = STANDINGS.degraded
  const season = STANDINGS.season
  const meta = structuredClone(META)
  const fixtures = [...FIXTURES]
  const days = new Map([...BY_DATE].map(([date, list]) => [date, [...list]]))
  return () => {
    for (const key of Object.keys(STANDINGS.leagues)) delete STANDINGS.leagues[key]
    Object.assign(STANDINGS.leagues, leagues)
    if (hadDegraded) STANDINGS.degraded = degraded
    else delete STANDINGS.degraded
    STANDINGS.season = season
    const held = META as unknown as Record<string, unknown>
    for (const key of Object.keys(held)) if (!(key in meta)) delete held[key]
    Object.assign(META, structuredClone(meta))
    FIXTURES.splice(0, FIXTURES.length, ...fixtures)
    const byDate = BY_DATE as Map<string, Fixture[]>
    byDate.clear()
    for (const [date, list] of days) byDate.set(date, list)
  }
}

/** What the sync writes once the league phase has ended: no Champions League table, and both files say why. */
export function withoutUclTable(): void {
  delete STANDINGS.leagues.ucl
  STANDINGS.degraded = ['ucl']
  META.standingsDegraded = ['ucl']
}

/**
 * The season the zone ranges describe, as the snapshot's own. The sync records the season from
 * the date (July onwards is the new one), so the first sync from 1 July 2027 (UTC) records 2027,
 * and the Table then hides every band until ZONES_SEASON moves with it (ruling 26). A test of
 * the bands may not lean on the snapshot still being 2026-27 (#402); the season note's own
 * tests set the other season themselves.
 */
export function withZonesSeason(): void {
  STANDINGS.season = ZONES_SEASON
}

/**
 * Puts `fixtures` in the snapshot's place as a sync at `syncedAt` would have written them: every
 * row through the real fixtures schema (a row it refuses throws here, so no test can pass on
 * one), in the sync's order, grouped by Brooklyn date and ordered within a date as the app does,
 * and meta's instant, window (30 days back and 150 forward, as scripts/sync.ts asks for),
 * counts and total to match. Rows keep one identity in FIXTURES and BY_DATE, as in the app.
 */
export function withFixtures(fixtures: readonly Fixture[], syncedAt: string): void {
  const rows = fixturesFileSchema.parse(fixtures)
    .sort((a, b) => a.kickoffUtc.localeCompare(b.kickoffUtc) || a.id.localeCompare(b.id))
  FIXTURES.splice(0, FIXTURES.length, ...rows)
  const byDate = BY_DATE as Map<string, Fixture[]>
  byDate.clear()
  for (const fixture of rows) {
    const date = brooklynDate(fixture.kickoffUtc)
    byDate.set(date, [...(byDate.get(date) ?? []), fixture])
  }
  for (const list of byDate.values()) sortForDisplay(list)
  const today = brooklynDate(syncedAt)
  const counts: Record<string, number> = {}
  for (const fixture of rows) counts[fixture.competition] = (counts[fixture.competition] ?? 0) + 1
  Object.assign(META, { lastSyncAt: syncedAt, window: { from: addDays(today, -30), to: addDays(today, 150) }, counts, total: rows.length })
}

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
 * Matchday weeks no sync wrote, one for each offset in `weeks` (0 is SPECIMEN_MONDAY's week, 1
 * the next): two Champions League nights, a Thursday of the other European cups and a supercup,
 * a Friday, a Saturday of 26 kickoffs in five leagues and a Sunday, 77 rows a week and none on
 * the Monday. An offset left out is a week with no fixtures. Every row is scheduled at a
 * league-set time between a pair of specimen clubs of its own, so no id or name repeats.
 */
export function specimenWeeks(weeks: readonly number[]): Fixture[] {
  let club = 0
  return weeks.flatMap((week) => SPECIMEN_DAYS.flatMap(([day, competition, count]) => {
    const date = addDays(SPECIMEN_MONDAY, week * 7 + day)
    return Array.from({ length: count }, (_, i) => {
      club += 2
      return edgeFixture({
        id: `specimen:${competition}:${date}:${i}`, competition,
        kickoffUtc: `${date}T${12 + (i % 9)}:${i % 2 ? '30' : '00'}:00.000Z`,
        venue: 'Specimen Ground', venueTz: SPECIMEN_ZONES[competition] ?? 'Europe/Amsterdam',
        home: { name: `Specimen ${club - 1}`, sourceId: `specimen-club-${club - 1}` },
        away: { name: `Specimen ${club}`, sourceId: `specimen-club-${club}` },
        source: { provider: 'espn', sourceId: `specimen-${competition}-${date}-${i}`, fetchedAt: SPECIMEN_SYNC },
      })
    })
  }))
}

export const specimenId = (rank: number) => `specimen-${rank}`

/**
 * A full table for `league` whose clubs no committed fixture belongs to: as many rows as the
 * league has clubs, in rank order, each under an id the snapshot does not use. Its strips and
 * its next cells are therefore whatever a test adds to FIXTURES, and nothing else.
 */
export function specimenTable(league: CompetitionKey): StandingRow[] {
  return Array.from({ length: LEAGUE_TABLES[league]!.teams }, (_, i) => ({
    teamId: specimenId(i + 1), name: `Specimen ${i + 1}`, shortName: `Specimen ${i + 1}`, abbrev: `S${String(i + 1).padStart(2, '0')}`,
    rank: i + 1, rankChange: 0, played: 10, w: 5, d: 3, l: 2, gf: 12, ga: 8, pts: 18,
  }))
}

/** `results` as full-time fixtures in `competition` for one club, oldest first, a day apart, each against a club in no table. */
export function finishedFor(teamId: string, competition: CompetitionKey, results: readonly ('W' | 'D' | 'L')[]): Fixture[] {
  return results.map((result, i) => edgeFixture({
    id: `specimen:${competition}:${teamId}:${i}`, competition,
    home: { name: teamId, sourceId: teamId }, away: { name: `Visitor ${i}`, sourceId: `visitor:${competition}:${teamId}:${i}` },
    kickoffUtc: new Date(Date.parse('2026-09-01T15:00:00.000Z') + i * 86_400_000).toISOString(),
    status: 'full_time', result: result === 'W' ? { home: 1, away: 0 } : result === 'D' ? { home: 1, away: 1 } : { home: 0, away: 1 },
  }))
}

/**
 * Five more finished rounds for every club of every table the snapshot holds: the day no strip
 * is short. Each round pairs the table top against bottom and turns it by one place.
 */
export function withFiveFinishedRoundsEach(): void {
  for (const [competition, rows] of Object.entries(STANDINGS.leagues) as [CompetitionKey, StandingRow[]][]) {
    const order = [...rows]
    for (let round = 0; round < 5; round += 1) {
      for (let i = 0; i < order.length / 2; i += 1) {
        const home = order[i]!, away = order[order.length - i - 1]!
        FIXTURES.push(edgeFixture({
          id: `specimen:${competition}:round-${round}:${i}`, competition,
          home: { name: home.name, sourceId: home.teamId }, away: { name: away.name, sourceId: away.teamId },
          kickoffUtc: new Date(Date.parse(META.lastSyncAt) - (6 - round) * 86_400_000).toISOString(),
          status: 'full_time', result: { home: 1, away: 0 },
        }))
      }
      order.splice(1, 0, order.pop()!)
    }
  }
}
