// Back and Forward in the Next app, step by step beside the Vite app (issue 360).
// Browser-only: nothing here ships.
//
// Usage, from the repo root, against two production servers of one checkout:
//   node web/scripts/back-forward.mjs [receipt.json]
// Env: KICKOFF_VITE_ORIGIN (default http://127.0.0.1:5282), KICKOFF_NEXT_ORIGIN (http://127.0.0.1:5275),
//      KICKOFF_GALLERY_ORIGIN (a Next server with an open gallery, such as the stub catalog's; none by default),
//      BACK_SIZE (1440x900), BACK_NOW (an instant; default an hour after the snapshot's sync), CHROME_PATH.
//
// Each journey is the same clicks, keys and history presses in both apps. After every step the page is
// read: the address with its fragment, the tab, the lens, the week, the filters, the league and its
// leader, the open book with the history entry that names it, and what has focus. It exits 1 if a step
// reads differently in the two apps, or if either console says anything.
//
// The public site has no open gallery to stand beside, so a walk through one is held to itself: Back
// and Forward must each show what was there when the reader left that entry.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import puppeteer from 'puppeteer-core'

const origins = {
  vite: process.env.KICKOFF_VITE_ORIGIN ?? 'http://127.0.0.1:5282',
  next: process.env.KICKOFF_NEXT_ORIGIN ?? 'http://127.0.0.1:5275',
}
const [width, height] = (process.env.BACK_SIZE ?? '1440x900').split('x').map(Number)
const synced = JSON.parse(readFileSync(new URL('../../src/data/meta.json', import.meta.url), 'utf8')).lastSyncAt
const now = Date.parse(process.env.BACK_NOW ?? new Date(Date.parse(synced) + 3600e3).toISOString())
const chrome = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

const tab = name => ['click', `${name} tab`, `nav[aria-label="Primary"] >>> ${name}`]
const lens = name => ['lens', `${name} lens`, `${width < 1280 ? '.display-menu' : '.lens-switch'} >>> ${name}`]
const filters = ['click', 'Filters', '.week-filters']
const filter = name => ['click', `${name} filter`, `.filter-panel >>> ${name}`]
const back = ['back', 'Back'], forward = ['forward', 'Forward']
const key = name => ['key', name, name]
const focus = selector => ['focus', `focus ${selector}`, selector]

const journeys = {
  // The steps of the issue, word for word.
  'issue 360': ['/?lens=ledger&only=pl,uel&date=2026-11-25#read', tab('Table'), ['click', 'Premier League', '[data-league="pl"]'], back, forward],
  // The same staleness with no history press: a lens change mounts the page again.
  'a filter, then a lens': ['/?date=2026-11-25', filters, filter('La Liga'), lens('Ledger'), tab('Table'), back, lens('Poster')],
  'a week, then the Table': ['/#read', ['click', 'Next week', '.week-next'], ['click', 'Next week', '.week-next'], tab('Table'), back, lens('Ledger'), forward, back],
  'an open book': ['/?only=pl,laliga,bundesliga,seriea,ligue1,ucl,uel#read', focus('[data-position="center"] .rack-face-hit'), key('Enter'), back, forward, tab('Table'), back, key('Escape'), forward, back],
  'Moments and back': ['/?only=pl&lens=ledger#read', tab('Moments'), back, forward, tab('Table'), ['click', 'Serie A', '[data-league="seriea"]'], back, back, forward, forward],
  // No pointer: through the band and the wall's controls, into a book and out of it again.
  'the keyboard alone': ['/#read', ...Array(18).fill(key('Tab')), focus('[data-position="center"] .rack-face-hit'), key('Enter'), key('Tab'), key('Tab'), back, forward, key('Escape'), key('Tab'), key('ArrowRight')],
  'a malformed address': ['/?only=pl&only=laliga&lens=nope&date=2026-99-99&league=%zz&x=1&x=2#a%20b', tab('Table'), ['click', 'Ligue 1', '[data-league="ligue1"]'], back, forward],
}

const watch = id => ['click', `watch ${id}`, `main a[href*="watch=${id}"]`]
const gallery = ['/?tab=moments&only=pl&lens=ledger&league=laliga#read',
  watch('stub-fenway-one'), watch('stub-title-fenway'), back, back, forward, forward, tab('Table'), back, tab('Fixtures'), back, back, forward, forward]

function pin({ at }) {
  const Real = Date, shift = at - Real.now()
  globalThis.Date = class extends Real {
    constructor(...args) { if (args.length) super(...args); else super(Real.now() + shift) }
    static now() { return Real.now() + shift }
  }
  localStorage.setItem('kickoff-motion', 'off')
}
function read() {
  const text = node => node?.textContent?.replace(/\s+/g, ' ').trim() ?? null
  const one = selector => document.querySelector(selector)
  // As shown: the Next app's theme and motion buttons hold both of their labels, and hide one.
  const name = node => !node || node === document.body ? 'the page' : node.getAttribute('aria-label') ?? node.innerText.replace(/\s+/g, ' ').trim().slice(0, 60)
  const book = history.state && typeof history.state === 'object' ? history.state.kickoffBook ?? null : null
  return {
    address: location.pathname + location.search + location.hash,
    tab: text(one('nav[aria-label="Primary"] [aria-current="page"]')),
    lens: document.documentElement.dataset.lens,
    week: text(one('.week-range')),
    filters: one('.week-filters')?.getAttribute('aria-label') ?? null,
    shown: [...document.querySelectorAll('.filter-toggle[aria-pressed="true"]')].map(text).join(', ') || null,
    league: one('[data-league][aria-pressed="true"]')?.dataset.league ?? null,
    leader: text(one('[data-table="mobile"] .register-row')),
    centre: one('[data-position="center"][data-date]')?.dataset.date ?? null,
    open: !!one('.opened-book'), entry: book,
    heading: text(one('main h2')),
    focus: name(document.activeElement),
  }
}

async function walk(browser, app, [address, ...steps], origin = origins[app]) {
  const context = await browser.createBrowserContext()
  const page = await context.newPage()
  const logs = []
  page.on('console', message => { if (['error', 'warn', 'assert'].includes(message.type())) logs.push(message.text()) })
  page.on('pageerror', error => logs.push(String(error)))
  await page.setViewport({ width, height, deviceScaleFactor: 1 })
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  await page.evaluateOnNewDocument(pin, { at: now })
  // Still is the same reading twice, a fifth of a second apart, and never the first one after a step.
  const settled = async () => {
    let last = null
    for (let tries = 0; tries < 50; tries++) {
      await new Promise(resolve => setTimeout(resolve, 200))
      const state = await page.evaluate(read)
      if (last && JSON.stringify(last) === JSON.stringify(state)) return state
      last = state
    }
    throw new Error(`${app} did not settle at ${address}`)
  }
  const seen = []
  await page.goto(origin + address, { waitUntil: 'networkidle0', timeout: 60_000 })
  seen.push({ step: 'open ' + address, ...await settled() })
  for (const [kind, label, target] of steps) {
    if (kind === 'back' || kind === 'forward') await page.evaluate(way => history[way](), kind)
    else if (kind === 'key') await page.keyboard.press(target)
    else {
      // Under 1280 px the lens is in the Display menu: open it, choose, and close it again.
      const menu = kind === 'lens' && width < 1280
      if (menu) await page.click('.display-button')
      const handle = await page.evaluateHandle(wanted => {
        const [scope, name] = wanted.split(' >>> ')
        if (!name) return document.querySelector(scope)
        return [...document.querySelectorAll(scope + ' button')].find(node => node.textContent.replace(/\s+/g, ' ').trim().endsWith(name)) ?? null
      }, target)
      const element = handle.asElement()
      assert.ok(element, `${app}: nothing to press for ${label}`)
      if (kind === 'focus') await element.focus()
      else await element.click().catch(error => { throw new Error(`${app} at ${width} px: ${label} cannot be pressed`, { cause: error }) })
      if (menu) await page.keyboard.press('Escape')
    }
    seen.push({ step: label, ...await settled() })
  }
  await context.close()
  return { seen, logs }
}

const browser = await puppeteer.launch({ executablePath: chrome, headless: true })
let results, opened
try {
  results = await Promise.all(Object.entries(journeys).map(async ([name, journey]) => {
    const [vite, next] = await Promise.all([walk(browser, 'vite', journey), walk(browser, 'next', journey)])
    return { name, vite, next }
  }))
  if (process.env.KICKOFF_GALLERY_ORIGIN) opened = await walk(browser, 'next', gallery, process.env.KICKOFF_GALLERY_ORIGIN)
} finally { await browser.close() }

const faults = []
let steps = 0
for (const { name, vite, next } of results) {
  for (const [i, was] of vite.seen.entries()) {
    steps++
    for (const part of Object.keys(was)) {
      if (was[part] !== next.seen[i][part]) faults.push(`${name}, step ${i} (${was.step}): ${part} is ${JSON.stringify(next.seen[i][part])}, and in Vite ${JSON.stringify(was[part])}`)
    }
  }
  for (const [app, walked] of [['vite', vite], ['next', next]]) for (const log of walked.logs) faults.push(`${name}: the ${app} console says ${log}`)
}
if (opened) {
  // The browser's own list of entries, kept beside the page's: what each showed when it was left.
  const { focus: _, ...first } = opened.seen[0]
  const entries = [first]
  let at = 0
  for (const [i, { focus: __, ...state }] of opened.seen.entries()) {
    if (i === 0) continue
    steps++
    if (state.step === 'Back' || state.step === 'Forward') {
      at += state.step === 'Back' ? -1 : 1
      for (const part of Object.keys(state)) {
        if (part !== 'step' && state[part] !== entries[at][part]) faults.push(`the open gallery, step ${i} (${state.step}): ${part} is ${JSON.stringify(state[part])}, and was ${JSON.stringify(entries[at][part])}`)
      }
    } else entries.splice(++at, Infinity, state)
  }
  for (const log of opened.logs) faults.push(`the open gallery: the console says ${log}`)
}
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify({ size: `${width}x${height}`, now: new Date(now).toISOString(), origins, results, gallery: opened, faults }, null, 2) + '\n')
for (const fault of faults) console.log('FAULT ' + fault)
console.log(faults.length ? `${faults.length} faults in ${steps} steps` : `Back and Forward agree: ${results.length + (opened ? 1 : 0)} journeys, ${steps} steps`)
// Said outright: after a page has played a video Node can wait for ever on a browser that has closed.
process.exit(faults.length ? 1 : 0)
