// The first seconds of a cold load on a slow connection, in the Vite app and in the Next one:
// what each animation frame draws where the gallery wall hangs, every layout shift, and every
// picture asked for. Browser-only instrumentation: nothing here ships.
//
// Usage, from the repo root, against two production servers of one checkout:
//   node web/scripts/first-wall.mjs <outDir>
// Env: KICKOFF_VITE_ORIGIN (default http://127.0.0.1:5282), KICKOFF_NEXT_ORIGIN (http://127.0.0.1:5275),
//      FIRST_QUERY (default the page with no address), FIRST_SIZES (default 390x900,1000x900,1440x900),
//      FIRST_THEME (dark), FIRST_MOTION (off, which also asks for reduced motion; stopped, the
//      page's own Stop motion alone; or on), FIRST_RUNS (1),
//      FIRST_NOW (an instant; default an hour after the snapshot's sync), CHROME_PATH.
//
// The connection is the one the cutover brief names: 100 ms of delay, 500 KB/s down, and a processor
// slowed four times. Every load is a new browser context, so nothing is in the cache. Loads run one at
// a time: two at once would share the processor, and the times would be each other's.
//
// A frame is read by the page itself, once an animation frame from the first: whether the Rack's faces
// are drawn, and the box of the stage (the wall, or the dark ground that stands in for it). The receipt
// says when the app took the page over (`hung`, the first frame with a wall in the document, or
// `settled` where none hangs). The pictures beside it are the browser's own screencast.
//
// It exits 1 if, in a window and week that hang the wall, a frame of the Next app draws the Rack, the
// stage's height is not the wall's, one shift is larger than the largest of the Vite app's at the same
// size (the web faces' arrival has its own limit, below), or the two apps do not ask for the same
// pictures once each.
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import puppeteer from 'puppeteer-core'

const outDir = process.argv[2]
assert.ok(outDir, 'Pass an output directory')
mkdirSync(outDir, { recursive: true })
const origins = {
  vite: process.env.KICKOFF_VITE_ORIGIN ?? 'http://127.0.0.1:5282',
  next: process.env.KICKOFF_NEXT_ORIGIN ?? 'http://127.0.0.1:5275',
}
const query = process.env.FIRST_QUERY ?? ''
const sizes = (process.env.FIRST_SIZES ?? '390x900,1000x900,1440x900').split(',').map(size => size.split('x').map(Number))
const theme = process.env.FIRST_THEME ?? 'dark'
const motion = process.env.FIRST_MOTION ?? 'off'
const runs = Number(process.env.FIRST_RUNS ?? 1)
const synced = JSON.parse(readFileSync(new URL('../../src/data/meta.json', import.meta.url), 'utf8')).lastSyncAt
const now = Date.parse(process.env.FIRST_NOW ?? new Date(Date.parse(synced) + 3600e3).toISOString())
const chrome = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
/** How long a load is watched after the app has the page and its pictures: the last shift is long past. */
const AFTER = 1500

// Runs in the page before any script of its own.
function watch({ at, chosenTheme, chosenMotion }) {
  const Real = Date, shift = at - Real.now()
  globalThis.Date = class extends Real {
    constructor(...args) { if (args.length) super(...args); else super(Real.now() + shift) }
    static now() { return Real.now() + shift }
  }
  localStorage.setItem('kickoff-theme', chosenTheme)
  localStorage.setItem('kickoff-motion', chosenMotion)
  const seen = window.firstSeconds = { frames: [], shifts: [] }
  const name = node => !node ? 'gone' : node.nodeType !== 1 ? '#text in ' + name(node.parentElement)
    : node.tagName.toLowerCase() + (typeof node.className === 'string' && node.className ? '.' + node.className.split(/\s+/)[0] : '')
  new PerformanceObserver(list => {
    for (const entry of list.getEntries()) seen.shifts.push({ at: Math.round(entry.startTime), value: entry.value, input: entry.hadRecentInput,
      sources: entry.sources.map(source => name(source.node) + ' ' + [source.previousRect, source.currentRect].map(r => [r.x, r.y, r.width, r.height].map(Math.round).join(',')).join(' > ')) })
  }).observe({ type: 'layout-shift', buffered: true })
  const box = node => { const r = node.getBoundingClientRect(); return [r.left, r.top + scrollY, r.width, r.height].map(n => Math.round(n * 100) / 100) }
  const look = time => {
    const rack = document.querySelector('.rack-faces')
    const wall = document.querySelector('.gallery-wall')
    const region = document.querySelector('.poster-rack')
    // Drawn is laid out with a box, and not hidden: what a reader sees, whatever the document holds.
    const drawn = node => !!node && node.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && node.getBoundingClientRect().height > 0
    const controls = document.querySelector('.rack-controls')
    const week = document.querySelector('.week-row')
    const state = JSON.stringify({
      rack: drawn(rack) && [...rack.querySelectorAll('.rack-slide')].some(drawn), wall: wall ? box(wall) : null, region: region ? box(region) : null,
      controls: controls ? box(controls) : null, week: week ? box(week) : null,
    })
    if (seen.last !== state) { seen.last = state; seen.frames.push({ at: Math.round(time), ...JSON.parse(state) }) }
    requestAnimationFrame(look)
  }
  requestAnimationFrame(look)
}

async function load(browser, app, [width, height], run) {
  const context = await browser.createBrowserContext()
  const page = await context.newPage()
  const logs = []
  page.on('console', message => { if (['error', 'warn', 'assert'].includes(message.type())) logs.push(message.text()) })
  page.on('pageerror', error => logs.push(String(error)))
  const pictures = []
  page.on('request', request => {
    const url = new URL(request.url())
    if (/\/photographs\//.test(url.pathname)) pictures.push(url.pathname.split('/').pop())
  })
  await page.setViewport({ width, height, deviceScaleFactor: 1 })
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: motion === 'off' ? 'reduce' : 'no-preference' }])
  await page.evaluateOnNewDocument(watch, { at: now, chosenTheme: theme, chosenMotion: motion === 'on' ? 'on' : 'off' })
  const client = await page.createCDPSession()
  await client.send('Network.enable')
  await client.send('Network.emulateNetworkConditions', { offline: false, latency: 100, downloadThroughput: 500 * 1024, uploadThroughput: 500 * 1024 })
  await client.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  const cast = []
  client.on('Page.screencastFrame', frame => {
    cast.push({ at: frame.metadata.timestamp, data: frame.data })
    void client.send('Page.screencastFrameAck', { sessionId: frame.sessionId }).catch(() => {})
  })
  await client.send('Page.startScreencast', { format: 'jpeg', quality: 70, everyNthFrame: 1 })
  await page.goto(origins[app] + '/' + query, { waitUntil: 'networkidle0', timeout: 60_000 })
  await page.evaluate(() => document.fonts.ready)
  await new Promise(resolve => setTimeout(resolve, AFTER))
  const seen = await page.evaluate(() => ({ ...window.firstSeconds, origin: performance.timeOrigin,
    paint: Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? -1), slides: document.querySelectorAll('.rack-marker').length,
    faces: performance.getEntriesByType('resource').filter(entry => entry.name.includes('/fonts/')).map(entry => ({ at: Math.round(entry.responseEnd), name: entry.name.split('/').pop() })),
    overflow: document.documentElement.scrollWidth - innerWidth }))
  await client.send('Page.stopScreencast')
  await context.close()

  const hung = seen.frames.find(frame => frame.wall)
  const dir = path.join(outDir, `${app}-${width}x${height}-run${run}`)
  rmSync(dir, { recursive: true, force: true }) // this load's own frames, from an earlier run
  mkdirSync(dir, { recursive: true })
  cast.forEach((frame, i) => writeFileSync(path.join(dir, `${String(i).padStart(3, '0')}-${String(Math.max(0, Math.round(frame.at * 1000 - seen.origin))).padStart(5, '0')}ms.jpg`), Buffer.from(frame.data, 'base64')))
  const counts = {}
  for (const picture of pictures) counts[picture] = (counts[picture] ?? 0) + 1
  return {
    app, width, height, run, firstPaint: seen.paint, slides: seen.slides, hungAt: hung?.at ?? null,
    rackFrames: seen.frames.filter(frame => frame.rack).map(frame => frame.at), frames: seen.frames, captured: cast.length,
    largestShift: Math.max(0, ...seen.shifts.map(shift => shift.value)), totalShift: seen.shifts.reduce((sum, shift) => sum + shift.value, 0),
    settledAt: seen.frames.at(-1).at, faces: seen.faces, shifts: seen.shifts, pictures: counts, overflow: seen.overflow, logs,
  }
}

const browser = await puppeteer.launch({ executablePath: chrome, headless: true })
const results = []
const faults = []
try {
  for (const size of sizes) for (let run = 1; run <= runs; run++) for (const app of ['vite', 'next']) results.push(await load(browser, app, size, run))
} finally { await browser.close() }

const round = value => Number(value.toFixed(4))
// The Next app paints before the web faces have come, and the Vite app after, so in Next a few words
// settle by 3 to 5 px as they arrive, at every size and on main too. Such a shift comes before the app
// has the page and within a tenth of a second of a face. It is printed by itself and has its own limit.
const FACES = .0005
const arrival = (result, shift) => shift.at < (result.hungAt ?? result.settledAt) && result.faces.some(face => shift.at >= face.at && shift.at - face.at <= 100)
const largest = shifts => Math.max(0, ...shifts.map(shift => shift.value))
for (const [width, height] of sizes) {
  const of = app => results.filter(result => result.app === app && result.width === width && result.height === height)
  const limit = Math.max(...of('vite').map(result => result.largestShift))
  const wall = of('vite')[0].frames.at(-1).wall
  for (const result of results.filter(item => item.width === width && item.height === height)) {
    console.log(JSON.stringify({ app: result.app, size: `${width}x${height}`, run: result.run, firstPaint: result.firstPaint, hungAt: result.hungAt,
      rackDrawnFrom: result.rackFrames[0] ?? null, largestShift: round(largest(result.shifts.filter(shift => !arrival(result, shift)))), facesShift: round(largest(result.shifts.filter(shift => arrival(result, shift)))), totalShift: round(result.totalShift),
      pictures: Object.values(result.pictures).reduce((sum, n) => sum + n, 0), overflow: result.overflow, console: result.logs.length }))
  }
  for (const result of of('next')) {
    const at = `${width}x${height}, run ${result.run}`
    if (result.overflow !== 0) faults.push(`${at}: the page is ${result.overflow} px wider than its window`)
    if (result.logs.length) faults.push(`${at}: the console says ${result.logs.join(' | ')}`)
    if (!wall) continue
    if (result.rackFrames.length) faults.push(`${at}: the Rack is drawn at ${result.rackFrames[0]} ms`)
    for (const shift of result.shifts) {
      const faces = arrival(result, shift)
      if (shift.value > (faces ? Math.max(FACES, limit) : limit)) faults.push(`${at}: a shift of ${round(shift.value)} at ${shift.at} ms, over ${faces ? 'the limit for faces arriving' : `Vite's largest, ${round(limit)}`}: ${shift.sources.join('; ')}`)
    }
    const before = result.frames.filter(frame => !frame.wall && frame.controls)
    // The stage runs from the region's head to the controls under it.
    for (const frame of before) {
      const stage = Math.round((frame.controls[1] - frame.region[1]) * 100) / 100
      if (stage !== wall[3] || frame.region[1] !== wall[1]) faults.push(`${at}: at ${frame.at} ms the stage is ${stage} px at ${frame.region[1]}, and the wall is ${wall[3]} px at ${wall[1]}`)
    }
    const vite = of('vite')[0].pictures
    const names = [...new Set([...Object.keys(vite), ...Object.keys(result.pictures)])].sort()
    for (const name of names) if (vite[name] !== result.pictures[name]) faults.push(`${at}: ${name} is asked for ${result.pictures[name] ?? 0} times, and by Vite ${vite[name] ?? 0}`)
    for (const [name, count] of Object.entries(result.pictures)) if (count > 1) faults.push(`${at}: ${name} is asked for ${count} times`)
  }
}
writeFileSync(path.join(outDir, 'first-wall.json'), JSON.stringify({ query, theme, motion, now: new Date(now).toISOString(), origins, results, faults }, null, 2) + '\n')
for (const fault of faults) console.log('FAULT ' + fault)
console.log(faults.length ? `${faults.length} faults` : 'The first wall holds')
process.exitCode = faults.length ? 1 : 0
