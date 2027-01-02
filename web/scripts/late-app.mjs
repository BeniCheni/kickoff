// What a reader at the gallery wall's sizes sees of the Next app when its scripts fail, or are slow. Where
// the wall will hang, the server's Rack is put away under the wall's dark stage, and only the app can hang
// the wall: if the app does not come, the Rack's books are shown in the stage's own room (web/app/boot.ts,
// web/app/globals.css), so nothing under or over them moves. Browser-only: nothing here ships.
//
// Usage, from the repo root, after `npm --prefix web run build`:
//   node web/scripts/late-app.mjs [receipt.json]
// Env: LATE_NOW (an instant; default an hour after the snapshot's sync), LATE_NEXT (a checkout to take
//      `web/.next` from; default this one), LATE_SIZES (default 390x844,1440x900), LATE_FILES (off: do not
//      fail each script file in turn), LATE_SCRIPTS (one load at each size and no other, its scripts let go at
//      this many ms), LATE_SHOTS (a folder for a picture of each load as it ends, and of the
//      books in the stage's room), LATE_PLANT (a fault which must be found: move pushes the week row down by
//      4 px half a second after the books are shown; wall keeps the wall unseen in its place; early shows
//      the books two seconds before the limit; books keeps them unseen in their place), CHROME_PATH.
//
// Every load is on the cutover brief's slow connection, in a new browser context. Each animation frame says
// what is drawn where the wall hangs, and when the Rack and the wall came into the document is kept apart
// from that: a wall that is there and not drawn is no wall. It exits 1 if, in any load, the stage is left
// empty, or anything moves: one layout shift is a fault. It also exits 1 if the books are drawn in a load
// whose app had the page inside ten seconds, or are not drawn at ten seconds in one whose app did not; if
// books once shown are taken away by anything but the wall; or if the app, when it comes, finds an error or
// leaves something of the server's behind. Whether the app was in time is read from the app's own word
// (`ownedAt`) and not from when its scripts were let go, since a slow machine can need the two seconds
// between eight and ten: the script then says so, and holds that load to the rule for a late one. An app
// that had the page within half a second after the limit may come with no books drawn before its wall, but
// only if no frame between the two drew the page: one that did must show the books.
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import puppeteer from 'puppeteer-core'
import { chrome, freeze, instant, serve, slow, stop } from './frozen-apps.mjs'

const now = instant(process.env.LATE_NOW)
const LIMIT = 10_000
const sizes = (process.env.LATE_SIZES ?? '390x844,1440x900').split(',').map(size => size.split('x').map(Number))
const shots = process.env.LATE_SHOTS
if (shots) mkdirSync(shots, { recursive: true })
const plant = process.env.LATE_PLANT
if (plant && !['move', 'wall', 'early', 'books'].includes(plant)) throw new Error('LATE_PLANT is move, wall, early or books')
const letGo = process.env.LATE_SCRIPTS && Number(process.env.LATE_SCRIPTS)
/** Another window of the same wall, to change to and back from while the books are in the stage's room. */
const other = width => width < 600 ? [430, 900] : [1300, 800]
/** How long an empty stage may be seen once a script is known to have failed and the page is shown. */
const SOON = 500

function watch({ limit, plant }) {
  localStorage.setItem('kickoff-theme', 'dark')
  localStorage.setItem('kickoff-motion', 'off')
  const now = () => Math.round(performance.now())
  const seen = window.late = { frames: [], shifts: [], entered: {}, ownedAt: null, failedAt: null, headAt: null, heldTo: null, marked: false }
  document.addEventListener('kickoff:page-owned', () => { seen.ownedAt ??= now() })
  addEventListener('error', event => { if (event.target.tagName === 'SCRIPT') seen.failedAt ??= now() }, true)
  const name = node => !node ? 'gone' : node.nodeType !== 1 ? '#text in ' + name(node.parentElement)
    : node.tagName.toLowerCase() + (typeof node.className === 'string' && node.className ? '.' + node.className.split(/\s+/)[0] : '')
  // A shift in the half second after the window changes size is the window's own, and the browser says so.
  new PerformanceObserver(list => {
    for (const entry of list.getEntries()) if (!entry.hadRecentInput) seen.shifts.push({ at: Math.round(entry.startTime), value: entry.value,
      sources: entry.sources.map(source => name(source.node) + ' ' + [source.previousRect, source.currentRect].map(r => [r.x, r.y, r.width, r.height].map(Math.round).join(',')).join(' > ')) })
  }).observe({ type: 'layout-shift', buffered: true })
  const drawn = node => !!node && node.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && node.getBoundingClientRect().height > 0
  const look = time => {
    const at = Math.round(time)
    const faces = document.querySelector('.rack-faces'), wall = document.querySelector('.gallery-wall')
    if (faces) seen.entered.rack ??= at
    if (wall) seen.entered.wall ??= at
    // The head's scripts have run once there is a body.
    if (document.body) seen.headAt ??= at
    // And the page is shown once its typefaces have come (`data-faces`, web/app/boot.ts), whatever failed.
    if (document.body && !document.documentElement.hasAttribute('data-faces')) seen.heldTo ??= at
    const shows = !drawn(document.querySelector('.imprint-band')) ? 'nothing' : drawn(wall) ? 'wall' : !drawn(faces) ? 'neither' : [...faces.querySelectorAll('.rack-slide')].some(drawn) ? 'books' : 'stage'
    if (document.documentElement.hasAttribute('data-app-late')) seen.marked = true
    if (seen.frames.at(-1)?.shows !== shows) seen.frames.push({ at, shows, count: 0 })
    // The last frame that still showed this, and how many did.
    seen.frames.at(-1).till = at
    seen.frames.at(-1).count++
    requestAnimationFrame(look)
  }
  requestAnimationFrame(look)
  const parts = { wall: '.gallery-wall, .gallery-wall *', books: 'html[data-app-late] .rack-faces > *, html[data-app-late] .rack-faces > * *' }
  if (parts[plant]) {
    const unseen = new CSSStyleSheet()
    unseen.replaceSync(parts[plant] + ' { visibility: hidden !important; }')
    document.adoptedStyleSheets.push(unseen)
  }
  if (plant === 'move') setTimeout(() => Object.assign(document.querySelector('.week-row').style, { position: 'relative', top: '4px' }), limit + 500)
  if (plant === 'early') setTimeout(() => document.documentElement.setAttribute('data-app-late', ''), limit - 2000)
}
const settle = ms => new Promise(resolve => setTimeout(resolve, ms))

/** One load. `meet` says what becomes of each of the page's own script files: 'fail', or the ms at which it is let go, or nothing. */
async function load(browser, origin, size, name, meet, { until, resize } = {}) {
  const context = await browser.createBrowserContext()
  const page = await context.newPage()
  const logs = [], files = []
  page.on('console', message => { if (['error', 'warn', 'assert'].includes(message.type()) && !/Failed to load resource/.test(message.text())) logs.push(message.text()) })
  page.on('pageerror', error => logs.push(String(error)))
  await page.setViewport({ width: size[0], height: size[1] })
  await page.evaluateOnNewDocument(freeze, now)
  await page.evaluateOnNewDocument(watch, { limit: LIMIT, plant })
  const client = await page.createCDPSession()
  await slow(client)
  let began = Date.now()
  client.on('Fetch.requestPaused', async ({ requestId, request }) => {
    const file = request.url.split('/').pop()
    files.push(file)
    const fate = meet(file)
    if (typeof fate === 'number') await settle(Math.max(0, fate - (Date.now() - began)))
    await client.send(...fate === 'fail' ? ['Fetch.failRequest', { requestId, errorReason: 'BlockedByClient' }] : ['Fetch.continueRequest', { requestId }]).catch(() => {})
  })
  await client.send('Fetch.enable', { patterns: [{ urlPattern: '*/_next/static/*.js*' }] })
  began = Date.now()
  await page.goto(origin, { waitUntil: 'domcontentloaded' })
  const at = ms => settle(Math.max(0, ms - (Date.now() - began)))
  if (resize) {
    await at(resize)
    const [width, height] = other(size[0])
    await page.setViewport({ width, height })
    await settle(300)
    await page.setViewport({ width: size[0], height: size[1] })
  }
  const picture = async when => { if (shots) await page.screenshot({ path: path.join(shots, `${size.join('x')}-${name.replace(/[^a-z0-9]+/gi, '-')}-${when}.png`) }) }
  if (until > LIMIT + 1500) { await at(LIMIT + 1500); await picture('books') }
  await at(until ?? 3500)
  await picture('end')
  const seen = await page.evaluate(() => ({
    ...window.late,
    wall: document.querySelector('.poster-rack')?.dataset.wall ?? null, lateNow: document.documentElement.hasAttribute('data-app-late'),
    served: document.querySelectorAll('.poster-rack :is(script, [data-served], link[rel="preload"])').length, pictures: [...document.querySelectorAll('.rack-slide img')].filter(image => image.naturalWidth).length,
    overflow: document.documentElement.scrollWidth - innerWidth,
  }))
  await context.close()
  return { name, size: size.join('x'), ...seen, last: seen.frames.at(-1).shows, files: [...new Set(files)], logs }
}

const results = [], faults = []
const browser = await puppeteer.launch({ executablePath: chrome, headless: true })
try {
  const origin = await serve('next', now, process.env.LATE_NEXT && path.resolve(process.env.LATE_NEXT))
  const first = (result, shows) => result.frames.find(frame => frame.shows === shows)?.at ?? null
  const check = (result, holds, says) => { if (!holds) faults.push(`${result.size}, ${result.name}: ${says}; frames ${result.frames.map(frame => frame.shows + ' ' + frame.at).join(', ')}; the app had the page at ${result.ownedAt}`) }
  // True of every load: once the page is drawn so is the stage, the books or the wall, and nothing ever moves.
  const still = result => {
    check(result, !result.frames.some(frame => frame.shows === 'neither'), 'the page is drawn with neither stage, books nor wall')
    for (const shift of result.shifts) check(result, false, `a shift of ${Number(shift.value.toFixed(6))} at ${shift.at} ms: ${shift.sources.join('; ')}`)
    check(result, result.overflow === 0, `the page is ${result.overflow} px wider than its window`)
    results.push(result)
  }
  const came = result => {
    check(result, result.last === 'wall' && result.wall, 'the wall does not hang')
    check(result, !result.served && !result.lateNow, `the app left ${result.served} of the server's parts, or its mark`)
    check(result, !result.logs.length, `the console says ${result.logs.join(' | ')}`)
    const books = first(result, 'books')
    if (result.ownedAt !== null && result.ownedAt < LIMIT) check(result, books === null && !result.marked, 'the books are drawn first, and the app was in time')
    else {
      // An app that is starting as the time runs out keeps the browser busy past it, and can have the page before
      // any frame is drawn that could show the books: the reader goes from the stage to the wall, as on any load.
      const soon = result.ownedAt !== null && result.ownedAt < LIMIT + SOON
      const empty = result.frames.find(frame => frame.shows === 'stage' && frame.till > LIMIT + 50)
      if (soon) check(result, !empty, `the stage is drawn empty at ${empty?.till} ms, and the books were due at ${LIMIT}`)
      if (books !== null || !soon) {
        check(result, books >= LIMIT - 50 && books < LIMIT + SOON, `the books are shown at ${books} ms`)
        check(result, result.frames.filter(frame => frame.at > books).every(frame => frame.shows === 'wall'), 'the books are taken away before the wall hangs')
      }
    }
    still(result)
  }
  const given = result => {
    const books = first(result, 'books')
    check(result, result.last === 'books' && result.wall, "the books are not shown in the stage's room")
    check(result, result.pictures > 0, 'the books have no picture')
    // Due from the first script that failed, once the head's own scripts could hear of it and the page is shown.
    const due = Math.max(result.failedAt, result.headAt, result.heldTo)
    check(result, books !== null && result.heldTo !== null && books < due + SOON, `the books are shown at ${books} ms, and were due at ${due}`)
    check(result, !result.frames.some(frame => frame.at > books), 'the books do not stay')
    still(result)
  }
  // The longest first, so that none of them is left running alone at the end.
  const jobs = letGo ? sizes.map(size => async () => came(await load(browser, origin, size, `scripts come after ${letGo / 1000} s`, () => letGo, { until: letGo + 4500 }))) : [
    ...sizes.map(size => async () => came(await load(browser, origin, size, 'scripts come after 30 s', () => 30_000, { until: 33_500 }))),
    ...sizes.map(size => async () => came(await load(browser, origin, size, 'scripts come after 12 s', () => 12_000, { resize: 10_700, until: 15_500 }))),
    ...sizes.map(size => async () => {
      const result = await load(browser, origin, size, 'scripts come after 8 s', () => 8000, { until: 12_500 })
      if (result.ownedAt >= LIMIT) console.log(`${result.size}: this machine needed ${result.ownedAt - 8000} ms to start the app once it had its scripts, so the 8 s load is held to the rule for a late one`)
      came(result)
    }),
    ...sizes.map(size => async () => given(await load(browser, origin, size, 'every script fails', () => 'fail', { resize: 2000 }))),
    ...sizes.map(size => async () => {
      const result = await load(browser, origin, size, 'a normal load', () => {})
      came(result)
      if (process.env.LATE_FILES === 'off') return
      // Then each of the files that load asked for fails, alone.
      jobs.push(...result.files.map(file => async () => {
        const one = await load(browser, origin, size, `${file} fails`, asked => asked === file ? 'fail' : undefined)
        // A file the app asks for once it has the page is the app's to report; the page still has its wall.
        one.logs = one.logs.filter(log => !log.includes(file))
        if (one.ownedAt !== null) came(one); else given(one)
      }))
    }),
  ]
  // Five at a time: more would share the processor until a slow load is not the brief's.
  await Promise.all(Array.from({ length: 5 }, async () => { for (let job; (job = jobs.shift());) await job() }))
} finally {
  await browser.close()
  stop()
}
for (const result of results) console.log(result.size.padEnd(9), result.name.padEnd(28), result.frames.map(frame => `${frame.shows} ${frame.at}`).join(', ').padEnd(64), `largest shift ${Number(Math.max(0, ...result.shifts.map(shift => shift.value)).toFixed(6))}`)
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify({ now, limit: LIMIT, plant: plant ?? null, results, faults }, null, 2) + '\n')
for (const fault of faults) console.log('FAULT ' + fault)
console.log(faults.length ? `${faults.length} faults` : 'No stage is left empty, and nothing moves')
process.exit(faults.length ? 1 : 0)
