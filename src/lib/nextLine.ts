import { COMPETITIONS, type CompetitionKey } from './competitions'
import { upcoming } from './fixtures'
import type { Fixture } from './schema'
import { brooklynDate, fixtureTimes } from './time'

export type NextLineText = {
  id: string
  names: string
  /** Set only when the kickoff is not today in Brooklyn, so a clock never reads as today's. */
  weekday: string | null
  /** The Brooklyn clock, without its "ET". */
  clock: string
  /** The stadium's own clock, or null where the venue's zone is not known. */
  local: string | null
  competition: string
}

/**
 * The band's next-kickoff line (board G1). The fixture is the first that `upcoming` returns
 * for today, now and the active competitions. If its kickoff is not one the league has set,
 * the line says nothing: never a later fixture in its place, and never a guessed time. Both
 * clocks are read from that fixture's one UTC instant.
 */
export function nextLine(
  today: string, nowUtcIso: string, active: ReadonlySet<CompetitionKey>, fixtures?: readonly Fixture[],
): NextLineText | null {
  const [first] = upcoming(today, nowUtcIso, active, 1, fixtures)
  if (!first || first.timeConfidence !== 'exact') return null
  const { brooklyn, local } = fixtureTimes(first.kickoffUtc, first.venueTz)
  return {
    id: first.id,
    names: first.home.name + ' v ' + first.away.name,
    weekday: brooklynDate(first.kickoffUtc) === today ? null : brooklyn.weekday.toUpperCase(),
    clock: brooklyn.time,
    local: local ? local.clock24 + ' local' : null,
    competition: COMPETITIONS[first.competition].name,
  }
}
