import { afterEach, describe, expect, it } from 'vitest'
import { mkdtempSync, writeFileSync, readFileSync, mkdirSync, copyFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { spawnSync } from 'node:child_process'

const roots: string[] = []
afterEach(() => { for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true }) })
const SHA = 'a'.repeat(40)
const workflow = readFileSync('.github/workflows/sync.yml', 'utf8')

function rig(over: Record<string, string> = {}) {
  const root = mkdtempSync(resolve(tmpdir(), 'sync-publication-')); roots.push(root)
  mkdirSync(resolve(root, 'bin')); mkdirSync(resolve(root, 'scripts'))
  for (const script of ['ensure-pages.sh', 'finish-sync.sh', 'classify-sync-failure.sh']) copyFileSync(resolve('scripts', script), resolve(root, 'scripts', script))
  writeFileSync(resolve(root, 'bin', 'gh'), `#!/usr/bin/env bash
set -eu
echo "$*" >> "$MOCK_CALLS"
case "$1 $2" in
  'api repos/BeniCheni/kickoff/commits/main') echo "$MOCK_MAIN" ;;
  'run list') echo "$MOCK_DEPLOYED" ;;
  'workflow run') exit "$MOCK_DISPATCH_EXIT" ;;
  'pr view') printf '%s\t%s\n' "$MOCK_STATE" "$MOCK_HEAD" ;;
  *) exit 9 ;;
esac
`, { mode: 0o755 })
  writeFileSync(resolve(root, 'bin', 'sleep'), '#!/usr/bin/env bash\nexit 0\n', { mode: 0o755 })
  writeFileSync(resolve(root, 'calls'), '')
  writeFileSync(resolve(root, 'summary'), '')
  return {
    root,
    run: (script: string) => spawnSync('bash', ['-eo', 'pipefail', '-c', script], {
      cwd: root, encoding: 'utf8', env: { ...process.env,
        PATH: `${root}/bin:${process.env.PATH}`, GITHUB_REPOSITORY: 'BeniCheni/kickoff',
        SYNC_PR_NUMBER: '55', SYNC_HEAD_SHA: SHA, MOCK_HEAD: SHA, MOCK_MAIN: SHA,
        MOCK_DEPLOYED: '', MOCK_STATE: 'MERGED', MOCK_DISPATCH_EXIT: '0',
        MOCK_CALLS: resolve(root, 'calls'), GITHUB_OUTPUT: resolve(root, 'outputs'),
        GITHUB_STEP_SUMMARY: resolve(root, 'summary'), REPORT_LINE: 'report: changed=false changes=0 urgent=0 standings=unchanged rank-moves=0 merge=auto zones-unknown=0 standings-degraded=none',
        ...over,
      },
    }),
    calls: () => readFileSync(resolve(root, 'calls'), 'utf8'),
  }
}

function readOutputs(root: string) {
  const output = readFileSync(resolve(root, 'outputs'), 'utf8').trim()
  if (!output) return {} as Record<string, string>
  return Object.fromEntries(output.split('\n').filter(Boolean).map((line) => line.split('=', 2) as [string, string]))
}

function runShell(r: ReturnType<typeof rig>, script: string) {
  return r.run(script)
}

describe('Pages delivery after sync', () => {
  it('records merged delivery on the merged snapshot', () => {
    const r = rig()
    const status = runShell(r, 'bash scripts/finish-sync.sh')
    expect(status.status).toBe(0)
    expect(readOutputs(r.root)).toMatchObject({ delivery: 'merged' })
    expect(readOutputs(r.root).delivery_detail).toContain('Published snapshot')
    expect(r.calls()).toContain('pr view 55')
    expect(r.calls()).toContain('workflow run pages.yml --repo BeniCheni/kickoff --ref main')
    expect(r.calls().indexOf('pr view')).toBeLessThan(r.calls().indexOf('workflow run'))
  })
  it('does not redeploy a main commit already published successfully', () => {
    const r = rig({ MOCK_DEPLOYED: SHA })
    expect(r.run('bash scripts/ensure-pages.sh').status).toBe(0)
    expect(r.calls()).not.toContain('workflow run')
  })
  it.each<Record<string, string>>([{ MOCK_STATE: 'CLOSED' }, { MOCK_STATE: 'OPEN' }, { MOCK_HEAD: 'b'.repeat(40) }])(
    'records merge-unconfirmed without dispatch when merge is unconfirmed or the head changes: %o', (over) => {
      const r = rig(over)
      expect(r.run('bash scripts/finish-sync.sh').status).toBe(1)
      expect(r.calls()).not.toContain('workflow run')
      expect(readOutputs(r.root).delivery).toBe('merge_unconfirmed')
      expect(readOutputs(r.root).delivery_detail).toBeTruthy()
    },
  )
  it('classifies rejected deployment as delivery_failed', () => {
    const r = rig({ MOCK_DISPATCH_EXIT: '1' })
    expect(r.run('bash scripts/finish-sync.sh').status).toBe(1)
    expect(readOutputs(r.root).delivery).toBe('delivery_failed')
    expect(readOutputs(r.root).delivery_detail).toContain('Pages request')
  })
  it('identifies the PR head without calling it the main commit after a squash merge', () => {
    const r = rig({ MOCK_MAIN: 'b'.repeat(40), MOCK_DISPATCH_EXIT: '1', PR_NUMBER: '55' })
    expect(r.run('bash scripts/finish-sync.sh').status).toBe(1)
    const { delivery, delivery_detail: detail } = readOutputs(r.root)
    if (!delivery || !detail) throw new Error('Missing delivery output')
    expect(detail).toContain(`Snapshot PR #55 (head ${SHA}) merged into main`)
    expect(detail).not.toContain(`on main at ${SHA}`)

    const classification = rig({ DELIVERY: delivery, DETAIL: detail, PR_NUMBER: '55' })
    const classified = classification.run(classifierShell)
    expect(classified.status).toBe(0)
    expect(classified.stdout).toContain(`::error title=DELIVERY FAILED::DELIVERY FAILED — ${detail}`)
    expect(readFileSync(resolve(classification.root, 'summary'), 'utf8')).toContain(detail)
  })
  it('refuses an unresolved main SHA', () => {
    const r = rig({ MOCK_MAIN: '' })
    expect(r.run('bash scripts/ensure-pages.sh').status).toBe(1)
    expect(r.calls()).not.toContain('workflow run')
  })
  it.each([
    ['', 'error'],
    ['1', 'warning'],
  ])('reports a rejected Pages dispatch with recovery flag %j as %s', (flag, severity) => {
    const r = rig({ SYNC_RECOVERY_WARNING: flag, MOCK_DISPATCH_EXIT: '1' })
    const result = r.run('bash scripts/ensure-pages.sh')
    expect(result.status).toBe(1)
    expect(result.stdout).toContain(`::${severity}::`)
    expect(result.stdout).not.toContain(`::${severity === 'warning' ? 'error' : 'warning'}::`)
    expect(result.stdout).not.toContain('Pages deployment requested')
    expect(r.calls()).toContain('workflow run pages.yml --repo BeniCheni/kickoff --ref main')
    if (flag === '1') expect(result.stdout).toContain('recovering an earlier merge')
  })
  it('does not warn or dispatch in recovery mode when main is already deployed', () => {
    const r = rig({ SYNC_RECOVERY_WARNING: '1', MOCK_DEPLOYED: SHA, MOCK_DISPATCH_EXIT: '1' })
    const result = r.run('bash scripts/ensure-pages.sh')
    expect(result.status).toBe(0)
    expect(result.stdout).toContain(`Pages already has main at ${SHA}`)
    expect(result.stdout).not.toMatch(/::(?:warning|error)::/)
    expect(r.calls()).not.toContain('workflow run')
  })
})

function step(name: string): string {
  const start = workflow.indexOf(`      - name: ${name}\n`)
  if (start < 0) throw new Error(`Missing step ${name}`)
  // A step ends at the next step, or at the end of its job.
  const end = workflow.slice(start + 1).search(/\n {6}- |\n {2}\S/)
  return workflow.slice(start, end < 0 ? undefined : start + 1 + end)
}

const reportShell = step('Read the sync report').split('        run: |\n')[1]!
  .split('\n').filter((line) => line.startsWith('          ')).map((line) => line.slice(10)).join('\n')
const cleanReport = 'report: changed=false changes=0 urgent=0 standings=unchanged rank-moves=0 merge=auto zones-unknown=0 standings-degraded=none'

const syncPrShell = step('Open or update the sync PR').split('        run: |\n')[1]!
  .split('\n').filter((line) => line.startsWith('          ')).map((line) => line.slice(10)).join('\n')

// Each job classifies its own failure through one script, so the three cannot drift apart.
// The script is a file in the checkout. If the checkout is the step that failed, the `||`
// says the run was not classified instead of leaving bash's "No such file" as the last word.
const classifierFallback = 'echo "::error title=NOT CLASSIFIED::scripts/classify-sync-failure.sh did not run to its end, ' +
  'most likely because the checkout failed. Read the failed step above, since nothing here says which half failed."'
const classifierShell = `bash scripts/classify-sync-failure.sh || ${classifierFallback}`

function job(name: string): string {
  const start = workflow.indexOf(`\n  ${name}:\n`)
  if (start < 0) throw new Error(`Missing job ${name}`)
  const end = workflow.slice(start + 1).search(/\n  [a-z_]+:\n/)
  return workflow.slice(start + 1, end < 0 ? undefined : start + 1 + end)
}

describe('workflow publication gate', () => {
  it('wires the recovery step to warn visibly while allowing the sync to continue', () => {
    const recovery = step('Recover Pages delivery of an earlier merge')
    expect(recovery).toContain('continue-on-error: true')
    const flag = recovery.match(/^\s+SYNC_RECOVERY_WARNING: '(.*)'$/m)?.[1] ?? ''
    const command = recovery.match(/^\s+run: (.+)$/m)?.[1]
    if (!command) throw new Error('Missing recovery command')
    const r = rig({ SYNC_RECOVERY_WARNING: flag, MOCK_DISPATCH_EXIT: '1' })
    const result = r.run(command)
    expect(result.status).toBe(1)
    expect(result.stdout).toContain('::warning::Pages dispatch failed while recovering an earlier merge')
    expect(result.stdout).not.toContain('::error::')
  })
  it.each([
    [cleanReport, '0', 0],
    [cleanReport.replace('standings=unchanged', 'standings=failed'), '0', 1],
    [cleanReport, '2', 1],
    [cleanReport, '137', 1],
    ['missing report', '0', 1],
    [cleanReport + ' unexpected=true', '0', 1],
    [cleanReport.split(' zones-unknown=')[0]!, '0', 1],
    [cleanReport.replace('zones-unknown=0 standings-degraded=none', 'zones-unknown=2 standings-degraded=ucl'), '0', 0],
    ['report: changed=true changes=1 urgent=1 standings=unchanged rank-moves=0 merge=hold zones-unknown=0 standings-degraded=none', '1', 0],
  ])('executes the actual report shell: %s / exit %s', (report, exit, expected) => {
    const r = rig()
    writeFileSync(resolve(r.root, 'sync-output.txt'), report + '\n')
    const code = reportShell.replaceAll('${{ steps.sync.outputs.sync_exit }}', exit)
    expect(r.run(code).status).toBe(expected)
  })
  it('publishes through verify, commit and merge only when the gate says so; a dry run never publishes', () => {
    const publishing = ['Verify the written snapshot', 'Commit and push the rolling sync branch', 'Open or update the sync PR', "Approve the PR's held verify run"]
    for (const name of publishing) {
      expect(step(name)).toContain("if: steps.mode.outputs.dry_run == 'false' && steps.gate.outputs.publish == 'true'\n")
      expect(job('sync')).toContain(`      - name: ${name}\n`)
    }
    expect(step('Classify a red run')).toContain("if: failure() && github.event.inputs.dry_run != 'true'\n")
    // The gate post and the merge run in later jobs. Each job's own condition repeats the
    // publish decision, and names no status function, so a failed or skipped job before it
    // skips it too.
    expect(job('sync')).toContain("      dry_run: ${{ steps.mode.outputs.dry_run }}\n      publish: ${{ steps.gate.outputs.publish }}\n")
    const publishes = "needs.sync.outputs.dry_run == 'false' && needs.sync.outputs.publish == 'true'\n"
    expect(job('gate_status')).toContain(`    needs: sync\n    if: github.ref == 'refs/heads/main' && ${publishes}`)
    expect(job('land')).toContain(`    needs: [sync, gate_status]\n    if: ${publishes}`)
    const landing = ['Merge the snapshot once verify is green', 'Confirm merge and request Pages delivery']
    for (const name of landing) {
      expect(job('land')).toContain(`      - name: ${name}\n`)
      expect(step(name)).not.toContain('        if:')
    }
    const names = [...publishing, 'Classify a red run', 'Post kickoff/360 on the snapshot commit', ...landing, 'Classify a red landing']
    const gate = step('Decide whether this run publishes')
    expect(gate).toContain("steps.report.conclusion == 'success'")
    expect(gate).toContain('npx tsx scripts/publish-gate.ts')
    expect(step('Record the change digest')).toContain("steps.gate.outputs.publish == 'true'")
    expect(step('Record the change digest')).toContain("&& steps.report.outputs.changed == 'true'")
    expect(step('Commit and push the rolling sync branch')).toContain('src/data/fixtures.json src/data/meta.json src/data/standings.json')
    expect(step('Publish only from main')).toContain('refs/heads/main')
    expect(step('Merge the snapshot once verify is green')).toContain('--match-head-commit "$SYNC_HEAD_SHA"')
    const positions = names.map((name) => workflow.indexOf(`- name: ${name}\n`))
    expect(positions).toEqual([...positions].sort((a, b) => a - b))
  })

  it('uses the structured-summary renderer in the actual PR step', () => {
    expect(workflow).toContain('SYNC_SUMMARY_PATH: ${{ runner.temp }}/sync-summary.json')
    expect(syncPrShell).toContain('npx tsx scripts/sync-pr-body.ts')
    expect(syncPrShell).toContain('--body-file pr-body.md')
    expect(syncPrShell).not.toMatch(/checklist|\[ \]/i)
  })

  it('classifies each job through the one script, with the values that job holds', () => {
    const classify = (name: string) => step(name).split('\n').slice(1).join('\n')
    expect(classify('Classify a red run')).toBe(
      "        if: failure() && github.event.inputs.dry_run != 'true'\n" +
      '        env:\n' +
      '          PR_NUMBER: ${{ steps.pr.outputs.number }}\n' +
      `        run: ${classifierShell}\n`)
    expect(classify('Classify a red gate')).toMatch(new RegExp(
      '^        if: failure\\(\\)\\n' +
      '        env:\\n' +
      '          DELIVERY: merge_unconfirmed\\n' +
      "          DETAIL: \\$\\{\\{ steps\\.post\\.outputs\\.delivery_detail \\|\\| '[^'\\n]+' \\}\\}\\n" +
      '          PR_NUMBER: \\$\\{\\{ needs\\.sync\\.outputs\\.pr_number \\}\\}\\n' +
      `        run: ${classifierShell.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\n$`))
    expect(classify('Classify a red landing')).toBe(
      '        if: failure()\n' +
      '        env:\n' +
      '          DELIVERY: ${{ steps.deliver.outputs.delivery }}\n' +
      '          DETAIL: ${{ steps.deliver.outputs.delivery_detail }}\n' +
      '          PR_NUMBER: ${{ needs.sync.outputs.pr_number }}\n' +
      `        run: ${classifierShell}\n`)
  })

  it('says the run was not classified when the checkout left no classifier on disk', () => {
    const r = rig({ DELIVERY: 'merge_unconfirmed', DETAIL: 'unused', PR_NUMBER: '55' })
    rmSync(resolve(r.root, 'scripts', 'classify-sync-failure.sh'))
    const status = runShell(r, classifierShell)
    expect(status.status).toBe(0)
    expect(status.stdout).toBe('::error title=NOT CLASSIFIED::scripts/classify-sync-failure.sh did not run to its end, ' +
      'most likely because the checkout failed. Read the failed step above, since nothing here says which half failed.\n')
    expect(readFileSync(resolve(r.root, 'summary'), 'utf8')).toBe('')
  })

  it('leaves the fallback silent when the classifier ran', () => {
    const r = rig({ DELIVERY: '', PR_NUMBER: '' })
    const status = runShell(r, classifierShell)
    expect(status.status).toBe(0)
    expect(status.stdout).toContain('::error title=DATA FAILED::DATA FAILED')
    expect(status.stdout).not.toContain('NOT CLASSIFIED')
  })

  it('classifies a refused gate post as MERGE UNCONFIRMED with the reason the post recorded', () => {
    const detail = 'The kickoff/360 status was not posted, so the snapshot cannot merge. Refused: the commit, against its parent, changes 1 path(s) the sync does not stage: ` package.json `'
    const r = rig({ DELIVERY: 'merge_unconfirmed', DETAIL: detail, PR_NUMBER: '55' })
    const status = runShell(r, classifierShell)
    expect(status.status).toBe(0)
    expect(status.stdout).toContain(`::error title=MERGE UNCONFIRMED::MERGE UNCONFIRMED — ${detail}`)
    expect(readFileSync(resolve(r.root, 'summary'), 'utf8')).toContain('` package.json `')
  })

  it('classifies delivery failures from finish-sync outputs as DELIVERY FAILED', () => {
    const r = rig({ DELIVERY: 'delivery_failed', DETAIL: 'The snapshot is on main at aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa, but the Pages request failed; the live site may lag behind main.', PR_NUMBER: '55' })
    const status = runShell(r, `${classifierShell}\n`)
    expect(status.status).toBe(0)
    expect(status.stdout).toContain('::error title=DELIVERY FAILED::DELIVERY FAILED')
    const summary = readFileSync(resolve(r.root, 'summary'), 'utf8')
    expect(summary).toContain('## DELIVERY FAILED')
    expect(summary).toContain('site may lag behind main')
  })

  it('classifies missing delivery output as merge-unconfirmed when a PR exists', () => {
    const r = rig({ DELIVERY: '', PR_NUMBER: '55' })
    const status = runShell(r, `${classifierShell}\n`)
    expect(status.status).toBe(0)
    const summary = readFileSync(resolve(r.root, 'summary'), 'utf8')
    expect(summary).toContain('## MERGE UNCONFIRMED')
    expect(summary).toContain('auto-merge may be off')
  })

  it('preserves the recorded merge-unconfirmed cause from finish-sync', () => {
    const detail = `The sync PR head changed from ${SHA}; the expected snapshot is unconfirmed.`
    const r = rig({ DELIVERY: 'merge_unconfirmed', DETAIL: detail, PR_NUMBER: '55' })
    const status = runShell(r, `${classifierShell}\n`)
    expect(status.status).toBe(0)
    const summary = readFileSync(resolve(r.root, 'summary'), 'utf8')
    expect(summary).toContain(detail)
    expect(summary).not.toContain('auto-merge may be off')
  })

  it('classifies missing delivery output as data-failed when no PR exists', () => {
    const r = rig({ DELIVERY: '', PR_NUMBER: '' })
    const status = runShell(r, `${classifierShell}\n`)
    expect(status.status).toBe(0)
    const summary = readFileSync(resolve(r.root, 'summary'), 'utf8')
    expect(summary).toContain('## DATA FAILED')
  })
})

// The cadence is a claim like any other. A day list once named Sun/Tue/Wed/Fri/Sat the
// "match days", while the committed snapshot held 239 future Thursday kickoffs and 23 Monday
// ones; and two crons that share an hour queue a second fetch behind the first, because
// cancel-in-progress is false. Both are pinned here rather than left to a comment.
describe('the sync schedule', () => {
  const crons = [...workflow.matchAll(/^ {4}- cron: '([^']+)'$/gm)].map((m) => m[1]!)
  const fields = (cron: string) => cron.split(' ')
  const hours = (cron: string) => new Set(fields(cron)[1]!.split(',').flatMap((part) => {
    const [from, to] = part.split('-').map(Number) as [number, number?]
    return to === undefined ? [from] : Array.from({ length: to - from + 1 }, (_, i) => from + i)
  }))

  it('is a daily backbone plus an hourly window, on every day of the week', () => {
    expect(crons).toHaveLength(2)
    for (const cron of crons) {
      const [minute, , dayOfMonth, month, dayOfWeek] = fields(cron)
      expect(minute).toBe('23')
      // No day restriction: a Thursday European night and a Monday Serie A night are match
      // days too, and skipping a quiet day in the cron is the gate this workflow refuses.
      expect([dayOfMonth, month, dayOfWeek]).toEqual(['*', '*', '*'])
    }
    expect([...hours(crons[0]!)].sort((a, b) => a - b)).toEqual([1, 7, 13, 19])
    expect([...hours(crons[1]!)].sort((a, b) => a - b)).toEqual([11, 12, 14, 15, 16, 17, 18, 20, 21, 22, 23])
  })

  it('never schedules the same hour twice', () => {
    const backbone = hours(crons[0]!)
    for (const hour of hours(crons[1]!)) expect(backbone.has(hour)).toBe(false)
    const covered = new Set([...backbone, ...hours(crons[1]!)])
    for (let hour = 11; hour <= 23; hour++) expect(covered.has(hour)).toBe(true)
  })
})
