// The two production builds, served on free ports at one frozen instant, for the scripts that set
// them side by side. Browser-only: nothing here ships.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'
import net from 'node:net'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

/** This checkout, whose builds are served unless another is named. */
export const root = fileURLToPath(new URL('../..', import.meta.url))
export const chrome = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

/** The instant a script is told, or an hour after the snapshot's sync: no page is then stale. */
export function instant(told) {
  const synced = JSON.parse(readFileSync(path.join(root, 'src/data/meta.json'), 'utf8')).lastSyncAt
  return new Date(told ?? Date.parse(synced) + 3600e3).toISOString()
}

/** Stops the clock. It runs as text, in the page and in Next's own process, so it names nothing outside itself. */
export function freeze(instant) {
  const Real = Date, at = Date.parse(instant)
  globalThis.Date = class extends Real {
    constructor(...args) { if (args.length) super(...args); else super(at) }
    static now() { return at }
    // Next wraps the server's Date again and copies only what is the class's own.
    static parse(text) { return Real.parse(text) }
    static UTC(...parts) { return Real.UTC(...parts) }
  }
}

async function freePort() {
  const server = net.createServer()
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address()
  await new Promise(resolve => server.close(resolve))
  return port
}

const children = []
/**
 * Serves a checkout's `dist/` (vite) or `web/.next` (next) and returns its origin. Next is started as the
 * public deployment is, with its clock stopped before anything loads; the Vite app has no clock but the page's.
 */
export async function serve(app, now, checkout = root) {
  const port = await freePort()
  const origin = `http://127.0.0.1:${port}`
  const env = { PATH: process.env.PATH, HOME: process.env.HOME, NEXT_TELEMETRY_DISABLED: '1' }
  const child = app === 'vite'
    ? spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { cwd: checkout, env, stdio: 'ignore' })
    : spawn(process.execPath, ['--import', 'data:text/javascript,' + encodeURIComponent(`(${freeze})(${JSON.stringify(now)})`), 'node_modules/next/dist/bin/next', 'start', '--hostname', '127.0.0.1', '--port', String(port)],
      { cwd: path.join(checkout, 'web'), env: { ...env, VERCEL_ENV: 'production' }, stdio: 'ignore' })
  children.push(child)
  for (let attempt = 0; attempt < 40; attempt++) {
    try { if ((await fetch(origin)).ok) return origin } catch { /* booting */ }
    assert.equal(child.exitCode, null, `${app} did not start`)
    await new Promise(resolve => setTimeout(resolve, 250))
  }
  throw new Error(`${app} did not start`)
}
export function stop() { for (const child of children.splice(0)) child.kill('SIGTERM') }

/** The connection the cutover brief names: 100 ms of delay, 500 KB/s down, and a processor slowed four times. Or another delay and speed. */
export async function slow(client, [delay, speed] = [100, 500]) {
  await client.send('Network.enable')
  await client.send('Network.emulateNetworkConditions', { offline: false, latency: delay, downloadThroughput: speed * 1024, uploadThroughput: speed * 1024 })
  await client.send('Emulation.setCPUThrottlingRate', { rate: 4 })
}
