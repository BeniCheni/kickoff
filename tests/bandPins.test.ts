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
  expect(css).toMatch(/\nhtml \{\s*--band-row: 64px;\s*--band-height: 64px;[^}]*scroll-padding-top: var\(--band-height\);\s*\}/)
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

it('the band is 64 px, and 56 in a short window, on a phone and over an open book, and it is opaque', () => {
  const page = readFileSync(new URL('../src/components/FixturesPage.tsx', import.meta.url), 'utf8')
  const band = css.slice(css.indexOf('.imprint-band {'), css.indexOf('}', css.indexOf('.imprint-band {')))
  // A least height, never a fixed one: the row grows under a top safe area and with larger text.
  expect(band).toContain('min-height: calc(var(--band-row) + var(--safe-top));')
  expect(band).toContain('padding: var(--safe-top) 16px 0;')
  expect(band).toContain('flex-wrap: wrap;')
  expect(band).not.toMatch(/[^-]height:/)
  expect(css).toContain('--safe-top: env(safe-area-inset-top, 0px);')
  expect(css).toMatch(/@media \(max-width: 599\.98px\), \(max-height: 600px\) \{\s*html \{ --band-row: 56px; --band-height: 56px; \}\s*\}/)
  // An open book takes 8 px where the row is 64. The page keeps them, so it does not move behind it.
  expect(css).toMatch(/@media \(min-width: 600px\) and \(min-height: 600\.02px\) \{\s*html\[data-book-open\] \.imprint-band \{ --band-row: 56px; margin-bottom: 8px; \}/)
  // Each stock paints its own ground, and over the wall the band is the same band: no other rule
  // gives it a height, a place or a ground, so the page starts at its foot at every width.
  expect(css.match(/\n\.imprint-band\[data-stock='(?:black|paper)'\] \{\n  background: var\(--fb-(?:cover-black|typescript)\);/g)).toHaveLength(2)
  expect(css).not.toMatch(/\[data-band='wall'\] \.imprint-band(?::|\[| \{)/)
  expect(css).not.toContain('data-band-settled')
  expect(page).not.toMatch(/data-band-settled|--wall-inset/)
})

it('what the band has no room for is in the page or in Display, at the widths it leaves the band', () => {
  expect(css).toMatch(/\n\.page-sync \{ display: none; \}\n@media \(max-width: 819\.98px\) \{\n  \.page-sync \{[^}]*min-height: 28px;[^}]*display: block;/)
  // The phone wall has its own line under the markers, except in a window 600 px high or less.
  expect(css).toContain("@media (max-width: 599.98px) and (min-height: 600.02px) { html[data-band='wall'] .page-sync { display: none; } }")
  // One set of controls is drawn at each width: Theme and Layout, or Display.
  expect(css).toMatch(/@media \(min-width: 1280px\) \{\s*:is\(\.display-button, \.display-menu\) \{ display: none; \}\s*\}/)
  expect(css).toMatch(/@media \(max-width: 1279\.98px\) \{\s*\.imprint-controls > :is\(\.theme-toggle, \.lens-label, \.lens-switch\) \{ display: none; \}\s*\}/)
  // Display's menu never runs past the window, and scrolls inside itself.
  const menu = css.slice(css.indexOf('\n.display-menu {'), css.indexOf('}', css.indexOf('\n.display-menu {')))
  expect(menu).toContain('max-height: calc(100dvh - var(--band-height) - 16px);')
  expect(menu).toContain('overflow-y: auto;')
})

it('the page’s ground fills the window behind a short page, though the body is a size container', () => {
  // Containment keeps a body's background from reaching the canvas, so <html> paints the same one.
  expect(css).toContain('body:has(.poster-rack, .page-measure) { container-type: inline-size; }')
  expect(css).toContain('html:has(.page-measure) { background: var(--bg); }')
  for (const measure of ['moments', 'register']) expect(css).toContain(`body:has(.page-measure[data-measure='${measure}']) {\n  background: var(--fb-pulp);\n}`)
  expect(css).toContain("html:has(.page-measure:is([data-measure='moments'], [data-measure='register'])) { background: var(--fb-pulp); }")
})
