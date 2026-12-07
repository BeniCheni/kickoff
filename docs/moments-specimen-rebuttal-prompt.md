You are the Pass 2 builder for Kickoff PR #442, in the Claude Code session that built it on Opus 5.5
at `xhigh`. If you are not that seat, stop and say so. This draft is Tier 3, test-only, into `main`,
with no release. Run `/kickoff-pr-review 442 --pass 2` and follow the fix policy and §10.
Archive in the Pass 1.5 clone, available locally via `git show
codex/moments-specimen-rebuttal-archive:docs/moments-specimen-rebuttal-prompt.md`.

**Start from the standing head.** Run `TZ=America/New_York date` before dating anything. Read
`AGENTS.md`, `CLAUDE.md`, the README seats, and the full [Pass 1
comment](https://github.com/BeniCheni/kickoff/pull/442#issuecomment-7461860467), [Pass 0
record](https://github.com/BeniCheni/kickoff/pull/442#issuecomment-7461142027) and PR body. Fetch
`main` and `claude/moments-test-specimen` into their named remote-tracking refs. From a clean
checkout of fetched main, which holds the pin before the merge, run `npm ci --no-audit --no-fund
--prefix tools/elenchus`, then `tools/elenchus/node_modules/.bin/elenchus status
'BeniCheni/kickoff#442'` and the same command with `check`. Confirm next is Pass 2 and the live head
and Pass 1.5 output are both `c3e7c03878d7a283857bbb1876fb31277942d148`. Record that SHA as your
input. If they differ, stop and ask Beni. Use Bash with the sandbox off where needed for GitHub, git
networking and tsx.

**Bring in main first.** In a clean checkout of the PR branch at that input, use an ordinary
two-parent merge commit, with the PR head as first parent and fetched `origin/main` as second
parent. The verified main SHA is `96909718cf25f3ee057186db408ab4312df307e6`, which includes v0.6.1
and #444. Check for later base drift before merging. `git merge-tree --write-tree
origin/claude/moments-test-specimen origin/main` was clean on the verified refs. Run `git -c
user.name=Claude -c user.email=noreply@anthropic.com merge --no-ff --no-edit origin/main` and verify
the parents with `git show -s --format=%P HEAD`. Immediately after merging, compare
`tests/dom/posterClock.test.tsx` with the fetched base. Keep the merge and fixes on this ancestry
and push normally. Never rebase or force-push. Treat a conflict that would require a scope decision
as a question for Beni.

**Carry #444’s comment correction after the merge.** Beni’s Sun 6 Dec ruling was “Fix body, merge
now (Recommended)” with the wording correction carried here. Apply [#444’s cold-read
item](https://github.com/BeniCheni/kickoff/pull/444#issuecomment-7460837112) at
`tests/dom/posterClock.test.tsx:19–20`. Say the week of Mon 9 Nov “became partially covered” and
lost its staking caption. The Brooklyn lower bound for the 10 Dec sync date is 10 Nov
(`TZ=America/New_York date -j -v-30d -f '%Y-%m-%d' 2026-12-10 '+%F'`), so the remainder of the week
is still covered. Keep the #444 mocks and assertions byte-for-byte apart from this comment. Check
the diff against `origin/main` and run `npm test -- tests/dom/posterClock.test.tsx
--reporter=verbose` on clean inputs and the adjacent 9/10 Dec simulated dates, plus the full matrix
below. Report this as a carried item without a #442 finding ID.

**Scope and dispositions.** Keep the owned Moments specimen and its schema check.
[#402](https://github.com/BeniCheni/kickoff/issues/402) says “The data-honesty assertions stay
exact.” Stay in tests and the PR body. Keep generated data, production code, workflows, version
files and CHANGELOG out of the PR diff. Run no `npm run sync`, leave `sync/scheduled` alone and keep
#443’s source season turnover separate. Make small commits in your own agent identity, with
typecheck and the root suite green at each commit. Work through the shared helper before changing
its callers. For each original number independently choose accept, contest, or accept but contest
the characterisation. Give the smallest fix or reproducible counter-evidence, the fix SHA when
applicable, and the result at the final head. Use disposable detached checkouts for temporary faults
and projected snapshot files.

**F3 · Medium · Against the standards · `tests/dom/tableSnapshots.ts:84`.** `withFixtures` mutates
`META.lastSyncAt` after the reader captures `SYNC_STAMP` and `LAST_SYNC_DATE`. The full-page
consumers can show the committed date beside specimen data. Specimen IDs disagree with
`fixtureId(competition, sourceId)` and the count record omits the zero `supercoppa` key. Start with
normalized specimen IDs, a complete `SYNCABLE` count record, and coherent provenance in full-page
consumers. A pre-import fixture/meta JSON mock can let the real reader calculate the date and stamp.
You may keep a narrower in-memory helper where its contract is explicit, with full-page tests
getting coherent derived values through a test boundary. Require or establish unique IDs if the
helper promises writer-shaped input. Keep schema validation, UTC/ID order, Brooklyn buckets and
shared fixture row identity. For proof, install `specimenWeeks([0])` at `SPECIMEN_SYNC` in a DOM
probe. Compare every ID with `fixtureId`, the exact count record including zero-count competitions
with a tally from those rows, and the bucket contents with independent Brooklyn grouping. Render the
real provenance line and compare its complete stamp and the reader’s sync day with
`syncStamp(META.lastSyncAt)` and `brooklynDate(META.lastSyncAt)`. Run the probe with `npm test --
<helper-or-consumer-probe> --reporter=verbose`. The submitted helper is red on the stamp, date, ID
and count-key comparisons. Rebuttal is allowed with executable proof that a deliberately narrower
contract preserves all the claimed assertions and every full-page consumer’s coherent provenance.
Schema acceptance alone answers none of those differences.

**F4 · Low · Against the standards · `tableSnapshots.ts:105` and `ledgerCounts.test.tsx:13`.** Both
comments say 77. On the submitted head, `node --import tsx --input-type=module -e 'import {
specimenWeeks } from "./tests/dom/tableSnapshots.ts"; console.log(specimenWeeks([0]).length)'`
prints 78. Remove the brittle cardinality or replace it with the measured count in both comments and
the PR body. Fix the helper comment first. Re-run that count against the final generator and search
for stale prose with `rg -n '77|78' tests/dom/tableSnapshots.ts tests/dom/ledgerCounts.test.tsx` and
the PR body. Rebut only with a measured count for the actual specimen and wording that agrees with
it.

**F6 · Low · Against the standards · `fixtureStyles.test.tsx:53–57` and the helper.** Pass 1 forced
a setup throw immediately after install and the next test in the same file read specimen rows where
it expected the committed snapshot. The existing `finally` covers an assertion throw, while setup
and clock priming occur before it. The helper also throws on an invalid instant after rows and
buckets have already changed, leaving old metadata. First validate the timestamp and prepare the
rows, buckets and metadata completely before publishing them to the shared objects. In
`fixtureStyles`, register restoration before install or protect install, selection and clock priming
with `try/finally`. Release the clock if acquired and guarantee restoration even if release throws.
Prove it with an invalid-instant call and a same-file fault immediately after install. A following
witness must see the original fixture IDs, buckets and metadata, with the real clock restored if it
was primed. Use `npm test -- --reporter=verbose tests/dom/fixtureStyles.test.tsx -t 'NEXT UP
clock|independent reader'` with the scratch witness and repeat with a matcher throw as a control.
Rebut with before/after state from both fault positions. Per-file isolation leaves the same-file
case in play.

**F1 · Medium · Against the spec · partial · `ledgerCounts.test.tsx:15`.** The dense specimen
rebuilds both lists, so dropping Bundesliga full-time rows from production `BY_DATE` leaves both
submitted weekly views’ test coverage green. Keep the dense fixture cases. Add an unmocked
`WeekView` check for Poster and Ledger outside the module-scope specimen install, for example in its
own DOM file. Choose a week from raw fixture JSON using Brooklyn dates, independent of the index.
Choose a week with a susceptible finished row when one exists, or add exact whole-index ID
membership alongside the rendered check so a single sampled week cannot hide the omission. Open
expandable Poster parts as needed. Match shown fixture IDs, shown and hidden totals, and the empty
presentation when the snapshot contains no rows. For proof, put `if (f.competition === 'bundesliga'
&& f.status === 'full_time') continue` in the production index loop in a detached scratch copy. Run
the existing ledger count suite and the new live-data case with `npm test -- <paths>`. Require red
against the mutation, green after reverting it, and an exercised zero-row case in the empty July
projection. Rebut with an alternative unforced check that catches the same omission and still checks
both rendered views against independent input.

**F2 · Medium · Against the spec · partial · `tableHeaders.test.tsx:19`, `uclTable.test.tsx:19`,
`zonesKey.test.tsx:17`.** The matching-season hooks hide a wrong reader season. A newer-season
snapshot also exposes a separate comparison hole: replacing equality with `>=` survives the
submitted cases, including ruling 26’s older mismatch. Keep the forced matching-band specimens and
the older mismatch. Add an unforced Table test with expected season read directly from raw standings
JSON. With a populated domestic table and default sort, assert the matching bands or their absence
in both layouts and the exact season note in the opened key. Exercise a parsed forward mismatch as
well, using the newer-season projection or a raw JSON fixture upstream of parsing in a dedicated
test. Never set parsed `STANDINGS.season` in the new reader check. Prove both faults independently:
decrement `STANDINGS.season` just after parsing in `src/lib/standings.ts`, and in a separate run
change `TablePage`’s equality to `>=` with a newer season. Run `npm test -- <unforced-test>
tests/dom/tableHeaders.test.tsx tests/dom/uclTable.test.tsx tests/dom/zonesKey.test.tsx`. The new
check must fail on the relevant mutation and pass after restoration. Rebut with independent
raw-season and rendered evidence that rejects both faults, while preserving the matching and
older-mismatch cases.

**F5 · Low · Against the spec · partial, appendix · `poster.test.tsx:98`.** The Rack URL test finds
a count by suffix, so `999 MATCHES` satisfies the nine-match expectation. Compare the complete count
span or the whole delimited count token. Preserve the URL, ordered dates, selected marker, Register
league and popstate assertions. Run `npm test -- --maxWorkers=1 --reporter=verbose
tests/dom/poster.test.tsx -t 'reads the Rack week'` clean and with `{line.count}` replaced by `{'999
MATCHES'}` in `BookDateLine.tsx`. Require green with the real count and red at the count assertion
with the substitute. Rebut with an equivalent exact assertion demonstrably rejecting the substitute
in that selected case.

**F7 · Low · Against the standards · appendix · PR-body audit.** With a degraded UCL table, the
phase cases in `tableCover` and `zonesKey` return early and Vitest reports them as passed. The
absent branches bypass the cover phase/matchday line and the key’s clauses, italic check and
squares. The historic `uclTable` failures include domestic and UCL cases. Bench and Watch date
pickers are serve-only, outside the ordinary Vitest projects. Correct the body rows and describe any
separate harness probe by its actual command and scope. Keep either phase-specimen rewrite a
separate change. Proof: with populated and coherently degraded inputs, insert `throw Error('phase
assertion reached')` immediately below each existing guard in scratch, then run `npm test --
tests/dom/zonesKey.test.tsx tests/dom/tableCover.test.tsx -t 'gives a phase competition|names the
phase' --reporter=verbose`. The populated branch reaches the sentinel and the degraded branch
bypasses it. Compare the corrected audit to this, the season-only verbose output and the runner
globs in `vite.config.ts`. Rebut any individual audit correction only with its branch-level runner
evidence.

**Final-head checks and PR-body refresh.** Re-run `npm run typecheck`, `npm test` and `npm run
build` on the final clean commit. Use the portable `window.py` from Pass 1’s comment. It reads the
committed inputs at the supplied checkout and projects a coherent fixture/meta/standings trio. Run
`python3 window.py "$CLEAN" <date> <mode> "$SCRATCH/src/data"` and then `npm test -- --maxWorkers=4
--reporter=json --outputFile="$REPORT"` from the detached scratch clone with ordinary data files,
starting each projection from the same final commit. Install the root lockfile in the final-head
checkouts with `npm ci`. Re-run all ten dated windows on every changed test file and every consumer
of the changed helper. A full root suite per window covers them all. Use 2026-12-10 pure, 2026-12-22
pure, 2027-01-15 aged, 2027-02-27 pure and aged, 2027-03-20 aged, 2027-04-15 aged, 2027-05-20 aged,
2027-06-01 aged and 2027-07-01 aged with the new standings season. Also do the separate season-only
run and the 9 Dec pure clock control. Treat these as simulations. Restore all scratch overlays and
verify clean diffs before using any check as evidence.

Refresh the PR body’s audit table, file and diff counts, case counts, base/head and #444 account.
Use `git diff --name-status --no-renames origin/main...HEAD` and `git diff --shortstat
origin/main...HEAD` for the diff, and recorded runner outputs for passes, failures and collection
failures. Explain in the audit where assertions ran, bypassed, or were checked by a separate probe.
Smoke the final production build under `npm run preview` per the tooling rule. Exercise Fixtures,
Table and Moments at the same 390 and 1000 px widths as Pass 1, set each viewport before capture,
and check the selected surface, header version and `document.documentElement.scrollWidth ===
window.innerWidth`. Tie these results to the built head and distinguish hosted checks at the final
SHA from older runs. Include a command with each figure, and label anything you could not verify.

**Beni’s rulings.** No new ruling is needed to make the in-scope fixes or carry the clock comment.
The PR body relays Beni’s Sun 6 Dec choices “#402 + date-safety audit (Recommended)” and “Opus 5.5
xhigh (Recommended)” around 10:20 AM EST, and “Split, Tier 2 fast lane (Recommended)” and “Yes, file
it (Recommended)” around 11:10 AM EST. Pass 2’s route and the carried wording are explicit in this
handoff. Before merge, route any still-secondhand scope or split confirmation to Beni as “Confirm
the #402 plus date-safety scope? Yes/No.” or “Confirm the #444 split? Yes/No.” If a finding is still
contested after synthesis, send Beni the specific dispute with its evidence and one yes/no decision.

**Push and leave one Pass 2 rebuttal comment.** Check that the remote head is still the input before
the normal push. After pushing, list every commit you pushed for this pass, including the merge
commit, with `git log --first-parent --reverse --format=%H
c3e7c03878d7a283857bbb1876fb31277942d148..HEAD` and verify the list against the push. Base commits
already on main do not belong in it. Group the findings as Pass 1 did. Under every finding number
report disposition, evidence, fix SHA if any and final verification. Give the carried item its own
unnumbered line. End the single comment with the §10 fenced `json` record, with nothing after it.
Use schema `1.2`, pass `"2"`, input `c3e7c03878d7a283857bbb1876fb31277942d148`, output the full
final head, and the pushed commits. Compare the finding IDs with the standing Pass 1 record and
include every ID `"1"` through `"7"` with its severity, disposition and status. Use `fixed`,
`contested` or `open`, and `accept`, `contest` or `accept-observation-contest-severity` as
applicable. Record the Claude Code model and effort observed in your own session and the route
provenance per §10. Fetch the live PR head immediately before validating the prepared comment with
the pinned §10 command. Stop and ask Beni if it differs from your output. Post once, run pinned
`status` and `check` again and report both readbacks. Leave the draft for an independent Pass 2.5
and Beni’s adjudication.
