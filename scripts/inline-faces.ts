import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { TABLE_LEAGUES } from '../src/lib/competitions.ts'
import type { Fixture, StandingRow, Team } from '../src/lib/schema.ts'
import { stripFaceCssComments } from './strip-face-css-comments.ts'

const root = fileURLToPath(new URL('..', import.meta.url))

// Oswald and Inter are variable. Kickoff Mono 400 stays on Kickoff Mono Text:
// requests for 400 on Kickoff Mono still select Medium, the nearest bundled weight.
export const bundledFaces = {
  oswald: { file: 'oswald/Oswald', family: 'Oswald', weights: [500, 700] },
  inter: { file: 'inter/Inter', family: 'Inter', weights: [400, 600] },
  monoText: { file: 'kickoff-mono/KickoffMono-Regular', family: 'Kickoff Mono Text', weights: [400, 400] },
  monoMedium: { file: 'kickoff-mono/KickoffMono-Medium', family: 'Kickoff Mono', weights: [500, 500] },
  monoSemiBold: { file: 'kickoff-mono/KickoffMono-SemiBold', family: 'Kickoff Mono', weights: [600, 600] },
  caslon: { file: 'libre-caslon-text/LibreCaslonText-Regular', family: 'Libre Caslon Text', weights: [400, 400] },
} as const

// Only fields that can supply arbitrary text need a character scan. Competition
// keys, matchday evidence, clocks, counts and sync timestamps select app labels
// or format numbers and dates in en-US. The evidence runner uses the same
// field-to-face map when it checks the rendered text.
export const bundledFieldFaces = {
  posterTeams: 'caslon',
  ledgerTeams: 'monoText',
  venue: 'monoText',
  fixtureNote: 'caslon',
  standingsName: 'caslon',
  clubCode: 'monoSemiBold',
  opponentCode: 'monoMedium',
  momentHeading: 'oswald',
  momentBody: 'inter',
  momentSourceLine: 'monoMedium',
} as const satisfies Record<string, keyof typeof bundledFaces>

type BundledFixture = Pick<Fixture, 'competition' | 'status' | 'home' | 'away' | 'venue' | 'note'>
type BundledStanding = Pick<StandingRow, 'teamId' | 'name' | 'shortName' | 'abbrev'>
type BundledFace = keyof typeof bundledFaces
type BundledMoment = {
  title: string
  fixture: { home: Team, away: Team }
  editorial?: { neutralTitle?: string, note?: string, neutralNote?: string }
  source: { name: string, content?: { description: string }, availability?: readonly { note: string }[] }
}
export type BundledSnapshot = {
  fixtures: readonly BundledFixture[]
  standings: Readonly<Record<string, readonly BundledStanding[]>>
  moments?: readonly BundledMoment[]
}

const EMPTY_SNAPSHOT: BundledSnapshot = { fixtures: [], standings: {} }
const fontPath = (face: typeof bundledFaces[BundledFace], extended = false) =>
  `./fonts/${face.file}${extended ? '-ext' : ''}.woff2`
const RENDERED = Object.values(bundledFaces).flatMap(face => [fontPath(face), fontPath(face, true)])
const FAMILIES = new Set(['"Oswald"', '"Inter"', '"Kickoff Mono"', '"Libre Caslon Text"'])

interface Face {
  family: string
  style: string
  weight: string
  src: string
  range: string
}

function faces(css: string): Face[] {
  return [...css.matchAll(/@font-face\s*\{([^}]+)\}/g)].map(match => {
    const block = match[1] ?? ''
    const value = (name: string) => block.match(new RegExp(`${name}:\\s*([^;]+);`))?.[1]?.trim()
    const family = value('font-family')
    const style = value('font-style')
    const weight = value('font-weight')
    const declared = value('src') ?? ''
    const range = value('unicode-range') ?? ''
    const src = declared.match(/url\("([^"]+)"\)/)?.[1]
    if (!family || !style || !weight || !declared) throw new Error('A face is missing family, style, weight or src')
    return { family, style, weight, src: src ?? declared, range }
  })
}

function rule(face: Face, weights: number[], data: string): string {
  const weight = weights.length === 1 ? String(weights[0]) : `${Math.min(...weights)} ${Math.max(...weights)}`
  return [
    '@font-face {',
    `  font-family: ${face.family};`,
    `  font-style: ${face.style};`,
    `  font-weight: ${weight};`,
    '  font-display: swap;',
    `  unicode-range: ${face.range};`,
    `  src: url("${data}") format("woff2");`,
    '}',
  ].join('\n')
}

// Kickoff Mono Text also points 500 and 600 at the Medium and SemiBold files.
// Those rules must not widen the weight range of the Kickoff Mono faces.
function selected(face: Face): boolean {
  if (!RENDERED.includes(face.src)) return false
  if (FAMILIES.has(face.family)) return true
  return face.family === '"Kickoff Mono Text"' && face.style === 'normal' && face.weight === '400'
}

function unicodeRange(range: string) {
  const bounds = range.split(',').map(part => {
    const match = /^U\+([a-f0-9]{1,6})(?:-([a-f0-9]{1,6}))?$/i.exec(part.trim())
    if (!match?.[1]) throw new Error(`Unexpected bundled font range: ${part}`)
    return [Number.parseInt(match[1], 16), Number.parseInt(match[2] ?? match[1], 16)] as const
  })
  return (point: number) => bounds.some(([low, high]) => low <= point && point <= high)
}

function opponentCodes(snapshot: BundledSnapshot) {
  // Table's next/underway lanes can select a scheduled fixture at different
  // clock times. Consider every candidate without using the build's clock.
  const byLeague = new Map(TABLE_LEAGUES.map(key => [
    key, new Map((snapshot.standings[key] ?? []).map(row => [row.teamId, row.abbrev])),
  ]))
  const codes = new Set<string>()
  for (const fixture of snapshot.fixtures) {
    if (fixture.status !== 'scheduled') continue
    const clubs = byLeague.get(fixture.competition)
    if (!clubs?.size) continue
    for (const [club, opponent] of [[fixture.home, fixture.away], [fixture.away, fixture.home]] as const) {
      if (clubs.has(club.sourceId ?? '')) {
        codes.add(clubs.get(opponent.sourceId ?? '') ?? opponent.name.slice(0, 3).toUpperCase())
      }
    }
  }
  return codes
}

/** The strings eligible to request each extended half, including text with only Latin characters. */
export function bundledFaceTexts(snapshot: BundledSnapshot): ReadonlyMap<BundledFace, ReadonlySet<string>> {
  const keys = Object.keys(bundledFaces) as BundledFace[]
  const byFace = new Map(keys.map(face => [face, new Set<string>()] as const))
  function include(field: keyof typeof bundledFieldFaces, ...texts: (string | undefined)[]) {
    const scanned = byFace.get(bundledFieldFaces[field])!
    for (const text of texts) if (text) scanned.add(text)
  }
  for (const fixture of snapshot.fixtures) {
    include('posterTeams', fixture.home.name, fixture.away.name)
    include('ledgerTeams', fixture.home.name, fixture.away.name)
    include('venue', fixture.venue, fixture.venue?.toUpperCase())
    include('fixtureNote', fixture.note)
  }
  for (const league of TABLE_LEAGUES) {
    for (const row of snapshot.standings[league] ?? []) {
      include('standingsName', row.name, row.shortName)
      include('clubCode', row.abbrev)
    }
  }
  for (const code of opponentCodes(snapshot)) include('opponentCode', code)
  for (const { title, fixture, editorial, source } of snapshot.moments ?? []) {
    include('momentHeading', title, editorial?.neutralTitle)
    include('momentBody', title, editorial?.neutralTitle, editorial?.note, editorial?.neutralNote,
      fixture.home.name, fixture.away.name, source.name, ...source.availability?.map(item => item.note) ?? [])
    include('momentSourceLine', source.name, source.content?.description)
  }
  return byFace
}

function neededExtendedFiles(snapshot: BundledSnapshot, rules: ReadonlyMap<string, { face: Face }>) {
  const needed = new Set<string>()
  for (const [key, texts] of bundledFaceTexts(snapshot)) {
    const face = bundledFaces[key]
    const extFile = fontPath(face, true)
    const latin = unicodeRange(rules.get(fontPath(face))!.face.range)
    const extended = unicodeRange(rules.get(extFile)!.face.range)
    const needsChar = (char: string) => {
      const point = char.codePointAt(0)!
      // A shared combining mark can shape into a glyph available only in the extended half.
      return extended(point) && (!latin(point) || /\p{Mark}/u.test(char))
    }
    if ([...texts].some(text => Array.from(text).some(needsChar))) needed.add(extFile)
  }
  return needed
}

// The bytes are read by the caller so a test can refuse a local() face without the
// files. A local() fallback is not copied: the one that was measured drew U+2192,
// which Oswald does not contain, and changed the loaded page (e34e032). A later
// fallback has to carry its unicode-range into this function before it can ship.
export function inlineFaceCss(css: string, read: (src: string) => Buffer, snapshot = EMPTY_SNAPSHOT): string {
  // Scan uncommented CSS so a second src or a src without a trailing
  // semicolon also fails the check.
  const uncommented = stripFaceCssComments(css)
  if (/local\(/i.test(uncommented)) {
    throw new Error('A local() face is not inlined. Carry its unicode-range into the offline file before shipping one.')
  }
  const parsed = faces(uncommented)
  const bySrc = new Map<string, { face: Face, weights: number[] }>()
  for (const face of parsed) {
    if (!selected(face)) continue
    if (!face.range) throw new Error(`${face.src} has no unicode-range`)
    const weight = Number(face.weight)
    if (!Number.isInteger(weight)) throw new Error(`Unexpected weight ${face.weight}`)
    const existing = bySrc.get(face.src)
    if (existing) {
      if (existing.face.range !== face.range) throw new Error(`${face.src} has two unicode ranges`)
      existing.weights.push(weight)
    } else bySrc.set(face.src, { face, weights: [weight] })
  }
  for (const src of RENDERED) {
    if (!bySrc.has(src)) throw new Error(`${src} is not declared`)
  }
  const extended = neededExtendedFiles(snapshot, bySrc)
  return [...bySrc.entries()]
    .filter(([src]) => !src.endsWith('-ext.woff2') || extended.has(src))
    .map(([src, entry]) => rule(entry.face, entry.weights, `data:font/woff2;base64,${read(src).toString('base64')}`))
    .join('\n')
}

export function readBundledSnapshot(mode: 'single' | 'offline'): BundledSnapshot {
  const json = (file: string) => JSON.parse(readFileSync(path.join(root, 'src', file), 'utf8'))
  return {
    fixtures: json('data/fixtures.json'),
    standings: json('data/standings.json').leagues,
    ...(mode === 'single' ? { moments: json('curated/moments.json') } : {}),
  }
}

export function inlineBundledFaces(html: string, mode: 'single' | 'offline', snapshot?: BundledSnapshot): string {
  if (html.includes('data-kickoff-faces')) return html
  if (!html.includes('href="./faces.css"')) throw new Error('The bundled page does not link ./faces.css')
  const css = readFileSync(path.join(root, 'public/faces.css'), 'utf8')
  const blocks = inlineFaceCss(css, src => readFileSync(path.join(root, 'public', src.slice(2))), snapshot ?? readBundledSnapshot(mode))
  const style = `<style data-kickoff-faces="">\n${blocks}\n</style>`
  return html
    .replace(/^[ \t]*<link rel="preload" href="\.\/fonts\/[^"]+" as="font"[^>]*>\n?/gm, '')
    .replace(/^[ \t]*<link rel="stylesheet" href="\.\/faces\.css" \/>\n?/m, `${style}\n`)
}
