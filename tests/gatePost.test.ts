import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { checkSyncCommit, main, readGateContext, Refusal, SYNC_PATHS, type Api } from '../scripts/gate-post'
import { main as classify } from '../scripts/tier'

const repo = 'owner/repo'
const HEAD = 'a'.repeat(40)
const MAIN = 'b'.repeat(40)
const OTHER = 'c'.repeat(40)
const commitEndpoint = `repos/${repo}/commits/${HEAD}`
const compareEndpoint = `repos/${repo}/compare/main...${HEAD}`
const pull = `repos/${repo}/pulls/382`
const file = (filename: string, previous_filename?: string) => ({ filename, status: 'modified', previous_filename })
const data = SYNC_PATHS.map((path) => file(path))

const dirs: string[] = []
afterEach(() => {
  vi.restoreAllMocks()
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true })
})

type Commit = { sha: string; parents: { sha: string }[]; files: unknown }
type Compare = {
  status: string; ahead_by: number; behind_by: number
  base_commit: { sha: string }; merge_base_commit: { sha: string } | null; files: unknown
}
type Pull = { base: { ref: string; repo: { id: number } | null }; head: { sha: string; repo: { id: number } | null } }

function rig(over: {
  commit?: Partial<Commit>; compare?: Partial<Compare>; pr?: Pull
  env?: Record<string, string | undefined>; fail?: string; posted?: object
} = {}) {
  const dir = mkdtempSync(`${tmpdir()}/kickoff-gate-post-`); dirs.push(dir)
  writeFileSync(`${dir}/event.json`, '{"number":382}')
  writeFileSync(`${dir}/summary.md`, '')
  writeFileSync(`${dir}/outputs`, '')
  const env: Record<string, string | undefined> = {
    GITHUB_REPOSITORY: repo, GITHUB_REF: 'refs/heads/main', GITHUB_EVENT_PATH: `${dir}/event.json`,
    GITHUB_STEP_SUMMARY: `${dir}/summary.md`, GITHUB_OUTPUT: `${dir}/outputs`,
    GITHUB_SERVER_URL: 'https://github.com', GITHUB_RUN_ID: '77', GITHUB_RUN_ATTEMPT: '1', GATE_HEAD_SHA: HEAD, ...over.env,
  }
  const commit: Commit = { sha: HEAD, parents: [{ sha: MAIN }], files: data, ...over.commit }
  const compare: Compare = {
    status: 'ahead', ahead_by: 1, behind_by: 0, base_commit: { sha: MAIN }, merge_base_commit: { sha: MAIN },
    files: data, ...over.compare,
  }
  const pr: Pull = over.pr ?? { base: { ref: 'main', repo: { id: 1 } }, head: { sha: HEAD, repo: { id: 1 } } }
  const api = vi.fn<Api>((...args) => {
    if (over.fail && args[0] === over.fail) throw new Error('read failed')
    if (args[0] === commitEndpoint) return JSON.stringify(commit)
    if (args[0] === compareEndpoint) return JSON.stringify(compare)
    if (args[0] === pull) return JSON.stringify(pr)
    throw new Error(`Unexpected read: ${JSON.stringify(args)}`)
  })
  const post = vi.fn<Api>(() => JSON.stringify(over.posted ?? { state: 'success', context: 'kickoff/360' }))
  const log = vi.spyOn(console, 'log').mockImplementation(() => {})
  return {
    api, post, env,
    run: (mode: string) => main(mode, env, api, post),
    summary: () => readFileSync(`${dir}/summary.md`, 'utf8'),
    outputs: () => readFileSync(`${dir}/outputs`, 'utf8'),
    logged: () => log.mock.calls.map(([line]) => String(line)).join('\n'),
  }
}

const status = (description: string) => ['--method', 'POST', `repos/${repo}/statuses/${HEAD}`,
  '-f', 'state=success', '-f', 'context=kickoff/360', '-f', `description=${description}`,
  '-f', `target_url=https://github.com/${repo}/actions/runs/77`]

describe('the gate context', () => {
  it('is the one this repository configures', () => {
    const config = readFileSync(new URL('../.elenchus.json', import.meta.url), 'utf8')
    expect(readGateContext(config)).toBe('kickoff/360')
    expect(readGateContext('{"gate":{"context":"other/gate"}}')).toBe('other/gate')
  })

  it.each(['{}', '{"gate":{}}', '{"gate":{"context":" "}}', '{"gate":{"context":360}}'])('refuses %s', (config) => {
    expect(() => readGateContext(config)).toThrow(Refusal)
  })
})

describe('the sync post (Tier 0)', () => {
  it('stages exactly the paths the gate allows', () => {
    const workflow = readFileSync(new URL('../.github/workflows/sync.yml', import.meta.url), 'utf8')
    const staged = [...workflow.matchAll(/^ +git add (.+)$/gm)].map((match) => match[1]!.split(' '))
    expect(staged).toEqual([[...SYNC_PATHS]])
    expect(SYNC_PATHS).toEqual(['src/data/fixtures.json', 'src/data/meta.json', 'src/data/standings.json', 'docs/sync-digest.md'])
  })

  it('posts once, on the commit, after both readings name only the sync paths', () => {
    const r = rig()
    expect(r.run('sync')).toBe(0)
    expect(r.api.mock.calls).toEqual([[commitEndpoint], [compareEndpoint]])
    expect(r.post.mock.calls).toEqual([status('Tier 0: the scheduled sync changed only its own data paths')])
    expect(r.summary()).toContain(`Posted \` kickoff/360 \` (success) on \` ${HEAD} \`. Tier 0.`)
    expect(r.outputs()).toBe('')
  })

  // Beni, 10 Dec 2026: main may move while the sync job runs. The parent is still the merge
  // base and the branch is still one commit ahead, so the squash applies the same four files.
  it('posts when main has moved on past the parent since the run started', () => {
    const r = rig({ compare: { status: 'diverged', behind_by: 3, base_commit: { sha: OTHER } } })
    expect(r.run('sync')).toBe(0)
    expect(r.post.mock.calls).toEqual([status('Tier 0: the scheduled sync changed only its own data paths')])
  })

  it('posts for a quiet refresh that leaves the digest alone', () => {
    const quiet = data.filter(({ filename }) => filename !== 'docs/sync-digest.md')
    const r = rig({ commit: { files: quiet }, compare: { files: quiet } })
    expect(r.run('sync')).toBe(0)
    expect(r.post).toHaveBeenCalledTimes(1)
    expect(r.summary()).not.toContain('docs/sync-digest.md')
  })

  it.each<[string, Parameters<typeof rig>[0], string]>([
    ['a workflow in the commit', { commit: { files: [...data, file('.github/workflows/sync.yml')] } }, '.github/workflows/sync.yml'],
    ['another file under src/data', { commit: { files: [file('src/data/other.json')] } }, 'src/data/other.json'],
    ['a rename out of a script', { commit: { files: [file('src/data/meta.json', 'scripts/sync.ts')] } }, 'scripts/sync.ts'],
    ['a path only the comparison shows', { compare: { files: [...data, file('package.json')] } }, 'package.json'],
    ['a rename only the comparison shows', { compare: { files: [file('docs/sync-digest.md', 'AGENTS.md')] } }, 'AGENTS.md'],
    ['an empty commit', { commit: { files: [] } }, 'the commit lists no changed file'],
    ['a commit with no file list', { commit: { files: undefined } }, 'the commit lists no changed file'],
    ['a comparison with no file list', { compare: { files: undefined } }, 'the comparison with main lists no changed file'],
    ['a file entry with no name', { commit: { files: [{ status: 'modified' }] } }, 'a file entry with no name'],
    ['a merge commit', { commit: { parents: [{ sha: MAIN }, { sha: OTHER }] } }, '2 parents, not one'],
    ['a root commit', { commit: { parents: [] } }, '0 parents, not one'],
    ['a different commit in the answer', { commit: { sha: OTHER } }, 'a different commit'],
    ['a parent that is not the merge base', { compare: { merge_base_commit: { sha: OTHER } } }, `merge base ${OTHER.slice(0, 7)}, parent ${MAIN.slice(0, 7)}`],
    ['no merge base in the comparison', { compare: { merge_base_commit: null } }, 'merge base not named'],
    ['two commits ahead', { compare: { ahead_by: 2 } }, 'ahead 2'],
    ['a comparison that is not ahead at all', { compare: { status: 'identical', ahead_by: 0 } }, 'ahead 0'],
    ['a failed commit read', { fail: commitEndpoint }, 'Failed: read failed'],
    ['a failed comparison read', { fail: compareEndpoint }, 'Failed: read failed'],
    ['a short SHA', { env: { GATE_HEAD_SHA: 'abc1234' } }, 'not 40 hex characters'],
    ['a feature branch', { env: { GITHUB_REF: 'refs/heads/sprint-5-gate' } }, 'the sync posts only from main'],
  ])('posts nothing and fails for %s', (_, over, reason) => {
    const r = rig(over)
    expect(r.run('sync')).toBe(1)
    expect(r.post).not.toHaveBeenCalled()
    expect(r.summary()).toContain('Posted nothing.')
    expect(r.summary()).toContain(reason)
    expect(r.logged()).toContain('::error title=kickoff/360 not posted::')
    const [delivery, detail, ...rest] = r.outputs().trimEnd().split('\n')
    expect(delivery).toBe('delivery=merge_unconfirmed')
    expect(detail).toContain('delivery_detail=The kickoff/360 status was not posted, so the snapshot cannot merge.')
    expect(detail).toContain(reason)
    expect(rest).toEqual([])
  })

  it('keeps a hostile path on one output line and out of workflow commands', () => {
    const hostile = 'src/data/x\ndelivery=merged\n::notice::%0Aowned'
    const r = rig({ commit: { files: [file(hostile)] } })
    expect(r.run('sync')).toBe(1)
    expect(r.outputs().trimEnd().split('\n')).toHaveLength(2)
    expect(r.outputs()).toContain('src/data/x\\ndelivery=merged\\n::notice::%0Aowned')
    for (const line of r.logged().split('\n')) expect(line).not.toMatch(/^(?:delivery=|::notice::)/)
    expect(r.logged()).toContain('%250Aowned')
  })

  it('reads nothing and posts nothing without the App token', () => {
    const r = rig()
    expect(main('sync', r.env, r.api)).toBe(1)
    expect(r.api).not.toHaveBeenCalled()
    expect(r.summary()).toContain('Refused: no App token was given')
  })

  it('fails when GitHub does not record the status it was sent', () => {
    const r = rig({ posted: { state: 'pending', context: 'kickoff/360' } })
    expect(r.run('sync')).toBe(1)
    expect(r.post).toHaveBeenCalledTimes(1)
    expect(r.summary()).toContain(`Failed: GitHub did not record kickoff/360 on ${HEAD}`)
  })

  it('returns the changed paths, sorted and without repeats', () => {
    const r = rig({ commit: { files: [file('src/data/meta.json'), file('docs/sync-digest.md'), file('src/data/meta.json')] } })
    expect(checkSyncCommit(r.api, repo, HEAD)).toEqual(['docs/sync-digest.md', 'src/data/meta.json'])
  })
})

describe('the tier post (Tiers 1 and 2)', () => {
  it.each(['1', '2'])('posts Tier %s on the classified head of a same-repo pull request into main', (tier) => {
    const r = rig({ env: { GATE_TIER: tier, GITHUB_REF: 'refs/heads/main' } })
    expect(r.run('tier')).toBe(0)
    expect(r.api.mock.calls).toEqual([[pull]])
    expect(r.post.mock.calls).toEqual([status(`Tier ${tier}: computed by the tier workflow from main's list`)])
    expect(r.summary()).toContain(`on \` ${HEAD} \`. Tier ${tier}, pull request #382.`)
  })

  it.each(['0', '3', '12', ' 1'])('posts nothing for computed tier %j and reads no pull request', (tier) => {
    const r = rig({ env: { GATE_TIER: tier } })
    expect(r.run('tier')).toBe(0)
    expect(r.api).not.toHaveBeenCalled()
    expect(r.post).not.toHaveBeenCalled()
    expect(r.summary()).toContain(`Posted nothing. Computed tier \` ${tier} \` is not 1 or 2.`)
  })

  it.each(['', undefined])('posts nothing when the tier job handed over no tier (%j)', (tier) => {
    const r = rig({ env: { GATE_TIER: tier } })
    expect(r.run('tier')).toBe(0)
    expect(r.api).not.toHaveBeenCalled()
    expect(r.post).not.toHaveBeenCalled()
    expect(r.summary()).toContain('Posted nothing. The tier job handed the gate no tier.')
  })

  // GitHub re-runs a workflow at the commit of its first attempt, so a re-run would classify
  // with that commit's Tier 3 list. Only a first attempt posts.
  it.each(['2', '50', '', undefined, '01', '1 '])('posts nothing and fails on run attempt %j, before reading the pull request', (attempt) => {
    const r = rig({ env: { GATE_TIER: '1', GITHUB_RUN_ATTEMPT: attempt } })
    expect(r.run('tier')).toBe(1)
    expect(r.api).not.toHaveBeenCalled()
    expect(r.post).not.toHaveBeenCalled()
    expect(r.summary()).toContain(`Posted nothing. Refused: this is attempt \` ${attempt} \` of the run`)
    expect(r.summary()).toContain('Push to the branch, or close and reopen the pull request, for a fresh run')
  })

  it('still ends green on a re-run that has nothing to post', () => {
    const r = rig({ env: { GATE_TIER: '3', GITHUB_RUN_ATTEMPT: '2' } })
    expect(r.run('tier')).toBe(0)
    expect(r.summary()).toContain('Posted nothing. Computed tier ` 3 ` is not 1 or 2.')
  })

  it('leaves the sync post to a re-run: its check reads the commit, not a list from the run\'s day', () => {
    const r = rig({ env: { GITHUB_RUN_ATTEMPT: '2' } })
    expect(r.run('sync')).toBe(0)
    expect(r.post).toHaveBeenCalledTimes(1)
  })

  it('posts nothing when the base is not main', () => {
    const r = rig({ env: { GATE_TIER: '2' }, pr: { base: { ref: 'gallery/integration', repo: { id: 1 } }, head: { sha: HEAD, repo: { id: 1 } } } })
    expect(r.run('tier')).toBe(0)
    expect(r.post).not.toHaveBeenCalled()
    expect(r.summary()).toContain('The base is ` gallery/integration `, not ` main `.')
  })

  it.each<[string, { id: number } | null]>([['another repository', { id: 2 }], ['a deleted fork', null]])(
    'posts nothing for a head in %s', (_, headRepo) => {
      const r = rig({ env: { GATE_TIER: '1' }, pr: { base: { ref: 'main', repo: { id: 1 } }, head: { sha: HEAD, repo: headRepo } } })
      expect(r.run('tier')).toBe(0)
      expect(r.post).not.toHaveBeenCalled()
      expect(r.summary()).toContain('Posted nothing. Fork pull request.')
    },
  )

  it('posts nothing when the head moved after it was classified', () => {
    const r = rig({ env: { GATE_TIER: '2' }, pr: { base: { ref: 'main', repo: { id: 1 } }, head: { sha: OTHER, repo: { id: 1 } } } })
    expect(r.run('tier')).toBe(0)
    expect(r.post).not.toHaveBeenCalled()
    expect(r.summary()).toContain(`The head moved from \` ${HEAD} \` to \` ${OTHER} \` after it was classified.`)
  })

  it.each<[string, Parameters<typeof rig>[0], string]>([
    ['a failed pull request read', { env: { GATE_TIER: '1' }, fail: pull }, 'Failed: read failed'],
    ['a head that is not a SHA', { env: { GATE_TIER: '1', GATE_HEAD_SHA: 'head' } }, 'the classified head SHA is not 40 hex characters'],
    ['no repository', { env: { GATE_TIER: '1', GITHUB_REPOSITORY: undefined } }, 'Run the gate post in a GitHub workflow'],
  ])('posts nothing and fails for %s', (_, over, reason) => {
    const r = rig(over)
    expect(r.run('tier')).toBe(1)
    expect(r.post).not.toHaveBeenCalled()
    expect(r.summary()).toContain(reason)
    expect(r.outputs()).toBe('')
  })
})

// The two jobs end to end: scripts/tier.ts classifies, its outputs become the gate job's
// inputs, and scripts/gate-post.ts decides the post. A pull request can name `main` when the
// event fires, another base while its files are read, and `main` again when the post is
// decided. Against `side` the head changes one doc; against `main` it also adds a workflow.
describe('a pull request retargeted between the two jobs', () => {
  const doc = { filename: 'docs/guide.md', status: 'modified', patch: '@@ -1 +1 @@\n-a\n+b' }
  const workflow = { filename: '.github/workflows/x.yml', status: 'added', patch: '@@ -0,0 +1 @@\n+on: push' }
  const againstMain = [workflow, doc]

  function twoJobs(over: { bases: [string, string, string]; listed: object[]; compared?: object[] }) {
    const dir = mkdtempSync(`${tmpdir()}/kickoff-gate-retarget-`); dirs.push(dir)
    writeFileSync(`${dir}/event.json`, '{"number":382}')
    for (const name of ['summary.md', 'outputs']) writeFileSync(`${dir}/${name}`, '')
    vi.spyOn(console, 'log').mockImplementation(() => {})
    const bases = [...over.bases]
    const reads: string[] = []
    const api = (...args: string[]) => {
      reads.push(args.at(-1)!)
      if (args[0] === pull) return JSON.stringify({
        base: { ref: bases.shift(), sha: MAIN, repo: { id: 1 } }, head: { ref: 'topic', sha: HEAD, repo: { id: 1 } },
        user: { login: 'seat' }, body: '', labels: [{ name: 'tier-1' }], changed_files: over.listed.length,
      })
      if (args.at(-1) === `${pull}/files?per_page=100`) return JSON.stringify([over.listed])
      if (args[0] === compareEndpoint) return JSON.stringify({ files: over.compared ?? againstMain })
      if (args.at(-1) === `repos/${repo}/issues/382/events?per_page=100`) return JSON.stringify([[]])
      if (args.at(-1) === `repos/${repo}/labels?per_page=100`) return JSON.stringify([[{ name: 'tier-1' }, { name: 'tier-3' }]])
      if (args[1] === 'POST' && args[2] === `repos/${repo}/issues/382/labels`) return JSON.stringify([{ name: 'tier-3' }])
      throw new Error(`Unexpected read: ${JSON.stringify(args)}`)
    }
    const shared = { GITHUB_REPOSITORY: repo, GITHUB_EVENT_PATH: `${dir}/event.json`, GITHUB_STEP_SUMMARY: `${dir}/summary.md` }
    classify(api, { ...shared, GITHUB_SHA: MAIN, GITHUB_OUTPUT: `${dir}/outputs` })
    const outputs = Object.fromEntries(readFileSync(`${dir}/outputs`, 'utf8').trimEnd().split('\n').map((line) => line.split('=')))
    const post = vi.fn<Api>(() => JSON.stringify({ state: 'success', context: 'kickoff/360' }))
    const exit = main('tier', {
      ...shared, GITHUB_REF: 'refs/heads/main', GITHUB_RUN_ATTEMPT: '1', GATE_TIER: outputs.gate_tier, GATE_HEAD_SHA: outputs.head_sha,
    }, api, post)
    return { outputs, exit, post, reads, summary: readFileSync(`${dir}/summary.md`, 'utf8') }
  }

  it('posts nothing when the files were read under another base and the post is decided under main', () => {
    const r = twoJobs({ bases: ['side', 'side', 'main'], listed: [doc] })
    expect(r.summary).toContain('Computed **Tier 1**.')
    expect(r.outputs).toEqual({ gate_tier: '', head_sha: HEAD })
    expect(r.exit).toBe(0)
    expect(r.post).not.toHaveBeenCalled()
  })

  it('posts nothing when the base flips to another branch and back inside the classifying job', () => {
    const r = twoJobs({ bases: ['main', 'main', 'main'], listed: [doc] })
    expect(r.summary).toContain('Computed **Tier 1**.')
    expect(r.reads).toContain(compareEndpoint)
    expect(r.outputs).toEqual({ gate_tier: '', head_sha: HEAD })
    expect(r.exit).toBe(0)
    expect(r.post).not.toHaveBeenCalled()
  })

  it('posts nothing for the same head once its file list is read under main', () => {
    const r = twoJobs({ bases: ['main', 'main', 'main'], listed: againstMain })
    expect(r.summary).toContain('Computed **Tier 3**.')
    expect(r.outputs).toEqual({ gate_tier: '3', head_sha: HEAD })
    expect(r.post).not.toHaveBeenCalled()
  })

  it('posts Tier 1 when the head changes only the doc against main too', () => {
    const r = twoJobs({ bases: ['main', 'main', 'main'], listed: [doc], compared: [doc] })
    expect(r.outputs).toEqual({ gate_tier: '1', head_sha: HEAD })
    expect(r.exit).toBe(0)
    expect(r.post.mock.calls).toEqual([['--method', 'POST', `repos/${repo}/statuses/${HEAD}`,
      '-f', 'state=success', '-f', 'context=kickoff/360', '-f', "description=Tier 1: computed by the tier workflow from main's list"]])
  })
})

describe('gate post entry point', () => {
  it.each(['', 'both', 'Sync'])('refuses mode %j', (mode) => {
    const r = rig()
    expect(r.run(mode)).toBe(1)
    expect(r.api).not.toHaveBeenCalled()
    expect(r.post).not.toHaveBeenCalled()
    expect(r.summary()).toContain('Usage: node scripts/gate-post.ts <sync|tier>')
  })

  it('runs under plain Node, as the workflows call it', () => {
    const script = fileURLToPath(new URL('../scripts/gate-post.ts', import.meta.url))
    const result = spawnSync(process.execPath, [script, 'sync'], {
      env: { ...process.env, GITHUB_REPOSITORY: repo, GATE_TOKEN: '', GITHUB_STEP_SUMMARY: '', GITHUB_OUTPUT: '' }, encoding: 'utf8',
    })
    expect(result.status).toBe(1)
    expect(result.stdout).toContain('::error title=kickoff/360 not posted::Refused: no App token was given')
  })

  it('imports only Node built-ins', () => {
    const script = readFileSync(new URL('../scripts/gate-post.ts', import.meta.url), 'utf8')
    expect([...script.matchAll(/^import .+ from '([^']+)'$/gm)].map((match) => match[1]))
      .toEqual(['node:child_process', 'node:fs', 'node:url'])
  })
})

describe('the workflows that post the gate', () => {
  const read = (name: string) => readFileSync(new URL(`../.github/workflows/${name}.yml`, import.meta.url), 'utf8')
  const sync = read('sync')
  const tier = read('tier')
  const tokenStep = (workflow: string) => {
    const start = workflow.indexOf('      # v3.4.0 is commit ')
    return workflow.slice(start, workflow.indexOf('\n      - name: Post kickoff/360', start))
  }

  it('mints the App token the same way in both, from an action pinned by full commit', () => {
    expect(tokenStep(sync)).toBe(tokenStep(tier))
    expect(tokenStep(sync)).toBe(
      '      # v3.4.0 is commit f418cff399f7aef4c2f0ad47e25ca7a6abbdd6fc:\n' +
      '      # gh api repos/actions/create-github-app-token/git/ref/tags/v3.4.0 --jq .object.sha\n' +
      '      - name: Mint the kickoff/360 App token\n' +
      '        id: app\n' +
      '        uses: actions/create-github-app-token@f418cff399f7aef4c2f0ad47e25ca7a6abbdd6fc # v3.4.0\n' +
      '        with:\n' +
      '          app-id: ${{ vars.ELENCHUS_APP_ID }}\n' +
      '          private-key: ${{ secrets.ELENCHUS_APP_PRIVATE_KEY }}\n' +
      '          permission-statuses: write')
  })

  // A tag can be moved to another commit; a commit cannot. Every action that runs in the job
  // holding the key is named by its commit, and the other jobs in these files hold no key.
  it.each([['sync.yml', sync, 'gate_status'], ['tier.yml', tier, 'gate']])('%s pins every action in its key job by full commit', (_, workflow, name) => {
    const jobs = workflow.replace(/^ *#.*\n/gm, '').split('\njobs:\n')[1]!.split(/\n(?=  [a-z_]+:\n)/)
    const keyJobs = jobs.filter((job) => /\b(?:vars|secrets)\.|^ +environment:/m.test(job))
    expect(keyJobs.map((job) => /^ {2}([a-z_]+):/m.exec(job)?.[1])).toEqual([name])
    expect(keyJobs[0]!.match(/^ +(?:- )?uses: .+$/gm)?.map((line) => line.trim().replace(/^- /, ''))).toEqual([
      'uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1',
      'uses: actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0',
      'uses: actions/create-github-app-token@f418cff399f7aef4c2f0ad47e25ca7a6abbdd6fc # v3.4.0',
    ])
  })

  it.each([['sync.yml', sync], ['tier.yml', tier]])('%s reads the environment, its id and its key in one job and one step', (_, workflow) => {
    expect(workflow.match(/^ +environment:\n +name: .+\n +deployment: .+$/gm)).toEqual([
      '    environment:\n      name: kickoff-360\n      deployment: false',
    ])
    expect(workflow.match(/\bkickoff-360\b(?!`)/g)).toHaveLength(1)
    expect(workflow.match(/\$\{\{[^}]*\b(?:vars|secrets)\.[^}]*\}\}/g))
      .toEqual(['${{ vars.ELENCHUS_APP_ID }}', '${{ secrets.ELENCHUS_APP_PRIVATE_KEY }}'])
    expect(workflow.match(/steps\.app\.outputs\.token/g)).toHaveLength(1)
    expect(workflow.match(/^ +GATE_TOKEN: .+$/gm)).toEqual(['          GATE_TOKEN: ${{ steps.app.outputs.token }}'])
    expect(workflow.match(/^ +run: node scripts\/gate-post\.ts .+$/gm)).toHaveLength(1)
  })

  it('gives the sync post a read-only job that takes the commit the sync job pushed', () => {
    const job = sync.slice(sync.indexOf('\n  gate_status:\n'), sync.indexOf('\n  land:\n'))
    expect(job).toContain('    permissions:\n      contents: read\n    steps:\n')
    expect(job).toContain(
      '      - name: Post kickoff/360 on the snapshot commit\n' +
      '        id: post\n' +
      '        env:\n' +
      '          GH_TOKEN: ${{ github.token }}\n' +
      '          GATE_TOKEN: ${{ steps.app.outputs.token }}\n' +
      '          GATE_HEAD_SHA: ${{ needs.sync.outputs.head_sha }}\n' +
      '        run: node scripts/gate-post.ts sync\n')
    expect(sync).toContain('      head_sha: ${{ steps.commit.outputs.head_sha }}\n')
    expect(sync).toContain('          echo "head_sha=$(git rev-parse HEAD)" >> "$GITHUB_OUTPUT"\n          git push --force origin HEAD:sync/scheduled\n')
  })
})
