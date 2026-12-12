import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { posix } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it, vi } from 'vitest'
import { classifyTier, main, matchesPath, parseTier3Rules, type ChangedFile, type PullRequestFacts } from '../scripts/tier'

const heading = '### Tier 3 paths'
const agents = readFileSync(new URL('../AGENTS.md', import.meta.url), 'utf8')
const human: PullRequestFacts = { headRef: 'topic', authorLogin: 'someone', sameRepo: true }
const scheduled: PullRequestFacts = { headRef: 'sync/scheduled', authorLogin: 'github-actions[bot]', sameRepo: true }
const change = (filename: string, patch?: string): ChangedFile => ({ filename, status: 'modified', patch })
const patch = (...lines: string[]) => ['@@ -1,3 +1,4 @@', ...lines].join('\n')

describe('Tier 3 list', () => {
  it('requires the heading and at least one entry', () => {
    expect(() => parseTier3Rules('## Agent instructions')).toThrow('missing the ### Tier 3 paths heading')
    expect(() => parseTier3Rules(`${heading}\n\n- No entries.\n\n### Unrelated\n- \`other.ts\``))
      .toThrow('zero entries under ### Tier 3 paths')
  })

  it('reads bullet entries and skips examples, URL parameters, and the next section', () => {
    const policy = `\`AGENTS.md\`\n${heading}\n\nFor example \`scripts/*\`.\n\n` +
      '- **Contract (`?example=`):** `src/example.ts`.\n  * Supporting code: `src/helpers/**`.\n' +
      '## Other instructions\n- `tests/outside.test.ts`'
    expect(parseTier3Rules(policy)).toEqual([{ path: 'src/example.ts' }, { path: 'src/helpers/**' }])
    expect(classifyTier(policy, [change('scripts/unlisted.ts')], human).tier).toBe(2)
  })

  it('takes at least one rule from every bullet or its nested bullets in AGENTS.md', () => {
    const section = agents.split(`\n${heading}\n`)[1]?.split(/\n#{1,3} /)[0] ?? ''
    const bullets = [...section.matchAll(/^([ \t]*)(?:[-*+]|\d+[.)])[ \t]+(.*)$/gm)]
    expect(bullets.length).toBeGreaterThan(0)
    for (const [index, bullet] of bullets.entries()) {
      const level = bullet[1]!.length
      const end = bullets.slice(index + 1).find((candidate) => candidate[1]!.length <= level)?.index
      const subtree = section.slice(bullet.index, end)
      expect(parseTier3Rules(`${heading}\n${subtree}`).length, bullet[2]).toBeGreaterThan(0)
    }
  })

  it('pins the number of distinct path entries and checks each against tracked files', () => {
    const section = agents.split(`\n${heading}\n`)[1]!
    const introduction = section.split(/^-/m)[0]!
    expect([...introduction.matchAll(/`([^`\r\n]+)`/g)].map((match) => match[1])).toEqual(['**', '*'])
    const entries = parseTier3Rules(agents).filter(({ marker }) => !marker).map(({ path }) => path)
    expect(entries).toHaveLength(100)
    expect(new Set(entries).size).toBe(entries.length)
    const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: new URL('..', import.meta.url), encoding: 'utf8' }).split('\0')
    for (const entry of entries) {
      expect(tracked.some((path) => matchesPath(path, entry)), entry).toBe(true)
    }
  })

  it('agrees with Node glob matching on each path entry for ordinary filenames', () => {
    for (const { path, marker } of parseTier3Rules(agents)) {
      if (marker) continue
      const filename = path.replaceAll('**', 'nested/example/file.ts').replaceAll('*', 'example')
      const policy = `${heading}\n- \`${path}\``
      for (const name of [filename, `other/${filename}`, `${filename}.extra`]) {
        expect(classifyTier(policy, [change(name)], human).tier === 3, `${path} against ${name}`)
          .toBe(posix.matchesGlob(name, path))
      }
    }
  })
})

describe('review tier', () => {
  it.each([
    ['src/data/nested/record.json', 'src/data/**'],
    ['src/data/.private/record.json', 'src/data/**'],
    ['.github/workflows/.example.yml', '.github/workflows/**'],
    ['scripts/.sync.ts', 'scripts/*sync*'],
    ['AGENTS.md', 'AGENTS.md'],
    ['scripts/tier.ts', 'scripts/tier.ts'],
    ['tests/tier.test.ts', 'tests/tier.test.ts'],
    ['tests/fixtures/tier/369.json', 'tests/fixtures/tier/**'],
    // What the gate on main rests on, each by name. The count of entries above cannot tell
    // `tools/elenchus/**` from one file under it, so a narrowed entry has to fail here.
    ['.github/workflows/ci.yml', '.github/workflows/**'],
    ['.github/workflows/sync.yml', '.github/workflows/**'],
    ['.github/workflows/tier.yml', '.github/workflows/**'],
    ['scripts/classify-sync-failure.sh', 'scripts/*sync*'],
    ['scripts/gate-post.ts', 'scripts/gate-post.ts'],
    ['tests/gatePost.test.ts', 'tests/gatePost.test.ts'],
    ['tests/syncPublication.test.ts', 'tests/syncPublication.test.ts'],
    ['.elenchus.json', '.elenchus.json'],
    ['tools/elenchus/package.json', 'tools/elenchus/**'],
    ['tools/elenchus/package-lock.json', 'tools/elenchus/**'],
    ['tools/elenchus/README.md', 'tools/elenchus/**'],
    ['tools/elenchus/node_modules/elenchus/dist/cli.js', 'tools/elenchus/**'],
  ])('takes Tier 3 for %s', (filename, pattern) => {
    expect(classifyTier(agents, [change(filename)], human)).toEqual({
      tier: 3,
      reasons: [{ file: filename, rule: `Tier 3 path ${pattern}` }],
    })
  })

  it('keeps a single star within one path segment and anchors literal paths', () => {
    expect(classifyTier(agents, [change('scripts/nested/sync.ts'), change('docs/AGENTS.md')], human).tier).toBe(2)
    expect(classifyTier(agents, [change('docs/AGENTS.md')], human).tier).toBe(1)
  })

  it('matches Git path case consistently, including inside globs', () => {
    expect(classifyTier(agents, [change('scripts/SYNC-tool.ts')], human).tier).toBe(2)
    expect(classifyTier(agents, [change('Scripts/sync-tool.ts')], human).tier).toBe(2)
    expect(classifyTier(agents, [change('scripts/.sync-tool.ts')], human).tier).toBe(3)
  })

  it.each([
    ['AGENTS.md', 'docs/old.md'],
    ['docs/old.md', 'AGENTS.md'],
  ])('checks both paths of a rename (%s to %s)', (previous_filename, filename) => {
    const result = classifyTier(agents, [{ filename, previous_filename, status: 'renamed' }], human)
    expect(result).toEqual({ tier: 3, reasons: [{ file: 'AGENTS.md', rule: 'Tier 3 path AGENTS.md' }] })
  })

  it.each([
    ['README.md', '+[![version](https://img.shields.io/badge/version-1.2.3)](CHANGELOG.md)', 'badge/version-'],
    ['README.md', '-[![version](https://img.shields.io/badge/version-1.2.3)](CHANGELOG.md)', 'badge/version-'],
    ['README.md', '-## ⏱️ What it does today (v1.2.3)', 'What it does today (vX.Y.Z)'],
    ['README.md', '+- **v1.2.3** — an edited release entry', '- **vX.Y.Z**'],
    ['CHANGELOG.md', '+## [1.2.3] — release date', '## [X.Y.Z]'],
    ['CHANGELOG.md', '+## [1.2.3-rc.1+build]', '## [X.Y.Z]'],
    ['CHANGELOG.md', '+## [1.2.3](url)', '## [X.Y.Z]'],
    ['CHANGELOG.md', '+##  [1.2.3]', '## [X.Y.Z]'],
  ])('checks changed release lines in %s (%s)', (filename, line, marker) => {
    expect(classifyTier(agents, [change(filename, patch(line))], human)).toEqual({
      tier: 3,
      reasons: [{ file: filename, rule: `Tier 3 release and numbering rule (${marker})` }],
    })
  })

  it.each(['README.md', 'CHANGELOG.md'])('takes Tier 3 when %s has no patch', (filename) => {
    expect(classifyTier(agents, [change(filename)], human)).toEqual({
      tier: 3,
      reasons: [{ file: filename, rule: 'Tier 3 release and numbering rule (patch unavailable)' }],
    })
  })

  it('ignores Git diff headers and unchanged release lines', () => {
    const prose = '+++ b/badge/version-1.2.3\n' + patch(' ## ⏱️ What it does today (v1.2.3)',
      ' [![version](https://img.shields.io/badge/version-1.2.3)](CHANGELOG.md)', '+Ordinary prose')
    expect(classifyTier(agents, [change('README.md', prose)], human).tier).toBe(1)
    expect(classifyTier(agents, [change('CHANGELOG.md', patch('-## [1.2.3]'))], human).tier).toBe(2)
  })

  it.each([['README.md', 'docs/old.md'], ['docs/old.md', 'README.md'], ['CHANGELOG.md', 'docs/old.md']])(
    'takes Tier 3 when a content-scoped file is renamed (%s to %s)', (previous_filename, filename) => {
      const rename = { filename, previous_filename, status: 'renamed', patch: patch('+Ordinary prose') }
      expect(classifyTier(agents, [rename], human).tier).toBe(3)
    },
  )

  const changelogAfter = '## [Unreleased]\n\n- New entry\n\n## [1.2.3]\n\n- Released entry\n'
  const changelogEdit = (patch: string, additions: number, deletions: number): ChangedFile => ({
    ...change('CHANGELOG.md', patch), changelogAfter, additions, deletions,
  })

  it('keeps an Unreleased edit at the tier set by the other files, with Tier 2 as the default', () => {
    const unreleased = changelogEdit('@@ -3 +3 @@\n-- Old entry\n+- New entry', 1, 1)
    expect(classifyTier(agents, [unreleased], human).tier).toBe(2)
    expect(classifyTier(agents, [unreleased, change('docs/guide.md')], human).tier).toBe(1)
  })

  it('allows a pure deletion at the end of Unreleased', () => {
    const unreleased = changelogEdit('@@ -5 +4,0 @@\n-- Removed entry', 0, 1)
    expect(classifyTier(agents, [unreleased, change('docs/guide.md')], human).tier).toBe(1)
  })

  it.each([
    ['a released rewrite', changelogEdit('@@ -7 +7 @@\n-- Old released entry\n+- Released entry', 1, 1)],
    ['a removed release heading', changelogEdit('@@ -5 +4,0 @@\n-## [1.1.0]', 0, 1)],
    ['edits in both sections', changelogEdit('@@ -3 +3 @@\n-- Old\n+- New entry\n@@ -7 +7 @@\n-- Old\n+- Released entry', 2, 2)],
    ['a patch with missing additions', changelogEdit('@@ -3 +3 @@\n+- New entry', 2, 0)],
    ['a patch that does not match the blob', changelogEdit('@@ -3 +3 @@\n+- A different entry', 1, 0)],
    ['an added changelog', { ...changelogEdit('@@ -0,0 +3 @@\n+- New entry', 1, 0), status: 'added' }],
    ['a removed changelog', { ...changelogEdit('@@ -3 +2,0 @@\n-- Old', 0, 1), status: 'removed' }],
  ])('keeps %s at Tier 2 beside docs', (_, changelog) => {
    expect(classifyTier(agents, [changelog, change('docs/guide.md')], human).tier).toBe(2)
  })

  it('uses the given policy for all content-scoped rules', () => {
    const policy = `${heading}\n- \`AGENTS.md\``
    expect(classifyTier(policy, [change('README.md', patch('+- **v1.2.3** — release'))], human).tier).toBe(1)
    expect(classifyTier(policy, [change('CHANGELOG.md', patch('+## [1.2.3]'))], human).tier).toBe(2)
  })

  const sync = [change('src/data/nested/fixtures.json'), change('docs/sync-digest.md')]

  it('recognizes a same-repo scheduled sync from the bot', () => {
    expect(classifyTier(agents, sync, scheduled)).toEqual({
      tier: 0,
      reasons: sync.map(({ filename }) => ({ file: filename, rule: 'Tier 0 scheduled sync exception' })),
    })
  })

  it('does not classify an empty scheduled PR as Tier 0', () => {
    expect(classifyTier(agents, [], scheduled).tier).toBe(2)
  })

  it.each([
    ['fork', { sameRepo: false }],
    ['human author', { authorLogin: 'someone' }],
    ['other branch', { headRef: 'sync/other' }],
  ])('keeps sync paths at Tier 3 for a %s', (_, facts) => {
    expect(classifyTier(agents, sync, { ...scheduled, ...facts }).tier).toBe(3)
  })

  it('requires every sync path, including both sides of a rename, to be in scope', () => {
    const rename = { filename: 'src/data/copied.json', previous_filename: 'other.json', status: 'renamed' }
    expect(classifyTier(agents, [...sync, change('docs/extra.md')], scheduled).tier).toBe(3)
    expect(classifyTier(agents, [...sync, rename], scheduled).tier).toBe(3)
  })

  it('takes Tier 1 for Markdown under docs and ordinary README edits', () => {
    expect(classifyTier(agents, [change('docs/nested/guide.md'), change('README.md', patch('+Prose'))], human).tier).toBe(1)
  })

  it('keeps a rename from a code path into docs at Tier 2', () => {
    expect(classifyTier(agents, [{ filename: 'docs/app.md', previous_filename: 'src/app.ts', status: 'renamed' }], human).tier)
      .toBe(2)
  })

  it.each(['scripts/general.ts', 'docs/notes.txt', 'OTHER.md'])('defaults to Tier 2 for %s', (filename) => {
    expect(classifyTier(agents, [change(filename)], human).tier).toBe(2)
  })

  it('reports each file that sets the highest tier, independent of file order', () => {
    const files = [change('docs/guide.md'), change('AGENTS.md'), change('src/app.ts'), change('vite.config.ts')]
    const first = classifyTier(agents, files, human)
    expect(first.tier).toBe(3)
    expect(first.reasons.map(({ file }) => file)).toEqual(['AGENTS.md', 'vite.config.ts'])
    expect(classifyTier(agents, files.reverse(), human).reasons).toEqual([...first.reasons].reverse())
  })
})

// Captured from gh api pulls/{number} and paginated pulls/{number}/files.
// Keep all changed paths and the GitHub patches used by the content rules.
describe('recorded pull requests under the current tier policy', () => {
  it.each([[369, 3], [380, 1], [365, 2], [370, 3], [378, 0], [320, 3], [314, 1]])('#%i takes Tier %i', (number, tier) => {
    const fixture = new URL(`./fixtures/tier/${number}.json`, import.meta.url)
    const { files, facts } = JSON.parse(readFileSync(fixture, 'utf8')) as { files: ChangedFile[]; facts: PullRequestFacts }
    const result = classifyTier(agents, files, facts)
    expect(result.tier).toBe(tier)
    if (number === 370) expect(result.reasons).toContainEqual({ file: 'vite.config.ts', rule: 'Tier 3 path vite.config.ts' })
  })
})

describe('tier workflow trust boundary', () => {
  const workflow = readFileSync(new URL('../.github/workflows/tier.yml', import.meta.url), 'utf8')
  const job = (name: string) => {
    const text = workflow.split(new RegExp(`\\n  ${name}:\\n`))[1]?.split(/\n  [a-z_]+:\n/)[0]
    if (!text) throw new Error(`Missing job ${name}`)
    const [head, steps] = text.replace(/^ *#.*(?:\n|$)/gm, '').split('    steps:\n')
    return { head, steps: steps?.trimEnd() + '\n' }
  }
  const checkout =
    '      - uses: actions/checkout@v7\n' +
    '        with:\n' +
    '          persist-credentials: false\n' +
    '      - uses: actions/setup-node@v7\n' +
    '        with:\n' +
    '          node-version: 24\n' +
    '          package-manager-cache: false\n'

  it('runs only the default-branch script with no PR checkout, dependency install or build', () => {
    expect(workflow).toMatch(/\non:\n  pull_request_target:\n    types: \[opened, synchronize, reopened, ready_for_review\]\n/)
    expect(job('tier')).toEqual({
      head:
        '    runs-on: ubuntu-latest\n' +
        '    outputs:\n' +
        '      gate_tier: ${{ steps.tier.outputs.gate_tier }}\n' +
        '      head_sha: ${{ steps.tier.outputs.head_sha }}\n' +
        '      policy_sha: ${{ steps.tier.outputs.policy_sha }}\n',
      steps: checkout +
        '      - name: Compute and label the review tier\n' +
        '        id: tier\n' +
        '        env:\n' +
        '          GH_TOKEN: ${{ github.token }}\n' +
        '        run: node scripts/tier.ts\n',
    })
    const script = readFileSync(new URL('../scripts/tier.ts', import.meta.url), 'utf8')
    expect([...script.matchAll(/^import .+ from '([^']+)'$/gm)].map((match) => match[1]))
      .toEqual(['node:child_process', 'node:fs', 'node:url'])
  })

  // The post has its own job: main only, this repository only, Tier 1 or 2 only, and the
  // same default-branch checkout. The App's id and key reach one step and no script.
  it('posts the gate from a second job that names the base, the repository and the tier', () => {
    expect(job('gate')).toEqual({
      head:
        '    needs: tier\n' +
        '    if: >-\n' +
        "      github.event.pull_request.base.ref == 'main' &&\n" +
        '      github.event.pull_request.head.repo.id == github.event.pull_request.base.repo.id &&\n' +
        "      (needs.tier.outputs.gate_tier == '1' || needs.tier.outputs.gate_tier == '2')\n" +
        '    runs-on: ubuntu-latest\n' +
        '    environment:\n' +
        '      name: kickoff-360\n' +
        '      deployment: false\n' +
        '    permissions:\n' +
        '      contents: read\n' +
        '      pull-requests: read\n',
      steps: checkout
        .replace('actions/checkout@v7', 'actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1')
        .replace('actions/setup-node@v7', 'actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0') +
        '      - name: Mint the kickoff/360 App token\n' +
        '        id: app\n' +
        '        uses: actions/create-github-app-token@f418cff399f7aef4c2f0ad47e25ca7a6abbdd6fc # v3.4.0\n' +
        '        with:\n' +
        '          app-id: ${{ vars.ELENCHUS_APP_ID }}\n' +
        '          private-key: ${{ secrets.ELENCHUS_APP_PRIVATE_KEY }}\n' +
        '          permission-statuses: write\n' +
        '      - name: Post kickoff/360 on the classified head\n' +
        '        env:\n' +
        '          GH_TOKEN: ${{ github.token }}\n' +
        '          GATE_TOKEN: ${{ steps.app.outputs.token }}\n' +
        '          GATE_TIER: ${{ needs.tier.outputs.gate_tier }}\n' +
        '          GATE_HEAD_SHA: ${{ needs.tier.outputs.head_sha }}\n' +
        '          GATE_POLICY_SHA: ${{ needs.tier.outputs.policy_sha }}\n' +
        '        run: node scripts/gate-post.ts tier\n',
    })
  })

  it('names every expression the workflow evaluates, and no job but the two', () => {
    expect(workflow.match(/\$\{\{[^}]+\}\}/g)).toEqual([
      '${{ github.event.pull_request.number }}',
      '${{ steps.tier.outputs.gate_tier }}', '${{ steps.tier.outputs.head_sha }}', '${{ steps.tier.outputs.policy_sha }}',
      '${{ github.token }}',
      '${{ vars.ELENCHUS_APP_ID }}', '${{ secrets.ELENCHUS_APP_PRIVATE_KEY }}',
      '${{ github.token }}', '${{ steps.app.outputs.token }}',
      '${{ needs.tier.outputs.gate_tier }}', '${{ needs.tier.outputs.head_sha }}', '${{ needs.tier.outputs.policy_sha }}',
    ])
    expect([...workflow.split('\njobs:\n')[1]!.matchAll(/^  ([a-z_]+):$/gm)].map((match) => match[1])).toEqual(['tier', 'gate'])
  })
})

describe('tier labeler entry point', () => {
  const repo = 'repos/owner/repo'
  const pull = `${repo}/pulls/382`
  const issue = `${repo}/issues/382`
  const page = (endpoint: string) => ['--paginate', '--slurp', `${endpoint}?per_page=100`]
  const add = ['--method', 'POST', `${issue}/labels`, '-f', 'labels[]=tier-3']
  const remove = ['--method', 'DELETE', `${issue}/labels/tier-1`]
  const label = (name: string) => ({ name })
  const time = '2026-11-24T18:40:00Z'
  const event = (id: number, name: string, actor: string, event = 'labeled', created_at = time) =>
    ({ id, event, label: label(name), actor: { login: actor }, created_at })

  it('runs the Node entry point when the script path crosses a symlink', () => {
    const dir = mkdtempSync(`${tmpdir()}/kickoff-tier-cli-`)
    try {
      symlinkSync(fileURLToPath(new URL('../scripts', import.meta.url)), `${dir}/scripts`, 'dir')
      const result = spawnSync(process.execPath, [`${dir}/scripts/tier.ts`], {
        env: { ...process.env, GITHUB_EVENT_PATH: '' }, encoding: 'utf8',
      })
      expect(result.status).toBe(1)
      expect(result.stderr).toContain('Run the tier labeler in a GitHub pull_request_target workflow')
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  function run(overrides: {
    files?: ChangedFile[]
    labels?: string[]
    inventory?: string[]
    updated?: string[]
    events?: ReturnType<typeof event>[][]
    fork?: boolean
    failure?: 'POST' | 'DELETE'
    head?: string
    nextHead?: string
    changedFiles?: number
    changelogBlob?: string
    output?: boolean
    baseRef?: string
    nextBaseRef?: string
    compared?: unknown
    event?: object
    gateError?: string
  } = {}) {
    const {
      files = [change('scripts/tier.ts')], labels = [], inventory = ['tier-1', 'tier-2', 'tier-3'],
      updated = [...labels, 'tier-3'], events = [[]], fork = false, failure, head = 'head', nextHead = head,
      changedFiles = files.length, changelogBlob, output = false, baseRef = 'main', nextBaseRef = baseRef,
    } = overrides
    const compared = 'compared' in overrides ? overrides.compared : files
    const dir = mkdtempSync(`${tmpdir()}/kickoff-tier-test-`)
    const env = {
      GITHUB_EVENT_PATH: `${dir}/event.json`, GITHUB_STEP_SUMMARY: `${dir}/summary.md`,
      GITHUB_REPOSITORY: 'owner/repo', GITHUB_SHA: 'default-branch-sha',
      ...(output ? { GITHUB_OUTPUT: `${dir}/outputs` } : {}),
    }
    writeFileSync(env.GITHUB_EVENT_PATH, JSON.stringify(overrides.event ?? { number: 382, pull_request: { head: { sha: head } } }))
    writeFileSync(`${dir}/outputs`, '')
    const log = vi.spyOn(console, 'log').mockImplementation(() => {})
    let reads = 0
    const api = vi.fn((...args: string[]) => {
      if (args[0] === pull) return JSON.stringify({
        base: { ref: reads ? nextBaseRef : baseRef, sha: 'stale-base', repo: { id: 1 } },
        head: { sha: reads++ ? nextHead : head, ref: 'topic', repo: { id: fork ? 2 : 1 } },
        user: { login: 'someone' }, body: '**Tier 3.**', labels: labels.map(label), changed_files: changedFiles,
      })
      if (args[2] === page(`${pull}/files`)[2]) return JSON.stringify([files.slice(0, 1), files.slice(1)])
      if (args[0] === `${repo}/compare/main...${head}`) return JSON.stringify({ files: compared })
      if (args[2] === page(`${issue}/events`)[2]) return JSON.stringify(events)
      if (args[2] === page(`${repo}/labels`)[2]) return JSON.stringify([inventory.slice(0, 1).map(label), inventory.slice(1).map(label)])
      if (args[0] === '-H' && args[2] === `${repo}/git/blobs/${'a'.repeat(40)}` && changelogBlob) return changelogBlob
      if (failure && args[1] === failure) throw new Error(`${failure} failed`)
      if (args[1] === 'POST' && args[2] === `${issue}/labels`) return JSON.stringify(updated.map(label))
      if (args[1] === 'DELETE' && args[2]?.startsWith(`${issue}/labels/`)) return ''
      throw new Error(`Unexpected gh arguments: ${JSON.stringify(args)}`)
    })
    try {
      const error = overrides.gateError ?? (failure ? `${failure} failed` : nextHead !== head || nextBaseRef !== baseRef || changedFiles !== files.length
        ? 'The pull request base, head, or file list changed or is incomplete'
        : output && !/^[a-f0-9]{40}$/.test(head) ? 'The pull request head is not a 40-character SHA'
          : output && !fork && baseRef === 'main' && !Array.isArray(compared) ? 'GitHub returned no file list for the comparison with main' : undefined)
      if (error) expect(() => main(api, env)).toThrow(error)
      else main(api, env)
      const calls = api.mock.calls
      return {
        calls, writes: calls.filter(([arg]) => arg === '--method'), summary: readFileSync(env.GITHUB_STEP_SUMMARY, 'utf8'),
        outputs: readFileSync(`${dir}/outputs`, 'utf8'),
      }
    } finally {
      log.mockRestore()
      rmSync(dir, { recursive: true, force: true })
    }
  }

  it('uses the checkout list and adds before deleting a lower tier', () => {
    const { calls, writes, summary } = run({ labels: ['tier-1'] })
    expect(calls).toEqual([[pull], page(`${pull}/files`), [pull], page(`${issue}/events`), page(`${repo}/labels`), add, remove])
    expect(writes).toEqual([add, remove])
    expect(summary).toContain('Tier 3 list from commit ` default-branch-sha `.')
    expect(summary).toContain('` scripts/tier.ts ` — ` Tier 3 path scripts/tier.ts `')
    expect(summary).toContain('PR body names **Tier 3**.')
  })

  it('keeps a higher tier without writing and ignores lookalike labels', () => {
    const { writes, summary } = run({ files: [change('docs/guide.md')], labels: ['tier-3', 'tier-9', 'tier-3-pending', 'Tier-1'] })
    expect(writes).toEqual([])
    expect(summary).toContain('Kept higher label `tier-3` (computed `tier-1`).')
  })

  it('reconciles two labels and leaves the highest one', () => {
    expect(run({ labels: ['tier-1', 'tier-3'] }).writes).toEqual([remove])
  })

  it('uses the label response to keep a higher tier applied while the job was running', () => {
    const { writes } = run({ files: [change('src/app.ts')], labels: ['tier-1'], updated: ['tier-1', 'tier-2', 'tier-3'] })
    expect(writes).toEqual([
      ['--method', 'POST', `${issue}/labels`, '-f', 'labels[]=tier-2'],
      ['--method', 'DELETE', `${issue}/labels/tier-2`],
      remove,
    ])
  })

  it('reports a missing repository label without mutating the PR', () => {
    const { writes, summary } = run({ labels: ['tier-1'], inventory: ['tier-1'] })
    expect(writes).toEqual([])
    expect(summary).toContain('Repository label `tier-3` is missing. Existing labels were left in place.')
  })

  it('keeps forks summary-only without reading label history or inventory', () => {
    const { calls, summary } = run({ fork: true })
    expect(calls).toEqual([[pull], page(`${pull}/files`), [pull]])
    expect(summary).toContain('Fork PR. Summary only.')
  })

  it('makes no delete attempt if the add fails', () => {
    const { writes, summary } = run({ labels: ['tier-1'], failure: 'POST' })
    expect(writes).toEqual([add])
    expect(summary).toContain('Labeler error: ` POST failed `')
  })

  it('makes a failed delete visible after the successful add', () => {
    const { writes, summary } = run({ labels: ['tier-1'], failure: 'DELETE' })
    expect(writes).toEqual([add, remove])
    expect(summary).toContain('Labeler error: ` DELETE failed `')
  })

  it('honors the latest manual tier event across pages, ignoring unrelated and older events', () => {
    const { writes, summary } = run({ labels: ['tier-2'], events: [
      [event(1, 'tier-3', 'github-actions[bot]'), event(2, 'tier-3', 'beni', 'unlabeled')],
      [event(3, 'tier-2', 'beni'), event(4, 'docs', 'github-actions[bot]'),
        event(5, 'tier-3', 'github-actions[bot]', 'labeled', '2026-11-24T18:39:59Z')],
    ] })
    expect(writes).toEqual([])
    expect(summary).toContain('Manual tier change by ` beni ` at ` 2026-11-24T18:40:00Z `')
    expect(summary).toContain('Kept ` tier-2 ` (computed `tier-3`).')
  })

  it('keeps a PR unlabelled if a person removed the last tier label', () => {
    const { writes, summary } = run({ events: [[event(2, 'tier-1', 'beni', 'unlabeled')]] })
    expect(writes).toEqual([])
    expect(summary).toContain('unlabeled ` tier-1 `). Kept no tier label (computed `tier-3`).')
  })

  it('uses automatic labelling when the latest tier event was the workflow bot', () => {
    const { writes } = run({ labels: ['tier-1'], events: [[event(2, 'tier-1', 'github-actions[bot]'), event(1, 'tier-1', 'beni')]] })
    expect(writes).toEqual([add, remove])
  })

  it('reads only the changed changelog blob and uses it as text for Unreleased edits', () => {
    const files = [change('docs/guide.md'), {
      ...change('CHANGELOG.md', '@@ -2 +2 @@\n+- New entry'), sha: 'a'.repeat(40), additions: 1, deletions: 0,
    }]
    const { calls, summary } = run({ files, changelogBlob: '## [Unreleased]\n- New entry\n## [1.2.3]\n', fork: true })
    expect(calls).toContainEqual(['-H', 'Accept: application/vnd.github.raw+json', `${repo}/git/blobs/${'a'.repeat(40)}`])
    expect(summary).toContain('Computed **Tier 1**.')
  })

  it('prints PR paths literally without Markdown links, images, HTML or workflow commands', () => {
    const filename = 'docs/[click here](https://example.com/x) ![img](https://example.com/x) <b> ``\n::warning::.md'
    const { summary } = run({ files: [change(filename)], fork: true })
    expect(summary).toContain('``` docs/[click here](https://example.com/x) ![img](https://example.com/x) <b> ``\\n::warning::.md ```')
    expect(summary).not.toMatch(/^::warning::/m)
  })

  it.each([{ nextHead: 'advanced' }, { changedFiles: 2 }, { nextBaseRef: 'side' }])('leaves labels alone when the PR read is inconsistent (%j)', (scenario) => {
    const { calls, summary } = run(scenario)
    expect(calls).toEqual([[pull], page(`${pull}/files`), [pull]])
    expect(summary).toContain('Labeler error:')
  })

  const classified = 'c'.repeat(40)
  const comparison = `${repo}/compare/main...${classified}`

  it.each<[string, number]>([['docs/guide.md', 1], ['src/app.ts', 2], ['scripts/tier.ts', 3]])(
    'hands the gate job the computed tier and the classified head (%s is Tier %i)', (filename, tier) => {
      const { outputs, calls, summary } = run({ files: [change(filename)], head: classified, output: true, updated: [`tier-${tier}`] })
      expect(outputs).toBe(`gate_tier=${tier}\nhead_sha=${classified}\npolicy_sha=default-branch-sha\n`)
      expect(calls.slice(0, 3)).toEqual([[pull], page(`${pull}/files`), [pull]])
      expect(calls.at(-1)).toEqual([comparison])
      expect(summary).toContain(`Gate: Tier ${tier} for the comparison of \` main \` with \` ${classified} \`.`)
    },
  )

  it('hands over the computed tier, not a higher label a reviewer set', () => {
    const { outputs, summary } = run({ files: [change('docs/guide.md')], labels: ['tier-3'], head: classified, output: true })
    expect(summary).toContain('Kept higher label `tier-3` (computed `tier-1`).')
    expect(outputs).toBe(`gate_tier=1\nhead_sha=${classified}\npolicy_sha=default-branch-sha\n`)
  })

  // The gate's tier is the comparison's, read against main and the head SHA. Here both lists
  // name one path, and only the comparison's patch moves the version badge.
  it('classifies the comparison of main with the head, not the pull request\'s own list', () => {
    const { outputs, summary } = run({
      files: [change('README.md', '@@ -1 +1 @@\n-old words\n+new words')],
      compared: [change('README.md', '@@ -1 +1 @@\n-badge/version-0.6.1\n+badge/version-0.6.2')],
      head: classified, output: true, updated: ['tier-1'],
    })
    expect(summary).toContain('Computed **Tier 1**.')
    expect(summary).toContain('Gate: Tier 3 for the comparison')
    expect(outputs).toBe(`gate_tier=3\nhead_sha=${classified}\npolicy_sha=default-branch-sha\n`)
  })

  // Docs with a standalone Unreleased edit are Tier 1; the same paths without the blob read
  // are Tier 2. The comparison's entries are separate objects, so the gate reads the blob again.
  it('reads the changelog blob the comparison names before it classifies an Unreleased edit', () => {
    const after = '# Changelog\n\n## [Unreleased]\n\n- one\n- two\n\n## [0.6.2]\n'
    const entry = (): ChangedFile => ({ ...change('CHANGELOG.md', '@@ -5,1 +5,2 @@\n - one\n+- two'), sha: 'a'.repeat(40), additions: 1, deletions: 0 })
    const { outputs, calls, summary } = run({
      files: [change('docs/guide.md'), entry()], compared: [change('docs/guide.md'), entry()],
      head: classified, output: true, changelogBlob: after, updated: ['tier-1'],
    })
    expect(summary).toContain('Computed **Tier 1**.')
    expect(outputs).toBe(`gate_tier=1\nhead_sha=${classified}\npolicy_sha=default-branch-sha\n`)
    expect(calls.filter(([arg]) => arg === '-H')).toHaveLength(2)
  })

  it.each<[string, Parameters<typeof run>[0], string]>([
    ['a fork', { fork: true }, 'No gate post: fork pull request.'],
    ['a base that is not main', { baseRef: 'side' }, 'No gate post: the base is ` side `, not ` main `.'],
    ['a comparison that names another path', { compared: [change('docs/guide.md'), change('.github/workflows/x.yml')] },
      'name different paths.'],
    ['a comparison that names fewer paths', { compared: [] }, 'name different paths.'],
    ['a comparison that renames from a path the list does not name',
      { compared: [{ ...change('docs/guide.md'), status: 'renamed', previous_filename: 'scripts/tier.ts' }] }, 'name different paths.'],
  ])('labels but hands the gate no tier for %s', (_, scenario, note) => {
    const { outputs, summary, writes } = run({ files: [change('docs/guide.md')], head: classified, output: true, updated: ['tier-1'], ...scenario })
    expect(outputs).toBe(`gate_tier=\nhead_sha=${classified}\npolicy_sha=default-branch-sha\n`)
    expect(summary).toContain('Computed **Tier 1**.')
    expect(summary).toContain(note)
    expect(writes).toHaveLength(scenario?.fork ? 0 : 1)
  })

  // The event fired for one head and both reads of the pull request agree on a later one. The
  // label is still computed for the head that was read; the gate waits for that head's own run.
  it.each<[string, object, string]>([
    ['an earlier head', { number: 382, pull_request: { head: { sha: 'e'.repeat(40) } } }, `\` ${'e'.repeat(40)} \``],
    ['no head', { number: 382 }, '` undefined `'],
  ])('labels but hands the gate no tier when the event names %s', (_, event, named) => {
    const { outputs, summary, writes, calls } = run({ files: [change('docs/guide.md')], head: classified, output: true, updated: ['tier-1'], event })
    expect(outputs).toBe(`gate_tier=\nhead_sha=${classified}\npolicy_sha=default-branch-sha\n`)
    expect(summary).toContain('Computed **Tier 1**.')
    expect(summary).toContain(`No gate post: this run's event names the head ${named}, and the head is now \` ${classified} \`. The run for that head decides.`)
    expect(calls.map(([arg]) => arg)).not.toContain(comparison)
    expect(writes).toEqual([['--method', 'POST', `${issue}/labels`, '-f', 'labels[]=tier-1']])
  })

  it('reads no comparison for a fork or for another base', () => {
    for (const scenario of [{ fork: true }, { baseRef: 'side' }]) {
      const { calls } = run({ files: [change('docs/guide.md')], head: classified, output: true, updated: ['tier-1'], ...scenario })
      expect(calls.map(([arg]) => arg)).not.toContain(comparison)
    }
  })

  // GitHub cuts a comparison's file list at 300, so a list that long cannot be trusted whole.
  it.each([[299, '1'], [300, ''], [301, '']])('hands the gate a tier for %i files only below GitHub\'s cut', (count, gate) => {
    const files = Array.from({ length: count }, (_, index) => change(`docs/page-${index}.md`))
    const { outputs, summary } = run({ files, head: classified, output: true, updated: ['tier-1'] })
    expect(outputs).toBe(`gate_tier=${gate}\nhead_sha=${classified}\npolicy_sha=default-branch-sha\n`)
    if (!gate) expect(summary).toContain(`lists ${count} files, and GitHub cuts that list at 300.`)
  })

  // The label is the labelling job's own work and does not wait on the gate's reads. A failed
  // gate read still fails the job, with no output, so the gate job is skipped.
  it.each([[{}], [{ files: 'none' }], [null]])('labels, hands over nothing and fails when the comparison is %j', (body) => {
    const compared = body && 'files' in body ? body.files : undefined
    const { outputs, writes, summary } = run({ files: [change('docs/guide.md')], head: classified, output: true, compared, updated: ['tier-1'] })
    expect(outputs).toBe('')
    expect(writes).toEqual([['--method', 'POST', `${issue}/labels`, '-f', 'labels[]=tier-1']])
    expect(summary).toContain('PR label: `tier-1`.')
    expect(summary).toContain('Gate error: ` GitHub returned no file list for the comparison with main `')
    expect(summary).not.toContain('Labeler error')
  })

  it.each([{ nextHead: 'd'.repeat(40) }, { changedFiles: 2 }, { nextBaseRef: 'side' }])('hands over nothing when the PR read is inconsistent (%j)', (scenario) => {
    const { outputs, writes } = run({ ...scenario, head: classified, output: true })
    expect(outputs).toBe('')
    expect(writes).toEqual([])
  })

  it('labels, hands over nothing and fails when the head is not a full SHA', () => {
    const { outputs, writes, summary } = run({ head: 'c0ffee', output: true })
    expect(outputs).toBe('')
    expect(writes).toEqual([add])
    expect(summary).toContain('PR label: `tier-3`.')
    expect(summary).toContain('Gate error: ` The pull request head is not a 40-character SHA `')
  })

  // An incomplete answer: GitHub marks the entry renamed and leaves out where it came from.
  // Named alone, the new path is a Tier 1 doc, and the pull request's own list agrees.
  it.each([undefined, ''])('labels, hands over nothing and fails when the comparison names a rename without its old path (%j)', (previous_filename) => {
    const renamed = [{ ...change('docs/guide.md'), status: 'renamed', previous_filename }]
    const { outputs, writes, summary } = run({
      files: renamed, compared: renamed, head: classified, output: true, updated: ['tier-1'],
      gateError: 'GitHub named the renamed file ` docs/guide.md ` without its old name',
    })
    expect(outputs).toBe('')
    expect(writes).toEqual([['--method', 'POST', `${issue}/labels`, '-f', 'labels[]=tier-1']])
    expect(summary).toContain('Gate error: `` GitHub named the renamed file ` docs/guide.md ` without its old name ``')
  })

  // One name that holds a newline, against two names: joined by a newline the two lists read
  // the same, and the comparison's two docs would hand the gate Tier 1. The one name is no
  // doc path, so the label is Tier 2.
  it('tells one path that holds a newline from two paths', () => {
    const { outputs, summary } = run({
      files: [change('docs/a.md\ndocs/b.md')], compared: [change('docs/a.md'), change('docs/b.md')],
      head: classified, output: true, updated: ['tier-2'],
    })
    expect(summary).toContain('Computed **Tier 2**.')
    expect(outputs).toBe(`gate_tier=\nhead_sha=${classified}\npolicy_sha=default-branch-sha\n`)
    expect(summary).toContain('name different paths.')
  })

  it('reads for the gate only after the label is written', () => {
    const { calls } = run({ files: [change('docs/guide.md')], head: classified, output: true, updated: ['tier-1'] })
    expect(calls.map((args) => args.at(-1) === 'labels[]=tier-1' ? 'label' : args[0] === comparison ? 'comparison' : '').filter(Boolean))
      .toEqual(['label', 'comparison'])
  })
})
