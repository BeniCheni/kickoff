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

// The two 1344 px-tall sources end at 1075 px once cropped to a portrait.
const slots: Partial<Record<Slot, PhotographFiles>> = directory ? {
  fri: portrait('fri'),
  sat: portrait('sat'),
  sun: portrait('sun'),
  mon: portrait('mon', 1075),
  midweek: portrait('fri'),
  firstNight: portrait('first-night'),
  secondNight: portrait('first-night'),
  europa: portrait('europa'),
  closed: portrait('closed', 1075),
  register: portrait('register'),
  registerShort: wide('register-short', 13 / 5, [390, 780, 1170], 780),
  quiet: wide('quiet-short', 13 / 5, [390, 780, 1170], 640),
  part: wide('part', 5 / 2, [390, 780, 1170, 1280], 640),
} : {}

export function getPhotograph(slot: Slot) {
  return slots[slot]
}

export function photographUrl(photo: PhotographFiles, width: number, format: Format): string {
  return directory + photo.name + '-' + width + '.' + format
}
