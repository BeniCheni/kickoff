import { execFile } from 'node:child_process'
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'

// The evidence runner as a process of its own: its exit code, what it prints and the receipt it leaves. Each
// case is in runner-process.mjs, and starts with the receipt of an earlier run, which passed, in its folder.
type Ends = Record<string, { result: string, why?: string }>
async function run(name: string) {
  const out = mkdtempSync(path.join(tmpdir(), 'runner-process-'))
  try {
    writeFileSync(path.join(out, 'receipt.json'), JSON.stringify({ proofs: { 'an earlier run': { result: 'passed' } } }))
    const probe = new URL('./runner-process.mjs', import.meta.url).href, runner = fileURLToPath(new URL('../scripts/evidence.mjs', import.meta.url))
    const ended = await new Promise<{ exit: unknown, stdout: string, stderr: string }>(resolve => {
      execFile(process.execPath, ['--import', probe, runner, out], { env: { ...process.env, RUNNER_CASE: name }, timeout: 20_000, killSignal: 'SIGKILL' },
        (error, stdout, stderr) => resolve({ exit: error ? error.code ?? error.signal : 0, stdout, stderr }))
    })
    const left = readdirSync(out)
    const receipt = left.includes('receipt.json') ? JSON.parse(readFileSync(path.join(out, 'receipt.json'), 'utf8')) : null
    const proofs: Ends | null = receipt && receipt.proofs, ids = (cells?: { id: string }[]) => cells?.map(cell => cell.id)
    return { ...ended, left, table: ids(receipt?.table), contrast: ids(receipt?.contrast?.cells), ends: proofs && Object.entries(proofs).map(([proof, { result, why }]) => [proof, result, why]) }
  } finally { rmSync(out, { recursive: true, force: true }) }
}

test.each([
  ['idle', 'thrower', 'thrown in a timer'],
  ['rejected', 'rejecter', 'nobody awaited this'],
  ['wordless', 'wordless', 'it threw something that has no text'],
])('%s: an error nobody caught ends the proof that waits for good, and the run goes on to its result', async (name, proof, why) => {
  const ended = await run(name)
  expect(ended).toMatchObject({ exit: 1, left: ['receipt.json'], ends: [[proof, 'failed', why], ['next', 'passed', undefined]] })
  expect(ended.stdout).toContain('1 of 2 proofs passed')
  expect(ended.stderr).toContain(`failed: ${proof}: ${why}`)
}, 30_000)

test('held: the run ends though something keeps Node alive and the proof’s browser will not close', async () => {
  const ended = await run('held')
  expect(ended).toMatchObject({ exit: 1, left: ['receipt.json'], ends: [['thrower', 'failed', 'thrown in a timer'], ['next', 'passed', undefined]] })
  expect(ended.stdout).toContain('its browser had SIGKILL')
  expect(ended.stderr).toContain('its browser did not close in 0.2 s')
  expect(ended.stdout).toContain('1 of 2 proofs passed')
}, 30_000)

test('unowned: an error that belongs to no proof does not leave the running one waiting for good', async () => {
  const ended = await run('unowned')
  expect(ended).toMatchObject({ exit: 1, left: ['receipt.json'], ends: [['waiter', 'failed', 'it had not ended after 0.3 s'], ['next', 'passed', undefined], ['outside every proof', 'failed', 'thrown by nobody']] })
}, 30_000)

test('quits: a run that ends before its result does not exit 0, and leaves no receipt of an earlier run', async () => {
  expect(await run('quits')).toMatchObject({ exit: 1, left: [], ends: null })
}, 30_000)

test('lateWrite: when a late failure cannot be written, the receipt that says passed is taken away', async () => {
  const ended = await run('lateWrite')
  expect(ended).toMatchObject({ exit: 1, left: [], ends: null })
  expect(ended.stdout).toContain('2 of 2 proofs passed')
  expect(ended.stdout).toContain('failed late: late: rejected after the end')
  // Once: the failed write did not come back as an error of its own.
  expect(ended.stderr.match(/the receipt could not be written: .*/g)).toEqual(['the receipt could not be written: EIO: i/o error, write'])
}, 30_000)

test('firstWrite: when the result cannot be written at all, the run says why and exits 1', async () => {
  const ended = await run('firstWrite')
  expect(ended).toMatchObject({ exit: 1, left: [], ends: null })
  expect(ended.stderr).toContain('the receipt could not be written: EIO: i/o error, write')
}, 30_000)

test.each([
  ['tableStopped', 'thrown in a timer'],
  ['tableFailed', 'a cell failed'],
])('%s: what a Table capture writes after its end is not counted by the next one, and is not in the receipt', async (name, why) => {
  const ended = await run(name)
  expect(ended).toMatchObject({ exit: 1, left: ['receipt.json'], ends: [['table', 'failed', why], ['tableFiles', 'passed', undefined]] })
  // What it had measured by then is.
  const held = ['before the end', ...Array.from({ length: 72 }, (_, i) => `file ${i + 1}`)]
  expect(ended.table).toEqual(held)
  expect(ended.contrast).toEqual(held)
}, 30_000)
