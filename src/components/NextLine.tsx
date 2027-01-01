import { COMPETITION_KEYS, type CompetitionKey } from '../lib/competitions'
import { nextLine } from '../lib/nextLine'
import { encodeOnly, parseOnlyParam } from '../lib/urlCodecs'
import { useNow } from '../lib/useNow'
import { useUrlState } from '../lib/useUrlState'

const ALL: ReadonlySet<CompetitionKey> = new Set(COMPETITION_KEYS)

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

/**
 * The line in the HTML a server sends, where the Fixtures page cannot put it: the page prints it
 * in the band once its wall hangs. The day, the instant and the filters are the request's, so it
 * is the same line, it takes the rows it will take, and where there is none to print it takes no
 * room. The stylesheet draws it over the wall's dark stage and nowhere else (web/app/globals.css).
 */
export function ServedNextLine() {
  const { today, nowUtcIso } = useNow()
  const [active] = useUrlState('only', ALL, encodeOnly, parseOnlyParam)
  return <NextLine today={today} now={nowUtcIso} active={active} />
}
