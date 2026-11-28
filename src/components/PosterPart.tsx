import { useId, useState, type Ref } from 'react'
import { bookCalendar, weekdayShort } from '../lib/time'
import { matchCount } from '../lib/lensSelectors'
import type { Fixture } from '../lib/schema'
import { BookDateLine } from './BookDateLine'
import { FixtureRows } from './FixtureRow'
import { MatchdayLines } from './MatchdayLines'
import { getPhotograph } from '../lib/photographs'
import { Photograph } from './Photograph'

const parts = ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN']

export function PosterPart({ date, shown, hidden, closed, part, next, nowUtcIso, stale, volumeHeading }: {
  date: string; shown: Fixture[]; hidden: number; closed: boolean; part?: number; volumeHeading?: Ref<HTMLHeadingElement>
  next?: string | null; nowUtcIso?: string; stale?: ReadonlySet<string>
}) {
  const [open, setOpen] = useState(false)
  const panel = useId()
  const extra = !volumeHeading && shown.length >= 6 ? shown.length - 4 : 0
  const first = extra ? shown.slice(0, 4) : shown
  const rowProps = { lens: 'poster' as const, next, nowUtcIso, stale }
  const photograph = getPhotograph('part')
  return <section className="poster-part" data-week-date={date}>
    <header>
      <div className="part-plate" data-stock="black">
        {photograph && <Photograph files={photograph} caption="ILLUSTRATIVE" />}
        <div className="part-plate-text">
          <span>{volumeHeading ? '— THIS VOLUME' : 'PART ' + parts[part! - 1]}</span>
          <h2 ref={volumeHeading} tabIndex={volumeHeading ? -1 : undefined}>{bookCalendar(date).weekday}</h2>
        </div>
      </div>
      <div className="part-date">
        <BookDateLine date={date} shown={shown} closed={closed} showMixedUnset />
        {!!hidden && <p className="week-hidden">{hidden} hidden by filters</p>}
      </div>
      <MatchdayLines fixtures={first.slice(0, 1)} />
    </header>
    <FixtureRows fixtures={first} {...rowProps} />
    {extra > 0 && <>
      <button className="more-stories" type="button" aria-expanded={open} aria-controls={panel} onClick={() => setOpen(!open)}>
        <em>More stories</em>{' · '}<span>{matchCount(extra)} · {weekdayShort(date).toUpperCase()} · {open ? 'HIDE' : 'SHOW'}</span>
      </button>
      <div id={panel} className="more-rows" data-open={open}>
        {open && <div><FixtureRows fixtures={shown.slice(4)} preceding={first} {...rowProps} /></div>}
      </div>
    </>}
  </section>
}
