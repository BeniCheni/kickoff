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
//      a number, that many ms late; refused; never, asked for and not answered; or one typeface by name and
//      the ms from the start of the load at which it comes, the others in time: 'Oswald@1100',
//      'Libre Caslon Text italic@2000'), FIRST_LINE (another connection, its delay in ms and its KB/s: 400,50),
//      FIRST_PLANT (a fault in the Next page, which must be found: row moves the week row by 4 px soon
//      after the first paint; stage and wall keep that one unseen in its place, with its box; books does so with
//      the Rack's books once they are due, and needs a FIRST_LINE so slow that they are),
//      FIRST_NOW (an instant; default an hour after the snapshot's sync), FIRST_VITE and FIRST_NEXT
//      (checkouts to take `dist/` and `web/.next` from; default this one), CHROME_PATH.
//
// It serves both builds itself, and stops the Next server's clock and every page's at the one instant: with
// two clocks the server and the page would draw two different weeks. The connection is the one the cutover
// brief names: 100 ms of delay, 500 KB/s down, and a processor slowed four times. Every load is a new browser
// context, so nothing is in the cache. Loads run one at a time: two at once would share the processor, and
// the times would be each other's.
//
// A frame is read by the page itself, once an animation frame from the first. What is drawn in it (`drawn`:
// the page's band, the wall's dark stage, the Rack's books, the wall) is kept apart from where things are
// (`box`), since a page that is laid out unseen has every box and shows nothing, and from when the Rack and
// the wall came into the document (`entered`). What a reader sees is said of drawn frames alone. The receipt
// also says when the app told the page it had it (`ownedAt`; the Vite app does not). The pictures beside it
// are the browser's own screencast.
//
// The wall should hang from 1280 px and under 600 px, in a week of five books or more with the Register. It
// exits 1 if, at any size and week, an app draws a wall at the end where none should hang or none where one
// should; one shift of the Next app is larger than the largest of the Vite app's at the same size and week,
// whatever moved; the two do not ask for the same pictures once each; the Next page scrolls sideways or says
// anything in the console; or it is first painted no sooner than the Vite one. Where the typefaces are not in
// time the page may wait for the app, as Vite's always does: then it is a fault to be painted after both
// Vite's page and the app's taking this one over. Where a wall should hang, it also exits 1 if a frame of the
// Next app draws the Rack, or neither the stage nor the wall, or a stage that is not where the wall will be
// and as tall; and, with the typefaces in time, if no frame draws the stage. On a line so slow that the app
// has not got the page in ten seconds (FIRST_LINE) the Rack's books are due in the stage's room from then
// (late-app.mjs), with pictures of their own: there the Rack is a fault only if it is drawn sooner, an empty
// stage is one if any frame draws it later, and the two apps' pictures are not compared.
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import puppeteer from 'puppeteer-core'
import { chrome, freeze, instant, root, serve, slow, stop } from './frozen-apps.mjs'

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
const [, heldFace, heldTo] = /^(.+)@(\d+)$/.exec(faces) ?? []
const line = process.env.FIRST_LINE?.split(',').map(Number)
const plant = process.env.FIRST_PLANT
assert.ok(!plant || ['row', 'stage', 'wall', 'books'].includes(plant), 'FIRST_PLANT is row, stage, wall or books')
const runs = Number(process.env.FIRST_RUNS ?? 1)
/** The files of one typeface: a family, with "italic" after it for that face of it. */
function filesOf(name) {
  const rules = [...readFileSync(path.join(root, 'public/faces.css'), 'utf8').matchAll(/@font-face \{([^}]+)\}/g)].map(([, rule]) => rule)
  const files = rules.filter(rule => name === /font-family: "([^"]+)"/.exec(rule)[1] + (/font-style: italic/.test(rule) ? ' italic' : '')).map(rule => /url\("\.\/([^"]+)"\)/.exec(rule)[1])
  assert.ok(files.length, `no typeface is named ${name}`)
  return [...new Set(files)]
}
const heldFiles = heldFace ? filesOf(heldFace) : []
/** How long a load is watched after the app has the page and its pictures: the last shift is long past. */
const AFTER = 1500
/** How long a page the app has just taken over may take to be painted, its processor slowed four times. */
const PAINT = 400
/** When the server's books are due in the stage's room, if the app has not come (LATE_AFTER, web/app/boot.ts). */
const LATE = 10_000
/** Whether a window of this width hangs the wall in a week of this many books, the Register counted. */
const hangs = (width, slides) => slides >= 5 && (width >= 1280 || width < 600)

// Runs in the page before any script of its own.
function watch({ chosenTheme, chosenMotion, plant }) {
  localStorage.setItem('kickoff-theme', chosenTheme)
  localStorage.setItem('kickoff-motion', chosenMotion)
  const seen = window.firstSeconds = { frames: [], shifts: [], entered: {}, ownedAt: null }
  document.addEventListener('kickoff:page-owned', () => { seen.ownedAt ??= Math.round(performance.now()) })
  const name = node => !node ? 'gone' : node.nodeType !== 1 ? '#text in ' + name(node.parentElement)
    : node.tagName.toLowerCase() + (typeof node.className === 'string' && node.className ? '.' + node.className.split(/\s+/)[0] : '')
  new PerformanceObserver(list => {
    for (const entry of list.getEntries()) seen.shifts.push({ at: Math.round(entry.startTime), value: entry.value, input: entry.hadRecentInput,
      sources: entry.sources.map(source => name(source.node) + ' ' + [source.previousRect, source.currentRect].map(r => [r.x, r.y, r.width, r.height].map(Math.round).join(',')).join(' > ')) })
  }).observe({ type: 'layout-shift', buffered: true })
  const box = node => { const r = node.getBoundingClientRect(); return [r.left, r.top + scrollY, r.width, r.height].map(n => Math.round(n * 100) / 100) }
  // Drawn is laid out with a box, and not hidden: what a reader sees, whatever the document holds.
  const drawn = node => !!node && node.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && node.getBoundingClientRect().height > 0
  const look = time => {
    const at = Math.round(time)
    const part = { band: '.imprint-band', faces: '.rack-faces', wall: '.gallery-wall', region: '.poster-rack', controls: '.rack-controls', week: '.week-row' }
    for (const key in part) part[key] = document.querySelector(part[key])
    if (part.faces) seen.entered.rack ??= at
    if (part.wall) seen.entered.wall ??= at
    const books = drawn(part.faces) && [...part.faces.querySelectorAll('.rack-slide')].some(drawn)
    const state = JSON.stringify({
      drawn: { band: drawn(part.band), stage: drawn(part.faces) && !books, rack: books, wall: drawn(part.wall) },
      box: Object.fromEntries(Object.entries(part).map(([key, node]) => [key, node && box(node)])),
    })
    if (seen.last !== state) { seen.last = state; seen.frames.push({ at, ...JSON.parse(state) }) }
    // The last frame that was still like this one.
    seen.frames.at(-1).till = at
    requestAnimationFrame(look)
  }
  requestAnimationFrame(look)
  const parts = { stage: '.poster-rack[data-wall] > .rack-faces', wall: '.gallery-wall, .gallery-wall *', books: 'html[data-app-late] .rack-faces > *, html[data-app-late] .rack-faces > * *' }
  if (parts[plant]) {
    const unseen = new CSSStyleSheet()
    unseen.replaceSync(parts[plant] + ' { visibility: hidden !important; }')
    document.adoptedStyleSheets.push(unseen)
  }
  if (plant === 'row') new PerformanceObserver(list => {
    if (list.getEntriesByName('first-contentful-paint').length) setTimeout(() => Object.assign(document.querySelector('.week-row').style, { position: 'relative', top: '4px' }), 100)
  }).observe({ type: 'paint', buffered: true })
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
  await page.evaluateOnNewDocument(watch, { chosenTheme: theme, chosenMotion: motion === 'on' ? 'on' : 'off', plant: app === 'next' ? plant : undefined })
  const client = await page.createCDPSession()
  await slow(client, line)
  let loading = Date.now()
  if (heldFace) {
    // Held once it has been answered, so it comes at that time and not a journey later.
    client.on('Fetch.requestPaused', async ({ requestId }) => {
      await new Promise(resolve => setTimeout(resolve, Math.max(0, Number(heldTo) - (Date.now() - loading))))
      await client.send('Fetch.continueRequest', { requestId }).catch(() => {})
    })
    await client.send('Fetch.enable', { patterns: heldFiles.map(file => ({ urlPattern: '*/' + file, requestStage: 'Response' })) })
  } else if (faces !== 'in time') {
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
  loading = Date.now()
  // A typeface that is never answered keeps the network busy and the page loading for good.
  if (faces === 'never') { await page.goto(origin + '/' + week, { waitUntil: 'domcontentloaded' }); await new Promise(done => setTimeout(done, 5_000)) }
  else { await page.goto(origin + '/' + week, { waitUntil: 'networkidle0', timeout: 120_000 }); await page.evaluate(() => document.fonts.ready) }
  await new Promise(resolve => setTimeout(resolve, AFTER))
  const seen = await page.evaluate(() => ({ ...window.firstSeconds, origin: performance.timeOrigin,
    paint: Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? -1), slides: document.querySelectorAll('.rack-marker').length,
    faces: performance.getEntriesByType('resource').filter(entry => entry.name.includes('/fonts/')).map(entry => ({ at: Math.round(entry.responseEnd), name: entry.name.split('/').pop() })),
    overflow: document.documentElement.scrollWidth - innerWidth }))
  await client.send('Page.stopScreencast')
  await context.close()

  const first = part => seen.frames.find(frame => frame.drawn[part])?.at ?? null
  const dir = path.join(outDir, `${app}-${width}x${height}-${week.replace(/[^a-z0-9]+/gi, '-').slice(1) || 'this-week'}-run${run}`)
  rmSync(dir, { recursive: true, force: true }) // this load's own frames, from an earlier run
  mkdirSync(dir, { recursive: true })
  cast.forEach((frame, i) => writeFileSync(path.join(dir, `${String(i).padStart(3, '0')}-${String(Math.max(0, Math.round(frame.at * 1000 - seen.origin))).padStart(5, '0')}ms.jpg`), Buffer.from(frame.data, 'base64')))
  const counts = {}
  for (const picture of pictures) counts[picture] = (counts[picture] ?? 0) + 1
  return {
    app, week, width, height, run, firstPaint: seen.paint, slides: seen.slides,
    entered: seen.entered, ownedAt: seen.ownedAt, drawnFrom: { band: first('band'), stage: first('stage'), rack: first('rack'), wall: first('wall') }, frames: seen.frames, captured: cast.length,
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
  const { wall } = of('vite')[0].frames.at(-1).box
  const paints = Math.min(...of('vite').map(result => result.firstPaint))
  for (const result of pair) {
    console.log(JSON.stringify({ app: result.app, week: result.week, size: `${width}x${height}`, run: result.run, books: result.slides, wall: should ? 'should hang' : 'should not',
      firstPaint: result.firstPaint, drawnFrom: result.drawnFrom, wallEntered: result.entered.wall ?? null, ownedAt: result.ownedAt, largestShift: round(result.largestShift), totalShift: round(result.totalShift),
      pictures: Object.values(result.pictures).reduce((sum, n) => sum + n, 0), overflow: result.overflow, console: result.logs.length }))
    const at = `${result.app} ${week || 'this week'}, ${width}x${height}, run ${result.run}`
    if (should !== result.frames.at(-1).drawn.wall) faults.push(`${at}: ${should ? 'no wall hangs' : 'a wall hangs'}, in a week of ${result.slides} with the Register`)
    if (result.slides !== of('vite')[0].slides) faults.push(`${at}: the week is of ${result.slides}, and Vite's first of ${of('vite')[0].slides}`)
  }
  for (const result of of('next')) {
    const at = `${week || 'this week'}, ${width}x${height}, run ${result.run}`
    if (result.overflow !== 0) faults.push(`${at}: the page is ${result.overflow} px wider than its window`)
    if (result.logs.length) faults.push(`${at}: the console says ${result.logs.join(' | ')}`)
    if (!(result.firstPaint > 0 && result.firstPaint < paints)) {
      if (!(faces !== 'in time' && result.firstPaint > 0 && result.firstPaint <= result.ownedAt + PAINT)) faults.push(`${at}: it is first painted at ${result.firstPaint} ms, and Vite at ${paints}; the app had the page at ${result.ownedAt}`)
    }
    for (const shift of result.shifts) if (shift.value > limit) faults.push(`${at}: a shift of ${round(shift.value)} at ${shift.at} ms, over Vite's largest, ${round(limit)}: ${shift.sources.join('; ')}`)
    const late = !(result.ownedAt < LATE)
    const vite = late ? result.pictures : of('vite')[0].pictures
    const names = [...new Set([...Object.keys(vite), ...Object.keys(result.pictures)])].sort()
    for (const name of names) if (vite[name] !== result.pictures[name]) faults.push(`${at}: ${name} is asked for ${result.pictures[name] ?? 0} times, and by Vite ${vite[name] ?? 0}`)
    for (const [name, count] of Object.entries(result.pictures)) if (count > 1) faults.push(`${at}: ${name} is asked for ${count} times`)
    if (!should || !wall) continue
    // What a reader sees, so of the frames that draw the page alone.
    const seen = result.frames.filter(frame => frame.drawn.band)
    const rack = seen.find(frame => frame.drawn.rack && !(late && frame.at >= LATE - 50)), neither = seen.find(frame => !frame.drawn.stage && !frame.drawn.rack && !frame.drawn.wall)
    if (!seen.length) faults.push(`${at}: no frame draws the page`)
    if (rack) faults.push(`${at}: the Rack is drawn at ${rack.at} ms`)
    if (neither) faults.push(`${at}: at ${neither.at} ms the page is drawn, and neither the stage nor the wall is`)
    const stages = seen.filter(frame => frame.drawn.stage)
    // On a line so slow that the page is first drawn after the books are due, they are what it opens on.
    if (!stages.length && faces === 'in time' && !(seen[0]?.at >= LATE - 50)) faults.push(`${at}: no frame draws the stage`)
    // Once the books are due, no frame draws the stage without them: the next after it has them, or the wall.
    const empty = (late || result.ownedAt === null) && stages.find(frame => frame.till > LATE + 50)
    if (empty) faults.push(`${at}: the stage is drawn empty at ${empty.till} ms, and the books were due at ${LATE}; the app had the page at ${result.ownedAt}`)
    // The stage runs from the region's head to the controls under it.
    for (const { at: time, box } of stages) {
      const room = Math.round((box.controls[1] - box.region[1]) * 100) / 100
      if (room !== wall[3] || box.faces[3] !== wall[3] || box.faces[1] !== wall[1]) faults.push(`${at}: at ${time} ms the stage is ${box.faces[3]} px at ${box.faces[1]} in ${room} px of room, and the wall is ${wall[3]} px at ${wall[1]}`)
    }
  }
}
writeFileSync(path.join(outDir, 'first-wall.json'), JSON.stringify({ weeks, theme, motion, typefaces: faces, line: line ?? 'the brief\'s', plant: plant ?? null, now, results, faults }, null, 2) + '\n')
for (const fault of faults) console.log('FAULT ' + fault)
console.log(faults.length ? `${faults.length} faults` : 'The first wall holds')
process.exit(faults.length ? 1 : 0)
