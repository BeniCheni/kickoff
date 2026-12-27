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
    const proofs: Ends | null = left.includes('receipt.json') ? JSON.parse(readFileSync(path.join(out, 'receipt.json'), 'utf8')).proofs : null
    return { ...ended, left, ends: proofs && Object.entries(proofs).map(([proof, { result, why }]) => [proof, result, why]) }
  } finally { rmSync(out, { recursive: true, force: true }) }
}

test.each([
  ['idle', 'thrower', 'thrown in a timer'],
  ['rejected', 'rejecter', 'nobody awaited this'],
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

test('quits: a run that ends before its result does not exit 0', async () => {
  expect(await run('quits')).toMatchObject({ exit: 1 })
}, 30_000)
