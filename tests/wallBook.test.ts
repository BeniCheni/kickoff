import { existsSync, readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { getPhotograph, getWallBook } from '../src/lib/photographs'

// Cold-read finding 1's check (PM seat, 10 Dec 2026): boards G1, G2a, G2b and G2c hang Monday's
// cover centred 77% across the round-4 master, where the shipped cover is cut at 51%. The wall
// hangs the boards' frame; the Rack under 1280 px keeps the shipped cover.
it('hangs the boards\' frame of Monday on the wall, and keeps the shipped cover for the Rack', () => {
  const hung = getWallBook('mon', 480)!
  expect(hung.name).toBe('wall-book-mon')
  expect(hung.sources[0]!.widths).toEqual([360, 390, 720, 780, 1080, 1170])
  expect(getPhotograph('mon')!.name).toBe('mon')
  const record = JSON.parse(readFileSync('public/photographs/RECORD.json', 'utf8')) as {
    files: { file: string; slots: string[]; width: number; height: number; source: string }[]
  }
  for (const width of hung.sources[0]!.widths) for (const format of ['avif', 'webp']) {
    const file = `wall-book-mon-${width}.${format}`
    expect(existsSync('public/photographs/' + file), file).toBe(true)
    const entry = record.files.find(row => row.file === file)!
    expect([entry.slots, entry.width, entry.height, entry.source])
      .toEqual([['wall book mon'], width, Math.round(width * 5 / 4), 'images/fal/round-4/MON/mon-topaz-hfv2-2.09x.png'])
  }
  // The shipped cover is untouched: still cut from the round-2 picture.
  expect(record.files.find(row => row.file === 'mon-780.webp')!.source).toBe('images/fal/round-2/R4/r4-j2-g11-run1-topaz-hfv2-2x.png')
})
