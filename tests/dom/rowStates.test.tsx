import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { render } from '@testing-library/react'
import { FixtureRow } from '../../src/components/FixtureRow'
import { unsettledStatus } from '../../src/lib/schema'
import { nextKickoffId, kickoffBounds } from '../../src/lib/lensSelectors'
import { edgeFixture, rowStates, specimenRowProps } from '../fixtures/edgeFixtures'

for (const lens of ['poster', 'ledger'] as const) {
  it.each(rowStates)(`${lens} renders %s with the recorded state and score`, (_name, fixture, label) => {
    const { container } = render(<FixtureRow {...specimenRowProps(fixture)} lens={lens} />)
    const text = container.textContent ?? ''
    expect(text).not.toMatch(/\b(?:EST|EDT|CET|CEST|GMT|UTC|BST|EET|EEST|PDT|PST)\b|[+-]\d\d:\d\d/)
    expect(container.querySelector('[aria-expanded], button')).toBeNull()
    if (fixture.note) expect(container.querySelector<HTMLElement>('.fixture-note')?.dataset.voice).toBe('muted')
    if (fixture.note) expect(text).toContain(fixture.note)
    if (fixture.id === 'prev-day' || fixture.id === 'next-day') {
      const expected = fixture.id === 'prev-day' ? '(Sun, prev. day)' : '(Sun, next day)'
      const clock = container.querySelector('.fixture-clock')!
      expect(clock.querySelector('small')?.textContent).toBe(expected)
      expect(lens === 'poster' ? clock.textContent.startsWith(expected) : clock.textContent.endsWith(expected)).toBe(true)
    }
    if (fixture.id === 'unset') {
      expect(text).not.toMatch(/\d:\d\d|local/)
      expect(container.querySelector<HTMLElement>('.fixture-clock')?.dataset.voice).toBe('ink')
      expect(container.querySelector<HTMLElement>('.fixture-unset')?.dataset.voice).toBe('amber')
    }
    const status = container.querySelector<HTMLElement>('.fixture-status')
    const score = container.querySelector<HTMLElement>('.fixture-score')
    const word = label === 'NEXT' && lens === 'ledger' ? '' : label
    expect(status?.textContent ?? '').toBe(word)
    if (unsettledStatus(fixture.status)) {
      expect(status?.dataset.voice).toBe('alarm')
      expect(container.textContent).not.toMatch(/\d:\d\d|local|prev\. day|next day|—/)
    }
    if (label === 'KICKED OFF') {
      expect(status?.dataset.voice).toBe('amber')
      expect(container.querySelector('.fixture-clock')?.textContent).toBe('3:00 PM')
      expect(container.querySelector('.stadium-clock')?.textContent).toBe('21:00 local')
      expect(score?.textContent ?? '').toBe(fixture.id === 'stale' ? '1–0' : '')
      if (score) expect(score.dataset.voice).toBe('amber')
    }
    if (label === 'LIVE') expect(score?.dataset.voice).toBe('ink')
    if (['FT', 'AET', 'PENS'].includes(label)) expect(score?.dataset.voice).toBe('pitch')
  })
}


it('selects the first credible time for NEXT and the day’s first kickoff', () => {
  const stored = '2026-11-01T15:00:00Z'
  const ineligible = (['postponed', 'cancelled', 'suspended', 'abandoned'] as const).map(status =>
    edgeFixture({ id: status, status, kickoffUtc: stored }))
  ineligible.push(edgeFixture({ id: 'unset', timeConfidence: 'tbd', kickoffUtc: stored }))
  const later = edgeFixture({ id: 'later', kickoffUtc: '2026-11-01T20:00:00Z' })
  const day = [...ineligible, later]
  expect(nextKickoffId(day, '2026-11-01T12:00:00Z')).toBe(later.id)
  expect(kickoffBounds(day)).toEqual({ first: later, last: later })
})

it('a caller asking for NEXT cannot put it on a clockless Poster row', () => {
  const unset = edgeFixture({ timeConfidence: 'tbd' })
  const view = render(<FixtureRow lens="poster" fixture={unset} next />)
  expect(view.container.textContent).not.toContain('NEXT')
  view.rerender(<FixtureRow lens="poster" fixture={edgeFixture({ status: 'postponed' })} next />)
  expect(view.container.textContent).toContain('POSTPONED')
  expect(view.container.textContent).not.toContain('NEXT')
})

it.each(['poster', 'ledger'] as const)('%s keeps each metadata separator with its preceding unit', lens => {
  const fixture = edgeFixture()
  const view = render(<FixtureRow lens={lens} fixture={fixture} />)
  const units = () => [...view.container.querySelectorAll('.fixture-meta > span')]
    .map(el => el.textContent).filter(Boolean)
  expect(units()).toEqual(['La Liga · ', 'Ramón Sánchez-Pizjuán · ', '21:00 local'])
  expect(units().join('')).toBe('La Liga · Ramón Sánchez-Pizjuán · 21:00 local')
  view.rerender(<FixtureRow lens={lens} fixture={{ ...fixture, venue: undefined }} />)
  expect(units()).toEqual(['La Liga · ', '21:00 local'])
  view.rerender(<FixtureRow lens={lens} fixture={{ ...fixture, timeConfidence: 'tbd' }} />)
  expect(units()).toEqual(['La Liga · ', 'Ramón Sánchez-Pizjuán'])
  view.rerender(<FixtureRow lens={lens} fixture={{ ...fixture, venue: undefined, timeConfidence: 'tbd' }} />)
  expect(units()).toEqual(['La Liga'])
})

it.each(['poster', 'ledger'] as const)('%s sets each separator in its own element inside its unit, for the one-line row', lens => {
  // From 1280 px a Poster row drops the separator before the stadium clock, which sits in its
  // own column there (G6-2); its text stays with its unit everywhere.
  const fixture = edgeFixture()
  const view = render(<FixtureRow lens={lens} fixture={fixture} />)
  const seps = () => [...view.container.querySelectorAll('.fixture-meta > span > .meta-sep')]
  expect(seps().map(sep => [sep.parentElement!.textContent, sep.textContent])).toEqual([['La Liga · ', ' · '], ['Ramón Sánchez-Pizjuán · ', ' · ']])
  expect(seps()[1]!.parentElement!.nextElementSibling!.querySelector('.stadium-clock')).not.toBeNull()
  view.rerender(<FixtureRow lens={lens} fixture={{ ...fixture, venue: undefined }} />)
  expect(seps().map(sep => sep.parentElement!.className)).toEqual(['fixture-competition'])
})

it('from 1280 px holds the NEXT pill with the names, before the leader, in the 340 px group', () => {
  // The stylesheet finds NEXT as the one Poster pill in pitch: no other row state takes it.
  for (const [name, fixture, label] of rowStates) {
    const view = render(<FixtureRow {...specimenRowProps(fixture)} lens="poster" />)
    expect(view.container.querySelector('.fixture-status-poster[data-voice="pitch"]')?.textContent ?? null, name).toBe(label === 'NEXT' ? 'NEXT' : null)
    view.unmount()
  }
  // G6a's row (handoff 15.3): names, NEXT and the leader in 340; result, competition and venue
  // in 348; both clocks in 240; 16 between. jsdom has no grid, so this reads the rules the
  // browser lays out (the measured groups are in the PR's receipts).
  const css = readFileSync('src/shell.css', 'utf8')
  const desk = css.slice(css.indexOf(' * Below the wall at desktop (G6a'), css.indexOf('/* Online Poster decoration begins. */'))
  const rule = (selector: string) => {
    const at = desk.indexOf(selector + ' {')
    expect(at, selector).toBeGreaterThan(-1)
    return desk.slice(at + selector.length + 2, desk.indexOf('}', at)).replace(/\s+/g, ' ').trim()
  }
  const row = '.poster-week .fixture-poster'
  // Three tracks for the names' group, the leader's 0fr taking only what the names and the
  // pill leave; then the metadata's three, the venue's the one that gives way.
  for (const clocks of ['11ch', '20ch']) expect(desk).toContain(
    `grid-template-columns: auto auto 0fr 16px auto auto minmax(0, 1fr) 16px minmax(max-content, calc(230px - ${clocks})) 10px ${clocks};`)
  expect(rule(row + '::before')).toBe("content: ''; grid-area: 1 / 1 / 2 / 4; width: 340px;")
  expect(rule(row + ' .fixture-names')).toBe('grid-area: 1 / 1; min-width: max-content; white-space: nowrap; overflow-wrap: normal;')
  expect(rule(row + " .fixture-outcome:has(> .fixture-status-poster[data-voice='pitch'])")).toBe('grid-area: 1 / 2; margin: 0 0 0 8px;')
  expect(rule(row + ' .fixture-leader')).toMatch(/^grid-area: 1 \/ 3;/)
  // A result or a status word (LIVE, FT, POSTPONED) stays at the head of the metadata.
  expect(rule(row + ' .fixture-outcome')).toBe('grid-area: 1 / 5; margin-right: 6px;')
  expect(rule(row + ' .fixture-competition')).toMatch(/^grid-area: 1 \/ 6;/)
  expect(rule(row + ' .fixture-competition + span:not(:has(.stadium-clock))')).toMatch(/^grid-area: 1 \/ 7;/)
  expect(rule(row + ' .fixture-clock')).toMatch(/^grid-area: 1 \/ 9;/)
  expect(rule(row + ' .fixture-meta > span:has(> .stadium-clock)')).toMatch(/^grid-area: 1 \/ 11;/)
  // The leader is no longer the names' own ::after, which never shrank under 24 px.
  expect(desk).not.toContain('.fixture-names:has(+ .fixture-leader)::after')
})

it('sets the leader in the names\' own size and leading, and makes it one of their lines tall from 1280 px', () => {
  const css = readFileSync('src/shell.css', 'utf8')
  const type = (root: HTMLElement) => ['.fixture-names', '.fixture-leader'].map(selector => {
    const { fontSize, lineHeight } = getComputedStyle(root.querySelector(selector)!)
    return [fontSize, lineHeight]
  })
  const style = document.createElement('style')
  document.head.append(style)
  try {
    const { container } = render(<FixtureRow lens="poster" fixture={edgeFixture()} />)
    // As the cascade gives them on a phone, and with the type floor's 1024 px step applied:
    // jsdom takes no media query, so its block is read and added.
    style.textContent = css
    expect(type(container)).toEqual([['17px', '1.25'], ['17px', '1.25']])
    const at = css.indexOf('@media (min-width: 1024px) {', css.indexOf(' * The type floor (F6'))
    style.textContent = css + css.slice(css.indexOf('{', at) + 1, css.indexOf('\n}', at))
    expect(type(container)).toEqual([['19px', '1.25'], ['19px', '1.25']])
  } finally { style.remove() }
  // The one-line row's leader is that line's height, and repeats neither figure.
  const leader = /\.poster-week \.fixture-poster \.fixture-leader \{([^}]*)\}/.exec(css)![1]!
  expect(leader).toContain('height: 1lh;')
  expect(leader).not.toMatch(/\d+px|1\.25|font|line-height/)
  // An engine without the lh unit drops that declaration and takes the one before it: the
  // names' leading in ems of the leader's own size, declared beside that leading and equal to it.
  expect(leader).toContain('height: var(--names-line); height: 1lh;')
  const shared = /\.fixture-poster :is\(\.fixture-names, \.fixture-leader\) \{([^}]*)\}/.exec(css)![1]!
  const leading = /line-height: ([\d.]+);/.exec(shared)![1]!
  expect(shared).toContain(`--names-line: ${leading}em;`)
  // Nor does that row give the names a size or a leading of their own.
  expect(/\.poster-week \.fixture-poster \.fixture-names \{([^}]*)\}/.exec(css)![1]).not.toMatch(/font|line-height/)
})

it('lets a pair too long to share 340 px with its NEXT pill borrow from the venue, and from nothing else', () => {
  // Beni's Borrow (11 Dec 2026, question 4 of #464). The pair that asked: 335.19 px of names,
  // 8 and a 33.63 px pill. The row keeps every word, and the pill follows the names.
  const fixture = edgeFixture({ home: { name: 'Kairat Almaty' }, away: { name: 'Universitatea Craiova' }, venue: 'Almaty Ortalyk Stadium' })
  const { container } = render(<FixtureRow lens="poster" fixture={fixture} next />)
  expect(container.querySelector('.fixture-names')!.textContent).toBe('Kairat Almaty v Universitatea Craiova')
  expect(container.querySelector('.fixture-status-poster[data-voice="pitch"]')!.textContent).toBe('NEXT')
  expect(container.querySelector('.fixture-competition + span:not(:has(.stadium-clock))')!.textContent).toBe('Almaty Ortalyk Stadium · ')
  // jsdom has no grid, so the rules are read; the browser's widths are in the PR. One track of
  // the row gives way, the venue's, and one cell of it is ever cut, the venue.
  const css = readFileSync('src/shell.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => ({ selector: selector!.trim(), body: body!.trim() }))
    .filter(({ selector }) => selector.startsWith('.poster-week .fixture-poster'))
  const tracks = rules.flatMap(({ body }) => /grid-template-columns: ([^;]+);/.exec(body)?.[1] ?? [])
  expect(tracks).toHaveLength(2)
  for (const row of tracks) expect(row.match(/minmax\(0, \dfr\)|\dfr/g)).toEqual(['0fr', 'minmax(0, 1fr)'])
  const cut = rules.filter(({ body }) => /text-overflow|overflow: hidden/.test(body))
  expect(cut.map(({ selector }) => selector)).toEqual(['.poster-week .fixture-poster .fixture-competition + span:not(:has(.stadium-clock))'])
  expect(cut[0]!.body).toContain('grid-area: 1 / 7; min-width: 0; margin-left: 4px; overflow: hidden; text-overflow: ellipsis;')
})
