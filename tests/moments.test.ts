import { describe, expect, it } from 'vitest'
import raw from '../src/curated/moments.json'
import { FIXTURES } from '../src/lib/fixtures'
import { MOMENT_CATEGORIES, momentsSchema, parseMoments, type Moment } from '../src/lib/moments'
import { fixtureSchema, type Fixture } from '../src/lib/schema'
import { edgeFixture } from './fixtures/edgeFixtures'

/**
 * The fixture this file curates against is its own (#402). It used to be the first `ucl:` row
 * of the committed snapshot, read at module load, so a valid sync whose window held no
 * Champions League fixture failed this file before it collected a test, and with it the sync's
 * own verify step. The first run whose window can hold none is Sat 27 Feb 2027, the first to
 * start after the last league-phase night. The specimen is a stored
 * fixture in full, held to the real schema by the first test below, under an id no snapshot
 * uses. Its clubs are named as specimens, as tests/dom/tableSnapshots.ts names its tables.
 */
const fixture: Fixture = edgeFixture({
  id: 'ucl:specimen-402', competition: 'ucl', kickoffUtc: '2026-09-16T19:00:00.000Z',
  venue: 'Specimen Ground', venueTz: 'Europe/Madrid',
  home: { name: 'Specimen Home', sourceId: 'specimen-home' }, away: { name: 'Specimen Away', sourceId: 'specimen-away' },
  status: 'scheduled', timeConfidence: 'exact',
  source: { provider: 'espn', sourceId: 'specimen-402', fetchedAt: '2026-09-10T11:00:00.000Z' },
})
const moment: Moment = {
  id: 'illustrative-preview', category: 'prematch', fixtureId: fixture.id,
  title: 'Illustrative preview', source: { name: 'Rights holder', url: 'https://example.com/preview' },
  curatedAt: '2026-09-10T12:00:00Z', fixture,
}
describe('curated Moments boundary', () => {
  it('curates against a specimen the fixture schema accepts whole, under an id no snapshot holds', () => {
    expect(fixtureSchema.parse(fixture)).toEqual(fixture)
    expect(FIXTURES.some(f => f.id === fixture.id)).toBe(false)
  })
  it('validates the committed empty file against the committed fixtures', () => {
    expect(parseMoments(raw, FIXTURES)).toEqual([])
  })
  it.each(MOMENT_CATEGORIES)('accepts %s with or without a credited still', category => {
    expect(momentsSchema.parse([{ ...moment, category }])).toHaveLength(1)
    expect(momentsSchema.parse([{ ...moment, category, still: { url: 'https://example.com/still.jpg', credit: 'Rights holder' } }])).toHaveLength(1)
  })
  it('rejects duplicate ids, unsafe URLs, bad clocks and uncredited stills', () => {
    expect(() => momentsSchema.parse([moment, moment])).toThrow('unique')
    for (const url of ['javascript:alert(1)', 'data:text/html,no', '/relative']) {
      expect(() => momentsSchema.parse([{ ...moment, source: { ...moment.source, url } }])).toThrow()
    }
    expect(() => momentsSchema.parse([{ ...moment, fixture: { ...fixture, venueTz: 'not/a-zone' } }])).toThrow()
    expect(() => momentsSchema.parse([{ ...moment, still: { url: 'https://example.com/still.jpg' } }])).toThrow()
    expect(() => momentsSchema.parse([{ ...moment, curatedAt: 'yesterday' }])).toThrow()
  })
  it('retains the denormalised match after it leaves the rolling snapshot', () => {
    const [saved] = parseMoments([moment], [])
    expect(saved?.fixture.home).toEqual(fixture.home)
    expect(saved?.fixture.kickoffUtc).toBe(fixture.kickoffUtc)
  })
  it('reports disagreement rather than overwriting the curation', () => {
    expect(parseMoments([moment], [fixture])).toHaveLength(1)
    for (const changed of [{ home: { ...fixture.home, name: 'Wrong club' } }, { kickoffUtc: '2026-09-11T12:00:00Z' }, { venueTz: 'Asia/Tokyo' }, { timeConfidence: 'tbd' }]) {
      expect(() => parseMoments([{ ...moment, fixture: { ...fixture, ...changed } }], [fixture])).toThrow(/disagrees with fixture/)
    }
    expect(moment.fixture).toBe(fixture)
  })
  it('does not invalidate a preview when the live fixture naturally reaches full time', () => {
    expect(parseMoments([moment], [{ ...fixture, status: 'full_time' }])).toHaveLength(1)
  })
})
