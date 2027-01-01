import { describe, expect, test } from 'vitest'
import { DESKTOP_TABLE_CONTROLS, DESKTOP_TABLE_SORTS, TABLE_FOOT_LAST, TABLE_LEAGUE_KEYS, alikeFaults, bandFaults, dotFaults, firstFrameFaults, flickFaults, focusFaults, handoffFaults, handoverFaults, heldResults, hitAreaFaults, largeTextFaults, leagueFaults, rackControlFaults, typeFloorFaults, longestDay, longestLeague, momentsPaintFaults, nextCellFaults, pinFaults, proveBookHandover, revealFaults, ringDepth, ringPaintFaults, ringPixels, sortFaults, sortOrder, sweepFaults, tabFaults, columnFaults, entryFaults, tableHitFaults, tableStateFaults } from '../scripts/evidence.mjs'

const box = (name: string, left: number, top: number, w: number, h = 44) => ({ name, left, top, right: left + w, bottom: top + h, w, h })

test('a 44px control passes, a short one fails, and a shared edge is not an overlap', () => {
  const ok = box('Stop motion', 0, 0, 44)
  const next = box('Dark mode', 44, 0, 44)
  expect(hitAreaFaults([ok, next])).toEqual([])
  expect(hitAreaFaults([{ ...ok, w: 26, h: 26 }])).toEqual(['Stop motion 26.00×26.00'])
  expect(hitAreaFaults([ok, { ...next, left: 40, right: 84 }])).toEqual(['Stop motion overlaps Dark mode'])
})

test('H1 is 44, not 43.5, and H2 has no half-pixel of grace', () => {
  // The layout unit is a sixty-fourth of a pixel. One unit short is short.
  expect(hitAreaFaults([box('a', 0, 0, 44 - 1 / 64, 44)])).toEqual(['a 43.98×44.00'])
  expect(hitAreaFaults([box('a', 0, 0, 43.99, 43.99)])).toEqual(['a 43.99×43.99'])
  expect(hitAreaFaults([box('a', 0, 0, 43.5, 43.5)])).toEqual(['a 43.50×43.50'])
  expect(hitAreaFaults([box('a', 0, 0, 44), box('b', 43.5, 0, 44)])).toEqual(['a overlaps b'])
  expect(hitAreaFaults([box('a', 0, 0, 44), box('b', 43.98, 0, 44)])).toEqual(['a overlaps b'])
  expect(hitAreaFaults([box('a', 0, 0, 44), box('b', 44, 0, 44)])).toEqual([])
  expect(hitAreaFaults([box('a', 0, 0, 44), box('b', 0, 44, 44)])).toEqual([])
})

const PITCH = 'rgb(86, 192, 131)'
const UNDERLINE = `${PITCH} 0px -2px 0px 0px inset`

/** A tab's hit area with the tab drawn inside it: a 13px label on a 1.2 line and 4px over and
 *  under it, 23.6 tall at its centre and as wide as its label. */
function tabBox(name: string, left: number, current: boolean) {
  return {
    ...box(name, left, 10, 80), row: 'tabs', current, shadow: 'none',
    drawn: { ...box('', left + 12, 20.2, 56, 23.6), label: 56, size: 13, underline: current ? UNDERLINE : 'none' },
  }
}

/** A band control as the runner reads it. Only a tab has a drawing, a current state and a shadow. */
type Control = ReturnType<typeof box> & { row: string; current?: boolean; shadow?: string; drawn?: ReturnType<typeof tabBox>['drawn'] | null }

/** Moves a control, and what is drawn inside it, down the page. */
function lower(control: Control, by: number) {
  control.top += by
  control.bottom += by
  if (control.drawn) { control.drawn.top += by; control.drawn.bottom += by }
}

/** The band as measured at 1440: 64 tall, one row, with the sync line between the tabs and the controls. */
function band(tabs = ['Fixtures', 'Table', 'Moments']) {
  let left = 169
  const tabBoxes = tabs.map((name, i) => { const tab = tabBox(name, left, i === 0); left += 84; return tab })
  return {
    landmark: true, pitch: PITCH, className: 'imprint-band', box: { left: 0, top: 0, width: 1440, height: 64 }, innerWidth: 1440, innerHeight: 900, bookOpen: false, height: 64,
    rows: [{ name: 'tabs', top: 10, bottom: 54, h: 44 }, { name: 'controls', top: 10, bottom: 54, h: 44 }],
    controls: [
      ...tabBoxes,
      { ...box('Stop motion', 1031, 10, 138), row: 'controls' }, { ...box('Dark mode', 1173, 10, 44), row: 'controls' },
      { ...box('Poster', 1280, 10, 68), row: 'controls' }, { ...box('Ledger', 1348, 10, 68), row: 'controls' },
    ] as Control[],
    provenance: { top: 33, bottom: 49 } as { top: number; bottom: number } | null,
    strap: { transform: 'uppercase', tracking: 1.44, size: 12, lines: 1, right: 112 },
    data: [
      { name: 'wordmark', rects: [box('', 24, 16, 82, 22)] },
      { name: 'strap', rects: [box('', 24, 38, 88, 12)] },
      { name: 'sync line', rects: [box('', 531, 33, 374, 16)] },
    ],
  }
}

/** The band as measured at 390: 56 tall, both controls as discs, the sync line in the page. */
function phoneBand() {
  const phone = band()
  Object.assign(phone, { innerWidth: 390, innerHeight: 844, height: 56, box: { left: 0, top: 0, width: 390, height: 56 }, provenance: null })
  phone.rows = [{ name: 'tabs', top: 6, bottom: 50, h: 44 }, { name: 'controls', top: 0, bottom: 56, h: 56 }]
  phone.controls.splice(3, 4, { ...box('Stop motion', 298, 10, 44), row: 'controls' }, { ...box('Display', 342, 10, 44), row: 'controls' })
  for (const [i, left, w] of [[0, 101, 66], [1, 167, 46], [2, 213, 66]] as const) {
    const label = w - 14
    Object.assign(phone.controls[i]!, { left, right: left + w, w, drawn: { ...box('', left + 7, 20.8, label, 22.4), label, size: 12, underline: i ? 'none' : UNDERLINE } })
  }
  for (const control of phone.controls) lower(control, -4)
  phone.data = [{ name: 'wordmark', rects: [box('', 10, 12, 82, 22)] }, { name: 'strap', rects: [box('', 10, 34, 88, 12)] }]
  return phone
}

test('the band passes whole, with three tabs online and two offline', () => {
  expect(bandFaults(band())).toEqual([])
  expect(bandFaults(phoneBand())).toEqual([])
  expect(bandFaults(band(['Fixtures', 'Table']), { tabs: ['Fixtures', 'Table'] })).toEqual([])
  // The offline file holds two tabs, and the online shell is not excused a third.
  expect(bandFaults(band(['Fixtures', 'Table']))).toEqual(['controls are [Fixtures, Table, Stop motion, Dark mode, Poster, Ledger], expected [Fixtures, Table, Moments, Stop motion | Start motion, Dark mode | Light mode, Poster, Ledger]'])
  expect(bandFaults(band(), { tabs: ['Fixtures', 'Table'] })[0]).toContain('expected [Fixtures, Table, Stop motion | Start motion, Dark mode | Light mode, Poster, Ledger]')
})

test('a missing band, landmark, row or control is a fault and never a skipped gate', () => {
  expect(bandFaults(null)).toEqual(['the band is missing'])
  expect(bandFaults({ ...band(), landmark: false })).toEqual(['the band has lost its header landmark, data-moments-background="header"'])
  const noTheme = band()
  noTheme.controls.splice(4, 1)
  expect(bandFaults(noTheme)).toEqual(['controls are [Fixtures, Table, Moments, Stop motion, Poster, Ledger], expected [Fixtures, Table, Moments, Stop motion | Start motion, Dark mode | Light mode, Poster, Ledger]'])
  const noRow = band()
  noRow.rows.pop()
  expect(bandFaults(noRow)).toContain('rows are [tabs], expected [tabs, controls]')
  const swapped = band()
  ;[swapped.controls[5], swapped.controls[6]] = [swapped.controls[6]!, swapped.controls[5]!]
  expect(bandFaults(swapped)[0]).toContain('controls are [Fixtures, Table, Moments, Stop motion, Dark mode, Ledger, Poster]')
  expect(bandFaults({ ...band(), box: { left: 20, top: 0, width: 1400, height: 64 } })).toEqual(['the band is 1400.00 wide at 20.00, and the page is 1440'])
})

test('under 1280 px Theme and Layout are Display’s, and a band that draws both sets, or neither, is a fault', () => {
  const both = phoneBand()
  both.controls.splice(4, 0, { ...box('Dark mode', 254, 6, 44), row: 'controls' })
  expect(bandFaults(both)[0]).toBe('controls are [Fixtures, Table, Moments, Stop motion, Dark mode, Display], expected [Fixtures, Table, Moments, Stop motion | Start motion, Display]')
  const neither = phoneBand()
  neither.controls.pop()
  expect(bandFaults(neither)).toEqual(['controls are [Fixtures, Table, Moments, Stop motion], expected [Fixtures, Table, Moments, Stop motion | Start motion, Display]'])
  // The same six controls at 1280 are not this window's.
  expect(bandFaults({ ...band(), innerWidth: 1279, box: { left: 0, top: 0, width: 1279, height: 64 } })[0]).toContain('expected [Fixtures, Table, Moments, Stop motion | Start motion, Display]')
})

test('H3: the row is 64 tall, or 56 on a phone, in a short window and over an open book', () => {
  // The band this replaced, at 1440: two rows and a line under them.
  expect(bandFaults({ ...band(), height: 118, box: { left: 0, top: 0, width: 1440, height: 118 } })).toEqual(['the band is 118.00 tall in one row, expected 64'])
  const shortRow = (over: object) => {
    const short = band()
    Object.assign(short, { height: 56, box: { left: 0, top: 0, width: 1440, height: 56 }, provenance: { top: 29, bottom: 45 } }, over)
    return bandFaults(short)
  }
  expect(shortRow({ innerHeight: 600 })).toEqual([])
  expect(shortRow({ bookOpen: true })).toEqual([])
  expect(shortRow({ innerHeight: 601 })).toEqual(['the band is 56.00 tall in one row, expected 64'])
  // Tabs off the controls' centre line are in no row.
  const off = band()
  off.rows[0] = { name: 'tabs', top: 13, bottom: 57, h: 44 }
  for (const control of off.controls.slice(0, 3)) lower(control, 3)
  expect(bandFaults(off)).toEqual(["the tabs sit 3.00 off the controls' centre line"])
  // Under 360 px, or at larger type, the tabs have a row of their own.
  const wrapped = phoneBand()
  Object.assign(wrapped, { height: 100, box: { left: 0, top: 0, width: 390, height: 100 } })
  wrapped.rows[0] = { name: 'tabs', top: 56, bottom: 100, h: 44 }
  for (const control of wrapped.controls.slice(0, 3)) lower(control, 50)
  expect(bandFaults(wrapped)).toEqual(['the tabs have wrapped under the controls at 390'])
  expect(bandFaults(wrapped, { wraps: true })).toEqual([])
  const small = { ...wrapped.strap, size: 11, tracking: 0.605 }
  expect(bandFaults({ ...wrapped, innerWidth: 359, box: { left: 0, top: 0, width: 359, height: 100 }, strap: small })).toEqual([])
  // Under 360 px they must have it, and larger type does not excuse one row (#515 cold read, finding 2).
  const flat = { ...phoneBand(), innerWidth: 359, box: { left: 0, top: 0, width: 359, height: 56 }, strap: small }
  expect(bandFaults(flat)).toEqual(["the tabs share the controls' row at 359, expected a row of their own below"])
  expect(bandFaults(flat, { wraps: true })).toEqual(["the tabs share the controls' row at 359, expected a row of their own below"])
  expect(bandFaults({ ...flat, innerWidth: 360, box: { left: 0, top: 0, width: 360, height: 56 } })).toEqual([])
})

test('H4: nothing covers the sync line, which is in the band from 820 px and in the page under it', () => {
  const wide = band()
  wide.data[2]!.rects = [box('', 700, 33, 374, 16)]
  expect(bandFaults(wide)).toEqual(['Stop motion covers the sync line'])
  expect(bandFaults({ ...band(), provenance: null })).toEqual(['the band has no sync line'])
  expect(bandFaults({ ...band(), provenance: { top: 49, bottom: 65 } })).toEqual(['the sync line at 49.00 to 65.00 leaves the band, which ends at 64.00'])
  expect(bandFaults({ ...phoneBand(), provenance: { top: 30, bottom: 46 } })).toEqual(['the band prints the sync line at 390, where the page has it'])
  // A tab that slides alone leaves its row and is caught without the row moving.
  const one = band()
  lower(one.controls[0]!, 30)
  expect(bandFaults(one)).toEqual(['Fixtures at 40.00 to 84.00 leaves the tabs row'])
})

test('the drawn contract: a disc is 44 wide, and every hit area is 44 tall', () => {
  const thin = band()
  Object.assign(thin.controls[4]!, { w: 57, right: 1230 })
  expect(bandFaults(thin)).toEqual(['Dark mode hit area is 57.00×44.00, expected 44×44'])
  const short = band()
  Object.assign(short.controls[1]!, { top: 12, h: 40, bottom: 52 })
  // The drawing stays at the centre of the shorter hit area, so the fault is the hit area's alone.
  expect(bandFaults(short)).toEqual(['Table hit area is 80.00×40.00, expected at least 44×44', 'Table 80.00×40.00'])
})

test('the strap is a caps label tracked .12em on one line, and a band without one is a fault', () => {
  // As built before the ruling: sentence case at 0.6px.
  expect(bandFaults({ ...band(), strap: { transform: 'none', tracking: 0.6, size: 12, lines: 1, right: 75.44 } })).toEqual([
    'the strap is set as typed, expected caps',
    'the strap is tracked 0.60px at 12px, expected .12em (1.44px)',
  ])
  // The handoff's range runs to .18em; the ruling is its low end.
  expect(bandFaults({ ...band(), strap: { transform: 'uppercase', tracking: 2.16, size: 12, lines: 1, right: 97.8 } }))
    .toEqual(['the strap is tracked 2.16px at 12px, expected .12em (1.44px)'])
  // Under 375 px it is 11 px at .055em, and nowhere else.
  const small = { transform: 'uppercase', tracking: 0.605, size: 11, lines: 1, right: 80 }
  expect(bandFaults({ ...phoneBand(), innerWidth: 360, box: { left: 0, top: 0, width: 360, height: 56 }, strap: small })).toEqual([])
  expect(bandFaults({ ...phoneBand(), strap: small })).toEqual(['the strap is tracked 0.60px at 11px, expected .12em (1.32px)'])
  expect(bandFaults({ ...band(), strap: { transform: 'uppercase', tracking: 1.44, size: 12, lines: 2, right: 60 } })).toEqual(['the strap runs to 2 lines'])
  expect(bandFaults({ ...band(), strap: null })).toEqual(['the band has no strap'])
  // Tracked wide enough to reach the first tab, the strap is under its hit area: H4.
  const wide = band()
  wide.data[1]!.rects[0] = box('', 24, 38, 150, 12)
  expect(bandFaults(wide)).toEqual(['Fixtures covers the strap'])
})

test('a tab is drawn as its label at the centre of its 44px hit area, underlined at the label’s width', () => {
  const on = tabBox('Fixtures', 16, true)
  const off = tabBox('Table', 100, false)
  expect(tabFaults(on, PITCH)).toEqual([])
  expect(tabFaults(off, PITCH)).toEqual([])
  // As built before the ruling: no drawn tab, and the underline on the hit area's own foot.
  expect(tabFaults({ ...on, drawn: null, shadow: UNDERLINE }, PITCH)).toEqual(['Fixtures has no drawn tab inside its hit area'])
  expect(tabFaults({ ...on, shadow: UNDERLINE }, PITCH)).toEqual([`Fixtures draws on its hit area: ${UNDERLINE}`])
  // A drawing that fills the hit area puts the underline back at the row's foot.
  expect(tabFaults({ ...on, drawn: { ...on.drawn, ...box('', 28, 10, 56, 44) } }, PITCH)).toEqual(['Fixtures is drawn 44.00 tall, expected 23.60'])
  expect(tabFaults({ ...on, drawn: { ...on.drawn, ...box('', 28, 16, 56, 23.6) } }, PITCH))
    .toEqual(['Fixtures is drawn at 16.00 to 39.60, off the centre of its hit area at 10.00 to 54.00'])
  // A layout unit of rounding, as Chrome draws the 12px label at 360, is not off the centre.
  expect(tabFaults({ ...on, drawn: { ...on.drawn, ...box('', 28, 20.2 - 1 / 128, 56, 23.6) } }, PITCH)).toEqual([])
  // As wide as the hit area's content box and no wider than the label.
  expect(tabFaults({ ...on, drawn: { ...on.drawn, ...box('', 16, 20.2, 80, 23.6) } }, PITCH)).toEqual(['Fixtures is drawn 80.00 wide, and its label is 56.00'])
  expect(tabFaults({ ...on, drawn: { ...on.drawn, label: 56 + 1 / 64 } }, PITCH)).toEqual([])
  expect(tabFaults({ ...on, drawn: { ...on.drawn, underline: 'none' } }, PITCH))
    .toEqual(['Fixtures is the current tab, and the foot of its drawn tab reads none, expected a 2px underline'])
  expect(tabFaults({ ...on, drawn: { ...on.drawn, underline: 'rgb(86, 192, 131) 0px -1px 0px 0px inset' } }, PITCH))
    .toEqual(['Fixtures is the current tab, and the foot of its drawn tab reads rgb(86, 192, 131) 0px -1px 0px 0px inset, expected a 2px underline'])
  expect(tabFaults({ ...on, drawn: { ...on.drawn, underline: 'rgb(110, 75, 0) 0px -2px 0px 0px inset' } }, PITCH))
    .toEqual(["Fixtures's underline is rgb(110, 75, 0), expected the band's pitch rgb(86, 192, 131)"])
  expect(tabFaults({ ...off, drawn: { ...off.drawn, underline: UNDERLINE } }, PITCH)).toEqual(['Table is not the current tab and is underlined'])
})

test('the gate reads every tab’s drawing, and exactly one tab is the current page', () => {
  const none = band()
  none.controls[0]!.current = false
  none.controls[0]!.drawn!.underline = 'none'
  expect(bandFaults(none)).toEqual(['0 tabs are marked as the current page'])
  const filled = band()
  Object.assign(filled.controls[1]!.drawn!, { top: 10, bottom: 54, h: 44 })
  expect(bandFaults(filled)).toEqual(['Table is drawn 44.00 tall, expected 23.60'])
  const bare = band()
  bare.controls[2]!.drawn = null
  expect(bandFaults(bare)).toEqual(['Moments has no drawn tab inside its hit area'])
})

/** Takes the current mark and the underline off one tab and puts them on another. */
function markCurrent(shown: ReturnType<typeof band>, from: number, to: number) {
  Object.assign(shown.controls[from]!, { current: false })
  shown.controls[from]!.drawn!.underline = 'none'
  Object.assign(shown.controls[to]!, { current: true })
  shown.controls[to]!.drawn!.underline = UNDERLINE
  return shown
}

test('the current tab is the tab the cell asked for: the mark and the underline on another are a fault', () => {
  // The Fixtures page with aria-current and the underline moved to Table. One tab is
  // current, it is underlined in the band's pitch, and the reviewed head found no fault.
  const onTable = markCurrent(band(), 0, 1)
  expect(bandFaults(onTable, { current: 'Fixtures' })).toEqual(['Table is marked as the current page, and the cell asked for Fixtures'])
  // That band is what a Table cell has to show, and the untouched one is not.
  expect(bandFaults(onTable, { current: 'Table' })).toEqual([])
  expect(bandFaults(band(), { current: 'Table' })).toEqual(['Fixtures is marked as the current page, and the cell asked for Table'])
  expect(bandFaults(markCurrent(band(), 0, 2), { current: 'Moments' })).toEqual([])
  expect(bandFaults(markCurrent(band(), 0, 2), { current: 'Table' })).toEqual(['Moments is marked as the current page, and the cell asked for Table'])
  // A cell that names no tab asked for the shell's first, which is what a URL without one shows.
  expect(bandFaults(onTable)).toEqual(['Table is marked as the current page, and the cell asked for Fixtures'])
  // The offline file's two tabs are held the same way.
  const two = ['Fixtures', 'Table']
  expect(bandFaults(band(two), { tabs: two, current: 'Table' })).toEqual(['Fixtures is marked as the current page, and the cell asked for Table'])
  expect(bandFaults(markCurrent(band(two), 0, 1), { tabs: two, current: 'Table' })).toEqual([])
  // A tab the shell does not hold cannot be the current one.
  expect(bandFaults(band(two), { tabs: two, current: 'Moments' })).toEqual(['Fixtures is marked as the current page, and the cell asked for Moments'])
  // The mark on the tab that was asked for and the underline on another: each tab is named.
  const split = band()
  split.controls[0]!.drawn!.underline = 'none'
  split.controls[1]!.drawn!.underline = UNDERLINE
  expect(bandFaults(split, { current: 'Fixtures' })).toEqual([
    'Fixtures is the current tab, and the foot of its drawn tab reads none, expected a 2px underline',
    'Table is not the current tab and is underlined',
  ])
  // Two marks, one of them right, is still two.
  const both = band()
  Object.assign(both.controls[1]!, { current: true })
  both.controls[1]!.drawn!.underline = UNDERLINE
  expect(bandFaults(both, { current: 'Fixtures' })).toEqual(['2 tabs are marked as the current page'])
})

test('pinned rows: flush under what pins above them, and topmost at their own centre', () => {
  const pinned = {
    band: { top: 0, bottom: 133 },
    labels: { name: 'labels', top: 133, bottom: 161, topmost: 'itself' },
    divider: { name: 'Knockout play-offs', top: 161, bottom: 188.5, topmost: 'itself' },
    focus: { text: 'GF', focusVisible: true, top: 127.4, topmost: 'itself' },
  }
  expect(pinFaults(pinned)).toEqual([])
  expect(pinFaults({ ...pinned, divider: null, focus: undefined })).toEqual([])
  // The reviewed head: both rows pinned at the top of the page, behind the band.
  expect(pinFaults({
    band: { top: 0, bottom: 133 },
    labels: { name: 'labels', top: 0, bottom: 28, topmost: 'the band' },
    divider: { name: 'Knockout play-offs', top: 28, bottom: 55.5, topmost: 'the band' },
    focus: { text: 'GF', focusVisible: true, top: 9.4, topmost: 'the band' },
  })).toEqual([
    'the labels are under the band',
    'the labels pin at 0.00, and the band ends at 133.00',
    'the Knockout play-offs divider is under the band',
    'the focused GF sort is under the band',
  ])
})

test('a control focused behind the band is brought out to the band’s foot', () => {
  expect(revealFaults({ text: '2:30 PM Bayern', before: 20, top: 118, band: 118, topmost: 'itself' })).toEqual([])
  expect(revealFaults({ text: '2:30 PM Bayern', before: 20, top: 20, band: 118, topmost: 'the band' }))
    .toEqual(['"2:30 PM Bayern" took focus at 20.00 and rests at 20.00, under the band; the band ends at 118.00'])
  // The page scrolls by whole pixels, so a control that stands at a fraction can rest under the foot by
  // less than one. A whole pixel is a fault, and so is any overlap that leaves another element on top.
  expect(revealFaults({ text: 'Previous', before: 19.73, top: 55.73, band: 56, topmost: 'itself' })).toEqual([])
  expect(revealFaults({ text: 'Previous', before: 19, top: 55, band: 56, topmost: 'itself' }))
    .toEqual(['"Previous" took focus at 19.00 and rests at 55.00, under the band; the band ends at 56.00'])
  expect(revealFaults({ text: 'Previous', before: 19.73, top: 55.73, band: 56, topmost: 'the band' }))
    .toEqual(['"Previous" took focus at 19.73 and rests at 55.73, under the band; the band ends at 56.00'])
})

test('a standings row that takes focus under the labels and a divider is a fault', () => {
  const row = {
    text: '16. LASK, 6 points from 4 played', active: '16. LASK, 6 points from 4 played', landed: true, row: true,
    focusVisible: true, before: 119.06, top: 191.56, bottom: 245.56, points: 15, under: {},
    // The row's ring is the page's 2px line, drawn inside the row.
    ring: { offset: -2, width: 2 }, ringUnder: {},
  }
  expect(focusFaults(row)).toEqual([])
  // The reviewed head at 390: the browser counts the row as in view and leaves it where it is.
  expect(focusFaults({ ...row, top: 119.06, bottom: 173.06, under: { 'the labels': 5, 'the Knockout play-offs divider': 10 }, ringUnder: { 'the labels': 5 } })).toEqual([
    '"16. LASK, 6 points from 4 played" took focus at 119.06 and rests at 119.06 to 173.06, with 15 of 15 points under the labels and the Knockout play-offs divider',
    'the focus ring of "16. LASK, 6 points from 4 played" is under the labels',
  ])
  // The ring as PR 2's cycle left it: 2px drawn 2px outside the row. The row is whole, out
  // from under the stack, and the upper edge of its ring is under the zone's header, which
  // is positioned and paints over it whether or not it has pinned yet.
  expect(focusFaults({ ...row, ring: { offset: 2, width: 2 }, ringUnder: { 'the Knockout play-offs divider': 5, 'another element': 5 } })).toEqual([
    'the focus ring of "16. LASK, 6 points from 4 played" is drawn 4.00px outside its row, where a zone header paints over it',
    'the focus ring of "16. LASK, 6 points from 4 played" is under the Knockout play-offs divider and another element',
  ])
  // Flush with the row's edge is inside it: nothing is drawn beyond the row.
  expect(focusFaults({ ...row, ring: { offset: -2, width: 2 } })).toEqual([])
  expect(focusFaults({ ...row, ring: { offset: -1, width: 2 } }))
    .toEqual(['the focus ring of "16. LASK, 6 points from 4 played" is drawn 1.00px outside its row, where a zone header paints over it'])
  // A control that is not a row carries no ring reading and is not held to one.
  expect(focusFaults({ ...row, row: false, ring: undefined, ringUnder: undefined })).toEqual([])
  // One point is enough: 2.4.11 asks for not entirely hidden, and this asks for whole.
  expect(focusFaults({ ...row, top: 160, bottom: 214, under: { 'the Knockout play-offs divider': 1 } }))
    .toEqual(['"16. LASK, 6 points from 4 played" took focus at 119.06 and rests at 160.00 to 214.00, with 1 of 15 points under the Knockout play-offs divider'])
})

test('a sweep that lands on another control, or a control with no ring, is a fault and not a pass', () => {
  const chip = { text: 'La Liga', active: 'La Liga', landed: true, row: false, focusVisible: true, before: 20, top: 421, bottom: 451, points: 15, under: {} }
  expect(focusFaults(chip)).toEqual([])
  expect(focusFaults({ ...chip, landed: false, active: 'Premier League' })).toEqual(['Tab before "La Liga" went to "Premier League"'])
  expect(focusFaults({ ...chip, focusVisible: false })).toEqual(['"La Liga" took focus and shows no focus ring'])
  expect(focusFaults({ ...chip, top: 20, bottom: 50, under: { 'the band': 15 } }))
    .toEqual(['"La Liga" took focus at 20.00 and rests at 20.00 to 50.00, with 15 of 15 points under the band'])
})

// One press as the sweep records it: `owed` is its target's place among the table's controls, or -1.
const press = (owed: number, text = owed < 0 ? 'La Liga' : `${owed + 1}. Club`) => ({ text, row: owed >= 0, owed })
// The phone Table as the sweep reads it off the page: a row for each club in the standings,
// carrying that club's id, and one control in each row.
const clubs = [1, 2, 3, 4, 5].map((n) => ({ id: `${n}0`, name: `Club ${n}` }))
const rowControl = (place: number) => ({ name: `${place + 1}. Club`, row: place, reachable: true })
const phone = { within: '.page-measure', clubs, rows: clubs.map((club) => club.id), controls: clubs.map((_, place) => rowControl(place)) }
const whole = [press(-1), press(0), press(1), press(2), press(3), press(4)]

test('a sweep that pressed nothing is a fault, and so is a table control no press was aimed at', () => {
  expect(sweepFaults(whole, phone)).toEqual([])
  // The reviewed head on a page with no .page-measure: the rows were counted, nothing was pressed, and it passed.
  expect(sweepFaults([], phone)).toEqual([
    'no Tab was pressed: nothing a keyboard can reach is inside .page-measure',
    '5 of the table’s 5 controls were never the target of a press: "1. Club", "2. Club", "3. Club", …',
  ])
  // Not empty is not enough. The picker was reached and the table was not.
  expect(sweepFaults([press(-1)], phone)).toEqual(['5 of the table’s 5 controls were never the target of a press: "1. Club", "2. Club", "3. Club", …'])
  expect(sweepFaults(whole.filter((seen) => seen.owed !== 3), phone)).toEqual(['1 of the table’s 5 controls was never the target of a press: "4. Club"'])
  // A press is counted by the control it was aimed at, not by how many there were.
  expect(sweepFaults([press(-1), press(0), press(0), press(1), press(2), press(3)], phone)).toEqual(['1 of the table’s 5 controls was never the target of a press: "5. Club"'])
  // A judge told of no club and no named control would hold the table to nothing, so that is a fault.
  expect(sweepFaults(whole, { ...phone, clubs: null })).toEqual(['the sweep was not told what the table is owed: no club and no named control'])
  expect(sweepFaults(whole, { ...phone, clubs: [], named: [] })).toEqual(['the sweep was not told what the table is owed: no club and no named control'])
})

test('on the phone, each club in the standings has a row of its own that holds one control', () => {
  // The reviewed head: the second row's control sits in the first row. The rows held five
  // controls for five clubs, every one of them was pressed, and it passed.
  const moved = { ...phone, controls: phone.controls.map((control, place) => (place === 1 ? { ...control, row: 0 } : control)) }
  expect(sweepFaults(whole, moved)).toEqual([
    '1 of the standings’ 5 clubs has a row that holds no control a keyboard can reach: Club 2',
    '1 of the standings’ 5 clubs has a row that holds more than one control a keyboard can reach: Club 1 (2)',
  ])
  // So did two rows that carry one club's id, with a control in each.
  expect(sweepFaults(whole, { ...phone, rows: ['10', '10', '30', '40', '50'] })).toEqual([
    '1 of the standings’ 5 clubs has no row in the table: Club 2',
    '1 of the standings’ 5 clubs has more than one row in the table: Club 1 (2)',
  ])
  // A club is matched by its id, in the committed standings and on the page's row. The
  // standings hold a club the page has no row for:
  expect(sweepFaults(whole, { ...phone, clubs: [...clubs, { id: '60', name: 'Club 6' }] })).toEqual(['1 of the standings’ 6 clubs has no row in the table: Club 6'])
  // the fifth row is gone, and its control with it:
  expect(sweepFaults(whole.slice(0, 5), { ...phone, rows: phone.rows.slice(0, 4), controls: phone.controls.slice(0, 4) })).toEqual(['1 of the standings’ 5 clubs has no row in the table: Club 5'])
  // and the rows have lost their marker, so none is read as a row and no control sits in one.
  expect(sweepFaults(whole, { ...phone, rows: [], controls: phone.controls.map((control) => ({ ...control, row: -1 })) })).toEqual(['5 of the standings’ 5 clubs have no row in the table: Club 1, Club 2, Club 3, …'])
  // A row with no control of its own: gone from the page, or there and out of a keyboard's reach.
  expect(sweepFaults([press(-1), press(0), press(1), press(2), press(3, '5. Club')], { ...phone, controls: phone.controls.filter((_, place) => place !== 3) }))
    .toEqual(['1 of the standings’ 5 clubs has a row that holds no control a keyboard can reach: Club 4'])
  expect(sweepFaults(whole.filter((seen) => seen.owed !== 3), { ...phone, controls: phone.controls.map((control, place) => (place === 3 ? { ...control, reachable: false } : control)) }))
    .toEqual(['1 of the standings’ 5 clubs has a row that holds no control a keyboard can reach: Club 4'])
  // A row for a club the standings do not hold.
  expect(sweepFaults([...whole, press(5)], { ...phone, rows: [...phone.rows, '99'], controls: [...phone.controls, rowControl(5)] }))
    .toEqual(['1 of the table’s 6 rows is for a club the standings do not hold: "99"'])
})

test('on the desktop, the table is owed its six sort controls by name, each within reach and pressed', () => {
  // The names are the browser's: it folds the stylesheet's capitals into a name taken from
  // text, so the labels written Pl and Pts are the controls named PL and PTS. W, D and L
  // sort nothing, so they are text and no control carries their name.
  expect(DESKTOP_TABLE_CONTROLS).toEqual(['PL', 'GF', 'GA', 'GD', 'PTS', 'PPG'])
  // The desktop rows hold no control: the six are in the pinned row above them.
  const desk = {
    within: '.page-measure', named: DESKTOP_TABLE_CONTROLS, rows: clubs.map((club) => club.id),
    controls: DESKTOP_TABLE_CONTROLS.map((name) => ({ name, row: -1, reachable: true })),
  }
  const all = [press(-1), ...DESKTOP_TABLE_CONTROLS.map((name, place) => press(place, name))]
  expect(sweepFaults(all, desk)).toEqual([])
  // The reviewed head: the table held no control, the league picker was pressed, and it passed.
  expect(sweepFaults([press(-1)], { ...desk, controls: [] })).toEqual(['6 of the 6 controls owed by name are not in the table: "PL", "GF", "GA", …'])
  // In the table and out of a keyboard's reach is not held either.
  expect(sweepFaults([press(-1)], { ...desk, controls: desk.controls.map((control) => ({ ...control, reachable: false })) }))
    .toEqual(['6 of the 6 controls owed by name cannot be reached by a keyboard: "PL", "GF", "GA", …'])
  // Six controls are not the six: PTS reads PL, and every one of them was pressed.
  expect(sweepFaults(all, { ...desk, controls: desk.controls.map((control) => (control.name === 'PTS' ? { ...control, name: 'PL' } : control)) })).toEqual([
    '1 of the 6 controls owed by name is not in the table: "PTS"',
    '1 of the 6 controls owed by name is in the table more than once: "PL" (2)',
  ])
  // The label as it is written is not the name: a runner that read the text would have
  // passed "Pl" and "Pts", which no screen reader is handed.
  expect(sweepFaults(all, { ...desk, controls: desk.controls.map((control) => ({ ...control, name: { PL: 'Pl', PTS: 'Pts' }[control.name] ?? control.name })) })).toEqual([
    '2 of the 6 controls owed by name are not in the table: "PL", "PTS"',
  ])
  // W, D and L as the do-nothing buttons they were: three controls nothing owes, each a
  // stop for a keyboard, so each is owed a press the sweep never aimed.
  expect(sweepFaults(all, { ...desk, controls: [...desk.controls, ...['W', 'D', 'L'].map((name) => ({ name, row: -1, reachable: true }))] }))
    .toEqual(['3 of the table’s 9 controls were never the target of a press: "W", "D", "L"'])
  // Each is owed a press, and so is a control the list does not name: a row's, if one arrives.
  expect(sweepFaults(all.filter((seen) => seen.text !== 'PTS'), desk)).toEqual(['1 of the table’s 6 controls was never the target of a press: "PTS"'])
  expect(sweepFaults(all, { ...desk, controls: [...desk.controls, { name: '3. Club', row: 2, reachable: true }] }))
    .toEqual(['1 of the table’s 7 controls was never the target of a press: "3. Club"'])
  expect(sweepFaults([], desk)).toEqual([
    'no Tab was pressed: nothing a keyboard can reach is inside .page-measure',
    '6 of the table’s 6 controls were never the target of a press: "PL", "GF", "GA", …',
  ])
})

test('a control a keyboard reaches and the browser cannot name is a fault', () => {
  // A row that has lost its label and its text: it is in its row, within reach and pressed.
  const unnamed = { ...phone, controls: phone.controls.map((control, place) => (place === 2 ? { ...control, name: '' } : control)) }
  expect(sweepFaults(whole, unnamed)).toEqual(['1 of the table’s 5 controls has no name the browser computes'])
  expect(sweepFaults(whole, { ...phone, controls: phone.controls.map((control) => ({ ...control, name: '' })) }))
    .toEqual(['5 of the table’s 5 controls have no name the browser computes'])
  // Out of a keyboard's reach it is not a stop, so it is not held to a name here.
  expect(sweepFaults(whole.filter((seen) => seen.owed !== 2), { ...phone, clubs: null, named: ['1. Club'], controls: unnamed.controls.map((control, place) => (place === 2 ? { ...control, reachable: false } : control)) }))
    .toEqual([])
})

test('the Table’s own hit areas: six tabs, the key, and a row for each club or six sorts', () => {
  const at = (kind: string, name: string, left: number, top: number, w = 44, h = 44) => ({ kind, name: `${kind} ${name}`, left, right: left + w, top, bottom: top + h, w, h })
  const tabs = ['La Liga', 'Premier League', 'Serie A', 'Ligue 1', 'Bundesliga', 'Champions League'].map((name, i) => at('tab', name, 20 + (i % 3) * 106, 300 + Math.floor(i / 3) * 44, 106))
  const key = at('key', 'Zones & key', 20, 388, 320)
  const rows = [0, 1, 2].map((n) => at('row', `${n + 1}0`, 0, 520 + n * 91, 360, 91))
  const sorts = DESKTOP_TABLE_CONTROLS.map((name, i) => at('sort', name, 400 + i * 44, 432))
  expect(tableHitFaults([...tabs, key, ...rows], { layout: 'mobile', clubs: 3 })).toEqual([])
  expect(tableHitFaults([...tabs, key, ...sorts], { layout: 'desktop', clubs: 3 })).toEqual([])
  // A control that is not there has no hit area to fail, so the count is held first.
  expect(tableHitFaults([...tabs.slice(0, 5), key, ...rows.slice(0, 2)], { layout: 'mobile', clubs: 3 }))
    .toEqual(['5 tab hit areas, expected 6', '2 row hit areas, expected 3'])
  expect(tableHitFaults([...tabs, ...rows], { layout: 'mobile', clubs: 3 })).toEqual(['0 key hit areas, expected 1'])
  // A row control on the desktop, or a seventh sort, is a control nothing owes.
  expect(tableHitFaults([...tabs, key, ...sorts, rows[0]!], { layout: 'desktop', clubs: 3 })).toEqual(['1 row hit area, expected 0'])
  expect(tableHitFaults([...tabs, key, ...sorts, at('sort', 'W', 444, 500)], { layout: 'desktop', clubs: 3 })).toEqual(['7 sort hit areas, expected 6'])
  // The sort controls as the first edition drew them: a 15px line of text in a 34px row.
  expect(tableHitFaults([...tabs, key, ...sorts.map((box) => ({ ...box, h: 15, bottom: box.top + 15 }))], { layout: 'desktop', clubs: 3 }))
    .toEqual(DESKTOP_TABLE_CONTROLS.map((name) => `sort ${name} 44.00×15.00`))
  // Two tabs that overlap, and a tab drawn 30 tall with no padding to make its 44.
  expect(tableHitFaults([...tabs.slice(0, 5), { ...tabs[5]!, top: 330, bottom: 374 }, key, ...rows], { layout: 'mobile', clubs: 3 }))
    .toEqual(['tab Serie A overlaps tab Champions League'])
  expect(tableHitFaults([{ ...tabs[0]!, h: 30, bottom: 330 }, ...tabs.slice(1), key, ...rows], { layout: 'mobile', clubs: 3 }))
    .toEqual(['tab La Liga 106.00×30.00'])
})

test('before the app runs, the pinned rows and the scroll padding already start at the band’s foot', () => {
  const held = {
    hydrated: false, padding: 133, band: { top: 0, bottom: 133 },
    labels: { name: 'labels', top: 133, bottom: 161, topmost: 'itself' },
    divider: { name: 'Knockout play-offs', top: 161, bottom: 188.5, topmost: 'itself' },
  }
  expect(firstFrameFaults(held)).toEqual([])
  // The reviewed head at 360: the sheet's 118 stood in for a band that had wrapped to 133.
  expect(firstFrameFaults({
    ...held, padding: 118,
    labels: { name: 'labels', top: 118, bottom: 146, topmost: 'the band' },
    divider: { name: 'Knockout play-offs', top: 146, bottom: 173.5, topmost: 'itself' },
  })).toEqual([
    'the scroll padding is 118.00, and the band ends at 133.00',
    'the labels are under the band',
    'the labels pin at 118.00, and the band ends at 133.00',
  ])
  // A figure that is too tall hides nothing and is still wrong: the rows hang 15px under the band.
  expect(firstFrameFaults({
    ...held, band: { top: 0, bottom: 118 },
  })).toEqual([
    'the scroll padding is 133.00, and the band ends at 118.00',
    'the labels pin at 133.00, and the band ends at 118.00',
  ])
  // Held means held: a reading taken after the app ran proves nothing about the first frame.
  expect(firstFrameFaults({ ...held, hydrated: true })).toEqual(['the app ran while its scripts were held'])
})

test('one observer has the band: the server’s script until the app arrives, and the app’s alone after', () => {
  const script = { by: 'script', live: true }
  const app = { by: 'app', live: true }
  const stopped = { by: 'script', live: false }
  // `owned` is whether the app's observer was watching when the height was written.
  const write = (by: string, owned: boolean, value = '133px') => ({ value, by, owned })
  expect(handoffFaults('held', { watchers: [script], writes: [write('script', false), write('script', false, '118px')] })).toEqual([])
  expect(handoffFaults('hydrated', { watchers: [stopped, app], writes: [] })).toEqual([])
  expect(handoffFaults('wrapped', { watchers: [stopped, app], writes: [write('app', true, '118px')] })).toEqual([])
  // The reviewed head: the script never stops, and it is the one that publishes each wrap.
  expect(handoffFaults('hydrated', { watchers: [script, app], writes: [] })).toEqual(['the server’s script and the app watch the band, expected the app alone'])
  expect(handoffFaults('wrapped', { watchers: [script, app], writes: [write('script', true)] })).toEqual([
    'the server’s script and the app watch the band, expected the app alone',
    'the server’s script wrote the band’s height after the app had it',
    'the band changed height and the app published nothing',
  ])
  // What the script wrote before the app had the band is its own to write, whenever it is read.
  expect(handoffFaults('hydrated', { watchers: [stopped, app], writes: [write('script', false)] })).toEqual([])
  // One watcher is not enough: it has to be the right one. An app that never took the band
  // leaves the script on it, and a held page has no app to watch.
  expect(handoffFaults('hydrated', { watchers: [script], writes: [] })).toEqual(['the server’s script watches the band, expected the app alone'])
  expect(handoffFaults('held', { watchers: [app], writes: [write('script', false)] })).toEqual(['the app watches the band, expected the server’s script alone'])
  // A handoff made before the app's observer is watching leaves nothing watching.
  expect(handoffFaults('hydrated', { watchers: [stopped], writes: [] })).toEqual(['nothing watches the band, expected the app alone'])
  // The script told to stop while the app is still held.
  expect(handoffFaults('held', { watchers: [stopped], writes: [write('script', false)] })).toEqual(['nothing watches the band, expected the server’s script alone'])
  expect(handoffFaults('held', { watchers: [], writes: [] })).toEqual([
    'nothing watches the band, expected the server’s script alone',
    'the server’s script published no height before the app ran',
  ])
  // The app alone watches, and the wrap is not published: the figure is stale.
  expect(handoffFaults('wrapped', { watchers: [stopped, app], writes: [] })).toEqual(['the band changed height and the app published nothing'])
  // StrictMode mounts the effect twice. The observer it dropped is not a second watcher.
  expect(handoffFaults('hydrated', { watchers: [stopped, { by: 'app', live: false }, app], writes: [] })).toEqual([])
  expect(handoffFaults('hydrated', { watchers: [stopped, app, app], writes: [] })).toEqual(['the app and the app watch the band, expected the app alone'])
})

test('Moments paint: pulp ground and pulp-ink pass; the first edition’s ground or ink is a fault', () => {
  const pulp = 'rgb(235, 221, 190)'
  const pulpInk = 'rgb(28, 22, 17)'
  expect(momentsPaintFaults({ ground: pulp, ink: pulpInk, heading: pulpInk, pulp, pulpInk })).toEqual([])
  expect(momentsPaintFaults({ ground: pulp, ink: pulpInk, heading: null, pulp, pulpInk })).toEqual([])
  expect(momentsPaintFaults({ ground: 'rgb(247, 245, 238)', ink: pulpInk, heading: pulpInk, pulp, pulpInk }))
    .toEqual(['ground rgb(247, 245, 238), expected pulp rgb(235, 221, 190)'])
  expect(momentsPaintFaults({ ground: pulp, ink: 'rgb(22, 33, 27)', heading: 'rgb(22, 33, 27)', pulp, pulpInk })).toEqual([
    'inherited ink rgb(22, 33, 27), expected pulp-ink rgb(28, 22, 17)',
    'heading ink rgb(22, 33, 27), expected pulp-ink rgb(28, 22, 17)',
  ])
  expect(momentsPaintFaults(null)).toEqual(['the Moments route is missing'])
})

test('the desktop table has fifteen columns, in order, inside the 780px measure', () => {
  // The head as it is drawn at 1000: the table from 110 to 890, the club's column taking what is left.
  const widths = [3, 34, 36, 131, 44, 26, 26, 26, 44, 44, 44, 44, 44, 88, 146]
  const names = ['', 'Pos', '', 'Club', 'Pl', 'W', 'D', 'L', 'GF', 'GA', 'GD', 'Pts', 'PPG', 'Form →', 'Next']
  let left = 110
  const cells = widths.map((width, i) => { const cell = { name: names[i]!, left, right: left + width }; left += width; return cell })
  const drawn = { cells, table: { right: 890, width: 780 }, overflow: [] as string[] }
  expect(columnFaults(drawn)).toEqual([])
  // A column gone, as a head that dropped W, D and L would be.
  expect(columnFaults({ ...drawn, cells: cells.filter((cell) => !['W', 'D', 'L'].includes(cell.name)) })).toEqual(['12 columns in the head, expected 15'])
  // The last column pushed past the table, and a column drawn over the one before it.
  expect(columnFaults({ ...drawn, cells: cells.map((cell, i) => (i === 14 ? { ...cell, right: 902 } : cell)) }))
    .toEqual(['the last column ends at 902.00, past the table’s edge at 890.00'])
  expect(columnFaults({ ...drawn, cells: cells.map((cell, i) => (i === 8 ? { ...cell, left: cell.left - 6 } : cell)) }))
    .toEqual(['column 9 (GF) starts at 430.00, inside column 8'])
  // A table that has left the measure, and a row whose cell is wider than its column.
  expect(columnFaults({ ...drawn, table: { right: 950, width: 900 } })).toEqual(['the table is 900.00 wide, past the 780px measure'])
  expect(columnFaults({ ...drawn, overflow: ['359', '382', '360', '367'] })).toEqual(['4 rows have a cell wider than its column: 359, 382, 360, …'])
  expect(columnFaults({ ...drawn, overflow: ['359'] })).toEqual(['1 row has a cell wider than its column: 359'])
})

// The next-fixture cells of the harness's cells state, as the runner reads them off the page.
const lead = 'Sat · S03 (H)'
const cell = (club: string, state: string, ...rest: string[]) => ({ club, state, units: [lead, ...rest], text: [lead, ...rest].join(' ') })
const phoneCells = [
  cell('Specimen Unset', 'unset', 'Sat 2026-11-21 — kickoff time not yet set by the league'),
  cell('Specimen Kicked', 'kicked-off', 'KICKED OFF'),
  cell('Specimen Nozone', 'set', '2:30 PM', 'local time not known'),
  cell('Specimen 04', 'set', '3:00 PM', '21:00 local'),
]
const deskCells = phoneCells.map((each) => (each.state === 'unset' ? cell(each.club, 'unset', 'time TBC') : each))

test('a Table state on the harness shows what it is there to show, in the layout the width draws', () => {
  const words = 'GAMES IN HAND\n2 clubs have a game in hand\nSpecimen Unset +1\nSat 2026-11-21 — kickoff time not yet set by the league\nSat · S03 (H) KICKED OFF\nlocal time not known'
  const drawn = { marks: 30, tables: 2, cells: phoneCells }
  expect(tableStateFaults('cells', 'mobile', { text: words, ...drawn })).toEqual([])
  // The desktop cell keeps its short words, so the phone's sentence does not answer for it.
  expect(tableStateFaults('cells', 'desktop', { text: words, ...drawn, cells: deskCells })).toEqual(['cells does not show /time TBC/i'])
  expect(tableStateFaults('cells', 'mobile', { text: words.replace('KICKED OFF', '3:00 PM'), ...drawn })).toEqual(['cells does not show /kicked off/i'])
  // The first edition's phone line, without the weekday and without "by the league", is not string 24.
  expect(tableStateFaults('cells', 'mobile', { text: words.replace('Sat 2026-11-21 — kickoff time not yet set by the league', '2026-11-21 — kickoff time not yet set'), ...drawn }))
    .toEqual(['cells does not show /kickoff time not yet set by the league/i'])
  // The sort is the desktop's: a phone is owed nothing by that state, and a desktop its note.
  expect(tableStateFaults('ppg', 'mobile', { text: '', ...drawn })).toEqual([])
  expect(tableStateFaults('ppg', 'desktop', { text: '', ...drawn, cells: deskCells })).toEqual(['ppg does not show /sorted by points per game\\./i'])
  // A season the zone data does not describe: the note in the app's words, and no band anywhere.
  const note = 'Zone bands are hidden: the snapshot is the 2025-26 season but the zone metadata describes 2026-27.'
  expect(tableStateFaults('season', 'mobile', { text: note, ...drawn, marks: 0 })).toEqual([])
  expect(tableStateFaults('season', 'mobile', { text: note, ...drawn, marks: 6 })).toEqual(['season draws 6 zone marks, and its bands are hidden'])
  expect(tableStateFaults('season', 'desktop', { text: `${note} Update LEAGUE_TABLES.`.replace('2026-27.', '2026-27'), ...drawn, marks: 0, cells: deskCells }))
    .toEqual(['season does not show /zone bands are hidden: the snapshot is the 2025-26 season but the zone metadata describes 2026-27\\./i'])
  // Every other state draws its bands, and an empty snapshot draws no table at all.
  expect(tableStateFaults('key', 'mobile', { text: 'Qualification zones Columns How ties are broken', ...drawn, marks: 0 })).toEqual(['key draws no zone mark'])
  expect(tableStateFaults('empty', 'mobile', { text: 'No table in the snapshot for Ligue 1 — run npm run sync.', marks: 0, tables: 0 })).toEqual([])
  expect(tableStateFaults('empty', 'mobile', { text: 'No table in the snapshot for Ligue 1 — run npm run sync.', marks: 0, tables: 2 })).toEqual(['empty draws 2 tables, and the snapshot holds none'])
  const open = [{ club: 'Specimen Kicked', more: 'W-D-L 1-1-2 PPG 1.00', expanded: 'true', owed: { wdl: '1-1-2', ppg: '1.00' } }]
  expect(tableStateFaults('opened', 'mobile', { text: 'W-D-L 1-1-2 PPG 1.00', ...drawn, tables: 1, opened: open })).toEqual(['opened draws 1 tables, expected the phone’s and the desktop’s'])
  expect(tableStateFaults('nope', 'mobile', { text: '', marks: 0, tables: 0 })).toEqual(['nope is not a Table state the runner knows'])
  // A state that draws a table and was handed no cells was not read, and that is not a pass.
  expect(tableStateFaults('key', 'mobile', { text: 'Qualification zones Columns How ties are broken', marks: 30, tables: 2 })).toEqual(['key: the next-fixture cells were not read'])
})

// The review of PR #352, finding 6. The state passed with "3:00 PM · 2–1" added to the
// KICKED OFF cell: every word it was owed was still somewhere on the page.
test('a next-fixture cell is held whole: its units and nothing more, and no clock or score its state forbids', () => {
  expect(nextCellFaults(phoneCells, 'mobile')).toEqual([])
  expect(nextCellFaults(deskCells, 'desktop')).toEqual([])
  const kicked = phoneCells[1]!
  // Text added to the cell beside its units, as the review added it.
  expect(nextCellFaults([{ ...kicked, text: `${kicked.text} 3:00 PM · 2–1` }], 'mobile')).toEqual([
    'Specimen Kicked’s cell shows "Sat · S03 (H) KICKED OFF 3:00 PM · 2–1", and its units read "Sat · S03 (H) KICKED OFF"',
    'Specimen Kicked’s cell prints a score: "Sat · S03 (H) KICKED OFF 3:00 PM · 2–1"',
    'Specimen Kicked has kicked off and the cell prints a clock: "Sat · S03 (H) KICKED OFF 3:00 PM · 2–1"',
  ])
  // The same clock as a unit of its own, and a kicked-off cell that kept its stadium clock.
  expect(nextCellFaults([cell('Specimen Kicked', 'kicked-off', 'KICKED OFF', '3:00 PM')], 'mobile')).toEqual([
    'Specimen Kicked has kicked off and the cell reads "KICKED OFF 3:00 PM", expected KICKED OFF alone',
    'Specimen Kicked has kicked off and the cell prints a clock: "Sat · S03 (H) KICKED OFF 3:00 PM"',
  ])
  expect(nextCellFaults([cell('Specimen Kicked', 'kicked-off', 'KICKED OFF', 'local time not known')], 'desktop')).toEqual([
    'Specimen Kicked has kicked off and the cell reads "KICKED OFF local time not known", expected KICKED OFF alone',
    'Specimen Kicked has kicked off and the cell prints a clock: "Sat · S03 (H) KICKED OFF local time not known"',
  ])
  // A kickoff the league has not set: the date in its line is not a clock, and a clock is.
  expect(nextCellFaults([cell('Specimen Unset', 'unset', 'Sat 2026-11-21 — kickoff time not yet set by the league', '8:00 PM')], 'mobile')).toEqual([
    'Specimen Unset’s kickoff is not set and the cell reads "Sat 2026-11-21 — kickoff time not yet set by the league 8:00 PM", expected the weekday, the date and “kickoff time not yet set by the league”',
    'Specimen Unset’s kickoff is not set and the cell prints a clock: "Sat · S03 (H) Sat 2026-11-21 — kickoff time not yet set by the league 8:00 PM"',
  ])
  // Each layout has its own words for it: the phone's are string 24 and the desktop's "time TBC".
  expect(nextCellFaults([cell('Specimen Unset', 'unset', '2026-11-21 — kickoff time not yet set')], 'mobile'))
    .toEqual(['Specimen Unset’s kickoff is not set and the cell reads "2026-11-21 — kickoff time not yet set", expected the weekday, the date and “kickoff time not yet set by the league”'])
  expect(nextCellFaults([cell('Specimen Unset', 'unset', 'time TBC')], 'mobile')).toHaveLength(1)
  expect(nextCellFaults([cell('Specimen Unset', 'unset', 'Sat 2026-11-21 — kickoff time not yet set by the league')], 'desktop'))
    .toEqual(['Specimen Unset’s kickoff is not set and the cell reads "Sat 2026-11-21 — kickoff time not yet set by the league", expected “time TBC”'])
  // A set cell is two clocks, or one and the words that stand for the other; never a score.
  expect(nextCellFaults([cell('Specimen 04', 'set', '3:00 PM')], 'mobile')).toEqual(['Specimen 04’s cell reads "3:00 PM", expected the Brooklyn clock and the stadium’s'])
  expect(nextCellFaults([cell('Specimen 04', 'set', '3:00 PM', '21:00 local', '2–1')], 'mobile')).toEqual([
    'Specimen 04’s cell prints a score: "Sat · S03 (H) 3:00 PM 21:00 local 2–1"',
    'Specimen 04’s cell reads "3:00 PM 21:00 local 2–1", expected the Brooklyn clock and the stadium’s',
  ])
  expect(nextCellFaults([{ club: 'Specimen 05', state: 'live', units: [lead], text: lead }], 'mobile')).toEqual(['Specimen 05’s cell is in the state "live", which is none of set, unset and kicked-off'])
  expect(nextCellFaults([{ club: 'Specimen 05', state: 'set', units: ['3:00 PM', '21:00 local'], text: '3:00 PM 21:00 local' }], 'mobile')).toEqual([
    'Specimen 05’s cell begins "3:00 PM", expected a day, an opponent and (H) or (A)',
    'Specimen 05’s cell reads "21:00 local", expected the Brooklyn clock and the stadium’s',
  ])
})

test('the cells state names three clubs, each in its own state, and the opened state one row with its own figures', () => {
  const words = 'Games in hand +1 Sat 2026-11-21 — kickoff time not yet set by the league KICKED OFF local time not known'
  const drawn = { text: words, marks: 30, tables: 2 }
  expect(tableStateFaults('cells', 'mobile', { ...drawn, cells: phoneCells })).toEqual([])
  // The review's case, through the state: the page still held every word it was owed.
  const tampered = phoneCells.map((each) => (each.club === 'Specimen Kicked' ? { ...each, text: `${each.text} 3:00 PM · 2–1` } : each))
  expect(tableStateFaults('cells', 'mobile', { ...drawn, cells: tampered })).toEqual([
    'cells: Specimen Kicked’s cell shows "Sat · S03 (H) KICKED OFF 3:00 PM · 2–1", and its units read "Sat · S03 (H) KICKED OFF"',
    'cells: Specimen Kicked’s cell prints a score: "Sat · S03 (H) KICKED OFF 3:00 PM · 2–1"',
    'cells: Specimen Kicked has kicked off and the cell prints a clock: "Sat · S03 (H) KICKED OFF 3:00 PM · 2–1"',
  ])
  // The words are on the page and the named club's cell is another club's state.
  expect(tableStateFaults('cells', 'mobile', { ...drawn, cells: phoneCells.map((each) => (each.club === 'Specimen Kicked' ? cell('Specimen Kicked', 'set', '3:00 PM', '21:00 local') : each)) }))
    .toEqual(['cells: Specimen Kicked’s cell is "set", expected "kicked-off"'])
  expect(tableStateFaults('cells', 'mobile', { ...drawn, cells: phoneCells.filter((each) => each.club !== 'Specimen Unset') })).toEqual(['cells: Specimen Unset has no next-fixture cell'])
  expect(tableStateFaults('cells', 'mobile', { ...drawn, cells: phoneCells.map((each) => (each.club === 'Specimen Nozone' ? cell('Specimen Nozone', 'set', '2:30 PM', '20:30 local') : each)) }))
    .toEqual(['cells: Specimen Nozone’s cell ends "20:30 local", expected “local time not known”'])

  const open = { club: 'Specimen Kicked', more: 'W-D-L 1-1-2 PPG 1.00', expanded: 'true', owed: { wdl: '1-1-2', ppg: '1.00' } }
  const opened = { text: 'W-D-L 1-1-2 PPG 1.00', marks: 30, tables: 2, cells: phoneCells }
  expect(tableStateFaults('opened', 'mobile', { ...opened, opened: [open] })).toEqual([])
  expect(tableStateFaults('opened', 'mobile', opened)).toEqual(['opened: the opened rows were not read'])
  // The count, the club, the figures and the state a screen reader is told.
  expect(tableStateFaults('opened', 'mobile', { ...opened, opened: [] })).toEqual(['opened draws 0 opened rows, expected one'])
  expect(tableStateFaults('opened', 'mobile', { ...opened, opened: [open, { ...open, club: 'Specimen 04' }] })).toEqual(['opened draws 2 opened rows, expected one', 'opened opens Specimen 04, expected Specimen Kicked'])
  expect(tableStateFaults('opened', 'mobile', { ...opened, opened: [{ ...open, more: 'W-D-L 2-1-1 PPG 1.75' }] })).toEqual(['opened: Specimen Kicked reads "W-D-L 2-1-1 PPG 1.75", and its row holds W-D-L 1-1-2 and PPG 1.00'])
  expect(tableStateFaults('opened', 'mobile', { ...opened, opened: [{ ...open, expanded: 'false' }] })).toEqual(['opened: Specimen Kicked’s row is drawn open and says aria-expanded="false"'])
  expect(tableStateFaults('opened', 'mobile', { ...opened, opened: [{ ...open, owed: null }] })).toEqual(['opened: Specimen Kicked is not a club of the specimen'])
  // The desktop's rows hold no control, so none of them is open there.
  expect(tableStateFaults('opened', 'desktop', { ...opened, cells: deskCells, opened: [] })).toEqual([])
  expect(tableStateFaults('opened', 'desktop', { ...opened, cells: deskCells, opened: [open] })).toEqual(['opened draws 1 opened row on the desktop, whose rows hold no control'])
})

// The review of PR #352, finding 3: Played and Points exchanged names, and the six names were still there once each.
test('a sort control’s name is bound to its column and to what a press on it does', () => {
  expect(DESKTOP_TABLE_SORTS.map((sort) => [sort.name, sort.column])).toEqual([['PL', 5], ['GF', 9], ['GA', 10], ['GD', 11], ['PTS', 12], ['PPG', 13]])
  const desk = {
    within: '.page-measure', named: DESKTOP_TABLE_CONTROLS, placed: DESKTOP_TABLE_SORTS, rows: clubs.map((club) => club.id),
    controls: DESKTOP_TABLE_SORTS.map((sort) => ({ name: sort.name, row: -1, column: sort.column, reachable: true })),
  }
  const all = [press(-1), ...DESKTOP_TABLE_CONTROLS.map((name, place) => press(place, name))]
  expect(sweepFaults(all, desk)).toEqual([])
  // The two-way swap: each name is in the table once, within reach and pressed, in the other's column.
  const swapped = desk.controls.map((control) => ({ ...control, name: ({ PL: 'PTS', PTS: 'PL' } as Record<string, string>)[control.name] ?? control.name }))
  expect(sweepFaults(all, { ...desk, controls: swapped })).toEqual(['2 of the 6 controls owed by name are not in the column of that name: "PL" (in column 12, and its column is 5), "PTS" (in column 5, and its column is 12)'])
  // Without the binding it passed, which is the review's finding.
  expect(sweepFaults(all, { ...desk, placed: null, controls: swapped })).toEqual([])
  // A named control outside the head stands in no column.
  expect(sweepFaults(all, { ...desk, controls: desk.controls.map((control) => (control.name === 'GD' ? { ...control, column: 0 } : control)) }))
    .toEqual(['1 of the 6 controls owed by name is not in the column of that name: "GD" (in column none, and its column is 11)'])

  // Four clubs whose figures all order them differently, so every press is its own order.
  const table = [
    { teamId: 'a', rank: 1, played: 10, gf: 20, ga: 12, pts: 24 },
    { teamId: 'b', rank: 2, played: 11, gf: 14, ga: 6, pts: 23 },
    { teamId: 'c', rank: 3, played: 9, gf: 25, ga: 20, pts: 20 },
    { teamId: 'd', rank: 4, played: 10, gf: 9, ga: 9, pts: 12 },
  ]
  const order = (name: string) => sortOrder(table, DESKTOP_TABLE_SORTS.find((sort) => sort.name === name)!)
  expect([order('PL'), order('GF'), order('GA'), order('GD'), order('PTS'), order('PPG')]).toEqual([
    ['b', 'a', 'd', 'c'], ['c', 'a', 'b', 'd'], ['b', 'd', 'a', 'c'], ['a', 'b', 'c', 'd'], ['a', 'b', 'c', 'd'], ['a', 'c', 'b', 'd'],
  ])
  // Equal figures fall back to league position: three clubs level on goal difference.
  expect(sortOrder([{ teamId: 'x', rank: 2, gf: 5, ga: 3 }, { teamId: 'y', rank: 1, gf: 4, ga: 2 }, { teamId: 'z', rank: 3, gf: 9, ga: 1 }], DESKTOP_TABLE_SORTS[3]!)).toEqual(['z', 'y', 'x'])
  const clean = DESKTOP_TABLE_SORTS.map((sort) => ({ name: sort.name, found: true, column: sort.column, marked: [sort.column], order: sortOrder(table, sort) }))
  expect(sortFaults(clean, table)).toEqual([])
  // The swap as a press sees it: the control named PL is the Points control, and the other way about.
  const crossed = clean.map((each) => (each.name === 'PL' ? { ...each, column: 12, marked: [12], order: order('PTS') } : each.name === 'PTS' ? { ...each, column: 5, marked: [5], order: order('PL') } : each))
  expect(sortFaults(crossed, table)).toEqual([
    'the control named "PL" stands in column 12 of the head, and that name’s column is 5',
    'a press on "PL" marked column 12 as sorted, expected column 5',
    'a press on "PL" did not order the table by matches played: it begins a, b, c, and the snapshot’s order begins b, a, d',
    'the control named "PTS" stands in column 5 of the head, and that name’s column is 12',
    'a press on "PTS" marked column 5 as sorted, expected column 12',
    'a press on "PTS" did not order the table by league position: it begins b, a, d, and the snapshot’s order begins a, b, c',
  ])
  // A press that sorts by nothing, a name no control computes, and a press that marked nothing.
  expect(sortFaults(clean.map((each) => (each.name === 'GA' ? { ...each, order: order('PTS') } : each)), table))
    .toEqual(['a press on "GA" did not order the table by goals against: it begins a, b, c, and the snapshot’s order begins b, d, a'])
  expect(sortFaults(clean.filter((each) => each.name !== 'PPG'), table)).toEqual(['no control is named "PPG", so its sort was never pressed'])
  expect(sortFaults(clean.map((each) => (each.name === 'GF' ? { ...each, marked: [] } : each)), table)).toEqual(['a press on "GF" marked no column as sorted, expected column 9'])
})

// The review of PR #352, finding 4: a transparent ring has the right width and offset, and nothing lies over it.
test('a focus ring is read as painted: its own colour on every edge with focus, and something else without', () => {
  const pulp = { r: 239, g: 234, b: 217 }
  const pitch = { r: 44, g: 122, b: 75 }
  // A 60 by 44 box, the height of a control. `ringed` draws a line `width` deep inside every edge but the ones in `bare`.
  const [W, H] = [60, 44]
  const image = (paint: (x: number, y: number) => { r: number; g: number; b: number }) => {
    const data = new Uint8Array(W * H * 4)
    for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) data.set([paint(x, y).r, paint(x, y).g, paint(x, y).b, 255], 4 * (y * W + x))
    return { width: W, height: H, data }
  }
  const rested = image(() => pulp)
  const ringed = (colour = pitch, bare: string[] = [], width = 2) => image((x, y) => {
    const on = (y < width && !bare.includes('top')) || (y >= H - width && !bare.includes('bottom')) || (x < width && !bare.includes('left')) || (x >= W - width && !bare.includes('right'))
    return on ? colour : pulp
  })
  const read = (focused: ReturnType<typeof image>, ring = pitch) => ringPixels({ focused, rested, ring, width: 2, offset: -2 })
  const whole = read(ringed())
  expect(whole.edges).toEqual({ top: [2, 2, 2, 2, 2], bottom: [2, 2, 2, 2, 2], left: [2, 2, 2, 2, 2], right: [2, 2, 2, 2, 2] })
  expect(whole.ground).toBe('rgb(239, 234, 217)')
  expect(whole.contrast).toBeGreaterThan(4)
  const paint = { color: 'rgb(44, 122, 75)', alpha: 1, cut: [] as string[], ...whole }
  expect(ringPaintFaults('"1. Club"', paint)).toEqual([])

  // Transparent: the two captures are the same picture, and the colour says so first.
  const clear = read(rested, { r: 0, g: 0, b: 0 })
  expect(clear.edges).toEqual({ top: [0, 0, 0, 0, 0], bottom: [0, 0, 0, 0, 0], left: [0, 0, 0, 0, 0], right: [0, 0, 0, 0, 0] })
  expect(ringPaintFaults('"1. Club"', { color: 'rgba(0, 0, 0, 0)', alpha: 0, cut: [], ...clear })).toEqual(['the focus ring of "1. Club" is rgba(0, 0, 0, 0), which paints nothing'])
  // A zone header over the row's upper edge: three edges are the ring's and the top is the header's.
  expect(ringPaintFaults('"9. Club"', { ...paint, ...read(ringed(pitch, ['top'])) })).toEqual(['the focus ring of "9. Club" is not painted at 5 of 5 points on its top edge'])
  // A ring in the colour of the page it is on changes no pixel, so no point is the ring's.
  expect(ringPaintFaults('"1. Club"', { ...paint, color: 'rgb(239, 234, 217)', ...read(rested, pulp) })).toEqual([
    'the focus ring of "1. Club" is not painted at 5 of 5 points on its top edge',
    'the focus ring of "1. Club" is not painted at 5 of 5 points on its bottom edge',
    'the focus ring of "1. Club" is not painted at 5 of 5 points on its left edge',
    'the focus ring of "1. Club" is not painted at 5 of 5 points on its right edge',
    'the focus ring of "1. Club" is rgb(239, 234, 217), 1.00:1 against the rgb(239, 234, 217) it is drawn on',
  ])
  // Painted, and too close to the page to be seen: 3:1 is the floor for a ring.
  const faint = { r: 200, g: 196, b: 180 }
  const pale = read(ringed(faint), faint)
  expect(pale.edges.top).toEqual([2, 2, 2, 2, 2])
  expect(ringPaintFaults('"1. Club"', { ...paint, color: 'rgb(200, 196, 180)', ...pale })).toEqual([`the focus ring of "1. Club" is rgb(200, 196, 180), ${pale.contrast.toFixed(2)}:1 against the rgb(239, 234, 217) it is drawn on`])
  expect(ringPaintFaults('"1. Club"', { ...paint, alpha: 0.5, color: 'rgba(44, 122, 75, 0.5)' })).toEqual(['the focus ring of "1. Club" is rgba(44, 122, 75, 0.5), which the page shows through'])
  expect(ringPaintFaults('"1. Club"', { ...paint, cut: ['bottom'] })).toEqual(['the focus ring of "1. Club" is cut off at the bottom of the page'])

  // Through the press: a table control carries its reading, and one that was not sampled is no pass.
  const row = {
    text: '1. Club', active: '1. Club', landed: true, row: true, owed: 0, focusVisible: true, before: 163, top: 163, bottom: 254, points: 15, under: {},
    ring: { offset: -2, width: 2 }, ringUnder: {},
  }
  expect(focusFaults({ ...row, paint })).toEqual([])
  expect(focusFaults({ ...row, paint: { color: 'rgba(0, 0, 0, 0)', alpha: 0, cut: [], ...clear } })).toEqual(['the focus ring of "1. Club" is rgba(0, 0, 0, 0), which paints nothing'])
  expect(focusFaults(row)).toEqual(['the focus ring of "1. Club" was not sampled'])
  // A control outside the table is not held to a reading: its ring is the page's, drawn outside it.
  expect(focusFaults({ ...row, row: false, owed: -1, ring: undefined, ringUnder: undefined })).toEqual([])
})

// Pass 2.5 of PR #352: a ring with one of its two pixels painted over kept a pixel at every point read, and passed.
test('a focus ring is held to its whole depth: two pixels drawn and one of them painted over is a fault', () => {
  const pulp = { r: 239, g: 234, b: 217 }
  const pitch = { r: 44, g: 122, b: 75 }
  // The same 60 by 44 box. `ringed` draws a line `width` deep inside every edge, less the pixels `over` covers.
  const [W, H] = [60, 44]
  const image = (paint: (x: number, y: number) => { r: number; g: number; b: number }) => {
    const data = new Uint8Array(W * H * 4)
    for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) data.set([paint(x, y).r, paint(x, y).g, paint(x, y).b, 255], 4 * (y * W + x))
    return { width: W, height: H, data }
  }
  const rested = image(() => pulp)
  const ringed = (over: (x: number, y: number) => boolean = () => false, width = 2) => image((x, y) => {
    const on = y < width || y >= H - width || x < width || x >= W - width
    return on && !over(x, y) ? pitch : pulp
  })
  const read = (focused: ReturnType<typeof image>, width = 2) => ringPixels({ focused, rested, ring: pitch, width, offset: -width })
  const paint = (reading: ReturnType<typeof read>) => ({ color: 'rgb(44, 122, 75)', alpha: 1, cut: [] as string[], ...reading })
  const all = (count: number) => [count, count, count, count, count]

  // The control: one pixel painted over the outer line of the top edge, from end to end.
  const masked = read(ringed((_x, y) => y === 0))
  expect(masked.edges).toEqual({ top: all(1), bottom: all(2), left: all(2), right: all(2) })
  expect(ringPaintFaults('"1. Club"', paint(masked))).toEqual(['the focus ring of "1. Club" is painted 1 of its 2px deep at 5 of 5 points on its top edge'])
  expect(masked.depth).toBe(2)
  // The whole ring is held to the same depth and gives no fault.
  expect(read(ringed()).depth).toBe(2)
  expect(ringPaintFaults('"1. Club"', paint(read(ringed())))).toEqual([])

  // Each edge on its own, by its outer pixel and then by its inner one: that edge faults and no other.
  const lines: Record<string, [(x: number, y: number) => boolean, (x: number, y: number) => boolean]> = {
    top: [(_x, y) => y === 0, (_x, y) => y === 1],
    bottom: [(_x, y) => y === H - 1, (_x, y) => y === H - 2],
    left: [(x) => x === 0, (x) => x === 1],
    right: [(x) => x === W - 1, (x) => x === W - 2],
  }
  for (const [edge, overs] of Object.entries(lines)) for (const over of overs) {
    expect(ringPaintFaults('"1. Club"', paint(read(ringed(over)))), edge).toEqual([`the focus ring of "1. Club" is painted 1 of its 2px deep at 5 of 5 points on its ${edge} edge`])
  }
  // The mask as the browser control draws it, 9px short of each end: in a box this narrow, three of the five points are under it.
  const inset = read(ringed((x, y) => y === 0 && x >= 9 && x < W - 9))
  expect(inset.edges.top).toEqual([2, 1, 1, 1, 2])
  expect(ringPaintFaults('"1. Club"', paint(inset))).toEqual(['the focus ring of "1. Club" is painted 1 of its 2px deep at 3 of 5 points on its top edge'])
  // Both of the ring's pixels gone at the left of the edge and one at the right: not painted, and clipped, each said once.
  const both = read(ringed((x, y) => (x < 30 ? y < 2 : y === 0)))
  expect(both.edges.top).toEqual([0, 0, 0, 1, 1])
  expect(ringPaintFaults('"1. Club"', paint(both))).toEqual([
    'the focus ring of "1. Club" is not painted at 3 of 5 points on its top edge',
    'the focus ring of "1. Club" is painted 1 of its 2px deep at 2 of 5 points on its top edge',
  ])
  // A ring three pixels deep: one pixel short is a fault, and the fault gives the thinnest point.
  expect(read(ringed(() => false, 3), 3).edges.bottom).toEqual(all(3))
  expect(ringPaintFaults('"1. Club"', paint(read(ringed(() => false, 3), 3)))).toEqual([])
  expect(ringPaintFaults('"1. Club"', paint(read(ringed((_x, y) => y === H - 1, 3), 3)))).toEqual(['the focus ring of "1. Club" is painted 2 of its 3px deep at 5 of 5 points on its bottom edge'])
  expect(ringPaintFaults('"1. Club"', paint(read(ringed((x, y) => y === H - 1 || (x < 30 && y === H - 2), 3), 3)))).toEqual(['the focus ring of "1. Club" is painted 1 of its 3px deep at 5 of 5 points on its bottom edge'])
  // Two pixels painted where the stylesheet asks for three is the same fault, on every edge.
  expect(ringPaintFaults('"1. Club"', paint(read(ringed(), 3)))).toEqual(['top', 'bottom', 'left', 'right'].map((edge) => `the focus ring of "1. Club" is painted 2 of its 3px deep at 5 of 5 points on its ${edge} edge`))

  // The depth a width is held to, as Chromium was measured to paint it at one capture pixel to a CSS pixel.
  expect([0.25, 0.5, 0.75, 1, 1.5, 1.9, 2, 2.5, 2.99, 3, 3.5].map(ringDepth)).toEqual([1, 1, 1, 1, 1, 1, 2, 2, 2, 3, 3])
  expect([0, -2, Number.NaN].map(ringDepth)).toEqual([0, 0, 0])
  // A reading with no depth is not a pass: nothing was there to hold it to.
  for (const depth of [undefined, 0, Number.NaN, 1.5]) {
    expect(ringPaintFaults('"1. Club"', { ...paint(read(ringed())), depth })).toEqual([`the focus ring of "1. Club" has no depth to be held to: its line’s depth was read as ${String(depth)}`])
  }
  // A ring with no width paints nothing, and says both.
  expect(ringPaintFaults('"1. Club"', paint(read(rested, 0)))).toEqual([
    'the focus ring of "1. Club" has no depth to be held to: its line’s depth was read as 0',
    ...['top', 'bottom', 'left', 'right'].map((edge) => `the focus ring of "1. Club" is not painted at 5 of 5 points on its ${edge} edge`),
  ])

  // Through the press: the row's reading carries its depth, and a clipped ring faults the press.
  const row = {
    text: '1. Club', active: '1. Club', landed: true, row: true, owed: 0, focusVisible: true, before: 163, top: 163, bottom: 254, points: 15, under: {},
    ring: { offset: -2, width: 2 }, ringUnder: {},
  }
  expect(focusFaults({ ...row, paint: paint(read(ringed())) })).toEqual([])
  expect(focusFaults({ ...row, paint: paint(masked) })).toEqual(['the focus ring of "1. Club" is painted 1 of its 2px deep at 5 of 5 points on its top edge'])
})

// The review of PR #352, findings 5 and 2: a La Liga capture that showed Serie A, and a league the snapshot holds no table for.
test('a capture of a league is that league’s: the tab pressed and the provider’s clubs in order, or the empty page', () => {
  expect(TABLE_LEAGUE_KEYS).toEqual(['laliga', 'pl', 'seriea', 'ligue1', 'bundesliga', 'ucl'])
  const laliga = ['86', '83', '1068']
  const seriea = ['110', '103', '111']
  const page = { tabs: TABLE_LEAGUE_KEYS, pressed: ['laliga'], ids: laliga, empty: null, tables: 2 }
  expect(leagueFaults('laliga', laliga, page)).toEqual([])
  // Asked for La Liga, and Serie A opened: the same number of rows, and a cover that agrees with its own tab.
  expect(leagueFaults('laliga', laliga, { ...page, pressed: ['seriea'], ids: seriea })).toEqual([
    'asked for laliga, and the tab pressed is seriea',
    'row 1 is club "110", and the snapshot’s laliga table has "86" there',
  ])
  // The right tab over another league's rows, the right clubs out of the provider's order, and a row short.
  expect(leagueFaults('laliga', laliga, { ...page, ids: seriea })).toEqual(['row 1 is club "110", and the snapshot’s laliga table has "86" there'])
  expect(leagueFaults('laliga', laliga, { ...page, ids: ['86', '1068', '83'] })).toEqual(['row 2 is club "1068", and the snapshot’s laliga table has "83" there'])
  expect(leagueFaults('laliga', laliga, { ...page, ids: laliga.slice(0, 2) })).toEqual(['the page draws 2 rows, and the snapshot holds 3 laliga clubs'])
  expect(leagueFaults('laliga', laliga, { ...page, pressed: [] })).toEqual(['asked for laliga, and the tab pressed is none'])
  expect(leagueFaults('laliga', laliga, { ...page, pressed: ['laliga', 'pl'] })).toEqual(['asked for laliga, and the tab pressed is laliga and pl'])
  expect(leagueFaults('laliga', laliga, { ...page, tabs: TABLE_LEAGUE_KEYS.slice(0, 5) })).toEqual(['the tabs are laliga, pl, seriea, ligue1, bundesliga, expected laliga, pl, seriea, ligue1, bundesliga, ucl'])
  expect(leagueFaults('laliga', laliga, { ...page, empty: 'No table in the snapshot for La Liga — run npm run sync.', tables: 0, ids: [] })).toEqual([
    'the snapshot holds 3 laliga clubs, and the page says it has no table',
    'the page draws 0 rows, and the snapshot holds 3 laliga clubs',
  ])

  // The snapshot holds no Champions League table: the page owes its note, no table and no row.
  const none = { tabs: TABLE_LEAGUE_KEYS, pressed: ['ucl'], ids: [] as string[], empty: 'No table in the snapshot for Champions League — the provider no longer supplies the configured league-phase table.', tables: 0 }
  expect(leagueFaults('ucl', [], none)).toEqual([])
  expect(leagueFaults('ucl', [], { ...none, empty: null })).toEqual(['the snapshot holds no ucl table, and the page does not say so'])
  expect(leagueFaults('ucl', [], { ...none, tables: 2, ids: ['160'] })).toEqual(['the snapshot holds no ucl table, and the page draws 2 tables and 1 row'])
  expect(leagueFaults('ucl', [], { ...none, pressed: ['laliga'] })).toEqual(['asked for ucl, and the tab pressed is laliga'])
})

/** One fixture as the snapshot holds it: two clubs by id, a day, a status, and a score when it has one. */
const played = (competition: string, day: number, home: string, away: string, score: [number, number] | null, status = 'full_time') => ({
  competition, status, kickoffUtc: `2026-11-${String(day).padStart(2, '0')}T15:00:00.000Z`,
  home: { sourceId: home }, away: { sourceId: away }, ...(score ? { result: { home: score[0], away: score[1] } } : {}),
})

// The review of PR #352, question 11: the dot sentence as approved on 21 Nov 2026, bound to what it says.
test('the foot’s dot sentence is on the page as approved, and every dot is a result the snapshot does not hold for that club in that competition', () => {
  const fixtures = [
    played('pl', 3, 'a', 'b', [2, 0]),
    played('pl', 1, 'b', 'a', [1, 1]),
    played('pl', 5, 'a', 'c', [0, 3]),
    // Another competition's result, a match not played, and a score on a match that has not ended.
    played('ucl', 4, 'a', 'z', [4, 0]),
    played('pl', 7, 'a', 'b', null, 'scheduled'),
    played('pl', 6, 'c', 'b', [1, 0], 'suspended'),
  ]
  // Counted from the fixtures: this competition's alone, oldest to newest, for the clubs of this table.
  const held = heldResults('pl', ['a', 'b', 'c'], fixtures)
  expect(Object.fromEntries(held)).toEqual({
    a: { letters: ['D', 'W', 'L'], finished: 3 },
    b: { letters: ['D', 'L'], finished: 2 },
    c: { letters: ['W'], finished: 1 },
  })
  const page = {
    foot: ['Table read from the standings feed.', TABLE_FOOT_LAST],
    strips: [{ id: 'a', pips: ['D', 'W', 'L', '·', '·'] }, { id: 'b', pips: ['D', 'L', '·', '·', '·'] }, { id: 'c', pips: ['W', '·', '·', '·', '·'] }],
  }
  expect(dotFaults('pl', held, page)).toEqual([])

  // The words: the sentence before it was approved, string 8's clause with no qualifier, no foot, and the sentence anywhere but last.
  const short = 'Zones & key, opened, reads: form runs oldest to newest. A dot is an empty slot.'
  expect(TABLE_FOOT_LAST).toBe('Zones & key, opened, reads: form runs oldest to newest. A dot is an empty slot: the snapshot holds fewer than five finished results for that club in this competition.')
  expect(dotFaults('pl', held, { ...page, foot: [page.foot[0]!, short] })).toEqual([`the foot ends "${short}", and the approved sentence is "${TABLE_FOOT_LAST}"`])
  expect(dotFaults('pl', held, { ...page, foot: [page.foot[0]!, TABLE_FOOT_LAST.replace(' in this competition', '')] })).toHaveLength(1)
  expect(dotFaults('pl', held, { ...page, foot: [] })).toEqual([`the foot ends with no paragraph, and the approved sentence is "${TABLE_FOOT_LAST}"`])
  expect(dotFaults('pl', held, { ...page, foot: [TABLE_FOOT_LAST, page.foot[0]!] })).toHaveLength(1)

  // The dots. A dot where the snapshot holds a result, and a letter where it holds none.
  const withStrip = (id: string, pips: string[]) => ({ ...page, strips: page.strips.map((strip) => (strip.id === id ? { id, pips } : strip)) })
  expect(dotFaults('pl', held, withStrip('a', ['D', 'W', '·', '·', '·']))).toEqual(['club "a" draws DW···, and the snapshot’s pl fixtures give DWL··'])
  expect(dotFaults('pl', held, withStrip('c', ['W', 'W', '·', '·', '·']))).toEqual(['club "c" draws WW···, and the snapshot’s pl fixtures give W····'])
  // The other competition's win joined to this table's strip, the results newest first, and a strip of four slots.
  expect(dotFaults('pl', held, withStrip('a', ['D', 'W', 'W', 'L', '·']))).toHaveLength(1)
  expect(dotFaults('pl', held, withStrip('a', ['L', 'W', 'D', '·', '·']))).toHaveLength(1)
  expect(dotFaults('pl', held, withStrip('b', ['D', 'L', '·', '·']))).toHaveLength(1)
  // A row whose strip is not shown, a club with no row, and a club with two.
  expect(dotFaults('pl', held, withStrip('b', []))).toEqual(['club "b" draws no strip, and the snapshot’s pl fixtures give DL···'])
  expect(dotFaults('pl', held, { ...page, strips: page.strips.slice(0, 2) })).toEqual(['the page draws 2 strips, and the snapshot holds 3 pl clubs', 'club "c" has 0 rows with a strip'])
  expect(dotFaults('pl', held, { ...page, strips: [...page.strips, page.strips[0]!] })).toEqual(['the page draws 4 strips, and the snapshot holds 3 pl clubs', 'club "a" has 2 rows with a strip'])

  // Seven results: the latest five, oldest to newest, and no dot. The oldest five are a fault.
  const seven = heldResults('pl', ['a'], [1, 2, 3, 4, 5, 6, 7].map((day) => played('pl', day, 'a', `visitor-${day}`, [day % 3, 1])))
  expect(seven.get('a')).toEqual({ letters: ['D', 'W', 'L', 'D', 'W', 'L', 'D'], finished: 7 })
  expect(dotFaults('pl', seven, { foot: page.foot, strips: [{ id: 'a', pips: ['L', 'D', 'W', 'L', 'D'] }] })).toEqual([])
  expect(dotFaults('pl', seven, { foot: page.foot, strips: [{ id: 'a', pips: ['D', 'W', 'L', 'D', 'W'] }] })).toHaveLength(1)

  // What the sentence says cannot be: a dot beside five finished results. A strip has a letter for a
  // full-time result alone, so four of those and a fifth after extra time is a dot the sentence is not true of.
  const ended = [...[1, 2, 3, 4].map((day) => played('pl', day, 'a', `visitor-${day}`, [1, 0])), played('pl', 5, 'a', 'visitor-5', [2, 1], 'after_extra_time')]
  expect(dotFaults('pl', heldResults('pl', ['a'], ended), { foot: page.foot, strips: [{ id: 'a', pips: ['W', 'W', 'W', 'W', '·'] }] })).toEqual(['club "a" draws a dot, and the snapshot holds 5 finished results for it in pl'])
  // Three and one on penalties is four finished results: fewer than five, and the dots stand.
  const four = [...ended.slice(1, 4), played('pl', 6, 'visitor-6', 'a', [0, 0], 'after_penalties')]
  expect(heldResults('pl', ['a'], four).get('a')).toEqual({ letters: ['W', 'W', 'W'], finished: 4 })
  expect(dotFaults('pl', heldResults('pl', ['a'], four), { foot: page.foot, strips: [{ id: 'a', pips: ['W', 'W', 'W', '·', '·'] }] })).toEqual([])
})

test('the proofs that need rows open the longest table the snapshot holds', () => {
  const rows = (count: number) => Array.from({ length: count }, (_, i) => ({ teamId: String(i) }))
  const domestic = { laliga: rows(20), pl: rows(20), seriea: rows(20), ligue1: rows(18), bundesliga: rows(18) }
  expect(longestLeague({ ...domestic, ucl: rows(36) })).toBe('ucl')
  // Once the provider supplies no Champions League table: the first of the longest, in the tabs' order.
  expect(longestLeague(domestic)).toBe('laliga')
  expect(longestLeague({ ...domestic, ucl: [] })).toBe('laliga')
  expect(longestLeague({ pl: rows(20), ligue1: rows(18) })).toBe('pl')
  expect(() => longestLeague({})).toThrow('the snapshot holds no table for any league')
})

test('the empty page’s hit areas are its six tabs and nothing else', () => {
  const at = (kind: string, name: string, left: number, top: number, w = 44, h = 44) => ({ kind, name: `${kind} ${name}`, left, right: left + w, top, bottom: top + h, w, h })
  const tabs = ['La Liga', 'Premier League', 'Serie A', 'Ligue 1', 'Bundesliga', 'Champions League'].map((name, i) => at('tab', name, 20 + (i % 3) * 106, 300 + Math.floor(i / 3) * 44, 106))
  expect(tableHitFaults(tabs, { layout: 'empty', clubs: 0 })).toEqual([])
  expect(tableHitFaults(tabs.slice(0, 5), { layout: 'empty', clubs: 0 })).toEqual(['5 tab hit areas, expected 6'])
  // A key bar or a row on a page with no table is a control nothing owes.
  expect(tableHitFaults([...tabs, at('key', 'Zones & key', 20, 388, 320)], { layout: 'empty', clubs: 0 })).toEqual(['1 key hit area, expected 0'])
  expect(tableHitFaults([...tabs, at('row', '160', 0, 520, 360, 91)], { layout: 'empty', clubs: 0 })).toEqual(['1 row hit area, expected 0'])
})

test('Motion prints its name from 1100 px and Display from 600, and each is a 44 × 44 disc below that', () => {
  const at = (width: number, motion: number, display: number) => {
    const shown = band()
    Object.assign(shown, { innerWidth: width, box: { left: 0, top: 0, width, height: 64 } })
    shown.controls.splice(3, 4, { ...box('Stop motion', width - 160 - motion, 10, motion), row: 'controls' }, { ...box('Display', width - 148, 10, display), row: 'controls' })
    // The sync line's own place is not what this asks: it is in the band from 820, clear of both.
    if (width < 820) shown.provenance = null
    // band() was measured with a mark beside the name. Without it the tabs start 56 px further left.
    if (width < 820) for (const tab of shown.controls.slice(0, 3)) for (const drawing of [tab, tab.drawn!]) { drawing.left -= 56; drawing.right -= 56 }
    shown.data = shown.data.slice(0, 2)
    return bandFaults(shown)
  }
  expect(at(1100, 138, 132)).toEqual([])
  expect(at(1099, 44, 132)).toEqual([])
  expect(at(1099, 138, 132)).toEqual(['Stop motion hit area is 138.00×44.00, expected 44×44'])
  expect(at(600, 44, 132)).toEqual([])
  expect(at(1100, 40, 132)).toContain('Stop motion 40.00×44.00')
  // Below 600 the disc is the hit area: Pass 1 #17 widened only it to 56 px at 390.
  const phone = phoneBand()
  Object.assign(phone.controls[3]!, { w: 56, left: 286 })
  expect(bandFaults(phone)).toEqual(['Stop motion hit area is 56.00×44.00, expected 44×44'])
})

// #515 cold read, finding 3. As measured at 390 × 970 and 200% type, at 1e54bf4 and since.
test('at 200% type the taller bar costs a book no match and no room', () => {
  expect(largeTextFaults({ whole: 2, room: 479 }, { whole: 2, room: 479 }, 124)).toEqual([])
  expect(largeTextFaults({ whole: 1, room: 459 }, { whole: 2, room: 479 }, 124)).toEqual(['1 matches are whole, and the old header left 2', 'the matches have 459.00 px, and the old header left 479.00'])
  expect(largeTextFaults({ whole: 0, room: 479 }, { whole: 0, room: 479 }, 124)).toEqual(['no match is whole'])
  expect(largeTextFaults({ whole: 2, room: 479 }, { whole: 2, room: 479 }, 56)).toEqual(['the bar is 56.00 tall, so this window asks nothing'])
})

// #515 cold read, findings 1 and 9. As measured at 700 × 400, 25 hours after the last sync.
describe('a book whose scroll changes hands keeps the reader on their match', () => {
  // Matches 100 px tall in a box of 250, so at 150, 250 and 350 it rests on the foot of the fourth, fifth and sixth.
  const rows = (at: number, tall = 100) => Array.from({ length: 9 }, (_, i) => [i * tall - at, (i + 1) * tall - at] as const)
  const at = (at: number, more = {}, tall = 100, room = 250) => {
    const own = rows(at, tall), whole = own.flatMap(([top, foot], i) => top >= -1 && foot <= room + 1 ? [i + 1] : [])
    return { box: 'leaf', at, across: 0, snap: '', whole, covered: own.some(([top, foot]) => top <= 1 && foot >= room - 1), match: whole[0] ?? own.findIndex(([, foot]) => foot > room / 2) + 1,
      room, rows: own, rests: Array.from({ length: 9 }, (_, i) => Math.max(0, (i + 1) * tall - room)), ...more }
  }
  const stop = (px: number, more = {}, tall = 100, room = 250) => ({ to: 'leaf', ...at(px, more, tall, room) })
  // A finger has taken the matches to 180, where the third is the first whole one. The window gives 150.
  const rests = { before: at(180, { box: 'plaque' }), stops: [stop(150)], after: at(150) }

  test('it rests where the window put it, on the match that was whole before', () => {
    expect(rests.before.match).toBe(3)
    expect(handoverFaults(rests)).toEqual([])
    expect(handoverFaults({ ...rests, after: at(151) })).toEqual([])
    // Finding 17, on 8cb49e0: back on the picture, with no match whole.
    expect(handoverFaults({ ...rests, after: at(0, { whole: [], covered: false }) }))
      .toEqual(['given 150, and at rest at 0', 'match 3 is no longer whole', 'it does not rest on a match'])
    // Between two matches is no place to rest, and a snap left off is a box that no longer rests.
    expect(handoverFaults({ ...rests, after: at(150, { whole: [], covered: false }) })).toContain('it does not rest on a match')
    expect(handoverFaults({ ...rests, after: at(150, { snap: 'none' }) })).toEqual(['the snap is still let go'])
  })

  test('a finger that goes on moves the matches by as much, the same way, to the nearest place', () => {
    const drags = { ...rests, want: 170, ended: at(320), after: at(350) }
    expect(handoverFaults(drags)).toEqual([])
    expect(handoverFaults({ ...drags, ended: at(150), after: at(150) })).toEqual(['the matches moved 0 px of 170'])
    // Finding 19: the browser keeps a finger it was panning with, and the matches stop.
    expect(handoverFaults({ ...drags, ended: at(150), after: at(150), taken: true })).toEqual(['the browser took the finger', 'the matches moved 0 px of 170'])
    // #521 cold read, finding 2: twice as far passed, as more than the least it asked. The other way is no better.
    expect(handoverFaults({ ...drags, ended: at(490), after: at(450) })).toContain('the matches moved 340 px of 170')
    expect(handoverFaults({ ...drags, ended: at(-20), after: at(0) })).toContain('the matches moved -170 px of 170')
    expect(handoverFaults({ ...drags, after: at(450) })).toEqual(['let go at 320, and at rest at 450, not the nearest place'])
  })

  // #521 re-read, finding 4: in a box of 340 the feet rest at 460 and 560. A finger that let go at 480 could leave
  // the book standing there, or 20 px on, as neither is further from it than 460 is.
  test('a finger leaves the book on a resting place, not between two', () => {
    const tall = (px: number) => at(px, {}, 100, 340)
    const drag = (ended: number, after: number) => handoverFaults({ before: tall(ended - 170), stops: [stop(ended - 170, {}, 100, 340)], want: 170, ended: tall(ended), after: tall(after) })
    expect(tall(480).rests.slice(-2)).toEqual([460, 560])
    expect([460, 461, 459].map(after => drag(480, after))).toEqual([[], [], []])
    expect(drag(480, 462)).toEqual(['it stops at 462, between two resting places'])
    expect(drag(480, 480)).toEqual(['it stops at 480, between two resting places'])
    expect(drag(480, 500)).toEqual(['it stops at 500, between two resting places'])
    expect(drag(480, 560)).toEqual(['let go at 480, and at rest at 560, not the nearest place'])
    // Halfway, either side is the nearest, and staying there is still neither.
    expect([460, 560].map(after => drag(510, after))).toEqual([[], []])
    expect(drag(510, 510)).toEqual(['it stops at 510, between two resting places'])
  })

  test('the window leaves the book on a resting place too, with no finger to move it on', () => {
    // Match 3 is whole at 180 and the book stands still there, so nothing else is wrong with it.
    expect(handoverFaults({ ...rests, stops: [stop(180)], after: at(180) })).toEqual(['it stops at 180, between two resting places'])
  })

  test('the box the window names has the scroll at every stop, and still has it at rest', () => {
    // A height that crosses nothing proves nothing.
    expect(handoverFaults({ ...rests, stops: [stop(150, { box: 'plaque' })] })).toEqual(['the plaque scrolls, and the window was to hand it to the leaf'])
    // #521 cold read, finding 2: another box at the same place passed.
    expect(handoverFaults({ ...rests, after: at(150, { box: 'plaque' }) })).toEqual(['it rests in the plaque, not the leaf'])
  })

  test('a match lost as the window changes is a fault, however still the book is after it', () => {
    // #521 cold read, finding 1: the way back put a later match first, and the book then stood still on it.
    expect(handoverFaults({ ...rests, stops: [stop(150), stop(350)], after: at(350) }))
      .toEqual(['the reader was on match 3, and the window left 5, 6 whole', 'match 3 is no longer whole'])
    // Lost on the way there and found again on the way back.
    expect(handoverFaults({ ...rests, stops: [stop(350), stop(150)] })).toEqual(['the reader was on match 3, and the window left 5, 6 whole'])
    // And under a hand that then goes on, which is on another match by the time it lifts.
    expect(handoverFaults({ ...rests, stops: [stop(350)], want: 100, ended: at(450), after: at(450) })).toEqual(['the reader was on match 3, and the window left 5, 6 whole'])
  })

  test('a match too tall for its box is shown from its top', () => {
    // 300 px tall in 250: at 300 the second is at its top, and fills the box.
    const tall = { before: at(290, { box: 'plaque' }, 300), stops: [stop(300, {}, 300)], after: at(300, {}, 300) }
    expect([tall.before.match, tall.after.whole]).toEqual([2, []])
    expect(handoverFaults(tall)).toEqual([])
    // Its foot fills the box too, but is not where the ruling puts it.
    expect(handoverFaults({ ...tall, stops: [stop(350, {}, 300)], after: at(350, {}, 300) }))
      .toEqual(['the reader was on match 2, and the window left none whole', 'match 2 is no longer whole'])
  })

  test('a match taller than its box may rest anywhere inside itself, and nothing else may', () => {
    // 300 px tall in 250: the feet rest at 50 and 350, and the second fills the box from 300 to 350.
    const drag = (ended: number, after: number) => handoverFaults({ before: at(ended - 170, {}, 300), stops: [stop(ended - 170, {}, 300)], want: 170, ended: at(ended, {}, 300), after: at(after, {}, 300) })
      .filter(fault => !fault.startsWith('the reader was on'))
    // Let go inside it, the book may stay there or go to its foot. A stop elsewhere in it is not the nearest.
    expect([320, 350].map(after => drag(320, after))).toEqual([[], []])
    expect(drag(320, 335)).toEqual(['let go at 320, and at rest at 335, not the nearest place'])
    // Let go short of it, the book may stop where it first fills the box, and not further in.
    expect(drag(280, 300)).toEqual([])
    expect(drag(280, 320)).toEqual(['let go at 280, and at rest at 320, not the nearest place'])
    // Short of it, the first match's foot and the second's top both show, and neither fills the box.
    expect(drag(280, 280)).toEqual(['it does not rest on a match', 'it stops at 280, between two resting places'])
  })

  test('two lifts, or two drags, that should end alike are held to each other', () => {
    expect(alikeFaults(['a lift at once', at(150)], ['one 20 px on', at(151)])).toEqual([])
    expect(alikeFaults(['a lift at once', at(150)], ['one 20 px on', at(250)])).toEqual(['a lift at once rests in the leaf at 150, and one 20 px on in the leaf at 250'])
    expect(alikeFaults(['one move', at(150)], ['four', at(150, { box: 'plaque' })])).toEqual(['one move rests in the leaf at 150, and four in the plaque at 150'])
  })

  // #521 cold read, finding 3, at 844 × 390 and 100% type: the browser's momentum took a 120 px flick to 152, and
  // the script's throw takes it to 362. A finger that stops before it lifts goes to 91 either way.
  test('a flick on the heading of a phone held sideways is thrown on by the script', () => {
    const flick = (to: number, more = {}) => ({ before: at(0, { box: 'plaque' }), after: at(to, { box: 'plaque', rests: [0, 91, 152, 362], ...more }), up: 120 })
    expect(flickFaults(flick(362))).toEqual([])
    expect(flickFaults({ ...flick(152), taken: true })).toEqual(['the browser took the finger', 'a flick of 120 px took the matches 152'])
    expect(flickFaults(flick(91))).toEqual(['a flick of 120 px took the matches 91'])
    expect(flickFaults(flick(340))).toEqual(['it came to rest at 340, not on a match'])
    expect(flickFaults(flick(362, { snap: 'none' }))).toEqual(['the snap is still let go'])
    expect(flickFaults(flick(362, { box: 'leaf' }))).toEqual(['the plaque scrolls, and then the leaf, not the plaque'])
  })

  test('a run that opened no book proves nothing', async () => {
    await expect(proveBookHandover(undefined, {}, '2026-12-05')).rejects.toThrow('no open book was tried, so nothing is proved')
  })
})

test('the handover is proved on the longest day of the week, by Brooklyn’s calendar', () => {
  const week = { monday: '2026-11-30' }, on = (kickoffUtc: string, count: number) => Array.from({ length: count }, () => ({ kickoffUtc }))
  // 03:00 UTC on Sunday is still Saturday evening in Brooklyn.
  expect(longestDay(week, [...on('2026-12-05T15:00:00Z', 2), ...on('2026-12-06T03:00:00Z', 2), ...on('2026-12-06T15:00:00Z', 3)])).toBe('2026-12-05')
  // The first of two as long, and no day of another week.
  expect(longestDay(week, [...on('2026-12-01T15:00:00Z', 1), ...on('2026-12-04T15:00:00Z', 1), ...on('2026-12-08T15:00:00Z', 9)])).toBe('2026-12-01')
})

test('a book opened over old data shows the warning, the heading, the way back and a match', () => {
  const view = { top: 100, bottom: 400 }
  const at = (scroll: number, over: object = {}) => {
    const part = (top: number, bottom: number) => ({ top: 56 + top - scroll, bottom: 56 + bottom - scroll })
    const lines = [part(197, 212), part(219, 234)]
    return { layout: 'sheet', band: 56, back: { top: 56, bottom: 100 }, focused: true, heading: { ...part(360.2, 385.4), view }, warning: { ...part(192, 239.8), plane: 'amber', lines, view },
      rows: [part(408.4, 476.1), part(476.1, 543.9)], view, ...over }
  }
  expect(entryFaults(at(148), 'amber')).toEqual([])
  expect(entryFaults(null, 'amber')).toEqual(['no book is open'])
  // Where the sheet stood at 1e54bf4: two matches, and the warning scrolled away.
  expect(entryFaults(at(252), 'amber')).toEqual(["0 of the warning's 2 lines can be read"])
  expect(entryFaults(at(170), 'amber')).toEqual(["1 of the warning's 2 lines can be read"])
  // At its top the sheet shows the warning and no match.
  expect(entryFaults(at(0), 'amber')).toEqual(['the day heading is out of view', 'whole matches: 0, and the old header left 1'])
  // Both are asked for in every window: the old header's count, which can be two here or none, and the warning.
  expect(entryFaults(at(148), 'amber', { matches: 2 })).toEqual(['whole matches: 1, and the old header left 2'])
  expect(entryFaults(at(0), 'amber', { matches: 0 })).toEqual(['the day heading is out of view'])
  expect(entryFaults(at(252), 'amber', { matches: 0 })).toEqual(["0 of the warning's 2 lines can be read"])
  expect(entryFaults(at(148), 'alarm')).toEqual(['the warning is amber, expected alarm'])
  expect(entryFaults(at(148, { focused: false, back: { top: 12, bottom: 56 }, warning: null }), 'amber')).toEqual(['the day heading does not have focus', 'the way back is out of view', 'the book has no warning'])
  // A window 40 px shorter cannot hold the two together, and keeps the match. Only a cell that says so may.
  const short = { top: 100, bottom: 360 }
  const kept = at(188, { view: short, heading: { top: 228.2, bottom: 253.4, view: short } })
  Object.assign(kept.warning, { view: short })
  expect(entryFaults(kept, 'amber')).toEqual(["0 of the warning's 2 lines can be read"])
  expect(entryFaults(kept, 'amber', { matchOnly: true })).toEqual([])
  expect(entryFaults(kept, 'amber', { matches: 2, matchOnly: true })).toEqual(['whole matches: 1, and the old header left 2'])
})

test('the Rack’s Pause, arrows and markers are each 44 × 44, and none overlaps another', () => {
  const at = (kind: string, name: string, left: number, top: number, w = 44, h = 44) => ({ kind, name: `${kind} ${name}`, left, right: left + w, top, bottom: top + h, w, h })
  // Three markers flanked by both arrows under Pause, as a fine pointer shows them at 390.
  const markers = [0, 1, 2].map(i => at('marker', String(i), 129 + 44 * i, 44))
  const rack = { fine: true, markers: 3, room: 390, controls: [at('stop', 'Pause', 120, 0, 130), at('step', 'previous', 85, 44), ...markers, at('step', 'next', 261, 44)] }
  expect(rackControlFaults(rack)).toEqual([])
  // Pass 1 #6: the arrows on Pause's row, though the markers' row has room for them.
  const above = { ...rack, controls: [at('stop', 'Pause', 120, 0, 130), at('step', 'previous', 76, 0), ...markers, at('step', 'next', 250, 0)] }
  expect(rackControlFaults(above)).toEqual(['the arrows leave the row of 3 markers, which has room for them in 390.00 px'])
  // Eight markers and two arrows need 440 px: at 390 the arrows may go above.
  const eight = Array.from({ length: 8 }, (_, i) => at('marker', String(i), 19 + 44 * i, 44))
  expect(rackControlFaults({ fine: true, markers: 8, room: 390, controls: [at('stop', 'Pause', 130, 0, 130), at('step', 'previous', 86, 0), ...eight, at('step', 'next', 260, 0)] })).toEqual([])
  // Pass 1 #9's mutation: each arrow 20 px wide, pulled over its neighbour by a negative margin.
  const narrow = { ...rack, controls: [rack.controls[0]!, at('step', 'previous', 109, 44, 20), ...markers, at('step', 'next', 261, 44, 20)] }
  expect(rackControlFaults(narrow)).toEqual(['step previous 20.00×44.00', 'step next 20.00×44.00'])
  const overlapping = { ...rack, controls: [rack.controls[0]!, at('step', 'previous', 100, 44), ...markers, at('step', 'next', 261, 44)] }
  expect(rackControlFaults(overlapping)).toContain('step previous overlaps marker 0')
  // An arrow hidden from a mouse is a fault; on touch there are none to measure.
  expect(rackControlFaults({ ...rack, controls: rack.controls.slice(0, -1) })).toEqual(['1 arrows shown to a fine pointer, expected 2'])
  expect(rackControlFaults({ ...rack, fine: false, controls: [rack.controls[0]!, ...markers] })).toEqual([])
  // The phone's wall draws no arrows for any pointer, and its Pause and markers are held to the same areas.
  const wall = { ...rack, wall: 'phone', controls: [rack.controls[0]!, ...markers] }
  expect(rackControlFaults(wall)).toEqual([])
  expect(rackControlFaults({ ...wall, wall: 'desk' })).toEqual(['0 arrows shown to a fine pointer, expected 2'])
  // One arrow, or both, is a fault there: on touch, and with a mouse.
  for (const fine of [true, false]) {
    expect(rackControlFaults({ ...wall, fine, controls: rack.controls.slice(0, -1) })).toEqual(['1 arrows shown on the phone\'s wall, expected none'])
    expect(rackControlFaults({ ...rack, fine, wall: 'phone' })).toEqual(['2 arrows shown on the phone\'s wall, expected none'])
  }
  expect(rackControlFaults({ ...wall, controls: [rack.controls[0]!, at('marker', '0', 129, 44, 20), ...markers.slice(1)] })).toEqual(['marker 0 20.00×44.00'])
  expect(rackControlFaults({ ...rack, controls: rack.controls.slice(0, 3) })).toContain('1 markers measured, 3 drawn')
  expect(rackControlFaults(null)).toEqual([])
})

test('no text under 12 px, and the data glyphs at 13 px on a phone and 15 px on a desk', () => {
  const glyphs = (size: number) => ({ score: [size, size], move: [size], 'form letter': [size, size, size] })
  expect(typeFloorFaults({ width: 390, under: [], glyphs: glyphs(13) })).toEqual([])
  expect(typeFloorFaults({ width: 1440, under: [], glyphs: glyphs(15) })).toEqual([])
  // Pass 1 #7: the empty Register's command, 12 px inherited and then .92em.
  expect(typeFloorFaults({ width: 390, under: [{ name: 'code', size: 11.04, text: '?league=' }], glyphs: glyphs(13) }))
    .toEqual(['code "?league=" is 11.04px, under the 12px floor'])
  // Two lines are held to 11 px instead (Beni, 22 Dec 2026), and no lower.
  expect(typeFloorFaults({ width: 360, under: [{ name: 'wordmark-strap', size: 10.5, text: 'Brooklyn · ET', floor: 11 }], glyphs: glyphs(13) }))
    .toEqual(['wordmark-strap "Brooklyn · ET" is 10.5px, under the 11px floor'])
  // Pass 1 #8: the glyphs left at 12 px while their data took the step.
  expect(typeFloorFaults({ width: 1440, under: [], glyphs: { score: [15], move: [12], 'form letter': [12, 15] } }))
    .toEqual(['move at 12px, expected 15px at 1440', 'form letter at 12px, expected 15px at 1440'])
  expect(typeFloorFaults({ width: 1000, under: [], glyphs: glyphs(15) })[0]).toBe('score at 15px, expected 13px at 1000')
})
