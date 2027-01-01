// The first seconds of a cold load on a slow connection, in the Vite app and in the Next one:
// what each animation frame draws where the gallery wall hangs, every layout shift, and every
// picture asked for. Browser-only instrumentation: nothing here ships.
//
// Usage, from the repo root, after `npm run build` at the root and in web/:
//   node web/scripts/first-wall.mjs <outDir>
// Env: FIRST_WEEKS (queries, apart by spaces; default the page with no address, a past week, and the
//      Premier League alone in that week, which is mostly too few books for a wall), FIRST_SIZES (default 390x900,1000x900,1440x900),
//      FIRST_THEME (dark), FIRST_MOTION (off, which also asks for reduced motion; stopped, the
//      page's own Stop motion alone; or on), FIRST_RUNS (1), FIRST_FACES (how the typefaces come: in time;
//      a number, that many ms late; refused; or never, asked for and not answered), FIRST_PLANT (1: move the
//      Next page's week row by 4 px as a typeface arrives, which must be a fault),
//      FIRST_NOW (an instant; default an hour after the snapshot's sync), FIRST_VITE and FIRST_NEXT
//      (checkouts to take `dist/` and `web/.next` from; default this one), CHROME_PATH.
//
// It serves both builds itself, and stops the Next server's clock and every page's at the one instant: with
// two clocks the server and the page would draw two different weeks. The connection is the one the cutover
// brief names: 100 ms of delay, 500 KB/s down, and a processor slowed four times. Every load is a new browser
// context, so nothing is in the cache. Loads run one at a time: two at once would share the processor, and
// the times would be each other's.
//
// A frame is read by the page itself, once an animation frame from the first: whether the Rack's faces
// are drawn, and the box of the stage (the wall, or the dark ground that stands in for it). The receipt
// says when the app took the page over (`hungAt`, the first frame with a wall in the document). The pictures
// beside it are the browser's own screencast.
//
// The wall should hang from 1280 px and under 600 px, in a week of five books or more with the Register. It
// exits 1 if, at any size and week, an app hangs a wall where none should hang or none where one should; one
// shift of the Next app is larger than the largest of the Vite app's at the same size and week, whatever
// moved; the two do not ask for the same pictures once each; the Next page is first painted no sooner than
// the Vite one, scrolls sideways or says anything in the console. Where a wall should hang, it also exits 1 if
// a frame of the Next app draws the Rack, or the stage is not where the wall will be and as tall.
import assert from 'node:assert/strict'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import puppeteer from 'puppeteer-core'
import { chrome, freeze, instant, serve, slow, stop } from './frozen-apps.mjs'

const outDir = process.argv[2]
assert.ok(outDir, 'Pass an output directory')
mkdirSync(outDir, { recursive: true })
const now = instant(process.env.FIRST_NOW)
const past = '?date=' + new Date(Date.parse(now) - 21 * 86400e3).toISOString().slice(0, 10)
const weeks = process.env.FIRST_WEEKS === undefined ? ['', past, past + '&only=pl'] : process.env.FIRST_WEEKS.split(' ')
const sizes = (process.env.FIRST_SIZES ?? '390x900,1000x900,1440x900').split(',').map(size => size.split('x').map(Number))
const theme = process.env.FIRST_THEME ?? 'dark'
const motion = process.env.FIRST_MOTION ?? 'off'
const faces = process.env.FIRST_FACES ?? 'in time'
const runs = Number(process.env.FIRST_RUNS ?? 1)
/** How long a load is watched after the app has the page and its pictures: the last shift is long past. */
const AFTER = 1500
/** Whether a window of this width hangs the wall in a week of this many books, the Register counted. */
const hangs = (width, slides) => slides >= 5 && (width >= 1280 || width < 600)

// Runs in the page before any script of its own.
function watch({ chosenTheme, chosenMotion, plant }) {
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
  if (plant) document.fonts.addEventListener('loadingdone', () => {
    const row = document.querySelector('.week-row')
    if (row && performance.getEntriesByName('first-contentful-paint').length) Object.assign(row.style, { position: 'relative', top: '4px' })
  })
}

async function load(browser, app, origin, week, [width, height], run) {
  const context = await browser.createBrowserContext()
  const page = await context.newPage()
  const logs = []
  page.on('console', message => {
    if (faces === 'refused' && /^Failed to load resource/.test(message.text()) && message.location().url?.includes('/fonts/')) return
    if (['error', 'warn', 'assert'].includes(message.type())) logs.push(message.text())
  })
  page.on('pageerror', error => logs.push(String(error)))
  const pictures = []
  page.on('request', request => {
    const url = new URL(request.url())
    if (/\/photographs\//.test(url.pathname)) pictures.push(url.pathname.split('/').pop())
  })
  await page.setViewport({ width, height, deviceScaleFactor: 1 })
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: motion === 'off' ? 'reduce' : 'no-preference' }])
  await page.evaluateOnNewDocument(freeze, now)
  await page.evaluateOnNewDocument(watch, { chosenTheme: theme, chosenMotion: motion === 'on' ? 'on' : 'off', plant: !!process.env.FIRST_PLANT && app === 'next' })
  const client = await page.createCDPSession()
  await slow(client)
  if (faces !== 'in time') {
    client.on('Fetch.requestPaused', async ({ requestId }) => {
      if (faces === 'never') return
      if (faces !== 'refused') await new Promise(resolve => setTimeout(resolve, Number(faces)))
      await client.send(...faces === 'refused' ? ['Fetch.failRequest', { requestId, errorReason: 'ConnectionRefused' }] : ['Fetch.continueRequest', { requestId }]).catch(() => {})
    })
    await client.send('Fetch.enable', { patterns: [{ urlPattern: '*/fonts/*' }] })
  }
  const cast = []
  client.on('Page.screencastFrame', frame => {
    cast.push({ at: frame.metadata.timestamp, data: frame.data })
    void client.send('Page.screencastFrameAck', { sessionId: frame.sessionId }).catch(() => {})
  })
  await client.send('Page.startScreencast', { format: 'jpeg', quality: 70, everyNthFrame: 1 })
  // A typeface that is never answered keeps the network busy and the page loading for good.
  if (faces === 'never') { await page.goto(origin + '/' + week, { waitUntil: 'domcontentloaded' }); await new Promise(done => setTimeout(done, 5_000)) }
  else { await page.goto(origin + '/' + week, { waitUntil: 'networkidle0', timeout: 60_000 }); await page.evaluate(() => document.fonts.ready) }
  await new Promise(resolve => setTimeout(resolve, AFTER))
  const seen = await page.evaluate(() => ({ ...window.firstSeconds, origin: performance.timeOrigin,
    paint: Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? -1), slides: document.querySelectorAll('.rack-marker').length,
    faces: performance.getEntriesByType('resource').filter(entry => entry.name.includes('/fonts/')).map(entry => ({ at: Math.round(entry.responseEnd), name: entry.name.split('/').pop() })),
    overflow: document.documentElement.scrollWidth - innerWidth }))
  await client.send('Page.stopScreencast')
  await context.close()

  const hung = seen.frames.find(frame => frame.wall)
  const dir = path.join(outDir, `${app}-${width}x${height}-${week.replace(/[^a-z0-9]+/gi, '-').slice(1) || 'this-week'}-run${run}`)
  rmSync(dir, { recursive: true, force: true }) // this load's own frames, from an earlier run
  mkdirSync(dir, { recursive: true })
  cast.forEach((frame, i) => writeFileSync(path.join(dir, `${String(i).padStart(3, '0')}-${String(Math.max(0, Math.round(frame.at * 1000 - seen.origin))).padStart(5, '0')}ms.jpg`), Buffer.from(frame.data, 'base64')))
  const counts = {}
  for (const picture of pictures) counts[picture] = (counts[picture] ?? 0) + 1
  return {
    app, week, width, height, run, firstPaint: seen.paint, slides: seen.slides, hungAt: hung?.at ?? null,
    rackFrames: seen.frames.filter(frame => frame.rack).map(frame => frame.at), frames: seen.frames, captured: cast.length,
    largestShift: Math.max(0, ...seen.shifts.map(shift => shift.value)), totalShift: seen.shifts.reduce((sum, shift) => sum + shift.value, 0),
    faces: seen.faces, shifts: seen.shifts, pictures: counts, overflow: seen.overflow, logs,
  }
}

const results = []
const faults = []
const origins = await Promise.all([['vite', process.env.FIRST_VITE], ['next', process.env.FIRST_NEXT]].map(([app, checkout]) => serve(app, now, checkout && path.resolve(checkout))))
const browser = await puppeteer.launch({ executablePath: chrome, headless: true })
try {
  for (const week of weeks) for (const size of sizes) for (let run = 1; run <= runs; run++) for (const [i, app] of ['vite', 'next'].entries()) results.push(await load(browser, app, origins[i], week, size, run))
} finally { await browser.close(); stop() }

const round = value => Number(value.toFixed(6))
for (const week of weeks) for (const [width, height] of sizes) {
  const pair = results.filter(result => result.week === week && result.width === width && result.height === height)
  const of = app => pair.filter(result => result.app === app)
  const should = hangs(width, of('vite')[0].slides)
  // Whatever moved and whatever moved it: nothing is let off for coming as a typeface did.
  const limit = Math.max(...of('vite').map(result => result.largestShift))
  const wall = of('vite')[0].frames.at(-1).wall
  const paints = Math.min(...of('vite').map(result => result.firstPaint))
  for (const result of pair) {
    console.log(JSON.stringify({ app: result.app, week: result.week, size: `${width}x${height}`, run: result.run, books: result.slides, wall: should ? 'should hang' : 'should not', hungAt: result.hungAt,
      firstPaint: result.firstPaint, rackDrawnFrom: result.rackFrames[0] ?? null, largestShift: round(result.largestShift), totalShift: round(result.totalShift),
      pictures: Object.values(result.pictures).reduce((sum, n) => sum + n, 0), overflow: result.overflow, console: result.logs.length }))
    const at = `${result.app} ${week || 'this week'}, ${width}x${height}, run ${result.run}`
    if (should !== !!result.frames.at(-1).wall) faults.push(`${at}: ${should ? 'no wall hangs' : 'a wall hangs'}, in a week of ${result.slides} with the Register`)
    if (result.slides !== of('vite')[0].slides) faults.push(`${at}: the week is of ${result.slides}, and Vite's first of ${of('vite')[0].slides}`)
  }
  for (const result of of('next')) {
    const at = `${week || 'this week'}, ${width}x${height}, run ${result.run}`
    if (result.overflow !== 0) faults.push(`${at}: the page is ${result.overflow} px wider than its window`)
    if (result.logs.length) faults.push(`${at}: the console says ${result.logs.join(' | ')}`)
    if (!(result.firstPaint > 0 && result.firstPaint < paints)) faults.push(`${at}: it is first painted at ${result.firstPaint} ms, and Vite at ${paints}`)
    for (const shift of result.shifts) if (shift.value > limit) faults.push(`${at}: a shift of ${round(shift.value)} at ${shift.at} ms, over Vite's largest, ${round(limit)}: ${shift.sources.join('; ')}`)
    const vite = of('vite')[0].pictures
    const names = [...new Set([...Object.keys(vite), ...Object.keys(result.pictures)])].sort()
    for (const name of names) if (vite[name] !== result.pictures[name]) faults.push(`${at}: ${name} is asked for ${result.pictures[name] ?? 0} times, and by Vite ${vite[name] ?? 0}`)
    for (const [name, count] of Object.entries(result.pictures)) if (count > 1) faults.push(`${at}: ${name} is asked for ${count} times`)
    if (!should || !wall) continue
    if (result.rackFrames.length) faults.push(`${at}: the Rack is drawn at ${result.rackFrames[0]} ms`)
    const before = result.frames.filter(frame => !frame.wall && frame.controls)
    if (!before.length) faults.push(`${at}: no frame shows the stage`)
    // The stage runs from the region's head to the controls under it.
    for (const frame of before) {
      const stage = Math.round((frame.controls[1] - frame.region[1]) * 100) / 100
      if (stage !== wall[3] || frame.region[1] !== wall[1]) faults.push(`${at}: at ${frame.at} ms the stage is ${stage} px at ${frame.region[1]}, and the wall is ${wall[3]} px at ${wall[1]}`)
    }
  }
}
writeFileSync(path.join(outDir, 'first-wall.json'), JSON.stringify({ weeks, theme, motion, typefaces: faces, now, results, faults }, null, 2) + '\n')
for (const fault of faults) console.log('FAULT ' + fault)
console.log(faults.length ? `${faults.length} faults` : 'The first wall holds')
process.exit(faults.length ? 1 : 0)
