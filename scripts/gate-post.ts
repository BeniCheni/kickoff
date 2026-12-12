import { execFileSync } from 'node:child_process'
import { appendFileSync, readFileSync, realpathSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

// Posts the required `kickoff/360` status for the tiers that carry no 360 record:
// `sync` for the scheduled sync's own commit (Tier 0), `tier` for a pull request the tier
// workflow computed as Tier 1 or Tier 2. Tier 3 is never posted from here: Beni runs
// `elenchus authorize` for it. Reads use the job's own token (GH_TOKEN). The one write uses
// the App's installation token (GATE_TOKEN), so the status carries the App's id.

// The paths sync.yml's own `git add` stages, and nothing else. tests/gatePost.test.ts holds
// this list equal to that line of the workflow, so neither moves without the other.
export const SYNC_PATHS: readonly string[] = [
  'src/data/fixtures.json',
  'src/data/meta.json',
  'src/data/standings.json',
  'docs/sync-digest.md',
]

export type Api = (...args: string[]) => string
type Env = Record<string, string | undefined>
type Changed = { filename?: unknown; previous_filename?: unknown; status?: unknown }
type Outcome = { posted: true; sha: string; note: string } | { posted: false; note: string }

// A refusal is a checked "no": nothing is posted and the message says why.
export class Refusal extends Error {}

// The write was sent and GitHub's answer does not confirm it. The status may be on the commit
// or not: a lost answer says nothing about the request. Every error before the write is sent
// means nothing was posted; this one does not.
export class Unconfirmed extends Error {}

const SHA = /^[a-f0-9]{40}$/
const BASE = 'main'

function gh(...args: string[]): string {
  return execFileSync('gh', ['api', ...args], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
}

function ghAs(token: string): Api {
  return (...args) => execFileSync('gh', ['api', ...args], {
    encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, env: { ...process.env, GH_TOKEN: token },
  })
}

function code(value: string): string {
  const literal = value.replaceAll('\r', '\\r').replaceAll('\n', '\\n')
  const longest = [...literal.matchAll(/`+/g)].reduce((max, [run]) => Math.max(max, run.length), 0)
  const fence = '`'.repeat(longest + 1)
  return `${fence} ${literal} ${fence}`
}

export function readGateContext(config: string): string {
  const context = (JSON.parse(config) as { gate?: { context?: unknown } }).gate?.context
  if (typeof context !== 'string' || context.trim() === '') throw new Refusal('.elenchus.json names no gate.context')
  return context
}

// Every path a file list names, both sides of a rename included. The list may be empty.
function namedPaths(files: unknown, source: string): string[] {
  if (!Array.isArray(files)) throw new Refusal(`${source} has no file list`)
  return (files as Changed[]).flatMap(({ filename, previous_filename, status }) => {
    if (typeof filename !== 'string') throw new Refusal(`${source} has a file entry with no name`)
    if (typeof previous_filename === 'string' && previous_filename !== '') return [filename, previous_filename]
    // A rename changes two paths, and an entry that names only the new one hides the other.
    if (status === 'renamed') throw new Refusal(`${source} names the renamed file ${code(filename)} without its old name`)
    return [filename]
  })
}

// The same, for a change that must name at least one file.
function pathsOf(files: unknown, source: string): string[] {
  if (!Array.isArray(files) || files.length === 0) throw new Refusal(`${source} lists no changed file`)
  return namedPaths(files, source)
}

function requireDataOnly(paths: string[], source: string): void {
  const other = [...new Set(paths.filter((path) => !SYNC_PATHS.includes(path)))]
  if (other.length > 0) {
    throw new Refusal(`${source} changes ${other.length} path(s) the sync does not stage: ${other.slice(0, 5).map(code).join(', ')}`)
  }
}

// The sync's data-only check. The commit must be the one commit its branch is ahead of main,
// on a parent main already holds, and both readings of what it changes (against its parent,
// and in the comparison with main's tip) must name only SYNC_PATHS. With the merge base at
// the parent and one commit ahead, both lists are exactly what the squash applies, so main
// may have moved on since the run started (Beni, 10 Dec 2026). Either file list holds at
// most 300 entries; a longer change cannot hide here, because four paths are allowed and any
// fifth refuses.
export function checkSyncCommit(api: Api, repo: string, sha: string): string[] {
  if (!SHA.test(sha)) throw new Refusal('the sync commit SHA is not 40 hex characters')
  const commit = JSON.parse(api(`repos/${repo}/commits/${sha}`)) as {
    sha?: string; parents?: { sha?: string }[]; files?: unknown
  }
  if (commit.sha !== sha) throw new Refusal('GitHub returned a different commit than the one asked for')
  const parents = commit.parents ?? []
  const parent = parents[0]?.sha
  if (parents.length !== 1 || !parent || !SHA.test(parent)) {
    throw new Refusal(`the sync commit has ${parents.length} parents, not one`)
  }
  const againstParent = pathsOf(commit.files, 'the commit')
  requireDataOnly(againstParent, 'the commit, against its parent,')

  const compare = JSON.parse(api(`repos/${repo}/compare/${BASE}...${sha}`)) as {
    ahead_by?: number; merge_base_commit?: { sha?: string }; files?: unknown
  }
  const mergeBase = compare.merge_base_commit?.sha
  if (mergeBase !== parent || compare.ahead_by !== 1) {
    throw new Refusal(`the sync commit is not the one commit its branch is ahead of ${BASE} ` +
      `(merge base ${mergeBase ? mergeBase.slice(0, 7) : 'not named'}, parent ${parent.slice(0, 7)}, ahead ${compare.ahead_by})`)
  }
  requireDataOnly(pathsOf(compare.files, `the comparison with ${BASE}`), `the commit, against ${BASE}'s tip,`)
  return [...new Set(againstParent)].sort()
}

function postStatus(post: Api, repo: string, sha: string, context: string, description: string, env: Env): void {
  const args = ['--method', 'POST', `repos/${repo}/statuses/${sha}`,
    '-f', 'state=success', '-f', `context=${context}`, '-f', `description=${description}`]
  if (env.GITHUB_SERVER_URL && env.GITHUB_RUN_ID) {
    args.push('-f', `target_url=${env.GITHUB_SERVER_URL}/${repo}/actions/runs/${env.GITHUB_RUN_ID}`)
  }
  const unknown = `The status may or may not be on the commit: read ${code(`repos/${repo}/commits/${sha}/statuses`)}`
  let status: { state?: unknown; context?: unknown } | null
  try {
    status = JSON.parse(post(...args)) as typeof status
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error)
    throw new Unconfirmed(`the request to post ${code(context)} on ${code(sha)} was sent and no answer could be read (${reason}). ${unknown}`)
  }
  if (status?.state !== 'success' || status.context !== context) {
    throw new Unconfirmed(`GitHub's answer to the post does not show ${code(context)} as success on ${code(sha)}. ${unknown}`)
  }
}

function postSync(api: Api, post: Api, env: Env, repo: string, context: string): Outcome {
  if (env.GITHUB_REF !== `refs/heads/${BASE}`) throw new Refusal(`the sync posts only from ${BASE}`)
  const sha = env.GATE_HEAD_SHA ?? ''
  const paths = checkSyncCommit(api, repo, sha)
  postStatus(post, repo, sha, context, 'Tier 0: the scheduled sync changed only its own data paths', env)
  return { posted: true, sha, note: `Tier 0. The commit changes only ${paths.map(code).join(', ')}.` }
}

// GitHub lists at most this many files for a comparison, so a list this long may be cut.
const COMPARE_FILE_LIMIT = 300
const FRESH_RUN = 'Push to the branch, or close and reopen the pull request, for a fresh run'

// The tier job classified with one commit of main: its Tier 3 list, and the scripts and the
// gate's name this job runs too. A run can wait in a queue while main moves on, and a list
// that has since grown would not have given this tier. So main is read once more before the
// post. It may have moved by the sync's generated files, which decide nothing here. By any
// other path the decision is stale, and only a run for a fresh event can make it again.
function requireCurrentList(api: Api, repo: string, env: Env): void {
  const policy = env.GATE_POLICY_SHA ?? ''
  if (!SHA.test(policy)) throw new Error('the commit of the Tier 3 list is not 40 hex characters')
  if (env.GITHUB_SHA !== policy) {
    throw new Refusal(`this job runs ${code(String(env.GITHUB_SHA))}, not ${code(policy)}, the commit whose Tier 3 list the tier job read`)
  }
  const since = JSON.parse(api(`repos/${repo}/compare/${policy}...${BASE}`)) as {
    ahead_by?: unknown; behind_by?: unknown; files?: unknown
  }
  if (since.ahead_by === 0 && since.behind_by === 0) return
  const moved = `${code(BASE)} has moved since this run read its Tier 3 list at ${code(policy)}`
  if (since.behind_by !== 0 || !Number.isSafeInteger(since.ahead_by)) {
    throw new Refusal(`${moved}, and no longer holds that commit (ahead ${since.ahead_by}, behind ${since.behind_by}). ${FRESH_RUN}`)
  }
  const paths = namedPaths(since.files, `the comparison of ${policy.slice(0, 7)} with ${BASE}`)
  if ((since.files as unknown[]).length >= COMPARE_FILE_LIMIT) {
    throw new Refusal(`${moved} by ${(since.files as unknown[]).length} files or more, and GitHub cuts that list at ${COMPARE_FILE_LIMIT}. ${FRESH_RUN}`)
  }
  const other = [...new Set(paths.filter((path) => !SYNC_PATHS.includes(path)))]
  if (other.length > 0) {
    throw new Refusal(`${moved}, by ${other.length} path(s) the sync does not stage: ${other.slice(0, 5).map(code).join(', ')}. ${FRESH_RUN}`)
  }
}

function postTier(api: Api, post: Api, env: Env, repo: string, context: string): Outcome {
  const { number, pull_request: eventPr } = JSON.parse(readFileSync(env.GITHUB_EVENT_PATH ?? '', 'utf8')) as {
    number: number; pull_request?: { head?: { sha?: unknown } }
  }
  if (!Number.isSafeInteger(number) || number < 1) throw new Error('Invalid pull request number')
  const tier = env.GATE_TIER
  const sha = env.GATE_HEAD_SHA ?? ''
  if (!SHA.test(sha)) throw new Error('the classified head SHA is not 40 hex characters')
  // Tier 0 is the sync's own post and Tier 3 is Beni's; labels are not read.
  if (tier !== '1' && tier !== '2') {
    return { posted: false, note: tier ? `Computed tier ${code(tier)} is not 1 or 2.` : 'The tier job handed the gate no tier.' }
  }
  // A re-run keeps its first attempt's commit, so it classifies today's head with the Tier 3
  // list and the scripts of the day the run was created, however old. Only a first attempt
  // posts; a push, or closing and reopening the pull request, starts a fresh run.
  const attempt = env.GITHUB_RUN_ATTEMPT
  if (attempt !== '1') {
    throw new Refusal(`this is attempt ${code(String(attempt))} of the run, and a re-run reads the Tier 3 list of the run's first day. ${FRESH_RUN}`)
  }
  // This run serves the head its event names, and no head pushed since.
  const eventHead = eventPr?.head?.sha
  if (eventHead !== sha) {
    return { posted: false, note: `This run's event names the head ${code(String(eventHead))}, not the classified head ${code(sha)}. The run for that head decides.` }
  }
  const pr = JSON.parse(api(`repos/${repo}/pulls/${number}`)) as {
    base?: { ref?: string; repo?: { id?: number } | null }; head?: { sha?: string; repo?: { id?: number } | null }
  }
  const base = pr.base?.ref
  if (base !== BASE) return { posted: false, note: `The base is ${code(String(base))}, not ${code(BASE)}.` }
  const baseRepo = pr.base?.repo?.id
  if (baseRepo === undefined || pr.head?.repo?.id !== baseRepo) return { posted: false, note: 'Fork pull request.' }
  // The tier belongs to the head whose file list was classified, and to no other commit.
  if (pr.head?.sha !== sha) {
    return { posted: false, note: `The head moved from ${code(sha)} to ${code(String(pr.head?.sha))} after it was classified. The run for the new head decides.` }
  }
  // The last read before the write. A head or a list that moves after its read is not seen:
  // the status then rests on the commit that was classified, under the list that was read.
  requireCurrentList(api, repo, env)
  postStatus(post, repo, sha, context, `Tier ${tier}: computed by the tier workflow from main's list`, env)
  return { posted: true, sha, note: `Tier ${tier}, pull request #${number}.` }
}

// Workflow commands end at a newline and decode these escapes; a path could carry either.
const commandText = (value: string) => value.replaceAll('%', '%25').replaceAll('\r', '%0D').replaceAll('\n', '%0A')

export function main(mode: string | undefined, env: Env = process.env, api: Api = gh, post?: Api): number {
  const summary = ['## kickoff/360', '']
  let exit = 0
  try {
    if (mode !== 'sync' && mode !== 'tier') throw new Error('Usage: node scripts/gate-post.ts <sync|tier>')
    const repo = env.GITHUB_REPOSITORY
    if (!repo) throw new Error('Run the gate post in a GitHub workflow')
    const context = readGateContext(readFileSync(new URL('../.elenchus.json', import.meta.url), 'utf8'))
    const token = env.GATE_TOKEN
    if (!post && !token) throw new Refusal('no App token was given')
    const write = post ?? ghAs(token!)
    const outcome = mode === 'sync' ? postSync(api, write, env, repo, context) : postTier(api, write, env, repo, context)
    summary.push(outcome.posted
      ? `Posted ${code(context)} (success) on ${code(outcome.sha)}. ${outcome.note}`
      : `Posted nothing. ${outcome.note}`)
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error)
    const unconfirmed = error instanceof Unconfirmed
    const detail = `${error instanceof Refusal ? 'Refused' : unconfirmed ? 'Not confirmed' : 'Failed'}: ${reason}`.replace(/[\r\n]+/g, ' ')
    summary.push(`${unconfirmed ? 'The post is not confirmed.' : 'Posted nothing.'} ${detail}`)
    // The sync's classifier reads these two lines, as it reads finish-sync.sh's.
    if (mode === 'sync' && env.GITHUB_OUTPUT) {
      const outcome = unconfirmed
        ? 'The kickoff/360 status was sent and not confirmed, so the snapshot may not merge.'
        : 'The kickoff/360 status was not posted, so the snapshot cannot merge.'
      appendFileSync(env.GITHUB_OUTPUT, `delivery=merge_unconfirmed\ndelivery_detail=${outcome} ${detail}\n`)
    }
    console.log(`::error title=kickoff/360 ${unconfirmed ? 'not confirmed' : 'not posted'}::${commandText(detail)}`)
    exit = 1
  } finally {
    if (env.GITHUB_STEP_SUMMARY) appendFileSync(env.GITHUB_STEP_SUMMARY, `${summary.join('\n')}\n`)
    console.log(commandText(summary.join(' ')))
  }
  return exit
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  process.exitCode = main(process.argv[2])
}
