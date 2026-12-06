import { expect, it } from 'vitest'
import rawStandings from '../../src/data/standings.json'
import { STANDINGS } from '../../src/lib/standings'
import { expectSeasonView } from './tableSeason'

/**
 * The Table against the season the committed standings file names, with nothing forced (#442,
 * review finding 2). The band specimens in zonesKey, uclTable and tableHeaders set the zone
 * season themselves so they hold on any snapshot; this file is the one that reads the season the
 * sync wrote, straight from the file, and holds the reader and the page to it. From the first
 * sync on 1 July 2027 (UTC) it expects the season note until the zone data moves (#443).
 */
it('reads the season the standings file names', () => {
  expect(STANDINGS.season).toBe(rawStandings.season)
})

it('paints the La Liga zone bands, or says why not, for that season', () => {
  expectSeasonView(rawStandings.season, rawStandings.leagues.laliga!)
})
