import { expect, it, vi } from 'vitest'
import rawStandings from '../../src/data/standings.json'
import { ZONES_SEASON } from '../../src/lib/competitions'
import { expectSeasonView } from './tableSeason'

// The committed standings file as the next season's first sync could write it, before the reader
// parses it: the same tables under a season one past the zone data's (#442, review finding 2).
// Ruling 26's own case sets an older season after parsing; this one is newer, and upstream.
vi.mock('../../src/data/standings.json', async (importOriginal) => {
  const raw = (await importOriginal<{ default: { season: number } }>()).default
  const { ZONES_SEASON } = await import('../../src/lib/competitions')
  return { default: { ...raw, season: ZONES_SEASON + 1 } }
})

it('hides the bands and names both seasons when the standings are a season ahead of the zone data', () => {
  expect(rawStandings.season).toBe(ZONES_SEASON + 1)
  expectSeasonView(rawStandings.season, rawStandings.leagues.laliga!)
})
