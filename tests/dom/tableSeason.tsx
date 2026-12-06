import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { expect } from 'vitest'
import { LEAGUE_TABLES, ZONES_SEASON } from '../../src/lib/competitions'
import { META } from '../../src/lib/fixtures'
import { TablePage } from '../../src/components/TablePage'
import { primeClock } from './rig'

/** "2026-27" for the season that starts in 2026, written out here rather than borrowed from the app. */
const label = (start: number) => `${start}-${String((start + 1) % 100).padStart(2, '0')}`

/**
 * What the La Liga Table must show for a snapshot whose standings file names `season` and lists
 * `table` (both read from the raw file by the caller, never from the parsed STANDINGS), at the
 * default sort (#442, review finding 2). When the zone ranges describe that season, every row in
 * both layouts carries its zone's band, each zone has its divider, the bar has a square per zone
 * and the opened key has no season note. When they describe another season, older or newer, no
 * row has a band, no divider or square shows, and the opened key opens with the note naming both
 * seasons (ruling 26).
 */
export function expectSeasonView(season: number, table: readonly { teamId: string; rank: number }[]): void {
  const zones = LEAGUE_TABLES.laliga!.zones
  const current = season === ZONES_SEASON
  const rankOf = new Map(table.map((row) => [row.teamId, row.rank]))
  const bandOf = (teamId: string) => zones.find((zone) => rankOf.get(teamId)! >= zone.from && rankOf.get(teamId)! <= zone.to)?.band ?? null
  window.history.replaceState(null, '', '/?league=laliga')
  const release = primeClock(new Date(META.lastSyncAt))
  try {
    const { container } = render(<TablePage />)
    for (const layout of ['mobile', 'desktop']) {
      const view = container.querySelector(`[data-table="${layout}"]`)!
      const rows = [...view.querySelectorAll<HTMLElement>('[data-table-row]')]
      expect(rows.map((row) => row.dataset.tableRow).sort()).toEqual(table.map((row) => row.teamId).sort())
      expect(rows.map((row) => row.querySelector('.zone-mark-band')?.getAttribute('data-band') ?? null))
        .toEqual(rows.map((row) => current ? bandOf(row.dataset.tableRow!) : null))
      expect([...view.querySelectorAll('[data-zone-divider]')].map((divider) => divider.getAttribute('data-zone-divider')))
        .toEqual(current ? zones.map((zone) => zone.name) : [])
    }
    const bar = screen.getByRole('button', { name: 'Zones & key' })
    expect([...bar.querySelectorAll('.zone-mark-square')].map((mark) => mark.getAttribute('data-band')))
      .toEqual(current ? zones.map((zone) => zone.band) : [])
    fireEvent.click(bar)
    const panel = container.querySelector('.zones-key-panel')!
    const note = panel.querySelector('[data-season-note]')
    if (current) expect(note).toBeNull()
    else {
      expect(panel.firstElementChild).toBe(note)
      expect(note!.textContent).toBe(`Zone bands are hidden: the snapshot is the ${label(season)} season but the zone metadata describes ${label(ZONES_SEASON)}.`)
    }
  } finally {
    cleanup()
    release()
    window.history.replaceState(null, '', '/')
  }
}
