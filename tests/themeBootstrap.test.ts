import { beforeAll, describe, expect, it } from 'vitest'
import { build } from 'vite'
import { runInNewContext } from 'node:vm'
import { buildThemeBootstrap } from '../scripts/themeBootstrap'
import { parseLens } from '../src/lib/lens'
import { driftStorageKey } from '../src/lib/drift'
import { parseMotion, resolveMotion, motionStorageKey } from '../src/lib/motion'
import { parseTheme, resolveTheme, themeStorageKey } from '../src/lib/theme'

let code: string
beforeAll(async () => { code = await buildThemeBootstrap() })

// Spelled in full. tests/removalAudit.test.ts allows this file by name.
const retiredLens = 'broadcast'
function run(
  rawLens: string | null,
  stored: string | null,
  dark: boolean,
  hostile = false,
  storedMotion: string | null = null,
  reduced = false,
  storedDrift: string | null = null,
) {
  const dataset: Record<string, string> = {}
  const reads: string[] = []
  const environment = {
    URLSearchParams,
    window: { location: { search: rawLens === null ? '' : `?lens=${rawLens}` } },
    document: { documentElement: { dataset } },
    matchMedia: (query: string) => ({ matches: query.includes('reduced') ? reduced : dark }),
    get localStorage() {
      if (hostile) throw new Error('storage access blocked')
      return {
        getItem: (key: string) => {
          reads.push(key)
          return key === driftStorageKey() ? storedDrift : key === motionStorageKey() ? storedMotion : stored
        },
      }
    },
  }
  runInNewContext(code, environment)
  // Three keys since gallery PR 2: The Drift's pace is read before paint, like the theme.
  expect(reads).toEqual(hostile ? [] : [themeStorageKey(), motionStorageKey(), driftStorageKey()])
  return dataset
}

describe('the generated head script executes the production lens/theme decision', () => {
  it('agrees across every current and legacy lens, stored choice and OS preference', () => {
    for (const lens of [null, 'ledger', 'poster', retiredLens, 'junk']) {
      for (const stored of [null, 'light', 'dark', 'junk']) {
        for (const dark of [false, true]) {
          expect(run(lens, stored, dark)).toEqual({
            lens: parseLens(lens),
            theme: resolveTheme(parseTheme(stored), dark),
            motion: resolveMotion(null, false),
            drift: 'roll',
          })
        }
      }
    }
  })
  it('runs before React even when storage access throws', () => {
    for (const lens of ['ledger', 'poster', retiredLens]) {
      for (const dark of [false, true]) {
        expect(run(lens, null, dark, true)).toEqual({
          lens: parseLens(lens),
          theme: resolveTheme(null, dark),
          motion: resolveMotion(null, false),
          drift: 'roll',
        })
      }
    }
  })
})

describe('The Drift is its own key, and no saved value means Roll', () => {
  it('a saved pace is on the root before paint, whatever the motion preference', () => {
    expect(run('poster', null, false, false, null, false, 'rush').drift).toBe('rush')
    expect(run('poster', null, false, false, 'off', true, 'creep')).toMatchObject({ motion: 'off', drift: 'creep' })
    expect(run('poster', 'dark', true, false, 'on', false, 'junk').drift).toBe('roll')
    expect(run('poster', 'dark', true, false, 'on', false, null).drift).toBe('roll')
  })
})

describe('motion is its own key and its own media query', () => {
  it('a stored choice wins, and reduced motion is not the dark flag', () => {
    expect(run('poster', 'light', false, false, 'off', false)).toMatchObject({ theme: 'light', motion: 'off' })
    expect(run('poster', null, true, false, null, true)).toMatchObject({ theme: 'dark', motion: 'off' })
    expect(run('poster', null, false, false, 'on', true)).toMatchObject({ theme: 'light', motion: 'on' })
    expect(run('poster', 'junk', false, false, 'junk', true).motion).toBe(resolveMotion(parseMotion('junk'), true))
  })
})

describe('the built document keeps its encoding declaration and pre-paint ordering', () => {
  it.each(['production', 'single'])('%s keeps the charset inside 1024 bytes and boot before styles/modules', async (mode) => {
    // Measure emitted HTML, including Vite's whitespace and every plugin, rather than
    // reconstructing an injected tag (the original estimate undercounted by five bytes).
    const result = await build({ mode, logLevel: 'silent', build: { write: false } })
    const bundle = Array.isArray(result) ? result[0] : result
    if (!bundle || !('output' in bundle)) throw new Error('Build produced no output')
    const entry = bundle.output.find((item) => item.type === 'asset' && item.fileName === 'index.html')
    if (!entry || entry.type !== 'asset') throw new Error('Build produced no index.html')
    const html = Buffer.from(entry.source).toString('utf8')
    const meta = html.match(/<meta\b[^>]*\bcharset\s*=\s*["']?utf-8["']?[^>]*>/i)
    expect(meta).not.toBeNull()
    const charsetEnd = Buffer.byteLength(html.slice(0, meta!.index! + meta![0].length))
    expect(charsetEnd).toBeLessThanOrEqual(1024)
    const boot = html.indexOf('<script data-kickoff-theme="">')
    const module = html.indexOf('<script type="module"')
    const styles = html.search(/<style\b|<link\b[^>]*\brel="stylesheet"/i)
    expect(boot).toBeGreaterThanOrEqual(0)
    expect(module).toBeGreaterThan(boot)
    expect(styles).toBeGreaterThan(boot)
  })
})
