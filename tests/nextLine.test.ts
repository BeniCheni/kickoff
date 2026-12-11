import { describe, expect, it } from 'vitest'
import { COMPETITION_KEYS, COMPETITIONS, type CompetitionKey } from '../src/lib/competitions'
import { upcoming } from '../src/lib/fixtures'
import { nextLine } from '../src/lib/nextLine'
import type { Fixture } from '../src/lib/schema'
import { fixtureTimes } from '../src/lib/time'

let seq = 0
function fx(over: Partial<Fixture> & { competition: CompetitionKey }): Fixture {
  seq += 1
  return {
    id: `${over.competition}:${seq}`,
    kickoffUtc: '2026-12-07T17:30:00.000Z',
    venueTz: 'Europe/Rome',
    home: { name: 'Venezia' },
    away: { name: 'Sassuolo' },
    status: 'scheduled',
    timeConfidence: 'exact',
    source: { provider: 'espn', sourceId: String(seq), fetchedAt: '2026-12-07T00:00:00.000Z' },
    ...over,
  }
}

const ALL: ReadonlySet<CompetitionKey> = new Set(COMPETITION_KEYS)
// 7 Dec 2026 in Brooklyn (EST, UTC-5).
const TODAY = '2026-12-07'
const MORNING = '2026-12-07T14:00:00.000Z'

describe('the band’s next-kickoff line', () => {
  it('names the first upcoming fixture, with both clocks read from its one instant', () => {
    const next = fx({ competition: 'seriea' })
    const later = fx({ competition: 'pl', kickoffUtc: '2026-12-07T20:00:00.000Z', home: { name: 'Later' } })
    const line = nextLine(TODAY, MORNING, ALL, [later, next])!
    const times = fixtureTimes(next.kickoffUtc, next.venueTz!)
    expect(line).toEqual({
      id: next.id, names: 'Venezia v Sassuolo', weekday: null, clock: times.brooklyn.time,
      local: times.local.clock24 + ' local', competition: COMPETITIONS.seriea.name,
    })
    // The board's own line: 12:30 PM in Brooklyn is 18:30 in Venice.
    expect([line.clock, line.local]).toEqual(['12:30 PM', '18:30 local'])
  })

  it('says the day when the kickoff is not today in Brooklyn', () => {
    const tomorrow = fx({ competition: 'ucl', kickoffUtc: '2026-12-08T20:00:00.000Z', venueTz: 'Europe/Madrid' })
    expect(nextLine(TODAY, MORNING, ALL, [tomorrow])).toMatchObject({ weekday: 'TUE', clock: '3:00 PM', local: '21:00 local' })
  })

  it('shows nothing when the first fixture’s kickoff is not set, never the later one in its place', () => {
    for (const timeConfidence of ['tbd', 'round_placeholder'] as const) {
      const unset = fx({ competition: 'laliga', kickoffUtc: '2026-12-07T15:00:00.000Z', timeConfidence })
      const exact = fx({ competition: 'pl', kickoffUtc: '2026-12-07T20:00:00.000Z' })
      expect(upcoming(TODAY, MORNING, ALL, 1, [exact, unset])).toEqual([unset])
      expect(nextLine(TODAY, MORNING, ALL, [exact, unset])).toBeNull()
      // An unset kickoff never kicks off, so it holds the line empty for as long as it is first.
      expect(nextLine(TODAY, '2026-12-07T19:00:00.000Z', ALL, [exact, unset])).toBeNull()
    }
  })

  it('shows nothing when the filter hides every competition with a fixture ahead', () => {
    const next = fx({ competition: 'seriea' })
    expect(nextLine(TODAY, MORNING, new Set<CompetitionKey>(['pl']), [next])).toBeNull()
    expect(nextLine(TODAY, MORNING, new Set<CompetitionKey>(), [next])).toBeNull()
    expect(nextLine(TODAY, MORNING, new Set<CompetitionKey>(['seriea']), [next])?.id).toBe(next.id)
  })

  it('shows nothing when no fixture is ahead', () => {
    const played = fx({ competition: 'seriea', status: 'full_time' })
    const kickedOff = fx({ competition: 'pl', kickoffUtc: '2026-12-07T13:00:00.000Z' })
    const off = fx({ competition: 'laliga', status: 'postponed', kickoffUtc: '2026-12-07T20:00:00.000Z' })
    expect(nextLine(TODAY, MORNING, ALL, [played, kickedOff, off])).toBeNull()
    expect(nextLine(TODAY, MORNING, ALL, [])).toBeNull()
  })

  it('leaves the stadium clock out where the venue’s zone is not known', () => {
    const next = fx({ competition: 'seriea', venueTz: undefined })
    expect(nextLine(TODAY, MORNING, ALL, [next])).toMatchObject({ clock: '12:30 PM', local: null })
  })
})
