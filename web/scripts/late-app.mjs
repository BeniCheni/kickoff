// What a reader at the gallery wall's sizes sees of the Next app when its scripts fail, or are slow. Where
// the wall will hang, the server's Rack is put away under the wall's dark stage, and only the app can hang
// the wall: if the app does not come, the Rack is given back (web/app/boot.ts). Browser-only: nothing here ships.
//
// Usage, from the repo root, after `npm --prefix web run build`:
//   node web/scripts/late-app.mjs [receipt.json]
// Env: LATE_NOW (an instant; default an hour after the snapshot's sync), LATE_NEXT (a checkout to take
//      `web/.next` from; default this one), CHROME_PATH.
//
// Every load is on the cutover brief's slow connection, in a new browser context. Each animation frame says
// whether the stage is drawn empty and whether the Rack is. It exits 1 if a stage is left empty, if the Rack
// is drawn in a load whose scripts came inside ten seconds, if a Rack given back is taken away by anything but
// the app, or if the app, when it comes, finds an error or leaves something of the server's behind.
import { writeFileSync } from 'node:fs'
import path from 'node:path'
import puppeteer from 'puppeteer-core'
import { chrome, freeze, instant, serve, slow, stop } from './frozen-apps.mjs'

const now = instant(process.env.LATE_NOW)
const LIMIT = 10_000
const sizes = [[390, 844], [1440, 900]]
/** Another window of the same wall, to change to and back from while the Rack is given back. */
const other = { 390: [430, 900], 1440: [1300, 800] }

function watch() {
  localStorage.setItem('kickoff-theme', 'dark')
  localStorage.setItem('kickoff-motion', 'off')
  const seen = window.late = { frames: [], marked: false }
  const drawn = node => !!node && node.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && node.getBoundingClientRect().height > 0
  const look = time => {
    const faces = document.querySelector('.rack-faces')
    const shows = document.querySelector('.gallery-wall') ? 'wall' : !drawn(faces) ? 'nothing' : [...faces.querySelectorAll('.rack-slide')].some(drawn) ? 'rack' : 'stage'
    if (document.documentElement.hasAttribute('data-app-late')) seen.marked = true
    if (seen.frames.at(-1)?.shows !== shows) seen.frames.push({ at: Math.round(time), shows })
    requestAnimationFrame(look)
  }
  requestAnimationFrame(look)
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
  await page.evaluateOnNewDocument(watch)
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
    await page.setViewport({ width: other[size[0]][0], height: other[size[0]][1] })
    await settle(300)
    await page.setViewport({ width: size[0], height: size[1] })
  }
  await at(until ?? 3500)
  const seen = await page.evaluate(() => ({
    ...window.late,
    wall: document.querySelector('.poster-rack')?.dataset.wall ?? null, lateNow: document.documentElement.hasAttribute('data-app-late'),
    served: document.querySelectorAll('.poster-rack :is(script, [data-served], link[rel="preload"])').length, pictures: [...document.querySelectorAll('.rack-slide img')].filter(image => image.naturalWidth).length,
  }))
  await context.close()
  return { name, size: size.join('x'), ...seen, last: seen.frames.at(-1).shows, files: [...new Set(files)], logs }
}

const results = [], faults = []
const browser = await puppeteer.launch({ executablePath: chrome, headless: true })
try {
  const origin = await serve('next', now, process.env.LATE_NEXT && path.resolve(process.env.LATE_NEXT))
  const first = (result, shows) => result.frames.find(frame => frame.shows === shows)?.at ?? null
  const check = (result, holds, says) => { if (!holds) faults.push(`${result.size}, ${result.name}: ${says}; frames ${result.frames.map(frame => frame.shows + ' ' + frame.at).join(', ')}`) }
  const came = result => {
    check(result, result.last === 'wall' && result.wall, 'the wall does not hang')
    check(result, !result.served && !result.lateNow, `the app left ${result.served} of the server's parts, or its mark`)
    check(result, !result.logs.length, `the console says ${result.logs.join(' | ')}`)
  }
  const given = result => {
    check(result, result.last === 'rack' && !result.wall, 'the Rack is not given back')
    check(result, result.pictures > 0, 'the Rack given back has no picture')
  }
  const jobs = sizes.flatMap(size => [
    async () => { const result = await load(browser, origin, size, 'scripts come after 12 s', () => 12_000, { resize: 10_700, until: 15_500 })
      came(result); const back = first(result, 'rack')
      check(result, back >= LIMIT - 50 && back < LIMIT + 500, `the Rack is given back at ${back} ms`)
      check(result, result.frames.filter(frame => frame.at > back).every(frame => frame.shows === 'wall'), 'the Rack given back is taken away'); results.push(result) },
    async () => { const result = await load(browser, origin, size, 'scripts come after 8 s', () => 8000, { until: 11_500 })
      came(result); check(result, first(result, 'rack') === null && !result.marked, 'the Rack is drawn first'); results.push(result) },
    async () => { const result = await load(browser, origin, size, 'every script fails', () => 'fail', { resize: 2000 })
      given(result); check(result, first(result, 'rack') < 1500 && !result.frames.some(frame => frame.at > first(result, 'rack')), 'the Rack is late, or does not stay'); results.push(result) },
    async () => { const result = await load(browser, origin, size, 'a normal load', () => {})
      came(result); check(result, first(result, 'rack') === null && !result.marked, 'the Rack is drawn first')
      results.push(result)
      // Then each of the files that load asked for fails, alone.
      jobs.push(...result.files.map(file => async () => {
        const one = await load(browser, origin, size, `${file} fails`, asked => asked === file ? 'fail' : undefined)
        // A file the app asks for once it has the page is the app's to report; the page still has its wall.
        one.logs = one.logs.filter(log => !log.includes(file))
        if (one.last === 'wall') came(one); else given(one)
        results.push(one)
      })) },
  ])
  // Five at a time: more would share the processor until a slow load is not the brief's.
  await Promise.all(Array.from({ length: 5 }, async () => { for (let job; (job = jobs.shift());) await job() }))
} finally {
  await browser.close()
  stop()
}
for (const result of results) console.log(result.size.padEnd(9), result.name.padEnd(28), result.frames.map(frame => `${frame.shows} ${frame.at}`).join(', '))
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify({ now, limit: LIMIT, results, faults }, null, 2) + '\n')
for (const fault of faults) console.log('FAULT ' + fault)
console.log(faults.length ? `${faults.length} faults` : 'No stage is left empty')
process.exit(faults.length ? 1 : 0)
