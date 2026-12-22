// No words on a photograph, as the browser paints the page (Beni, 20 Dec 2026). Browser-only:
// jsdom lays nothing out, so tests/dom/noWordsOnPhotographs.test.tsx reads the markup and the
// cascade inside each photograph's box, and this reads what is painted, from any element at all,
// over the box each photograph fills (the cold read of PR 505, finding 3: a positioned tagline or
// scrim beside the picture is not inside its box, and only a painted check finds it).
//
// Usage, from web/, against a server of this checkout (Vite or Next):
//   node scripts/no-words-evidence.mjs http://127.0.0.1:5173 [receipt.json]
// Env: CHROME_PATH; NO_WORDS_CLOCK, an instant to pin Date.now to (the band draws its next-match
// line, and so stands over a picture, only some hours of the day). Exits 1 when any word is
// painted over a photograph and is not on the list below.
//
// Every surface with a photograph, in both themes and ten windows: two weeks' Poster (the Rack, the
// phone's wall and the desk's wall, with their Parts), the book opened from each in all four layouts
// and in short windows, the quiet week the snapshot holds, and the Table. Photographs are loaded and decoded
// before the page is read, and one that fails is not a photograph: its stock prints its words.
//
// A word is painted over a photograph where one of its text's line boxes meets the box the picture
// fills, by more than a pixel each way, both cut to every box between them that clips. A word that
// is clipped away to nothing, `display: none`, `visibility: hidden` or fully transparent is not
// painted; a heading kept for a screen reader is clipped to nothing.
//
// Words come from the page's text and from the stylesheet: a `::before` or `::after` whose
// `content` holds a letter or a digit (its strings, `attr()` and counters) is read as text too. It
// is laid out for the reading as a span with the pseudo-element's own computed style, in its
// place, and the pseudo-element itself is put out of the way meanwhile (the cold read of PR 505,
// round 1, finding 12). The stylesheet generates no such text today, only a middle dot.
//
// What this does not see: lettering drawn into pixels, by an image, a canvas, a background image
// or a video. Reading that would take reading the pixels, which this does not do.
//
// What may be painted over a photograph, each over the photographs of its own scene and no other
// (the cold read of PR 505, round 1, finding 13: text anywhere under the band passed over any
// photograph at all):
//   · the open book's dated ticket and its Close (`.book-ticket`), over the open book's picture,
//     which it hangs over on the page and on a spread whose register scrolls, as B3 draws it;
//   · the band (`.imprint-band`, and its next-match line), over the open book's picture and the
//     wall's landscape, which both run under it;
//   · on the desk's wall the provenance line, which stands on the band's own panel there, over the
//     wall's landscape;
//   · the desk wall's placards (`.wall-placard`), over the wall's landscape behind them, which Beni
//     kept ("Keep them", 21 Dec 2026).
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { launchBrowser, openPage } from './evidence.mjs'
import { chooseWeeks, matrixAnchor, readSnapshot } from '../../scripts/evidence-weeks.mjs'

// Each pair: what may be painted, and the photographs it may be painted over.
const BOOK = '.opened-book', WALL = '.wall-photographs'
export const ALLOWED = [
  ['.book-ticket', BOOK],
  ['.imprint-band', `${BOOK}, ${WALL}`],
  ['.next-line', `${BOOK}, ${WALL}`],
  ["html[data-band='wall'] .provenance", WALL],
  ['.wall-placard', WALL],
]
export const SIZES = [[360, 800], [390, 844], [390, 400], [700, 900], [1000, 900], [1000, 400], [1280, 800], [1440, 900], [1440, 560], [1920, 1080]]

/** In the page: every word painted over a photograph, by the photograph's box and the word's host. */
function paintedOver(allowed) {
  const clipped = (element) => {
    const own = element.getBoundingClientRect()
    let box = { l: own.left, t: own.top, r: own.right, b: own.bottom }
    for (let at = element; at && at !== document.documentElement; at = at.parentElement) {
      const style = getComputedStyle(at)
      if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0 || style.clipPath === 'inset(50%)') return null
      if (at !== element && style.display !== 'contents' && style.overflow !== 'visible') {
        const clip = at.getBoundingClientRect()
        box = { l: Math.max(box.l, clip.left), t: Math.max(box.t, clip.top), r: Math.min(box.r, clip.right), b: Math.min(box.b, clip.bottom) }
      }
    }
    return box.r - box.l > 1 && box.b - box.t > 1 ? box : null
  }
  const meets = (a, b) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > 1 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 1
  // The stylesheet's words: each `::before` and `::after` whose content has a letter or a digit is
  // laid out as a span with its own computed style, in its place, while the pseudo-element is off.
  const spoken = (content, element) => [...content.matchAll(/"((?:[^"\\]|\\.)*)"|attr\(\s*([^)\s]+)\s*\)|counters?\([^)]*\)/g)]
    .map(([token, string, name]) => string !== undefined ? string.replace(/\\(.)/g, '$1') : name ? element.getAttribute(name) ?? '' : '0').join('')
  const off = document.createElement('style')
  off.textContent = "[data-no-words-before]::before { content: none !important } [data-no-words-after]::after { content: none !important }"
  const generated = []
  for (const element of document.body.querySelectorAll('*')) {
    if (element.closest('script, style, svg')) continue
    for (const which of ['before', 'after']) {
      const style = getComputedStyle(element, '::' + which), text = spoken(style.content, element)
      if (!/[\p{L}\p{N}]/u.test(text)) continue
      const span = document.createElement('span')
      for (const property of style) span.style.setProperty(property, style.getPropertyValue(property))
      span.style.setProperty('content', 'normal')
      span.dataset.generated = '::' + which
      span.textContent = text
      generated.push([element, which, span])
    }
  }
  for (const [element, which, span] of generated) { element.setAttribute('data-no-words-' + which, ''); which === 'before' ? element.prepend(span) : element.append(span) }
  if (generated.length) document.head.append(off)
  const named = (host) => host.dataset.generated ? (host.parentElement.className || host.parentElement.tagName) + host.dataset.generated : host.className || host.tagName
  // An open book covers the page: only what is drawn over it, the book and the band, is read then.
  const book = document.querySelector('.opened-book')
  const photographs = [...document.querySelectorAll('picture')]
    .filter((picture) => (!book || book.contains(picture)) && picture.querySelector('img')?.naturalWidth)
    .map((picture) => ({ picture, box: clipped(picture), at: picture.parentElement.className.split(' ')[0] || picture.parentElement.tagName }))
    .filter((photograph) => photograph.box)
  const found = [], allowedSeen = new Set()
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  while (walk.nextNode()) {
    const text = walk.currentNode, host = text.parentElement
    if (!text.textContent.trim() || host.closest('script, style')) continue
    if (book && !book.contains(host) && !host.closest('.imprint-band')) continue
    const style = getComputedStyle(host), seen = style.display === 'contents' ? null : clipped(host)
    if (style.display !== 'contents' && !seen) continue
    if (style.color === 'transparent' || /rgba\(.*, 0\)$/.test(style.color)) continue
    const range = document.createRange()
    range.selectNodeContents(text)
    for (const line of range.getClientRects()) {
      // The line as far as it is seen: a heading scrolled under the register's edge is cut there.
      const box = seen ? { l: Math.max(line.left, seen.l), t: Math.max(line.top, seen.t), r: Math.min(line.right, seen.r), b: Math.min(line.bottom, seen.b) }
        : { l: line.left, t: line.top, r: line.right, b: line.bottom }
      for (const photograph of photographs) {
        if (!meets(box, photograph.box)) continue
        const kept = allowed.find(([name, over]) => host.closest(name) && photograph.picture.closest(over))
        if (kept) { allowedSeen.add(kept[0] + ' over ' + photograph.at); continue }
        found.push(`${photograph.at} <- ${named(host)}: ${text.textContent.trim().slice(0, 40)}`)
      }
    }
  }
  return { photographs: photographs.length, generated: generated.length, found: [...new Set(found)], allowed: [...allowedSeen], fits: document.documentElement.scrollWidth === innerWidth }
}

async function settle(page) {
  // Every photograph is fetched now and decoded, so none is read before it is painted.
  await page.evaluate(async () => {
    for (const image of document.querySelectorAll('picture img')) image.loading = 'eager'
    await Promise.all([...document.querySelectorAll('picture img')].map((image) => image.decode().catch(() => {})))
    await document.fonts.ready
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
  })
}

export async function proveNoWordsOnPhotographs(browser, origin, { weeks, quiet, sizes = SIZES, themes = ['light', 'dark'], clock = null }) {
  const jobs = []
  for (const theme of themes) for (const [width, height] of sizes) {
    for (const week of weeks) {
      jobs.push({ theme, width, height, surface: 'week ' + week, url: `${origin}/?lens=poster&date=${week}` })
      jobs.push({ theme, width, height, surface: 'book ' + week, url: `${origin}/?lens=poster&date=${week}` })
    }
    jobs.push({ theme, width, height, surface: 'quiet', url: `${origin}/?lens=poster&date=${quiet}` })
    jobs.push({ theme, width, height, surface: 'table', url: `${origin}/?tab=table&lens=poster` })
  }
  const rows = []
  const run = async (job) => {
    const { context, page, errors } = await openPage(browser, job.url, job.theme, job.width, {
      waitUntil: 'load', clock, beforeLoad: () => localStorage.setItem('kickoff-motion', 'off') })
    try {
      await page.setViewport({ width: job.width, height: job.height, deviceScaleFactor: 1 })
      await settle(page)
      if (job.surface.startsWith('book')) {
        await page.evaluate(() => document.querySelector('[data-position="center"] .rack-face-hit').click())
        await page.waitForSelector('.opened-book', { timeout: 10_000 })
        await new Promise((done) => setTimeout(done, 450))
        await settle(page)
      }
      rows.push({ ...job, ...await page.evaluate(paintedOver, ALLOWED), errors })
    } catch (error) {
      rows.push({ ...job, error: String(error) })
    } finally { await context.close() }
  }
  await Promise.all(Array.from({ length: 6 }, async () => { for (let job; (job = jobs.shift());) await run(job) }))
  rows.sort((a, b) => a.surface.localeCompare(b.surface) || a.theme.localeCompare(b.theme) || a.width - b.width || a.height - b.height)
  return rows
}

export function summarise(rows) {
  const failures = rows.flatMap((row) => [
    ...(row.error ? [`${row.surface} ${row.theme} ${row.width}x${row.height}: ${row.error}`] : []),
    ...(row.found ?? []).map((word) => `${row.surface} ${row.theme} ${row.width}x${row.height}: ${word}`),
    ...(!row.error && !row.photographs ? [`${row.surface} ${row.theme} ${row.width}x${row.height}: no photograph was painted`] : []),
  ])
  const allowed = [...new Set(rows.flatMap((row) => row.allowed ?? []))].sort()
  return { views: rows.length, photographs: rows.reduce((sum, row) => sum + (row.photographs ?? 0), 0), sideways: rows.filter((row) => row.fits === false).length, allowed, failures }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isMain) {
  const [origin = 'http://127.0.0.1:5173', out] = process.argv.slice(2)
  const { fixtures, window } = readSnapshot(fileURLToPath(new URL('../..', import.meta.url)))
  const weeks = chooseWeeks(fixtures, window)
  assert.ok(weeks.quiet?.monday, 'the snapshot holds no quiet week')
  const browser = await launchBrowser()
  try {
    // The anchor's week, which the browser matrix reads too; the heaviest week, whose five slides
    // or more hang the desk's wall from 1280 px; and the quiet week the snapshot holds.
    const rows = await proveNoWordsOnPhotographs(browser, origin, {
      weeks: [...new Set([matrixAnchor(window, weeks), weeks.heavy.monday])], quiet: weeks.quiet.monday,
      clock: process.env.NO_WORDS_CLOCK ? Date.parse(process.env.NO_WORDS_CLOCK) : null })
    const summary = summarise(rows)
    if (out) writeFileSync(out, JSON.stringify({ origin, clock: process.env.NO_WORDS_CLOCK ?? null, summary, rows }, null, 1))
    console.log(JSON.stringify(summary, null, 1))
    if (summary.failures.length) process.exitCode = 1
  } finally {
    // A browser that lingers after its last page must not hold the run: its receipt is written.
    await Promise.race([browser.close(), new Promise((done) => setTimeout(done, 5000))])
    process.exit()
  }
}
