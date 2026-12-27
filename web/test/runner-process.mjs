// Loaded by runner-process.test.ts ahead of web/scripts/evidence.mjs. The runner's own main() then runs, as a
// process of its own, the proofs of the case named in RUNNER_CASE on a stand-in browser, in place of its list,
// or those of its list that the case names.
import fs from 'node:fs'
import { registerHooks, syncBuiltinESMExports } from 'node:module'
import path from 'node:path'

const receipt = path.join(process.argv[2], 'receipt.json')
const later = ms => new Promise(resolve => setTimeout(resolve, ms))
const never = () => new Promise(() => {})
const until = async (ready) => { while (!ready()) await later(10) }
const standIn = { version: async () => 'stand-in', close: async () => {}, target: () => ({ createCDPSession: async () => ({ send: async () => {}, on() {} }) }) }
const thrower = { name: 'thrower', run: () => { setTimeout(() => { throw new Error('thrown in a timer') }, 20); return never() } }
const next = { name: 'next', run: async () => {} }
// Rejects once this run has written its result.
const written = () => fs.existsSync(receipt) && fs.readFileSync(receipt, 'utf8').includes('"late"')
const late = { name: 'late', run: async () => { void until(written).then(() => { throw new Error('rejected after the end') }) } }
/** Refuses every write of the receipt from the nth on, under whatever name beside it, as a failing disk does. */
const refuseFrom = (nth) => {
  const write = fs.writeFileSync
  let writes = 0
  fs.writeFileSync = (file, ...rest) => {
    if (String(file).startsWith(receipt) && ++writes >= nth) throw new Error('EIO: i/o error, write')
    return write(file, ...rest)
  }
  syncBuiltinESMExports()
}

/** The runner's own two Table proofs, with a stand-in for what they capture. The first measures one cell, ends as
 *  `ends` says, and writes another once the second has begun. The second then measures its 72. */
const tables = (ends) => {
  let begun = false, wrote = false
  const add = (result, id) => { result.contrast.push({ id, minimums: [], unread: [], pictographs: 0 }); result.cells.push({ id }) }
  const captureTable = async (browser, { files }, result) => {
    if (files) {
      begun = true
      await until(() => wrote)
      for (let i = 1; i <= 72; i++) add(result, `file ${i}`)
      return
    }
    add(result, 'before the end')
    await ends(until(() => begun).then(() => { add(result, 'after the end'); wrote = true }))
  }
  return { names: ['table', 'tableFiles'], captureTable }
}

const cases = {
  idle: () => ({ proofs: [thrower, next] }),
  rejected: () => ({ proofs: [{ name: 'rejecter', run: () => { void later(20).then(() => { throw new Error('nobody awaited this') }); return never() } }, next] }),
  // What is thrown cannot be made into text.
  wordless: () => ({ proofs: [{ name: 'wordless', run: () => { setTimeout(() => { throw Object.create(null) }, 20); return never() } }, next] }),
  // Something keeps Node alive for good, and the proof's browser will not close.
  held: () => {
    setInterval(() => {}, 50)
    const stuck = { ...standIn, close: never, process: () => ({ kill: signal => console.log(`its browser had ${signal}`) }) }, browsers = [stuck, standIn]
    return { proofs: [thrower, next], options: { open: async () => browsers.shift(), closing: 200 } }
  },
  // The error belongs to no proof, so the one that is running is not stopped for it, and it waits for good.
  unowned: () => {
    let waiting = false
    const clock = setInterval(() => { if (waiting) { clearInterval(clock); throw new Error('thrown by nobody') } }, 10)
    return { proofs: [{ name: 'waiter', run: () => { waiting = true; return never() } }, next], options: { limit: 300 } }
  },
  quits: () => ({ proofs: [{ name: 'quitter', run: async () => { process.exit(0) } }, next] }),
  lateWrite: () => { refuseFrom(2); return { proofs: [late, next] } },
  firstWrite: () => { refuseFrom(1); return { proofs: [next] } },
  tableStopped: () => tables(writing => { setTimeout(() => { throw new Error('thrown in a timer') }, 20); return writing }),
  tableFailed: () => tables(() => { throw new Error('a cell failed') }),
}
const { options, ...given } = cases[process.env.RUNNER_CASE]()
globalThis.runnerCase = { ...given, options: { open: async () => standIn, settle: 0, ...options } }

registerHooks({
  load(url, context, nextLoad) {
    const loaded = nextLoad(url, context)
    if (!url.endsWith('/web/scripts/evidence.mjs')) return loaded
    const swap = (source, from, to) => {
      const [before, after, ...more] = source.split(from)
      if (after === undefined || more.length) throw new Error(`the runner no longer says "${from}" in the one place this expects`)
      return before + to + after
    }
    const listed = swap(String(loaded.source), 'await runProofs(proofs, {',
      'await runProofs(globalThis.runnerCase.proofs ?? proofs.filter(({ name }) => globalThis.runnerCase.names.includes(name)), { ...globalThis.runnerCase.options,')
    return { ...loaded, source: swap(listed, 'captureTable(browser, { out,', '(globalThis.runnerCase.captureTable ?? captureTable)(browser, { out,') }
  },
})
