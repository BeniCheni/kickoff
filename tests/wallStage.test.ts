import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { PHONE_TIGHT_BELOW, PHONE_WALL_MAX, PHONE_WALL_TIGHT, WALL_FLOOR, WALL_MIN_WIDTH, wallGeometry } from '../src/lib/wallGeometry'

// The Next app's server cannot know the window, so until the app runs the stylesheet alone holds
// the gallery wall's place. Its heights are written by hand in web/app/globals.css. These hold them
// to the wall they stand in for.
const stage = readFileSync(new URL('../web/app/globals.css', import.meta.url), 'utf8')
const reader = readFileSync(new URL('../src/shell.css', import.meta.url), 'utf8')
const one = (css: string, rule: RegExp) => {
  const found = [...css.matchAll(rule)]
  expect(found, String(rule)).toHaveLength(1)
  return found[0]!
}

describe("the wall's dark stage, before the app has the page", () => {
  it('is as tall as the desk wall in every window', () => {
    const [, floor, less] = one(stage, /\.poster-rack\[data-wall\] > \.rack-faces \{ height: calc\(max\(100vh, (\d+)px\) - (\d+)px\)/g).map(Number)
    expect(floor).toBe(WALL_FLOOR)
    for (const width of [WALL_MIN_WIDTH, 1440, 1920, 2560]) for (const height of [500, 720, 780, 781, 900, 1000, 1440, 2000]) {
      expect(Math.max(height, floor!) - less!, `${width} x ${height}`).toBe(wallGeometry(width, height).wall)
    }
  })

  it("is as tall as the phone's wall, by the same rule", () => {
    const wall = one(reader, /^\.gallery-wall\[data-size='phone'\] \{ height: ([^;]+);/gm)[1]
    expect(one(stage, /^\.poster-rack\[data-wall='phone'\] > \.rack-faces \{ height: ([^;]+);/gm)[1]).toBe(wall)
    const tight = `@media (max-width: ${PHONE_TIGHT_BELOW - .02}px) { .X { height: ${PHONE_WALL_TIGHT}px; } }`
    expect(reader).toContain(tight.replace('.X', ".gallery-wall[data-size='phone']"))
    expect(stage).toContain(tight.replace('.X', ".poster-rack[data-wall='phone'] > .rack-faces"))
  })

  // Where the app is late the server's books are shown in the stage's room, and the stage is not resized for them.
  it("shows the Rack's books as tall as the Rack draws them, in the middle of the desk's stage", () => {
    const rack = one(reader, /^  \.rack-faces \{ height: (\d+)px; --neighbour-offset/gm)[1]
    const [, height, half] = one(stage, /^\.poster-rack\[data-wall='desk'\] > \.rack-faces > \.rack-slide \{ height: (\d+)px; top: calc\(50% - (\d+)px\); \}$/gm)
    expect([height, Number(half) * 2]).toEqual([rack, Number(rack)])
    // The stage has room for them in the lowest window.
    expect(wallGeometry(WALL_MIN_WIDTH, 500).wall).toBeGreaterThan(Number(rack))
    expect(stage.match(/data-app-late/g)).toHaveLength(1)
    expect(stage).toContain("html:not([data-app-late]) .poster-rack[data-wall] > .rack-faces > * { display: none; }")
  })

  it("puts the page's own sync line away where the phone wall does", () => {
    const where = one(reader, /@media ([^{]+) \{ html\[data-band='wall'\] \.page-sync \{ display: none; \} \}/g)[1]
    expect(where).toContain(`max-width: ${PHONE_WALL_MAX - .02}px`)
    expect(stage).toMatch(new RegExp(`@media ${where!.replace(/[().]/g, '\\$&')} \\{\\s*html:has\\(\\.poster-rack\\[data-wall='phone'\\] > \\.rack-faces\\) \\.page-sync \\{ display: none; \\}`))
  })

  it("prints the next kickoff in the band as the desk wall does", () => {
    for (const part of ['imprint-lines', 'next-line']) {
      const wall = one(reader, new RegExp(`^  html\\[data-band='wall'\\]:not\\(\\[data-book-open\\]\\) \\.${part} \\{([^}]+)\\}$`, 'gm'))[1]
      expect(one(stage, new RegExp(`^  html:has\\(\\.poster-rack\\[data-wall='desk'\\] > \\.rack-faces\\) \\.${part} \\{([^}]+)\\}$`, 'gm'))[1], part).toBe(wall)
    }
  })
})
