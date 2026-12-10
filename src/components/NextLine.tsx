import type { CompetitionKey } from '../lib/competitions'
import { nextLine } from '../lib/nextLine'

/** One line in the band over the gallery wall: the next kickoff, if the league has set it. */
export function NextLine({ today, now, active }: { today: string; now: string; active: ReadonlySet<CompetitionKey> }) {
  const next = nextLine(today, now, active)
  if (!next) return null
  // The lead holds what the line cannot do without. The stadium clock and the competition
  // follow as whole parts: where the band has no room for one, it goes, and the names
  // shorten only after both have gone.
  return <p className="next-line" data-next-fixture={next.id}>
    <span className="next-lead">
      <span className="next-label">Next</span><i aria-hidden="true">·</i>
      <span className="next-names">{next.names}</span><i aria-hidden="true">·</i>
      <span className="next-clock">{next.weekday && next.weekday + ' '}{next.clock} ET</span>
    </span>
    {next.local && <span className="next-local">{next.local}</span>}
    <span className="next-comp">{next.competition}</span>
  </p>
}
