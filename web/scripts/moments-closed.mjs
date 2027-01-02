// The Moments tab behind KICKOFF_MOMENTS, on real production-mode starts. Run after `npm run build` in web/.
// node web/scripts/moments-closed.mjs [/tmp/moments-closed.json]
//
// Four starts of the one build. Each has a database address, KICKOFF_DEMO=on, and a listener at the
// address that counts who connects. The smoke check is scripts/vercel-smoke.mjs as it stands, run as
// if this were the latest main, which is where it fails an unavailable gallery.
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import net from 'node:net'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { readDeployment, smoke } from '../../scripts/vercel-smoke.mjs'

const root = fileURLToPath(new URL('../..', import.meta.url))
const sha = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim()
const listen = server => new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server.address().port)))
const close = server => new Promise(resolve => server.close(resolve))

async function start(name, settings, run) {
  let connections = 0
  const database = net.createServer(socket => { connections += 1; socket.on('error', () => {}); socket.destroy() })
  const databasePort = await listen(database)
  const reserve = net.createServer()
  const port = await listen(reserve)
  await close(reserve)
  const address = new URL('http://127.0.0.1')
  Object.assign(address, { username: 'studio_reader', password: 'withheld', port: databasePort, pathname: '/postgres' })
  let log = ''
  // Nothing is inherited but PATH: no token, address or provider credential reaches the app.
  const child = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '--hostname', '127.0.0.1', '--port', String(port)], {
    cwd: path.join(root, 'web'),
    env: {
      PATH: process.env.PATH, NEXT_TELEMETRY_DISABLED: '1', VERCEL_GIT_COMMIT_SHA: sha,
      KICKOFF_DATABASE_URL: address.href.replace(/^http/, 'postgres'), KICKOFF_DEMO: 'on', ...settings,
    },
  })
  for (const stream of [child.stdout, child.stderr]) stream.on('data', text => { log += text })
  const local = `http://127.0.0.1:${port}`
  const get = async (route, headers = {}) => {
    const response = await fetch(local + route, { headers, signal: AbortSignal.timeout(15_000) })
    assert.equal(response.status, 200, route)
    return response.text()
  }
  try {
    for (let attempt = 0; ; attempt++) {
      try { await get('/api/snapshot'); break } catch { /* booting */ }
      assert(attempt < 60 && child.exitCode === null, `${name}: next start did not become ready`)
      await new Promise(resolve => setTimeout(resolve, 250))
    }
    const found = await run({ local, get })
    return { name, settings, ...found, connections, log: log.split('\n').filter(line => /catalog read|demo social|similar read|^moments:/.test(line)) }
  } finally {
    child.kill('SIGTERM')
    await new Promise(resolve => child.exitCode !== null || child.signalCode !== null ? resolve() : child.once('exit', resolve))
    await close(database)
  }
}

const main = html => html.match(/<main[\s\S]*?<\/main>/)?.[0] ?? ''
const addresses = ['/?tab=moments', '/?tab=moments&watch=stub-fenway-one']
/** What each Moments address shows, and the payload the browser is sent for it, in the HTML's own flight and in a flight alone. */
async function look({ get }) {
  const shown = []
  for (const route of addresses) {
    const html = await get(route)
    const flight = await get(route, { RSC: '1' })
    const states = text => [...new Set([...text.replaceAll('\\"', '"').matchAll(/"moments":(\{[^}]*\})/g)].map(([, state]) => state))]
    shown.push({ route, main: main(html), payload: states(html), flight: states(flight) })
  }
  return shown
}

const closed = '{"state":"closed"}'
const line = 'moments: closed, KICKOFF_MOMENTS is not open, nothing was read'
const rows = []
for (const [name, settings] of [['production, not set', {}], ['production, misspelt', { KICKOFF_MOMENTS: 'Open' }]]) {
  const row = await start(name, { VERCEL_ENV: 'production', ...settings }, async app => {
    const shown = await look(app)
    const event = { action: 'vercel.deployment.success', client_payload: { project: { name: 'kickoff' }, environment: 'preview', url: 'https://kickoff-local-proof.vercel.app', git: { sha, ref: 'main' } } }
    const forward = (input, init) => fetch(app.local + new URL(input).pathname + new URL(input).search, init)
    const verdict = await smoke({ ...readDeployment('repository_dispatch', event, 'kickoff'), project: 'kickoff', mainSha: sha }, { fetchImpl: forward })
    return { shown, smoke: { checks: verdict.checks.length, latestMain: verdict.latestMain, gallery: verdict.gallery } }
  })
  for (const { main, payload, flight } of row.shown) {
    assert(main.includes('No moments curated yet.') && !main.includes('unavailable'), name)
    assert.deepEqual([payload, flight], [[closed], [closed]], name)
  }
  assert.equal(new Set(row.shown.map(({ main }) => main)).size, 1, 'a watch address shows the same page')
  assert.deepEqual([row.connections, row.log], [0, [line]], name)
  assert.deepEqual(row.smoke, { checks: 4, latestMain: true, gallery: 'available' })
  rows.push(row)
}
// Open, and everywhere that is not production, the gallery reads, and says so when it cannot. The
// reader refuses a loopback address where VERCEL_ENV is set, so only the last start connects.
for (const [name, settings, connects, failure] of [
  ['production, open', { VERCEL_ENV: 'production', KICKOFF_MOMENTS: 'open' }, false, 'catalog read: loopback database is local only'],
  ['not production, closed asked for', { KICKOFF_MOMENTS: 'closed' }, true, /^catalog read: /],
]) {
  const row = await start(name, settings, async app => ({ shown: await look(app) }))
  for (const { main, payload } of row.shown) {
    assert(main.includes('unavailable') && !main.includes('No moments curated yet.'), name)
    assert(payload[0].startsWith('{"state":"unavailable"'), name)
  }
  assert.equal(row.connections > 0, connects, name)
  // In either wording: round 1 began the line "catalog read", as a failed read's does.
  assert(!row.log.some(text => /^(?:moments|catalog read): closed/.test(text)), name + ' says it is closed: ' + row.log)
  assert(row.log.some(text => typeof failure === 'string' ? text === failure : failure.test(text)), name + ': ' + row.log)
  rows.push(row)
}
if (process.argv[2]) writeFileSync(path.resolve(process.argv[2]), JSON.stringify({ sha, rows }, null, 2) + '\n')
for (const row of rows) console.log(row.name.padEnd(34), row.shown[0].payload[0].padEnd(52), `connections ${row.connections}`, row.log.join(' | '), row.smoke ? `smoke ${row.smoke.checks}/4, gallery ${row.smoke.gallery}` : '')
console.log('Moments is closed in production, and only there')
