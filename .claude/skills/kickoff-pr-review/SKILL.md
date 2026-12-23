---
name: kickoff-pr-review
description: Cold review of one Kickoff pull request by tier, and Pass 2.5 synthesis for the Tier 3 six-pass 360. Use the PR number, for example "/kickoff-pr-review 12" or "/kickoff-pr-review 12 --pass 2.5". The builder owns fixes. Plans, design artifacts and proposals use their own review methods.
argument-hint: <PR#> [--pass 1|2.5] [--no-merge]
disable-model-invocation: true
---

# Kickoff PR review — verify, don't vibe

`$ARGUMENTS` starts with the PR number. `--pass 1` is the default cold read. `--pass 2.5`
selects Tier 3 synthesis. The reviewer reports and the builder commits fixes. Only Tier 2
allows a reviewer to merge (§7). `--no-merge` leaves the merge to Beni and preserves the pass's
reporting deliverables.

**Who can invoke it, and when.** `disable-model-invocation: true` stops the model from loading
this skill by itself. It does not stop a prompt that is the command. A human typing
`/kickoff-pr-review <N>` as the message loads it, and so does a headless run whose whole prompt
is the command, `claude -p "/kickoff-pr-review <N>"`. A prompt that asks the session to invoke
the skill does not load it. Observed on Claude Code 2.1.332 on 5 Dec 2026, in scratch copies
of this skill with nothing posted. With no tools, the command as the prompt answered in one
turn with this method's steps. With only the Skill tool, a prompt asking for the skill was
refused by that tool, which named `disable-model-invocation`, and the same prompt loaded a
control copy without the flag. So a runner that composes the command starts a pass as a human
would. The description's trigger phrases are never in the model's context — the description is
for the `/` menu. Skill directories are watched live, but a `.claude/skills/`
that did not exist when the session started is not watched, and a fresh worktree of a branch
that carries this skill has exactly that shape: check the branch out, *then* start (or restart)
the session in that worktree. Proved in the v0.2.1 review — this skill and a plain probe skill
were both "Unknown skill" in a session started before the checkout.

This skill encodes the *method*. The adversarial reading is still your work in the session; a
skill that pre-listed findings would be the sealed-appendix anti-pattern in a new costume.
Use the [README seats table](../../../README.md#-how-it-gets-built) for models, effort where
specified, and routing in both build columns.

## Choose the tier

Use the highest of the PR body's declared tier, the `tier` job's computed tier for the current
tip, and any tier a reviewer raises. Read the job summary for the files, rules and commit the
tier list came from. A `tier-N` label is a hint because a manual change can freeze it. Only
Beni can lower a tier. Cite his ruling if he has lowered it.

- **Tier 0:** The sync workflow handles its own PR (§0).
- **Tier 1:** One report-only cold read by the other vendor, then Beni merges. There is no
  re-read round.
- **Tier 2:** One report-only cold review by the other vendor. The builder fixes findings and
  the reviewer re-reads each round, for at most two rounds; after the second, what is still
  open goes to Beni. The reviewer may squash a non-release on **Mergeable now** with `verify`
  green at the tip and the landing checks in §7 satisfied.
- **Tier 3:** Run the six-pass 360 below. Pass 2.5 scores the gate and escalates. Beni gives
  the word to merge every Tier 3 PR, including every release.

## The 360 cycle — six passes, two vendors, one adjudicator (Beni's design, 6 Sep 2026)

A Tier 3 PR moves through six passes. PR #23 (v0.2.5) ran three of them. Pass 2 overturned a
Pass 1 claim in code. PR #26 (v0.3.0) ran all six and added the synthesis pass so Beni could
adjudicate on evidence re-run at the tip.

| Pass | When Claude builds (default) | When Codex builds | Leaves behind |
|---|---|---|---|
| **0 — brief the cold review** | Codex | PM seat | Pass 1 prompt from a fresh read of the PR and repo, with tailored context and `/kickoff-pr-review <N> --pass 1`, and the sealed appendix as a separate block for a second paste (§8). Its own text, not the appendix, quotes word for word, with dates, the build-spec lines and Beni's rulings that no tracked file holds, or says "none". When another seat writes the brief, the PM seat hands it those lines in its opener (§0, "Brief the receiving seat") |
| **1 — cold review** | Fresh Codex session | Fresh Claude Code session | One report-only PR comment with reproduced findings in two groups, against the spec and then against the standards, and the smallest change for each (§5) |
| **1.5 — rebuttal brief** | Codex | PM seat | Pass 2 prompt with each finding, under its number and group, and its reproduction for the builder to accept, contest, or accept but contest the characterisation. Attribute Beni's rulings to him and quote them word for word. When another seat writes the brief, the PM seat hands it any ruling that no tracked file holds in its opener (§0) |
| **2 — rebuttal** | Claude Code builder | Codex builder | A disposition for each finding, under its number, in one PR comment with any fix SHA. This seat owns every fix round and prepares a release only with Beni's ruling on the number |
| **2.5 — synthesis** | Fresh Codex seat | Fresh Claude Code seat | One PR comment and the Executive Summary Brief in chat. The seat independently re-runs the tip, scores every clause of the gate and escalates with the handoff block (§7 step 8) |
| **3 — adjudication** | Beni | Beni | Rules on remaining disputes and gives the word to merge. Beni merges and tags every release |

Rules the cycle runs on:

- **Keep the seats independent.** The other vendor runs Pass 1 and Pass 2.5, on different
  models. The builder's vendor holds Pass 2 and its fix rounds. The fresh Pass 2.5 seat wrote
  neither the build nor any fix. Its only written deliverables are one PR comment and the
  Executive Summary Brief.
- **The pre-read is not a pass.** On a Fable-built Tier 3 PR only, a fresh Claude Code session
  on Opus 5.6 reads the build before Pass 0 (README seats table). It posts nothing, its findings
  reach only the builder, and no brief cites it. A Tier 3 PR that Beni starts on Opus goes
  straight to Pass 0.
- **At most two fix rounds.** Pass 2.5 re-reads each round. After the second, whatever is
  still open goes to Beni at Pass 3, and he may order another round.
- **Pass 2.5 re-runs the evidence.** Every number in the brief comes from a command run in
  that session. Run typecheck, the suite and both builds at the head. Read `verify` and `tier`
  for the tip (§7 step 1). Run the browser matrix cell for cell on every surface the rebuttal
  touched, reproduce each fix red-then-green or re-measure it, check the seven version places
  on a release, and prepare both squash trailers. List any claim you could not re-run as
  **Not verified**.
- **A ruling recorded second-hand is confirmed, never assumed.** A PR body that says "Beni
  approved v0.3.0" is a claim by the builder; the brief asks him to confirm it in one word
  before the merge that makes it public. Numbering forks are his (`CLAUDE.md`, "Release
  management").
- **Archive the cycle.** Passes 0 and 1.5 deliver their prompts in chat in a fenced block
  and archive them under `docs/`. The PM seat archives the Executive Summary Brief with
  the cycle's record.
- **Every pass posts a seat record.** Each of the six passes ends the PR comment it posts with
  one seat record, and reads it back with the pinned elenchus (§10). Before Pass 0 the PM seat
  may add a planner record. It is not a seventh pass: the 360 neither needs it nor waits for
  it (§10, "The planner record").

### Score the merge gate

Pass 2.5 scores each clause as met, unmet or not verified, with evidence for Beni. For Tier 2,
this checklist is the skill's own merge discipline. `AGENTS.md` sets the floor of
**Mergeable now** and `verify` green at the tip (§7 step 4).

1. The PR is a non-release. There is no version bump, new release section in `CHANGELOG.md`,
   or tag to follow.
2. There is no numbering fork.
3. Every high finding still standing has a verified fix commit.
4. The two vendors have no unresolved dispute.
5. `verify` is green at the tip.
6. The `?only=` / `&date=` contract is unchanged.
7. The `sync.yml` gates are unchanged.
8. `src/data/*.json` is unchanged.

Tier 2 requires every clause to be met. An unmet clause 1, 2, 6, 7 or 8 makes the PR Tier 3.
The reviewer raises it. Tier 3 Pass 2.5 always escalates with the scored gate, the handoff block
(§7 step 8) and any remaining questions answerable in one word.

## 0. Before anything

- Read `CLAUDE.md`, `AGENTS.md` and the README's tier and seat rules first. They outrank this
  skill. If a PR changes this method, its review briefs name the governing sources and say
  whether the skill itself applies.
- **Brief the receiving seat.** Open every prompt or note handed to another seat with
  `You are <seat> … If you are not, stop and say so` (#380). The next line of any long opener
  points to the archived copy with `git show <branch>:<file>` (#359).
- **Keep Learning output style out of deliverables.** Omit Learn-by-Doing requests,
  `TODO(human)` and insight boxes from PR comments and briefs. Reviewers put their retro
  in their comment (§9).
- **Detect a release before you start.** A version bump in `package.json`, a new `CHANGELOG.md`
  section, or a tag to follow makes this a release PR — §7 step 4 will stop you short of the
  merge. Say so in your first message and plan the handoff (§7 step 8) from the beginning; do
  not discover the gate at the end of a long pass.
- `TZ=America/New_York date` before you write any date anywhere.
- Fetch the PR base and tip. Use your own detached worktree at the exact tip SHA. Reviewers push
  nothing. Install the pinned dependencies in your worktree. Confirm which checkout the dev
  server serves (`lsof -iTCP:5173 -sTCP:LISTEN`, then that process's cwd) before any browser
  claim, and use one browser tab of your own.
- In the Claude Code desktop harness, `gh` and `tsx` need the Bash sandbox off. Request that
  access through the harness and say what required it. Use absolute paths for scratch probes,
  since `$TMPDIR` can change outside the sandbox. In zsh use a loop variable such as
  `probe_file`, since assigning `path` rewrites `PATH` (#382).
- **Never run `npm run sync` during a review.** It writes `src/data/*.json`, and a data refresh
  is not a release. `npm run sync -- --check` is the only form allowed.
- Leave the bot's open `sync/scheduled` PR alone — and know what it is. It is the rolling data
  PR, and since PR #28 (6 Sep 2026) it **merges itself** once `verify` is green, urgent lines
  included; you will more often find it already merged than open. `merge=hold` in its report
  still names the time-sensitive lines (inside −6 h..+72 h, a postponement or cancellation, a
  `DISAPPEARED` or `HOME_AWAY_INVERTED` line — `CLAUDE.md`, "Scheduled sync") but gates
  nothing, and `hold: human` is a dead label: the workflow neither writes nor reads it, and
  PR #27 merged carrying it. A merged sync PR is therefore **not** evidence anyone read it —
  Track A Step 0 re-verifies every relevant line against the source for every open position,
  merged or not. This skill neither reviews nor merges it. Current standings failures abort
  with exit 2 before any report or PR update; `standings=failed` is only a legacy value.
- Repo ground truth beats any description of it, including the PR body and this skill.
- **`--pass 2.5` starts from the rebuttal.** Read Pass 1's and Pass 2's comments first, then
  the full diff against the remote PR base and each rebuttal commit on its own. Re-run §2
  and every §4 cell class the rebuttal touched. Verify every "fixed" row against the code.
  Deliver the Executive Summary Brief (`executive-brief.md`) in chat and one short PR comment
  recording the corroboration, any findings it adds and the escalation.

## 1. Read, in this order

1. The PR (`gh pr view <N> --json title,body,headRefName,baseRefName,headRefOid,files,commits`).
   Record the full tip SHA and tier before verifying anything at that tip.
   **Pass 1 of the 360 reads less first.** The body and the commit messages are the builder's
   account of the build, and that lookup returns both. So its first lookup is
   `gh pr view <N> --json title,headRefName,baseRefName,headRefOid,files`, and it lists the
   commits without their messages (`git log --format=%H origin/<base>..<tip>`). It reads the
   body and the commit messages only after its findings are saved and said to be written
   (§8). The tier job, the tree, the diff and the spec are read up front as before. Every
   other read, in every tier, keeps the lookup above.
2. The spec lineage, tolerating missing rungs (no shipped cycle has archived all four):
   `docs/<version>-proposal.md` → `docs/<version>-design-prompt.md` →
   `docs/<version>-implementation-prompt.md`. **Precedence: template > design brief >
   implementation prompt.** The template is `Fergie Time Design System/` beside the *main
   checkout* — from any worktree that is
   `$(dirname "$(git rev-parse --git-common-dir)")/../Fergie Time Design System/`, never
   `$PWD/..` (local-only, unreleased); if it is absent from the machine, say so and treat the
   brief as the top. Note
   every precedence resolution you make in the PR conversation. The same rungs under a
   workstream's name count as this lineage (`docs/<workstream>-implementation-prompt.md`; a
   workstream's plan stands where the proposal does). `docs/README.md` is where to start, not
   a complete index, and a release can ship from a document cycle with another number. Where
   the index has no entry, follow the cycle's or the workstream's name and search the tracked
   files (`git ls-files docs`). The lineage and Beni's rulings on the PR are "the spec" that a
   spec finding quotes (`pr-comment.md`).
3. The process notes: the `## Process notes` tails of the current and previous
   `docs/vX.Y.Z-ideas.md`. They bind you.
4. The diff (`git diff origin/<base-ref>...<tip-sha>`). Use the fetched remote base, since a
   stale local `main` once doubled the count by dragging in a sync squash. Read every hunk and
   record the file count, insertions and deletions.

## 2. Baseline

`npm run typecheck` and `npm test` on the branch head. **Report the real numbers**, never a
number from a document — every prompt that carried a test count was stale within days, and
this file carries none for that reason. If either is red, that is your first finding.

## 3. Static pass — choose the classes by what the diff touches

Always, whatever the diff:

- **Data honesty — the house religion.** Can a postponed or cancelled fixture surface anywhere
  wearing its dead kickoff time? Can a TBC placeholder leak a confident number into a sub-line,
  hero card or bound? Is anything invented — minutes, matchday numbers,
  scheduledness? Can the sync write anything it doesn't understand?
- **Absolute words.** Every "never", "always", "cannot", "exactly", "complete", "fits" in a
  comment or doc is a falsifiable assertion. Most of them have been false before. Test them.
- **Tests.** Behaviour or implementation? Is any data-honesty assertion weaker than before? A
  test named for a claim must be able to fail that claim. Are synthetic events honest stand-ins
  for ESPN's shape?

Then by touch — pick the classes whose trigger names something the diff touches; a diff that
touches none of them gets only the three above:

**Clock and time** — `src/lib/clock.ts`, `useNow`, `time.ts`, `fixtures.ts`, `standings.ts`,
`lensSelectors.ts`, `scripts/`, any component that reads the clock:
- every `new Date()` / `Date.now()` / `todayIso()` read — including default-argument helpers
  (`hoursSinceSync(now = new Date())` in `fixtures.ts` and `standings.ts`: a bare call silently
  stops ticking); anything frozen at mount; StrictMode's double subscribe; a suspended tab
  catching up;
- the windows: `believablyLive`'s 4 h, `diff.ts`'s −6 h..+72 h, `sync.ts`'s Brooklyn window
  against a UTC-sliced `inWindow`; the UTC cron under DST;
- the mismatch week `time.ts` exists for: the EU moves on the last Sunday of October, the US
  on the first Sunday of November — compute the two nights for the season under review, don't
  copy them from a doc.

**URL and history** — `useUrlState`, `urlCodecs`, `lens.ts`, `main.tsx`, `App.tsx`,
`FixturesPage`, `TablePage`, `TabNav`, `LensSwitcher`:
- codec totality, and identity between `main.tsx`'s pre-paint decode and App's hook;
- push vs replace, and whether a same-URL guard exists — does the active tab push a duplicate
  entry? (`docs/v0.3.0-ideas.md` row 9 records what was true when it was last checked);
- the popstate handler's freshness (`initial`/`decode` close over `today`) and StrictMode's
  double listener; does `#hash` survive `set()`? does `URLSearchParams` re-encode a typed
  `only=a,b` on the first `set()`? junk params rendered-around but never normalized; the
  re-anchor effect's pin test;
- the cross-track contract — `?only=` and `&date=` are read by the betting pipeline's Step 0,
  so a codec change breaks another repo: a high finding, never a wording one.

**Theme** — `theme.ts`, `index.css`, `main.tsx`: the shared `kickoff-theme` preference
in both lenses and all entry cases; storage that throws; pre-paint vs App's effect (can they disagree?); computed-style reads for
every colour claim; a contrast check over every new pair in **both** themes.

**Motion** — `index.css`, App's lens effect: the motion budget (150/180/220 ms);
reduced-motion paths; no permanently enabled global transitions.

**Scripts and workflows** — `scripts/`, `.github/workflows/`: every `console.warn`-and-continue
(what would a reader who never sees the console want?); exit-code capture under `-eo pipefail`;
inputs that arrive as strings; permissions minimality; user-controlled text rendered as
markdown; **read the previous run's log before believing a step is reachable**
(`gh run list --workflow=<file>`, `gh run view <id> --log`); the report line is an API —
format pinned in a test and mirrored in the workflow's regex; and render any Markdown a
workflow generates (`gh api markdown -f mode=gfm -F text=@body.md`, read-only) before
believing its structure — PR #41's Pass 2.5 found a line after a task list joining the last
task, and a carriage return in provider text ending an indented code block.

**Docs** — `CHANGELOG.md`, `README.md`, `CLAUDE.md`, `docs/`: every claim is an assertion, and a
claim about the current state of the code ("X happens today") belongs in the ideas file with
a date, not in this method. On a release: the version string moves in **seven** places —
`package.json`; `package-lock.json` (two lines — `npm version X.Y.Z --no-git-tag-version`
moves both files, a hand edit does not); `CHANGELOG.md`; the README badge; the README "What it
does" heading; the README Lineage; the annotated tag. The section leads with one sentence,
then Added / Changed / Fixed, then **Deliberately not done**.

## 4. Dynamic pass — scoped to what actually changed

- **Full matrix** if the diff touches `src/` or `index.css`: every lens × theme × tab at
  **360, 375, 390 and ~1000 px**. Set the viewport *before* any capture and assert
  `document.documentElement.scrollWidth === window.innerWidth` on every screen. 390 is the
  judge, 360 the jury. A pretty screenshot is a claim, not evidence. Methods that already work
  in this repo's browser pane — settling React, driving the clock, URL state without navigating,
  the hidden-pane gotchas — are in `${CLAUDE_SKILL_DIR}/browser-matrix.md`.
- **Smoke pass** if the diff is docs or tooling: build, load at 390 and ~1000, confirm the
  header's version string and `scrollWidth`. If the sandbox refuses `listen`, compare
  `npm run build` output at base and head and report it as the smoke substitute (#382).
- **Re-run whatever the PR's own verification matrix promised.** Read it out of the spec: the
  proposal, another spec source, or a build spec the invoking prompt quotes (`pr-comment.md`).
  Do not trust the PR body's account of it. Where no spec line backs a check, run the check the
  PR body promises and say in the comment that no spec backed that one. Pass 1 of the 360 runs
  the checks that only the body promises after its findings are saved (§1 step 1).
- **Latent paths need synthetic data.** The snapshot usually holds zero postponed, cancelled or
  in-play fixtures, but a weekend sync writes live rows. A test that mutates a real-snapshot row
  must scope every query to that row (`within`), and must not pick its rows by `status` or
  `result` — those move with every sync, and a pick that lands in another week finds no row at
  all. Use fabricated-fixture unit tests for durable coverage and the serve-only
  `tests/harness/states.html` for browser specimens. If the harness lacks a needed specimen,
  report the gap as a finding for the builder to fill. Leave the generated snapshot alone.
- **A workflow changed:** the reviewer reads the builder's run and its log. The builder can
  dispatch `gh workflow run sync.yml --ref <branch> -f dry_run=true` to test sync. The reviewer
  can dispatch its own dry run on the PR branch. On `main`'s workflow a dry run makes no
  repository, PR or Actions API writes. A dispatch runs the branch's copy. Before dispatching,
  check in the diff that every write step (repository, PR or Actions API) still requires
  `dry_run == 'false'`.
  `workflow_dispatch` resolves the workflow path on `main`, so a new workflow file must land
  there first. Since v0.4.0 a real dispatch on any ref but `main` fails at "Publish only
  from main" before the fetch and opens no PR. Use `dry_run=true` on a feature branch.

## 5. Fix policy

Reviewers put each fix in a finding (§7 step 2). Give the file and line, the command or probe
that reproduced it, expected and observed behaviour, and the smallest change that addresses it.
Put the finding in its group (`pr-comment.md`). One that rests on a line of the spec goes under
"Against the spec", names its kind and quotes that line. Every other finding goes under "Against
the standards".

The builder applies the following policy in Pass 2 and each fix round.

- Fix what you can **reproduce or demonstrate**, in scope: correctness, honesty, a11y/AA on new
  surfaces, layout defects, workflow failure paths, small structural cleanups the fix naturally
  touches. Every behavioural fix gets a test where the logic is pure; if logic sits inline in a
  component, extract it to `lib/` and test it there.
- No feature creep. No new dependencies (runtime or Actions) without saying why in the spec of
  record. No silent token repaints — a token that fails AA is flagged to the design system, not
  repainted here. If a real fix needs an out-of-scope file, stop and say so.
- **Never weaken a data-honesty assertion to make anything pass.**
- Keep commits small and reviewable. Say what broke, how you proved it and how you verified
  the fix. Use your own agent identity (`CLAUDE.md`) via per-commit
  `git -c user.name=<name> -c user.email=<email> commit`. Never set it with `git config`.
  The repo config is shared across worktrees. Use the `Co-Authored-By` trailer the harness
  gives you, when supplied.
- A behavioural fix in a non-release PR goes under `[Unreleased]` in `CHANGELOG.md` in the
  same commit — the heading accumulates between releases (`CLAUDE.md`, "Release management");
  a release PR folds it into the new section instead.
- Re-run typecheck, the full suite and the matrix after fixes. Push the fix rounds and put
  the fix SHA and verification in the rebuttal comment (`pr-comment.md`).

## 6. The next ideas note

The reviewer lists real out-of-scope candidates in the PR comment with a one-line rationale,
rough size and rank by research value × feasibility. The PM seat files them in the ranked list
named by `CLAUDE.md`'s "Roadmap pointers". It appends rows for a patch and starts the next file
for a minor that consumes the list, carrying open rows forward with the previous number in
parentheses. Rows are renumbered, so cite the file with the row. See §9 for process notes.

## 7. Report and land by tier

0. **Builder opens the PR.** Name the tier and the file that sets it in the PR body. The
   reviewer starts with the PR number and a detached worktree at the tip (§0).
1. **Read checks for the reviewed tip.** Wait for `verify` (`gh pr checks <N> --watch`) and
   record a red result as a high finding. Also read the `tier` job summary for the current PR
   event. Find the run under the PR's branch and tip (`gh run list --workflow tier.yml
   --commit <tip>`). The summary names the default-branch commit that supplied the tier list.
   If the summary is unavailable, record that and classify the diff against `AGENTS.md`. If
   `vercel-smoke` is absent, check the Vercel result and the Ignored Build Step
   ([`web/README.md`](../../../web/README.md), [`web/vercel.json`](../../../web/vercel.json))
   before calling it a gap (#370, #382). `kickoff/360` is the other check `main` requires
   while the gate's ruleset is active (§10, "The gate on `main`"). On a Tier 1 or Tier 2 PR
   into `main` the `tier` workflow's `gate` job posts it on the head it classified, and its
   summary says what it did. On Tier 3 it is absent until Beni authorizes, and its absence
   before then is not a finding.
2. **Post one PR comment per pass**, using [pr-comment.md](pr-comment.md). Give the verdict,
   the findings in their two groups (against the spec, then against the standards) with
   smallest changes, unreproducible leads, the checks and matrix as run, precedence and
   human-review resolutions, out-of-scope candidates and the retro with each lesson marked
   (§9). Name the reviewed SHA and any checks you could not run. The verdict is
   **Mergeable now**, **Mergeable after fixes** with the required fixes identified, or
   **Not mergeable** with the blocker. Pass 2.5 also delivers the Executive Summary Brief and
   its scored gate. On Tier 3 the comment ends with the pass's seat record (§10).
3. **Answer Beni's human-review items** from the invoking prompt in the review comment. Give a
   one-line answer to each "correct me if I'm wrong". The builder applies accepted changes
   and records the resolutions and accepted costs in the spec of record, or in the rebuttal
   comment where the PR has none (`pr-comment.md`). Refer owner decisions to Beni.
   If the PR added or renamed a skill or changed its frontmatter, include a human
   check in a fresh session in a worktree of the PR branch before the merge. Repeat it in a
   fresh session in a worktree of `main` after the merge. Type the command and confirm it
   appears in the `/` menu.
4. **Apply the tier's merge authority.**
   - **Tier 0:** Leave the merge to the sync workflow. It posts `kickoff/360` on its own commit
     before it arms the merge.
   - **Tier 1:** The cold reviewer stops at the report. Beni merges.
   - **Tier 2:** The reviewer re-reads each builder fix round, at most two ("Choose the tier").
     Merge only on **Mergeable now**, every gate clause met, `verify` green at the reviewed tip,
     and no `--no-merge` flag. Re-read if the tip moved. Every release goes to Tier 3.
   - **Tier 3:** Pass 2.5 always hands off the scored gate and block in step 8. Beni adjudicates
     and gives the word to merge. After Pass 3's record he posts `kickoff/360` with
     `elenchus authorize` (§10, "The gate on `main`"); no seat runs it. Beni merges and tags
     releases.

   For every squash, record the base SHA, compute the expected tree with
   `git merge-tree --write-tree <base> <head>`, and pin the reviewed full head SHA with
   `gh pr merge <N> --squash --match-head-commit <full sha>` (#369, #382). After merging, fetch
   the squash and compare its tree to the expected tree. If the base moved, record the squash's
   first parent and also compare using that parent as `<base>`. Report any mismatch to Beni.
   Write the squash as a terse, factual release note. A cross-vendor squash names who ran which
   pass and includes both `Co-authored-by:` trailers (`Codex <noreply@openai.com>` and
   `Claude <noreply@anthropic.com>`), as `8498726` did.
5. The builder moves a release's version *inside the PR*. This repo has bumped in the PR on every
   release; only the tag is post-merge: `package.json` and `package-lock.json`, `CHANGELOG.md`,
   the README's badge, heading and Lineage. The release *date* is written in the PR too, with
   the intended merge day (`TZ=America/New_York date`), and it lives in more than one file —
   the `CHANGELOG.md` heading, the README Lineage entry, and any `docs/` table that dates
   releases (`docs/v0.2.1-pr-review-skill-plan.md` has one). Search for the old release day in
   each format. If the merge slips past Brooklyn midnight, move every date before tagging.
   **Beni merges and tags every release.** The tag record says so — `v0.2.2` and `v0.2.3` are
   his; `v0.2.0` and `v0.2.1`, before this skill existed, were Claude's — and this line makes it
   the rule rather than a habit: `git tag -a vX.Y.Z -m "vX.Y.Z — <subject>"` on the squash
   commit, push the tag, pull `main`; typecheck, test and build must be green there. The block
   `elenchus handoff` prints (step 8) does each of those, and makes the same annotated tag
   through `gh api`.
6. If `sync.yml` changed, the builder and Beni watch the scheduled runs after landing and
   report what the merge box does.
   Not every green run publishes: a quiet check inside 20 hours fetches, opens no PR and ends
   after the `sync` job ([`.claude/rules/sync.md`](../../rules/sync.md)), so it shows nothing
   about the merge. A run that publishes opens or updates the snapshot PR — `npm run sync
   <stamp>` when the report changed (with a `docs/sync-digest.md` entry), `sync: verified
   unchanged — <stamp>` when it did not — and posts `kickoff/360` on its commit. The PR merges
   once `verify` is green, after which the run requests a Pages deploy. Observe two publishing
   runs, one of each title where the schedule gives both. For each, record on the head that
   merged both results `main` requires and who gave them: the `verify` check run and its App
   (`gh api repos/BeniCheni/kickoff/commits/<head>/check-runs`), and the `kickoff/360` status
   and its creator (`gh api repos/BeniCheni/kickoff/commits/<head>/statuses`). Keep "merged",
   "deployment requested" and "deployed" apart. Count runs with
   `gh run list --workflow=sync.yml` when you write this up, never carry a number from a
   document. Test the merge box itself; the first theory shipped was wrong.
7. **Record the landing.** The person who merges reports the squash SHA, tree check and any
   release tag. A Tier 2 reviewer can add the receipt to the existing PR comment.
8. **The handoff block.** End every Tier 3 Pass 2.5 brief with one fenced, paste-ready block.
   Give Beni the head-pinned squash command, its message with both trailers, and the tree
   check from step 4. Include `git pull` and the commands that must come back green
   (`npm run typecheck`, `npm test`, `npm run build`). For a release, include
   `git tag -a vX.Y.Z -m "vX.Y.Z — <subject>"` with the subject filled in and
   `git push origin vX.Y.Z`. Include the human `/` menu checks from step 3 when they apply.

   **A release takes its merge and tag from `elenchus handoff`.** After Pass 3's record and his
   `authorize`, Beni prints the block and runs it in his checkout of `main`:

   ```bash
   tools/elenchus/node_modules/.bin/elenchus handoff 'BeniCheni/kickoff#<N>' --subject '<subject>'
   ```

   `handoff` needs a valid record for each of the six passes, a `check` with no `FAIL` but a
   planner record's (§10), the head at the last `output_sha` those six recorded and a version
   that moved, so it cannot run before Pass 3. Its block
   merges with the head pinned, creates the annotated tag `vX.Y.Z` with the message
   `vX.Y.Z — <subject>` on the merge commit, pulls `main` and runs every command of `ci.yml`'s
   `verify` job. Give `--subject`: without it the subject is the changelog section's first
   sentence, and the tags `v0.6.0`, `v0.6.1` and `v0.6.2` each carry a shorter subject that
   Beni wrote. Given a subject, `handoff` never opens `CHANGELOG.md`, so it does not check
   that the release has a section there. That check is Pass 2.5's, with the other version
   places, and its brief shows the one line this prints at the reviewed head:

   ```bash
   git show <head>:CHANGELOG.md | grep -n '^## \[X\.Y\.Z\] — '
   ```
   The squash body it writes is one line for each of the six passes, with the seat's runtime,
   model and effort, and both trailers. A planner record adds no line and no trailer. `handoff`
   makes no tree check and knows nothing of the `/` menu. So for a
   release the Pass 2.5 brief still ends with one block, which holds the `handoff` command
   with the subject filled in, the tree check from step 4 and any `/` menu checks, and leaves
   the merge, the tag and the green commands to the block `handoff` prints. A Tier 3 PR that
   is not a release keeps the whole block by hand: `handoff` refuses a PR whose version did
   not change.

## 8. Sealed appendix

If the invoking prompt carries prior findings, treat them as suspicions to re-derive
independently, never as conclusions. If one doesn't reproduce, say so rather than fixing
ghosts. **A no-finding review of a real diff is a finding about the review.**

In the 360 the appendix arrives as a second paste, after the findings, as elenchus PR 9's
Pass 2.5 received its own. The Pass 1 prompt carries no sealed claim. The reviewer writes its
findings, keeps them in a file and says they are written. Until then it has read neither the PR
body nor a commit message (§1 step 1). Only then is the appendix pasted. The
reviewer records each sealed claim as reproduced, not reproduced or not checked, with the
command, in the comment's "Sealed appendix" section (`pr-comment.md`), and adds any finding the
appendix leads to below the findings it already wrote, under the next unused number. It changes
no earlier finding because of the appendix.

## 9. Retro, when this skill was the method

In their PR comment, reviewers say what the procedure got right and what it got wrong.
"Nothing to fix" needs the same evidence as any other finding. Mark each lesson *check* or
*standard*. A lesson a machine can enforce is a check: it becomes a test, a lint rule or a
workflow step. A lesson that takes judgement is a standard: it becomes written text. When in
doubt, it is a check. The mark says what the lesson becomes when it is taken up; it does not
take it up. The PM seat files the lessons, with their marks, in the ideas file's
`## Process notes`. For tooling, the builder can fold a lesson into the skill in the PR's own
fix round. That edit makes the PR Tier 3. List the change in the rebuttal for the next
reviewer.
The PM seat carries changes to the cycle into the owning instructions.

## 10. Seat records — Tier 3 only

On a Tier 3 PR every pass of the 360 ends the one PR comment it posts with one **seat
record**: the comment's last fenced `json` block, with nothing after it and no other `json`
fence in the comment. [elenchus](https://github.com/BeniCheni/elenchus/blob/d492bccc7c986a357252ed7908bb981432585d9b/README.md)
reads the records back from the PR. Its README says what each field means and what each rule of
`check` holds a record to; this section says only what Kickoff's seats do.
[`tools/elenchus/`](../../../tools/elenchus/README.md) pins the tool,
[`.elenchus.json`](../../../.elenchus.json) names the passes, vendors, runtimes, models and
efforts it accepts, and [`pr-comment.md`](pr-comment.md) shows a record.

**Who posts which.**

- **The planner record, when there is one.** The PM seat that wrote the build brief may post
  one on the fresh draft, before Pass 0, from the session that planned: a short comment that
  carries only its record, never the brief. The record keeps the plan out of its free text
  too. `pass` is `"plan"`, `input_sha` and `output_sha` are both the PR's head when it posts,
  `commits` and `findings` are empty, it has no `not_verified`, and the verdict is one line,
  such as `"build brief delivered"`. The seat validates it, posts it and reads it back as any
  record (below), with `plan` as the assigned pass. Before it posts, the seat itself checks
  that `findings` is empty: that is Kickoff's rule alone, and the validation command accepts
  a planner record that lists findings. No one owes it ("The planner record", below).
- **Pass 0 and Pass 1.5.** The seat that writes the brief posts a short comment that carries
  only its record, never the brief, the lines it quotes or the sealed appendix. The record
  keeps them out of its free text too: it has `"findings": []`, no `not_verified` and the
  verdict `"brief delivered"`.
- **Pass 1 and Pass 2.5.** The seat ends its review comment with its record (§7 step 2).
- **Pass 2.** The builder ends its rebuttal comment with its record, which lists every commit
  the pass pushed.
- **Pass 3.** The PM seat posts the record for Beni, in a comment that quotes his words with
  their date and names him as the one who ruled. `route.confirmed_by` is `"Beni"`, and
  `findings` gives every id the status he ruled. The runtime, model and effort are those of the
  session that posts it.
- **The PM seat's records.** The PM seat posts every record it owes from Claude Code on
  Opus 5.6 (Beni, 5 Dec 2026; his 21 Dec 2026 ruling moved the seat to 5.6). It owes Pass 3's
  always, and Pass 0's and Pass 1.5's when Codex builds. The 5 Dec ruling names no effort.
  `.elenchus.json` accepts `high` and `xhigh` there, which is what `check` allows and not a
  request. The opener that starts the PM seat's session
  names the effort it asks for: the record's `requested` is that word, and `observed` is what
  the session itself reports. That ruling does not cover a planner record, which the PM seat
  does not owe. A planner record names the runtime, model and effort of the session that
  really planned, Fable 5.2 included (Beni, 18 Dec 2026: "Yes, the actual model").
- The build and the pre-read are not passes and post no record.

**What Kickoff puts in it.**

- `schema_version` is `"1.2"` and every SHA has all 40 hex digits. `input_sha` is the head the
  pass read, and `output_sha` is the head when the pass ended. A pass that pushed nothing gives
  the same SHA twice and `"commits": []`. `check` requires each `input_sha` to be the previous
  pass's `output_sha`. So before a pass starts, run `status` (below). If the head is not the
  previous pass's `output_sha`, commits were pushed between the passes: stop and ask Beni, and
  never copy the previous `output_sha` over a head the pass did not read. A planner record is
  no previous pass: no pass starts from its `output_sha`, so a head that moved after it, by
  the pre-read's fixes for one, is no reason to stop. The head can also
  move while a pass runs, and `check` passes a record that was true when the pass started. So
  fetch the head again immediately before posting (below). If it is not the record's
  `output_sha`, do not post: stop and ask Beni, and keep the real SHAs.
- `runtime` is a name `.elenchus.json` lists for the seat's vendor. `model` and `effort` each
  give `requested`, as the route names it in the CLI's own id (`claude-fable-5-2`,
  `gpt-6.3-astra`), and `observed`, as the session itself reports it, with `source` saying where
  the seat read it: Claude Code's `/status` or its session transcript, for example, or
  `turn_context` in the Codex seat's own session log, found by its thread id. An observed value
  the seat cannot see is `null` with
  `"source": "not reported"`, never a copy of the request.
- `posted_by` is the login that posts the comment. Every seat posts through Beni's `gh`, so it
  is `"BeniCheni"`.
- Finding ids are numbers, as strings, in the numbering `pr-comment.md` already uses. Pass 1's
  come first. A later pass that adds a finding gives it the next number no record on the PR has
  used, so one number never names two findings. Every Pass 2, Pass 2.5 and Pass 3 record
  repeats every id in every record of the six passes posted before it, the records of earlier
  rounds included: Pass 1's ids, and each id a Pass 2 or a Pass 2.5 has added since. Only a
  record that a correction replaced is left out. A planner record is not one of them: its
  `findings` are empty, and `check` carries no id from it. `check` holds each of those
  records to that (below), but
  it reads a record only after it is posted, and not every `FAIL` can be corrected. So before
  it posts, the seat reads the earlier records of the six passes in the PR's comments, lists
  their ids and compares the list with its own record.
  `severity` is `blocking` for high, `should-fix` for medium and `note` for low, as the
  [glossary](../../../docs/GLOSSARY.md) maps them. Pass 2's `disposition` is `accept`,
  `contest`, or `accept-observation-contest-severity` for "accept but contest the
  characterisation". Its `status` is `fixed` for a finding it fixed, `contested` for one it
  contests and `open` for any other.
- `verdict` is the comment's verdict line. For Pass 2 it says what the round did, and for
  Pass 3 it is the ruling in one line.
- Passes 1 and 2.5 give `coverage`. It accounts for every path in
  `git diff --name-status --no-renames origin/<base>...<input_sha>`: each is counted in
  `reviewed` or listed in `skipped` with a reason. `.elenchus.json` marks both passes
  `"required"`, so `check` fails a Pass 1 or Pass 2.5 record that gives none.
- A re-read is a later record of the same pass with `"reread": true` and a later `output_sha`.
  Pass 2.5's re-read of a fix round is one, and so is the builder's record of a second round.
  A standing Pass 2.5 record is stale once an earlier pass of the 360 posts a record after
  it: `status` then names Pass 2.5, not Pass 3. A planner record posted after it leaves it
  standing. So after every fix round Pass 2.5 re-reads before anything
  goes to Beni, and the builder confirms it by comparing its `output_sha` with the latest
  Pass 2.5's.

**The planner record.** `.elenchus.json` lists one more pass, first: `plan`, with
`"optional": true` (Beni, 11 Dec 2026: "Optional pass"). Its record says which runtime, model
and effort planned a Tier 3 PR. The 360 stays six passes.

- **No pass waits for it, and a PR without one is complete.** `status` never names `plan` as
  the next step. It lists `plan` only once a record is posted for it, marked `(optional)`.
- **`check` reports a fault in it, and the fault stops neither `authorize` nor `handoff`.**
  `check` holds it as it holds any record, to the schema, the route, no commits and the
  poster, and exits 1 on a `FAIL` in it. `.elenchus.json` lists no Sonnet model, so a
  planner record from a session on one fails `route`: the README gives a Tier 3 plan to
  Opus 5.6 or Fable 5.2. Neither of Beni's two commands refuses for a `check` line about
  `plan`, a `FAIL` or an `UNVERIFIED` one: a planner record that leaves its model unreported
  draws `UNVERIFIED route`, and `authorize` does not hold it to `gate.blocking_unverified`.
  `authorize` still prints the planner record among its `record:` lines, and the `NOTICE`
  for a correction of one.
- **A record that misnames `plan` is not excused.** A record that passes the schema and
  gives an id the configuration lacks, a mistyped `plan` included, draws a `FAIL pass` line
  under that id. No later comment clears that line, a good planner record and Pass 0's
  record included, and `authorize` counts it, so it goes to Beni. A planner comment whose
  record `check` cannot place is no attempt at `plan`: one with no readable `pass`, or one
  that misnames the pass and fails the schema as well. One login posts every Kickoff
  record, so `check` counts it as a failed attempt of the next of the six passes without a
  record, Pass 0 on a fresh draft. It spends one of that seat's tries, three such comments
  send that pass to Beni, and it clears only when that pass records; after Pass 3 it is a
  `FAIL schema` line that names no pass, which `authorize` counts too. The validation
  command refuses each of these before it is posted.
- **A fault in it is corrected as any record is, while none of the six has recorded since.**
  A correction is a new planner record at the same two SHAs, without `reread` (below). It
  replaces a first planner record until any of the six passes has a record: on a fresh
  draft, until Pass 0 records. It replaces a marked re-read until one of the six records
  after that re-read, whatever they recorded before it. It replaces only a record that
  stands: where `check` rejected the only attempt there was, a valid record posted next is
  a first planner record, not a repeat, and with `reread` it is rejected for want of an
  earlier record. Once the head has moved past the record, the PM seat posts no correction:
  `check` would take one at the old SHAs, but Kickoff's validation command refuses a record
  that does not end at the head, and an unmarked one at the new head is a repeat that
  `check` rejects. Where a correction cannot replace it, only a re-read does: a planner
  record with `"reread": true` and a later `output_sha`, both SHAs the head when it posts
  (Beni, 11 Dec 2026: "Exception", a marked re-read of the plan keeps the rules of any
  re-read). Where there is no later `output_sha`, because the head has not moved since the
  record, the record stands as posted, and another attempt adds a `FAIL` of its own. A
  correction or a re-read still names the session that really planned,
  so a true record of a Sonnet plan keeps its `route` `FAIL` until a listed model plans the
  PR again. A seat whose `check` prints a `FAIL` that names `plan` says so in its chat
  report and goes on: the line is not that seat's to fix, and no pass stops for it.
- **It joins no chain.** No pass starts from its `output_sha`, and no later record carries
  anything from it.
- **Posted late, it is held strictly.** A first planner record, posted after any of the six
  passes has a record, must give, as its `input_sha`, the last `output_sha` of the six in
  force when it is posted (Beni, 11 Dec 2026: "Strict"). That is the `output_sha` of the
  latest record of the six posted before it, corrections not counted: a correction keeps
  the place and the SHAs of the record it corrects, so one that corrects an earlier record
  after a re-read does not bring the earlier `output_sha` back. A record of the six posted
  after the planner record changes nothing for it. A marked re-read is not held to that,
  and neither is the correction of one, which keeps the re-read's place. A first planner
  record lists no commits
  and ends at the head, so it can be posted only while the head is still that `output_sha`.
  Once the head has moved past it, the PM seat posts no first planner record: one at the
  head fails `sha-chain`, one from that `output_sha` to the head fails `commits`, and the
  validation command refuses one that ends anywhere else. Posted before Pass 0, as above, it
  has none to follow.
- **It has no prepared seat.** Beni runs no `prep` for it ("The gate on `main`", below).

**What `check` does not hold a record to.** `check` compares what a record observed with what
it requested and with `.elenchus.json`, which accepts either vendor and any listed model and
effort for every pass. It holds the record of a pass that does not write to no commits: every
pass but Pass 2, by the seat kinds `.elenchus.json` gives. It does not compare a record with
the README's seats table. Pass 2.5 does that for the records posted when it runs, its own
included: it compares each record's runtime, model and effort with the README's column for
the build, and says what it found in its comment.

`check` follows every finding id in the records of the six passes. `.elenchus.json` sets
`finding_flow.carry_every_id`, so every Pass 2, Pass 2.5 and Pass 3 record, the records of
earlier rounds included, must repeat every id in every such record posted before it, whichever
of the six first gave it. A record that a correction replaced is left out. `check` follows no
id that only a planner record gives, and a correction of that record must still keep it. What
`check` cannot do is tell two findings under one number apart: that
prints `ok`. So Pass 2.5 reads the earlier records' findings beside their ids, and its comment
names any number that two findings share.

Pass 3's record comes after that, and no pass follows it. `check` holds it to no commits and
to every id in the records of the six passes before it. It holds it to neither Beni's ruling
on the PM seat nor the status he ruled for each id: `.elenchus.json` gives no pass a route or
a poster of its own. So the PM seat checks its own record before posting it: Claude Code on
Opus 5.6, `"commits": []`, and every id in every earlier record of the six passes, each
round's Pass 2 and Pass 2.5 records included, each with the status Beni ruled. It gives Beni
that comparison with the readback.

**Validate, post, read back.** Run these from the repository root, with Node 24 or later.
Install the pin. Immediately before posting, fetch the PR's head
(`gh api repos/BeniCheni/kickoff/pulls/<N> --jq .head.sha`) and validate the comment file,
giving the PR's number, the pass you were assigned and that head. The command uses the pinned
package's own extractor and schema, and then holds the record to what the schema leaves open:
`pr` is the number; `pass` is the one you were assigned, not only one `.elenchus.json` lists;
`output_sha` is the head just fetched; an observed model or effort names where the seat read
it, and a `null` one says `not reported`; and a pass that `.elenchus.json` marks for coverage
gives it. A record under another pass's id can replace that pass's standing record with no
`FAIL`, and the schema alone accepts one.

```bash
npm ci --no-audit --no-fund --prefix tools/elenchus
```

```bash
node --input-type=module -e '
import { readFileSync } from "node:fs";
import { extractRecord, hasUnreadJsonFence } from "./tools/elenchus/node_modules/elenchus/dist/records.js";
import { validateSeatRecord } from "./tools/elenchus/node_modules/elenchus/dist/schema.js";
const body = readFileSync(process.argv[1], "utf8");
const raw = extractRecord(body);
if (raw === null) throw new Error("the comment does not end with one json block");
if (hasUnreadJsonFence(body)) throw new Error("the comment holds a second json fence");
const record = JSON.parse(raw);
if (record.schema_version !== "1.2") throw new Error("schema_version is not 1.2");
const result = validateSeatRecord(record);
if (!result.ok) throw new Error(result.reason);
const [pr, pass, head] = process.argv.slice(2);
if (!pr || !pass || !head) throw new Error("give the comment file, the PR number, the assigned pass and the PR head");
if (String(record.pr) !== pr) throw new Error("pr is " + record.pr + ", not " + pr);
const passes = JSON.parse(readFileSync(".elenchus.json", "utf8")).passes;
const configured = passes.find((entry) => entry.id === record.pass);
if (!configured) throw new Error("pass " + record.pass + " is not one of " + passes.map((entry) => entry.id).join(", "));
if (record.pass !== pass) throw new Error("pass is " + record.pass + ", not the assigned pass " + pass);
if (record.output_sha.toLowerCase() !== head.toLowerCase()) throw new Error("output_sha is " + record.output_sha + ", not the PR head " + head);
for (const name of ["model", "effort"]) {
  const { observed, source } = record[name];
  if (observed === null && source !== "not reported") throw new Error(name + ": a null observed value needs the source \"not reported\"");
  if (observed !== null && (typeof source !== "string" || source.trim() === "" || source === "not reported")) throw new Error(name + ": an observed value needs the source the seat read it from");
}
if (configured.coverage && record.coverage === undefined) throw new Error("pass " + record.pass + " needs coverage");
console.log("valid v1.2 seat record: pr " + record.pr + ", pass " + record.pass + ", output_sha " + record.output_sha);
' <comment file> <N> <pass> <head>
```

If it throws on the head, the branch moved during the pass: do not post.

Post the comment (`gh pr comment <N> --repo BeniCheni/kickoff --body-file <comment file>`), then
run both commands and put both outputs in the chat report. `status`'s `head:` line must still
be the record's `output_sha`. If it is not, or `status` says commits were pushed after your
pass, the head moved while you posted: say so and ask Beni.

```bash
tools/elenchus/node_modules/.bin/elenchus status 'BeniCheni/kickoff#<N>'
tools/elenchus/node_modules/.bin/elenchus check 'BeniCheni/kickoff#<N>'
```

`status` and `check` read `.elenchus.json` from the PR's base, so that a PR cannot loosen its
own check. For an open PR that is the base branch's head as it is now. For a merged PR it is
the merge commit's first parent, the base as it was before the merge. Only where that commit
has no file, add `--config <file>` and say so in the report. The PR that added this section is
the case, open and merged alike: its first parent never has the file, so reading its records
always needs the override, with the `.elenchus.json` its review read (from a checkout of its
tip while it is open, and `git show <its last reviewed head>:.elenchus.json` afterwards).
Where the PR changes the file, run `check` both ways and report both.

`check` exits 1 when it prints a `FAIL`. A new comment replaces your record only when it gives
the same `input_sha` and `output_sha`, carries no `reread`, and no later pass has recorded
since. For a first record, that is while no later pass has a record. For a re-read, it is
while none has posted one after that re-read: what the later passes recorded in earlier
rounds does not count. So fix a `FAIL` before the next pass starts, with a
new, short comment that names the comment it corrects and carries the whole corrected record
without `reread`, even where the record it corrects is a re-read: with the flag, `check` rejects
the correction for want of a later `output_sha` and keeps the first `FAIL`. Two cases cannot be
corrected that way: a `FAIL` that needs another SHA, and a record that a later pass has
recorded after, as a second-round Pass 2 record is once Pass 2.5 has re-read that round. For
either, stop and ask Beni. Never edit a posted comment. `check` counts from the comments the
records it rejected as invalid, and a pass with three of them and no valid record goes to
Beni. Name any `UNVERIFIED` line in the chat report.

**The gate on `main`.** `main` holds a PR's head to two checks: `verify`, and the status
`kickoff/360` from the GitHub App whose id is `gate.app_id` in `.elenchus.json`. A ruleset
holds the status to that App, so a status of the same name from any other token does not
count. No seat posts it, on any tier. The second check holds only while that ruleset is
active: Beni applies it and can disable it, and while it is off `main` requires `verify`
alone. A seat that reports what `main` requires reads it
(`gh api repos/BeniCheni/kickoff/rules/branches/main`) and does not assume it.

- **Tier 3: Beni runs `authorize`, never a seat.** Pass 3 ends with it. Once the PM seat has
  posted Beni's record and `status` and `check` are clean, a planner record's `FAIL` or
  `UNVERIFIED` line aside, Beni runs the dry run, reads its
  `record:` lines, one for each standing record with the login that posted it, and then runs
  it for real:

  ```bash
  tools/elenchus/node_modules/.bin/elenchus authorize 'BeniCheni/kickoff#<N>' --dry-run
  tools/elenchus/node_modules/.bin/elenchus authorize 'BeniCheni/kickoff#<N>' --app-keychain-service <the App key's Keychain item>
  ```

  The dry run prints the decision and reads no key. The real run reads the App's key from
  Beni's Keychain, which asks him each time, and posts on the head it evaluated.
  `authorize` reads `.elenchus.json` from `main`'s tip, never from the PR. It refuses while
  any of the six passes lacks a valid record or `check` fails on anything but a planner
  record, while a record of the six leaves its model unreported
  (`gate.blocking_unverified`), while `verify` is not green from GitHub Actions' own App at
  that head, and when the head moved after the last record in a way `gate.allowed_changes`
  does not admit. That list admits, without a re-read: a commit that changes only
  `CHANGELOG.md`, a `README.md`, the root `CLAUDE.md` or files under `docs/`; a commit that
  changes only the version in `package.json` and `package-lock.json` and the same version
  string in test files; and a merge of `main` in which no path changed on both sides in
  different ways. Any other commit needs Pass 2.5's re-read at the new head, and Beni
  authorizes again: a status rests on one commit, so a head that moves carries none.
- **Seats: Beni starts each one with `prep`.** For each of Passes 0, 1, 1.5, 2 and 2.5 on a
  Tier 3 PR he runs

  ```bash
  tools/elenchus/node_modules/.bin/elenchus prep 'BeniCheni/kickoff#<N>' <pass> --seat-keychain-service kickoff-seat-token --runtime <vendor> --model <id> --effort <word> --confirmed-by Beni
  ```

  with the route the README's seats table gives for that pass, and starts the seat with the
  line it prints. `prep` refuses when an earlier pass of the 360 has no record, when the head
  is not the
  one the pass should read, for a fork, and for Pass 3. It prepares the seat's clone at that
  commit with the four installs `.elenchus.json` lists, a stamp of the route and a coverage
  manifest.
  The seat's `gh` and `git` run on the token in the Keychain item `kickoff-seat-token`: it
  can read and write contents and pull requests in this repository and cannot write a commit
  status, so a seat can post its record and cannot post the gate. A seat never runs `prep`,
  `authorize` or `handoff`, and never reads the Keychain.
- **Pass 3 has no prepared seat.** `.elenchus.json` gives it `seat_kind: none`: the ruling is
  Beni's and no seat reads code for it, so `prep` has nothing to prepare and says
  `pass 3 has no seat`. The PM seat posts Beni's record ("Who posts which", above) from the
  session it already runs in, through Beni's own `gh` login and not the seat token. That
  login may write a commit status, and the ruleset counts none but the App's, so the record
  is all the PM seat can post there that counts.
- **The planner record has no prepared seat either.** The plan is written before the PR
  exists, in the PM seat's own session, so there is no seat to prepare and Beni runs no
  `prep` for `plan`. The PM seat posts the record as it posts Pass 3's: from the session it
  already runs in, through Beni's own `gh` login.
- **Tier 1 and Tier 2: the `tier` workflow posts it.** For a same-repo PR into `main` that it
  computes as Tier 1 or Tier 2, the workflow's `gate` job posts `kickoff/360` on the head it
  classified. The tier comes from the comparison of `main` with that head commit, not from
  the PR's own file list, and the two must name the same paths. It reads no label. A fork PR
  and a PR into any other branch get no status. Neither does a PR retargeted to `main` until
  its next push, nor a PR that changes 300 files or more, where GitHub cuts the comparison.
  A re-run of the workflow posts nothing either, because GitHub re-runs it with the Tier 3
  list of its first attempt. Nor does a first attempt that waited while `main` moved past the
  commit whose list it read, unless all `main` took is the sync's four generated files: the
  `gate` job reads `main` again just before it posts. Either ends red with the reason; a
  push, or closing and reopening the PR, starts a fresh run.
- **Tier 0: the sync posts it** on its own commit, after its data-only path check
  ([`.claude/rules/sync.md`](../../rules/sync.md)).

Nothing withdraws a status. A head that carries a Tier 1 or Tier 2 status keeps it when the
Tier 3 list grows to cover what it changes, so before merging a change to that list Beni
checks every open PR that touches the new paths. He reads them again once the merge is in:
a `tier` run in flight can post under the old list in the moment between its last read of
`main` and its write.

**Tier 1 and Tier 2 reads post no record.** `.elenchus.json` describes the six passes of the
360 and the planner record before them, so `check` would fail a lone cold-read record for the
passes it skipped. The `tier`
workflow posts their gate from the computed tier alone, and they still post no record.
