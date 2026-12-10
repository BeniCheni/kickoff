import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

const css = readFileSync(new URL('../src/shell.css', import.meta.url), 'utf8')
const table = readFileSync(new URL('../src/components/TablePage.tsx', import.meta.url), 'utf8')

/** Tailwind's spacing step is 4px; an arbitrary value is its own figure. */
function px(utility: string): number {
  const arbitrary = utility.match(/\[([\d.]+)px\]/)
  return arbitrary ? Number(arbitrary[1]) : Number(utility.match(/-([\d.]+)$/)![1]) * 4
}

it('the Table’s pinned rows start at the band’s foot, at the height the band measures', () => {
  expect(css).toMatch(/html \{\s*--band-height: 118px;\s*scroll-padding-top: var\(--band-height\);\s*\}/)
  expect(css).toContain(".imprint-band ~ .page-measure [data-table] > .sticky {\n  top: var(--band-height);")

  // The offsets below are the Table's own figures. If its label row or its divider
  // moves, this fails here and names the stylesheet that has to move with it.
  const mobileLabels = table.match(/sticky top-0 z-10 grid (h-\d+) /)
  const desktopLabels = table.match(/sticky top-0 z-10 grid (h-\[\d+px\]) /)
  const dividers = table.match(/sticky z-\[1\] \$\{wide \? '(top-\[\d+px\])' : '(top-\d+)'\}/)
  expect(mobileLabels, 'the mobile label row').not.toBeNull()
  expect(desktopLabels, 'the desktop label row').not.toBeNull()
  expect(dividers, 'the deep-zone divider').not.toBeNull()
  const mobile = px(mobileLabels![1]!)
  const desktop = px(desktopLabels![1]!)
  // Both label rows are 44px: the desktop row holds the sort controls, and a hit area is 44.
  expect([mobile, desktop]).toEqual([44, 44])
  expect(px(dividers![2]!), 'the mobile divider pins under the mobile labels').toBe(mobile)
  expect(px(dividers![1]!), 'the desktop divider pins under the desktop labels').toBe(desktop)
  expect(css).toContain(`[data-table='mobile'] [data-zone-divider].sticky {\n  top: calc(var(--band-height) + ${mobile}px);`)
  expect(css).toContain(`[data-table='desktop'] [data-zone-divider].sticky {\n  top: calc(var(--band-height) + ${desktop}px);`)
  // A pinned divider covers the rows that pass under it, so it carries the page's ground.
  expect(table).toContain("className={['register-zone flex items-center gap-2'")
  expect(css).toContain('.register-zone.sticky {\n  background: var(--fb-pulp);\n}')
})

it('the band stays pinned, above the rows that pin below it', () => {
  const band = css.slice(css.indexOf('.imprint-band {'), css.indexOf('}', css.indexOf('.imprint-band {')))
  expect(band).toContain('position: sticky')
  expect(band).toContain('top: 0')
  expect(Number(band.match(/z-index: (\d+)/)![1])).toBeGreaterThan(10)
})

it('a standings row the keyboard reaches stops below the labels, a pinned divider and its own ring', () => {
  // What pins above a phone row, below the band, from the Table's own classes.
  const labels = px(table.match(/sticky top-0 z-10 grid (h-\d+) /)![1]!)
  const padding = table.match(/wide \? 'pt-[\d.]+ pb-[\d.]+' : 'px-[\d.]+ (pt-[\d.]+) (pb-[\d.]+)'/)
  const label = table.match(/register-zone-name (text-\[[\d.]+px\])/)
  expect(padding, 'the phone divider’s padding').not.toBeNull()
  expect(label, 'the phone divider’s label').not.toBeNull()
  // The label names no line height, so it takes Tailwind's: 1.5.
  const divider = px(padding![1]!) + px(padding![2]!) + px(label![1]!) * 1.5
  // The ring is the page's own, 2px drawn 2px outside its control. A Table row draws it
  // inside itself instead, so it takes no room above the row: what is left to clear is the
  // half pixel a scroll can lose when it is rounded to a whole one.
  const ring = css.match(/:focus-visible \{\s*outline: (\d+)px solid [^;]+;\s*outline-offset: (\d+)px;/)
  expect(ring, 'the focus ring').not.toBeNull()
  const inside = css.match(/\nbutton\.register-row:focus-visible,\n\.register-sort:focus-visible \{\n  outline-offset: (-\d+)px;\n\}/)
  expect(inside, 'the Table’s own ring').not.toBeNull()
  expect(Number(ring![1]) + Number(inside![1]), 'the ring’s outer edge is the row’s own edge').toBe(0)
  const clear = Math.max(0, Number(ring![1]) + Number(inside![1])) + 0.5

  expect([labels, divider, clear]).toEqual([44, 32, 0.5])
  expect(css).toContain(`.imprint-band ~ .page-measure [data-table='mobile'] [data-table-row] > button {\n  scroll-margin-top: calc(${labels}px + ${clear}px);\n}`)
  expect(css).toContain(`.imprint-band ~ .page-measure [data-table='mobile'] [data-zone-divider].sticky ~ [data-table-row] > button {\n  scroll-margin-top: calc(${labels}px + ${divider}px + ${clear}px);\n}`)

  // The rules name the Table's markup. A phone row is one button under its row marker,
  // a pinned divider is that row's earlier sibling, and a desktop row holds no control.
  const [phone, desktop] = table.split('data-table="desktop"') as [string, string]
  expect(phone).toMatch(/data-table-row=\{r\.teamId\}>\s*<button/)
  expect(phone).toMatch(/\{band\.zone && <ZoneDivider zone=\{band\.zone\} \/>\}\s*\{band\.rows\.map/)
  expect(table).toContain("data-zone-divider={zone.name}")
  const desktopRows = desktop.slice(desktop.indexOf('data-table-row'))
  expect(desktopRows).not.toMatch(/<button|<a |tabIndex/)
})

it('over the gallery wall the band is 154 px tall and takes no room, and the pins read that height', () => {
  const page = readFileSync(new URL('../src/components/FixturesPage.tsx', import.meta.url), 'utf8')
  // The wall band stays the pinned band: it changes its height and its ground, not its position.
  const wall = css.match(/html\[data-band='wall'\] \.imprint-band \{([^}]*)\}/)
  expect(wall, 'the band over the wall').not.toBeNull()
  expect(wall![1]).toContain('height: 154px')
  expect(wall![1]).toContain('margin-bottom: -154px')
  expect(wall![1]).not.toMatch(/position|top:/)
  // 12 + 130 + 12: the two plates start 12 px down and the taller is 130 px.
  expect(css).toContain("html[data-band='wall'] .imprint-band::before { content: ''; position: absolute; inset: 12px auto auto var(--wall-inset, 24px); width: 436px; height: 130px;")
  expect(css).toMatch(/html\[data-band='wall'\] \.imprint-tools \{[^}]*inset: 12px var\(--wall-inset, 24px\) auto auto;[^}]*width: 346px; height: 52px;/)
  // The page settles the band at the height the stylesheet gives it, and the hook measures that
  // same box, so the Table's pins and the scroll padding need no second figure.
  expect(page).toContain('const SETTLED_BAND = 154')
  expect(css).not.toMatch(/--band-height: 154px/)
})
