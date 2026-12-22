// The Poster week's rows keep their text 12 px off their paper's edges (Beni, 20 Dec 2026), as the
// browser lays them out. Browser-only: tests/posterRowPadding.test.ts reads the rule's text, which
// a later rule can override and which says nothing of where the row lands (the cold read of PR 505,
// finding 4: a late `padding-inline: 0 !important` and a lost negative margin both pass it).
//
// Usage, from web/, against a server of this checkout (Vite or Next):
//   node scripts/row-padding-evidence.mjs http://127.0.0.1:5173 [receipt.json]
// Env: CHROME_PATH. Exits 1 when any row fails.
//
// Every row of the heaviest week the snapshot holds and of the anchor's week, at 360 and 390 px (a
// phone) and at 1000 and 1440 (the Rack and the desk's wall), with every Part's "More stories"
// opened, so the rows under it are read too. For each row:
//   · its computed padding is at least 12 px on both sides;
//   · its text has the width it had before the paper grew: the row's box less its padding is
//     min(its Part's width + 8 px, the measure) wide, and centred on its Part, so the paper takes
//     its 12 px from the gutter and not from the words;
//   · every line of its text, the teams' names first, lies within the row's box less its padding;
//   · nothing between the row and its Part clips it at the sides: "More stories" holds its rows in
//     a box that clips, and that box clips them in height only (the cold read of PR 505, round 1,
//     finding 14: a late `overflow: clip !important` there cut the paper and passed).
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { launchBrowser, openPage } from './evidence.mjs'
import { chooseWeeks, matrixAnchor, readSnapshot } from '../../scripts/evidence-weeks.mjs'

export const PAD = 12
export const WIDTHS = [360, 390, 1000, 1440]

/** In the page: what each row of the week breaks, after every "More stories" is opened. */
function readRows(pad) {
  const faults = [], close = (a, b) => Math.abs(a - b) <= 0.5
  const rows = [...document.querySelectorAll('.poster-week .fixture-poster')].filter((row) => row.getClientRects().length)
  let names = 0, more = 0
  for (const row of rows) {
    const style = getComputedStyle(row), box = row.getBoundingClientRect(), id = row.closest('[data-fixture-id]')?.dataset.fixtureId ?? row.textContent.slice(0, 30)
    if (row.closest('.more-rows')) more++
    const left = parseFloat(style.paddingLeft), right = parseFloat(style.paddingRight)
    if (left < pad || right < pad) faults.push(`${id}: padding ${left} / ${right}`)
    const text = { l: box.left + left, r: box.right - right }
    const part = row.parentElement, partBox = part.getBoundingClientRect(), partStyle = getComputedStyle(part)
    const inner = { l: partBox.left + parseFloat(partStyle.paddingLeft) + parseFloat(partStyle.borderLeftWidth), r: partBox.right - parseFloat(partStyle.paddingRight) - parseFloat(partStyle.borderRightWidth) }
    const probe = document.createElement('div')
    probe.style.cssText = 'position:absolute;visibility:hidden;width:var(--fb-measure)'
    row.append(probe)
    const measure = probe.getBoundingClientRect().width
    probe.remove()
    const want = Math.min(inner.r - inner.l + 8, measure)
    if (!close(text.r - text.l, want)) faults.push(`${id}: text ${(text.r - text.l).toFixed(1)} wide, not ${want.toFixed(1)}`)
    if (!close(text.l - inner.l, inner.r - text.r)) faults.push(`${id}: text ${(text.l - inner.l).toFixed(1)} from its Part's left, ${(inner.r - text.r).toFixed(1)} from its right`)
    // Every box between the row and its Part that clips sideways holds the whole of the row's paper.
    for (let at = row.parentElement, stop = row.closest('.poster-part'); at && stop?.contains(at); at = at.parentElement) {
      const clip = getComputedStyle(at)
      if (clip.overflowX === 'visible') continue
      const edge = at.getBoundingClientRect(), l = edge.left + parseFloat(clip.borderLeftWidth), r = edge.right - parseFloat(clip.borderRightWidth)
      if (box.left < l - 0.5 || box.right > r + 0.5) faults.push(`${id}: paper ${box.left.toFixed(1)}–${box.right.toFixed(1)} cut at the sides by ${at.className || at.tagName} (${clip.overflowX}, ${l.toFixed(1)}–${r.toFixed(1)})`)
    }
    const walk = document.createTreeWalker(row, NodeFilter.SHOW_TEXT)
    while (walk.nextNode()) {
      if (!walk.currentNode.textContent.trim()) continue
      const range = document.createRange()
      range.selectNodeContents(walk.currentNode)
      if (walk.currentNode.parentElement.closest('.fixture-names')) names++
      for (const line of range.getClientRects()) if (line.width && (line.left < text.l - 0.5 || line.right > text.r + 0.5)) {
        faults.push(`${id}: "${walk.currentNode.textContent.trim().slice(0, 24)}" ${line.left.toFixed(1)}–${line.right.toFixed(1)} outside ${text.l.toFixed(1)}–${text.r.toFixed(1)}`)
      }
    }
  }
  return { rows: rows.length, more, names, faults, fits: document.documentElement.scrollWidth === innerWidth }
}

export async function proveRowPadding(browser, origin, { weeks, widths = WIDTHS }) {
  const results = []
  await Promise.all(weeks.flatMap((week) => widths.map(async (width) => {
    const { context, page, errors } = await openPage(browser, `${origin}/?lens=poster&date=${week}`, 'light', width, {
      waitUntil: 'load', beforeLoad: () => localStorage.setItem('kickoff-motion', 'off') })
    try {
      const opened = await page.evaluate(async () => {
        const toggles = [...document.querySelectorAll('.poster-week button[aria-controls]')].filter((button) => document.getElementById(button.getAttribute('aria-controls'))?.matches('.more-rows'))
        for (const toggle of toggles) toggle.click()
        await new Promise((done) => setTimeout(done, 400))
        return document.querySelectorAll('.more-rows[data-open="true"]').length
      })
      results.push({ week, width, opened, ...await page.evaluate(readRows, PAD), errors })
    } finally { await context.close() }
  })))
  return results.sort((a, b) => a.week.localeCompare(b.week) || a.width - b.width)
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isMain) {
  const [origin = 'http://127.0.0.1:5173', out] = process.argv.slice(2)
  const { fixtures, window } = readSnapshot(fileURLToPath(new URL('../..', import.meta.url)))
  const weeks = chooseWeeks(fixtures, window)
  const browser = await launchBrowser()
  try {
    const results = await proveRowPadding(browser, origin, { weeks: [...new Set([matrixAnchor(window, weeks), weeks.heavy.monday])] })
    if (out) writeFileSync(out, JSON.stringify({ origin, results }, null, 1))
    for (const row of results) console.log(`${row.week} ${row.width}px: ${row.rows} rows, ${row.more} under ${row.opened} opened "More stories", ${row.names} name lines, ${row.faults.length} faults${row.faults.length ? ': ' + row.faults.slice(0, 3).join('; ') : ''}`)
    assert.ok(results.every((row) => row.rows && row.names), 'a week drew no rows')
    assert.ok(results.some((row) => row.more), 'no "More stories" row was read')
    if (results.some((row) => row.faults.length || !row.fits)) process.exitCode = 1
  } finally {
    // A browser that lingers after its last page must not hold the run: its receipt is written.
    await Promise.race([browser.close(), new Promise((done) => setTimeout(done, 5000))])
    process.exit()
  }
}
