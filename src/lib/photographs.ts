import type { COVER_LIBRARY } from './lensSelectors'

declare const __KICKOFF_PHOTOGRAPH_DIRECTORY__: string | null
const directory = typeof __KICKOFF_PHOTOGRAPH_DIRECTORY__ === 'undefined'
  ? '/photographs/' // Next serves the shared art at its origin root.
  : __KICKOFF_PHOTOGRAPH_DIRECTORY__

type Slot = keyof typeof COVER_LIBRARY | 'registerShort' | 'part'
type Format = 'avif' | 'webp'
type Source = { widths: number[]; sizes: string; media?: string }
export type PhotographFiles = { name: string; width: number; height: number; sources: Source[] }

function portrait(name: string, max = 1170): PhotographFiles {
  const phone = [390, 780, max]
  const rack = [360, 720, Math.min(1080, max)]
  return {
    name, width: max, height: Math.round(max * 1.25),
    sources: [
      { widths: rack, media: '(min-width: 900px)', sizes: '360px' },
      { widths: phone, sizes: '(min-width: 420px) 360px, calc(100vw - 60px)' },
    ],
  }
}

function wide(name: string, ratio: number, widths: number[], maximumBox: number): PhotographFiles {
  const width = widths[widths.length - 1]!
  return {
    name, width, height: Math.round(width / ratio),
    sources: [{ widths, sizes: '(min-width: ' + maximumBox + 'px) ' + maximumBox + 'px, 100vw' }],
  }
}

// The two 1344 px-tall sources end at 1075 px once cropped to a portrait. The Second Night and
// The Night Between take their own plates on every surface: under 1280 px they had borrowed
// Tuesday's and Friday's, which the same week shows beside them (gallery PR 3).
const slots: Partial<Record<Slot, PhotographFiles>> = directory ? {
  fri: portrait('fri'),
  sat: portrait('sat'),
  sun: portrait('sun'),
  mon: portrait('mon', 1075),
  midweek: portrait('midweek'),
  firstNight: portrait('first-night'),
  secondNight: portrait('second-night'),
  europa: portrait('europa'),
  closed: portrait('closed', 1075),
  register: portrait('register'),
  registerShort: wide('register-short', 13 / 5, [390, 780, 1170], 820),
  quiet: wide('quiet-short', 13 / 5, [390, 780, 1170], 640),
  part: wide('part', 5 / 2, [390, 780, 1170, 1280], 640),
} : {}

export function getPhotograph(slot: Slot) {
  return slots[slot]
}

type Book = keyof typeof COVER_LIBRARY
// One landscape for each book, 48:25, cut for walls from 1280 to 2560 px wide at 1× and
// 2×. The wall covers its window less the controls row, never shorter than the 780 floor,
// so a tall window asks for the width its height needs.
const wallNames: Record<Book, string> = {
  fri: 'fri', sat: 'sat', sun: 'sun', mon: 'mon', midweek: 'midweek', firstNight: 'first-night',
  secondNight: 'second-night', europa: 'europa', closed: 'closed', register: 'register', quiet: 'quiet',
}
const wallSizes = 'max(100vw, calc((max(100vh, 780px) - 108px) * 1.92))'
/** On a phone (G5) the landscape shows only as the sky above the cover and the 10 px gaps
 *  beside it, darkened by the void: the 1440 cut serves every density there, and the open
 *  book's strip under 840 px asks for the same file. */
const PHONE_WALL_MEDIA = '(max-width: 599.98px)'

export function getWallPhotograph(slot: Book): PhotographFiles | undefined {
  if (!directory) return undefined
  return { name: 'wall-' + wallNames[slot], width: 3840, height: 2000, sources: [
    { widths: [1440], media: PHONE_WALL_MEDIA, sizes: '100vw' },
    { widths: [1440, 1920, 2880, 3840], sizes: wallSizes },
  ] }
}

/** The same landscape behind an open book: it fills the window from 840 px, and under that
 *  it is a strip 128 px tall at the head of the sheet. */
export function getOpenedPhotograph(slot: Book): PhotographFiles | undefined {
  const wall = getWallPhotograph(slot)
  return wall && { ...wall, sources: [{ widths: [1440, 1920, 2880, 3840], sizes: '(min-width: 840px) max(100vw, calc(100vh * 1.92)), 100vw' }] }
}

// Monday hangs the boards' frame of its photograph on the wall, 77% across where the shipped
// cover is cut at 51% (G1, G2a, G2b and G2c; cold-read finding 1's check). The phone wall
// hangs the same frame (G5); the Rack keeps the shipped cover.
const wallBookNames: Partial<Record<Book, string>> = { mon: 'wall-book-mon' }

/** A book's 4:5 photograph hung on the wall at `width` CSS px, the phone's wall too. Monday
 * hangs its own frame here, and the Rack keeps its shipped cover. */
export function getWallBook(slot: Exclude<Book, 'quiet'>, width: number): PhotographFiles | undefined {
  if (!directory) return undefined
  const name = wallBookNames[slot] ?? wallNames[slot]
  const shipped = slots[slot]
  const max = shipped?.name === name ? shipped.width : 1170
  const widths = max === 1170 ? [360, 390, 720, 780, 1080, 1170] : [360, 390, 720, 780, max]
  return { name, width: max, height: Math.round(max * 1.25), sources: [{ widths, sizes: width + 'px' }] }
}

export function photographUrl(photo: PhotographFiles, width: number, format: Format): string {
  return directory + photo.name + '-' + width + '.' + format
}
