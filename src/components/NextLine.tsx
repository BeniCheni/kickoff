import type { CompetitionKey } from '../lib/competitions'
import { nextLine } from '../lib/nextLine'

/** The next kickoff, in the band over the gallery wall, if the league has set it. */
export function NextLine({ today, now, active }: { today: string; now: string; active: ReadonlySet<CompetitionKey> }) {
  const next = nextLine(today, now, active)
  if (!next) return null
  // The dots are drawn on the spaces between the parts. A pair too long to share the line sends
  // the clocks to a second one, and a space that ends a line is dropped, its dot with it.
  return <p className="next-line" data-next-fixture={next.id}>
    <span className="next-lead"><span className="next-label">Next</span>{' '}<span className="next-names">{next.names}</span></span>
    <span className="next-gap">{' '}</span>
    <span className="next-times">
      <span className="next-clock">{next.weekday && next.weekday + ' '}{next.clock} ET</span>
      {next.local && <><span className="next-gap">{' '}</span><span className="next-local">{next.local}</span></>}
    </span>
  </p>
}
