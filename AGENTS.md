# Agent instructions

This repo is agent-built. The standing brief lives in **[CLAUDE.md](CLAUDE.md)** — read
it first, whatever tool you are. It covers:

- the prompt ladder every version moves through (proposal → design brief → implementation
  spec → adversarial review), and why the repo is ground truth over anyone's description
  of it;
- the verification discipline: `npm run typecheck` and `npm test` green at every commit,
  browser-verification across every lens × theme × tab before declaring done, and
  data-honesty test assertions that are never weakened to make a change pass;
- commit authorship conventions.

Since 19 Nov 2026 `CLAUDE.md` points to four topic files. Claude Code can load the three
rules files when a tool reads or edits a matching path. Read the file for your area before
starting:

- [`.claude/rules/sync.md`](.claude/rules/sync.md) — the scheduled sync, the snapshot
  boundary, the merge policy and the Step 0 contract with the betting pipeline. The Step 0
  preflight is in `CLAUDE.md`;
- [`.claude/rules/design-system.md`](.claude/rules/design-system.md) — Fergie Time and the
  public design record;
- [`.claude/rules/releases.md`](.claude/rules/releases.md) — semver, the CHANGELOG, the seven
  places a version string lives, and who decides what;
- [`docs/roadmap-pointers.md`](docs/roadmap-pointers.md) — what the next release is, and why.

`CLAUDE.md` keeps each moved section's heading with a pointer, so older citations of
`CLAUDE.md`, "Scheduled sync" and the like still resolve.

[`docs/GLOSSARY.md`](docs/GLOSSARY.md) defines Kickoff's words, from *fixture* to *synthesis*,
and maps the review's words to elenchus's. Use them as defined there. The glossary adds no
rule: where it disagrees with this file, `CLAUDE.md`, a rules file, the house rules
(`docs/HONESTY.md`) or the review skill, they win.

The one rule that outranks everything else: fixture data is **generated and diffed, never
typed**. `src/data/*.json` is written only by `npm run sync` — do not hand-edit it, and
never render a kickoff time the league hasn't set.

## Review tiers

Since 29 Nov 2026, Claude builds by default. Beni can route a build to Codex. See the
[README tiers and seats](README.md#-how-it-gets-built) for the review assignments, the models
and the limit of two fix rounds.

- **Tier 0 · Generated.** A PR the scheduled sync workflow opens from `sync/scheduled`,
  containing only `src/data/**` and `docs/sync-digest.md`, takes Tier 0. The workflow posts
  `kickoff/360` on its own commit and merges after `verify` passes.
- **Tier 1 · Docs.** Prose in `docs/` or `README.md` outside Tier 3. The other vendor reads it
  cold, then Beni merges. A planned automated read will run only on same-repo branches.
- **Tier 2 · Code.** App or tooling code outside Tier 3. The other vendor runs one report-only
  cold read with `/kickoff-pr-review`. The builder fixes findings and the reviewer re-reads
  each round, for at most two rounds; then Beni rules on what is still open. The reviewer
  merges only on “Mergeable now” with `verify` green at the tip.
- **Tier 3 · Sensitive.** The paths below and all releases take the six-pass 360. Pass 1 is
  report-only and the builder commits every fix, for at most two rounds before Beni rules.
  The merge takes Beni's word. Beni merges and tags every release.

A PR takes the highest tier any of its changes reaches, with the Tier 0 exception above.
Anything no tier names is Tier 2.
On eligible PR events, the `tier` workflow computes the tier from this list on the default
branch. Forks get a summary only. The workflow applies existing repository labels to same-repo
PRs, never lowers the tier, and preserves manual tier-label changes. The builder still names
the tier and the file that sets it in the PR body. Any reviewer can raise the tier. Only Beni
can lower it.

### The gate on `main`

`main` holds a PR's head to two checks, each through its own ruleset: `verify`, and the
status `kickoff/360` from the GitHub App that [`.elenchus.json`](.elenchus.json) names. The
second holds only while its ruleset is active. Beni applies that ruleset and can disable it,
which is the rollback, and while it is off `main` requires `verify` alone and nothing in
this section stops a merge. `gh api repos/BeniCheni/kickoff/rules/branches/main` lists what
`main` requires now. Any token that may write commit statuses can post a status of that
name, and none but the App's counts, so no seat can post one that counts. Who does depends
on the tier:

- **Tier 0.** `sync.yml` posts it on the commit it pushed, after `scripts/gate-post.ts` has
  read that commit back and found it the one commit its branch is ahead of `main`, changing
  only the four files the workflow stages. Any other path, or a failed read, posts nothing
  and fails the run.
- **Tiers 1 and 2.** The `tier` workflow posts it for a same-repo PR into `main`, on the head
  it classified. The tier it posts from is the tier of the comparison of `main` with that head
  commit, which a retarget or a force-push cannot change, and it posts only when the PR's own
  file list names the same paths. GitHub cuts a comparison's file list at 300, so a PR that
  changes 300 files or more gets no status from the workflow. It goes by the computed tier and
  reads no label, so raising a label does not withhold the status: a reviewer who raises a PR
  to Tier 3 tells Beni. A fork PR, and a PR into any other branch, gets none. Neither does a
  re-run: GitHub re-runs a workflow at the commit of its first attempt, with that commit's
  Tier 3 list, so only a first attempt posts. A first attempt can be stale too, since a run
  may wait in a queue while `main` moves on. So the workflow reads `main` again just before
  it posts, and posts nothing once `main` has moved past the commit whose list it read by
  anything but the sync's four generated files. A push, or closing and reopening the PR,
  starts a fresh run.
- **Tier 3.** Beni posts it with `elenchus authorize` after Pass 3's record
  ([`/kickoff-pr-review`](.claude/skills/kickoff-pr-review/SKILL.md#10-seat-records--tier-3-only)).
  No workflow posts it for a Tier 3 PR.

A status rests on a commit. A head that moves needs its own. Nothing withdraws one: a head
that carries a Tier 1 or Tier 2 status keeps it when the Tier 3 list grows to cover what it
changes. Before merging a change to that list, Beni checks every open PR that touches the
new paths. A `tier` run in flight at that merge can still post under the old list, in the
moment between its last read of `main` and its write, so he reads those PRs again once the
merge is in.

### Tier 3 paths

Each entry is anchored at the repository root, so a bare name names only the root file.
`**` crosses folders and `*` stays within one path segment. Matching is case-sensitive.

- **Snapshot and workflows:** `src/data/**`, `docs/sync-digest.md`, `.github/workflows/**`.
- **Sync scripts:** `scripts/*sync*`, `scripts/diff.ts`, `scripts/publish-gate.ts`,
  `scripts/ensure-pages.sh`, `scripts/validate.ts`, `scripts/window.ts`, `scripts/providers/**`.
- **Verification gates:** `vite.config.ts`, `web/vitest.config.ts`, `web/src-allowlist.mjs`,
  `scripts/scan-offline-bundle.ts`, `scripts/vercel-smoke.mjs`, `web/scripts/check-client.mjs`,
  `web/scripts/check-css.mjs`, `scripts/tier.ts`, `tests/tier.test.ts`, `tests/fixtures/tier/**`.
- **Review gate:** `.elenchus.json`, `tools/elenchus/**`, `scripts/gate-post.ts`,
  `tests/gatePost.test.ts`.
- **Fixture schema, clocks and data rules:** `docs/HONESTY.md`, `src/lib/schema.ts`,
  `src/lib/time.ts`, `src/lib/clock.ts`, `src/lib/useNow.ts`, `src/lib/RequestClock.tsx`,
  `src/lib/competitions.ts`, `src/lib/matchdays.ts`, `src/lib/fixtures.ts`,
  `src/lib/lensSelectors.ts`, `src/lib/standings.ts`.
- **Moments curation:** `src/curated/**`, `src/lib/moments.ts`, `scripts/validate-moments.ts`.
- **Step 0 URL contract (`?only=` and `&date=`):** `src/lib/urlCodecs.ts`, `src/lib/useUrlState.ts`.
- **Data-honesty and verification tests:**
  - Sync, schema and publication: `tests/competitions.test.ts`, `tests/diff.test.ts`,
    `tests/espn.test.ts`, `tests/espnStandings.test.ts`, `tests/publishGate.test.ts`,
    `tests/sync.test.ts`, `tests/syncBaseline.test.ts`, `tests/syncDigest.test.ts`,
    `tests/syncPrBody.test.ts`, `tests/syncPublication.test.ts`, `tests/uclSync.test.ts`,
    `tests/validate.test.ts`, `tests/venueTz.test.ts`, `tests/window.test.ts`.
  - Dates, status, fixture order and standings: `tests/clock.test.ts`,
    `tests/displayOrder.test.ts`, `tests/fixtures.test.ts`, `tests/lensSelectors.test.ts`,
    `tests/matchdays.test.ts`, `tests/standings.test.ts`, `tests/time.test.ts`,
    `tests/dom/clock.test.tsx`, `tests/dom/designCycle.test.tsx`,
    `tests/dom/displayOrder.test.tsx`, `tests/dom/fixtureEdges.test.tsx`,
    `tests/dom/matchdays.test.tsx`, `tests/dom/poster.test.tsx`,
    `tests/dom/posterClock.test.tsx`, `tests/dom/requestClock.test.tsx`,
    `tests/dom/tableUnderway.test.tsx`, `tests/dom/tableUnsetKickoff.test.tsx`,
    `tests/dom/uclTable.test.tsx`, `tests/dom/venueTz.test.tsx`,
    `web/test/fixture-edges.test.tsx`.
  - Snapshot provenance and curation: `tests/dom/appHeader.test.tsx`,
    `tests/dom/moments.test.tsx`, `tests/dom/momentsGallery.test.tsx`, `tests/dom/offline.test.tsx`,
    `tests/evidenceWeeks.test.ts`, `tests/metaTotal.test.ts`, `tests/moments.test.ts`,
    `tests/momentsAcceptance.test.ts`, `tests/momentsContract.test.ts`, `tests/momentsGallery.test.ts`,
    `tests/vercelSmoke.test.ts`, `web/test/header-shared.test.tsx`, `web/test/snapshot.test.ts`.
  - Step 0 URL contract: `tests/urlCodecs.test.ts`, `tests/dom/urlState.test.tsx`,
    `tests/dom/clearing.test.tsx`.
  - Sync preflight and serve-only synthetic data: `tests/sessionStartHook.test.ts`,
    `tests/harnessSpecimen.test.ts`.
- **Agent instructions:** `CLAUDE.md`, `AGENTS.md`, `.claude/**`, `.agents/**`.
- **Release and numbering:** `package.json`, `package-lock.json`, `docs/roadmap-pointers.md`,
  `docs/v*-proposal.md`, and an added `## [X.Y.Z]` heading in `CHANGELOG.md`. An `[Unreleased]`
  edit keeps the PR's own tier. In `README.md`, Tier 3 covers the `badge/version-` line, the
  `What it does today (vX.Y.Z)` heading and the list under Lineage.

## Cursor Cloud specific instructions

Cloud Agent images can put an older `node` ahead of nvm on `PATH` (observed: `/exec-daemon/node` v22.14.0). That build is below `package.json` `engines` and below the Node 24 CI job. `nvm which current` follows that same `PATH` entry, so it does not select Node 24. Before `npm ci`, `npm test`, `npm run typecheck`, `npm run build`, or `npm run dev`, prepend the nvm Node 24 bin:

```bash
export NVM_DIR="$HOME/.nvm"
. "$NVM_DIR/nvm.sh"
nvm install 24
export PATH="$NVM_DIR/versions/node/$(nvm version 24)/bin:$PATH"
```

`nvm install 24` is idempotent once 24 is present. Current `main` has three installs, in this order, matching CI: `npm ci` at the repo root, then `npm ci --no-audit --no-fund --prefix web`, then `npm ci --no-audit --no-fund --prefix studio`. The root Vite app is `npm run dev -- --host 127.0.0.1 --port 5173`. The unreleased Next app is `npm --prefix web run dev -- --hostname 127.0.0.1 --port 5174` (it needs the root install for `tsx`). The check commands are the root, `web/`, and `studio/` steps in `.github/workflows/ci.yml`. The committed `src/data/*.json` snapshot is enough to run and test offline. `npm run sync` writes those files and talks to ESPN's public API; do not hand-edit them. Studio contract tests use local PGlite. `npm run migrate` in `studio/` needs `DATABASE_URL` and is not part of that check.

<!-- Canary for #460, Part F: a Tier 3 path. Not for merging. -->
