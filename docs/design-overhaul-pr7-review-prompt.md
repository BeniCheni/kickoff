# Kickoff design overhaul, PR 7 (#404): the review cycle, from Pass 0 to the merge (from 28 Nov 2026, TZ=America/New_York)

## Pass 0: the cold-review opener for Pass 1

The Kickoff Overall Planner wrote this from the PM seat (Claude Code, `claude-opus-5-5` at
`high`) at about 12:20 PM EST on Sat 28 Nov 2026. It comes from a fresh read of PR #404 at
`01ca2cc` and of its base, `overhaul/second-edition` at `0b924ff`.

- **Builder.** Codex built #404 on `gpt-6.2-sol` at `xhigh`, from the build brief archived beside
  this file (`design-overhaul-pr7-implementation-prompt.md`).
- **Cycle.** The PR is Tier 3, so this is the six-pass 360 under `README.md`'s "When Codex
  builds" column:
  - the PM seat writes Passes 0 and 1.5;
  - a fresh Claude Code session on `claude-fable-5-2` runs Pass 1, report-only;
  - Codex answers Pass 2 and every fix;
  - a fresh Claude Code session on `claude-opus-5-5` runs Pass 2.5 and writes nothing;
  - Beni's word merges.
- **Before the opener exists.** Beni ruled two things before this opener was written:
  - ruling 6's full-size look: "Pass, Pass", at 9:41 AM EST;
  - the isolated preflight commit: "Yes, allow it", at 10:50 AM EST.
  - His remaining sitting answers are still open: seven looks, Beyond the Snapshot, the licence
    line, weight and string 35. Pass 1 neither takes nor needs them.

This seat wrote the build brief and the reply about the preflight commit, so it is not neutral
about the spec. It gives no opinion of the code. Its own observations are in the appendix, each
with the command and the time it ran.

Delivered in chat. This copy is the archive.

````text
You are Pass 1, the cold reviewer of Kickoff PR #404, a fresh Claude Code session on claude-fable-5-2 at xhigh, report-only. If you are not, stop and say so.
FIRST: read this whole brief from its archive with git -C /Users/benicheni/code/kickoff-planner-v060 show claude/overhaul-pr7-brief:docs/design-overhaul-pr7-review-prompt.md. That branch is local and unpushed. A long paste can drop lines without telling you, and the archive is the copy of record. If what you see here differs from it, follow the archive and say so.
Kickoff PR #404 (overhaul PR 7: imagery and its licence): Pass 1, cold review
You are Pass 1 of the 360 cycle for PR #404 in github.com/BeniCheni/kickoff. The PR merges branch codex/overhaul-pr7-imagery into the integration branch overhaul/second-edition, not main. You wrote none of this PR. The head is 01ca2cc7e979b31a3106df1e094c71d04e5f9f69. The base is overhaul/second-edition at 0b924ff011b95855c484899b131fde0cea64e437. Name the model and effort that actually ran at the top of your comment. The PM seat (Claude Code, Opus 5.5) wrote this at about 12:20 PM EST on Sat 28 Nov 2026. Treat the repository as ground truth. This brief, the PR body and the build brief are maps of it. Run TZ=America/New_York date before you write any date.
THE METHOD. Run under the repo skill: /kickoff-pr-review 404 --pass 1. CLAUDE.md, AGENTS.md ("Review tiers", "Tier 3 paths") and README.md's "How it gets built" outrank it. If this session runs in the Learning output style, keep it out of the deliverable: no Learn-by-Doing request, no TODO(human) and no insight box.
WHERE TO WORK. Make your own clone with git clone https://github.com/BeniCheni/kickoff.git /Users/benicheni/code/kickoff-pr404-pass1. Fetch with git -C /Users/benicheni/code/kickoff-pr404-pass1 fetch origin codex/overhaul-pr7-imagery overhaul/second-edition. Check out the head detached and confirm the full SHA. Add two base worktrees with git worktree add --detach. The first, /Users/benicheni/code/kickoff-pr404-pass1-base, is at 0b924ff, the PR base. The second, /Users/benicheni/code/kickoff-pr404-pass1-ref, is at 0967c09, the same-snapshot comparison base the builder used. Run npm ci at the root and in web/ of each. Never touch any other session's folder. Codex's evidence is in kickoff-pr7 and kickoff-pr7-base, and the PM seat's clone is kickoff-planner-v060. Codex's servers may listen on 7576 to 7578 and 7676 to 7678. Leave them alone. Put your head's servers on 7591 (Vite preview), 7592 (Next) and 7593 (harness), and the reference base's on 7691 to 7693. Confirm each listener's cwd with lsof before any browser claim. Keep receipts under /Users/benicheni/code/kickoff-receipts/pr404/pass1/. The design template is at /Users/benicheni/Documents/Claude/Projects/Fergie Time Design System/. The photograph sources are under /Users/benicheni/.pencil/documents/kickoff-revamp-b2/. Read those files and never write to them. gh, tsx and listening on ports need the Bash sandbox off. Ask through the harness, and say what needed it.
WHO BUILT IT AND FROM WHAT. Codex built #404 on gpt-6.2-sol at xhigh from the build brief. Read it with git -C /Users/benicheni/code/kickoff-planner-v060 show claude/overhaul-pr7-brief:docs/design-overhaul-pr7-implementation-prompt.md. The spec lineage, highest first: the design template; then the handoff, docs/design/5-handoff/second-edition-handoff.md (section 7, rules 1 and 6, boards 03 and 19) with docs/design/5-handoff/fal-picks.md; then docs/design-overhaul-plan.md (section 3's PR 7 row and evidence, 4.1 entire, 7.1, 7.4, 8.1 to 8.3, 10.1, and 10.4 strings 6, 7, 8, 10 and 35); then the plan review's rulings; then the build brief. Note every precedence resolution you make. Beni's rulings bind the build: 4 Record, 5 Reuse (the void ships nowhere), 6 Pass/Pass (the Friday cover and the fog plate, looked at full size on Sat 28 Nov 2026), 7 Repo, 8 Notice, and 17 Approve (strings 6, 7, 8 and 10). String 35 is not yet approved.
THE SHAPE OF THE DIFF. GitHub shows 224 files, +18,509 and −2,115, because the PR carries a merge. The merge 91627a6 brings main 398a407 into the branch: 15 commits, 7 of them sync commits, with the review skill, CLAUDE.md, docs/README.md, the daily snapshot and the sync digest. Review it as a merge, not as authored code. The authored change is 91627a6..01ca2cc, eleven Codex commits, 148 files, +3,523 and −63. Of those files, 112 are AVIF and WebP crops. The first authored commit, 0967c09, is the preflight commit Beni allowed outside the brief. The Tier 3 paths in the authored change are package.json, package-lock.json, vite.config.ts, scripts/scan-offline-bundle.ts and web/scripts/check-css.mjs. The snapshot files the merge carries make the Pass 2.5 gate escalate however this pass reads.
WHAT TO CHECK. Reproduce each item before you report it, and say how.
1. The house. Run npm run typecheck and npm test, and give the real counts (the body claims 1,660 root tests and 174 web). Run npm run build, build:single and build:offline, the offline scan on dist-offline, and the single-file photograph scan (the --single flag). In web/, run typecheck, test, build, check:client and check:css. Read verify and tier at the tip. Run the full root and web checks at 0967c09 and at 3775a0c by SHA as well, since the body says every commit was green.
2. The merge. 91627a6's parents are 0b924ff and 398a407. git merge-tree reports five conflicts: .claude/skills/kickoff-pr-review/SKILL.md, CHANGELOG.md, CLAUDE.md, docs/README.md and docs/sync-digest.md. Confirm how each was resolved, and that no branch-only content was lost by taking main's side. Confirm that src/data/*.json and docs/sync-digest.md equal 398a407's, and that the CHANGELOG keeps both [Unreleased] lines with no new release section. Confirm that no authored commit touches a file the merge brought, except where the body says so.
3. The preflight commit 0967c09. Confirm it changes only the week selector in tests/dom/ledgerCounts.test.tsx, and no assertion, expected string or count. Confirm that on the old selector the week of 26 Oct fails at this snapshot because META.window starts 28 Oct, and that the new one picks 2 Nov. Check the body's claim that tests/evidenceWeeks.test.ts and the runner's heavy-week rule already pick whole weeks. Say whether any other test picks a week from the live snapshot the same way.
4. The brief's fences. The build brief's "Not yours" list covers: every layout, size and position PRs 2 to 6 set; the Rack's rotation and the opened book; src/lib/lensSelectors.ts (COVER_LIBRARY, posterBooks, restingBook); src/lib/urlCodecs.ts, useUrlState.ts, time.ts and schema.ts; src/data/; the fonts and their record; and any motion. Confirm none of it changed. PosterRack.tsx (PR 6's) changed one line, to pass priority={i === rest}. FixturesPage.tsx and TablePage.tsx changed beyond the foot copy. Judge whether each hunk stays inside "the image layer, the scrim and the caption".
5. The record. public/photographs/RECORD.json and RECORD.md name nine sources. Check each sha256 against the file on disk, and check every shipped crop's own sha256 against its bytes. Confirm the void (and no other unshipped source) appears nowhere. Confirm the record keeps out the fal cost fields (cost_usd, cost_basis) and every source_url. Confirm the two ruled looks read "Beni, Sat 28 Nov 2026, full size, Pass" and the seven others read "pending: Beni's PR 7 sitting". The record also carries pen.dev session file names with line numbers, fal request IDs, seeds and full prompts. Judge whether any of that is private or should stay out of a public repo, and put it to Beni as a question rather than deciding. Confirm that no crop enlarges its source region. The fog and dawn 4:5 crops cap at 1,075 px, and the body says their 1,080 and 1,170 targets resolve to the capped file. Read the srcset width descriptors that the markup gives those slots, and say whether any descriptor claims more pixels than the file has.
6. The encoder. sharp 0.35.5 is pinned exactly as a new root devDependency. It adds the @img/sharp-* platform packages and hoists semver 7.8.6 in package-lock.json. Say what npm ci now installs on the CI runner and on Beni's Mac, and whether any install script runs. Say whether the hoisted semver changes any other package's resolution. Re-run scripts/crop-photographs.mjs in your clone, and confirm that the 112 files and both records come out byte-identical to the head.
7. The markup. Check a picture element with intrinsic width and height on every photographed slot. Check that fetchpriority="high" and eager loading go only on the resting face, with lazy loading and async decoding elsewhere, and that alt="" is set and a visible caption is present. Take Chromium's accessibility snapshot yourself, and confirm the image is ignored and the cover's name and caption are exposed. Measure layout shift on photograph arrival at 360, 375 and 390, with the image held until fonts settle, then released. Check every request's host. Leave VoiceOver on macOS and iOS to Beni's sitting, and do not attempt it.
8. The scrim and contrast. --fb-scrim is rgb(10 10 12 / 0.92) in src/shell.css. The build brief asked for at least 0.9 and an assertion. Confirm that tests/photograph-scrim.test.ts fails below 0.9, not only at the builder's 0.85. Sample contrast over every photograph in both themes at 360, 390 and 1000. Commit 01ca2cc changes the contrast sampler in web/scripts/evidence.mjs, which is the gate that measures this PR, so that it skips text clipped to zero area. Build a case where text is visible but partly clipped, or clipped by something other than the Rack's 50% inset, and say whether the sampler still reads it. Say whether that change belongs in this PR or in its own.
9. Copy. The online feet must use strings 7, 8 and 10 verbatim from plan 10.4. The Poster foot reads "The cover and plates are generated photographs." followed by the fiction line. The Table foot reads "The cover is a generated photograph. The title and tagline are ILLUSTRATIVE." The quiet week foot reads "The photograph is generated." web/test/fixtures-table.test.tsx replaced two assertions: the paragraph count went from 2 to 3, and paragraph 1's text changed. Confirm that the "Zones & key" sentence is still asserted somewhere, with nothing weakened. Read every changed assertion in tests/ and web/test/. Grep the authored diff for every user-facing literal, and report any that is neither in plan 10.4 nor in the body's string 35 list.
10. The offline and single files. vite.config.ts sets __KICKOFF_PHOTOGRAPH_DIRECTORY__ to null in single and offline modes. It also adds a writeBundle step that runs rmSync(path.join(dir, 'photographs'), { recursive: true, force: true }). Confirm that it can only ever remove the build's own output folder, and that the hosted build still ships photographs/. Confirm that neither file carries a photograph, a data:image/avif or webp URI, or a photographs/ path. Open both from disk with the network off. Compare their sizes with the base. The single file carries Moments by design. Confirm that the scan still flags its Moments markers when run without --single, as before.
11. Next. web/scripts/copy-photographs.mjs and the vercel-build-inputs.mjs entry should copy public/photographs/ into the Next build. Serve the Next build and load a photographed slot. Read the check-css.mjs change (one new source, Photograph.tsx) and the write-shell-css.mjs change. Say whether either loosens a gate. Open the Vercel preview only if your session can sign in. Otherwise say so, and move on.
12. The browser matrix. Run all 96 cells on your head at 360, 375, 390 and 1000, in Vite and Next, both lenses and themes and all three tabs. Check scrollWidth === innerWidth in each, with the viewport set before every capture. Run the runner (web/scripts/evidence.mjs) in report and --enforce mode. Against the reference base 0967c09, with pictures, captions and the new copy masked, compare the cells pixel for pixel. The body says that three 1,000 px Poster cells keep nine differing antialiased pixels each at the Rack edge. Find them, and say what they are.
13. Weight. Measure transfer by type on a cold load at 390 and 1000, per tab and lens, against 0967c09. The mark to beat is plan 4.1's estimate for the Poster's first book at 780 px: about 280 KB as AVIF and 370 KB as WebP. Give the first cover's request priority, the quiet week's bytes and the full set's size on disk. This is evidence for Beni's Accept or Trim. Do not rule on it.
14. The licence. Read public/photographs/LICENCE.md and the README line as string 35 proposes them. Check them against plan 4.1 and ruling 8: generated, outside MIT, not offered for reuse, and claiming nothing about copyright that the record cannot support. LICENSE is unchanged, because the builder could not run Licensee. Say whether you can run Licensee (or GitHub's detection) on the head, and whether MIT would still be detected with an exclusion line in LICENSE. This is evidence for Beni's README or LICENSE, not a ruling.
FIX SCOPE. None. This pass is report-only. Push no commit, edit no file in the PR or its body, and do not mark it ready. Write each fix as a finding: file and line, the command that shows it, expected against observed, and the smallest change you would make. Keep probes outside the repo, with absolute paths.
THE COMMENT. Post one PR comment on #404 with the verdict first: "Mergeable now", "Mergeable after fixes" or "Not mergeable". Then give:
- the model and effort that ran, and the head you read;
- the test counts;
- the matrix as run;
- a findings table (severity, finding with file and line, how verified, smallest change);
- findings killed as unreproducible;
- your item 4, 5 and 8 judgements;
- a "Not verified" list;
- calls for Beni, each answerable in one word.
Keep local paths and anything private out of it. Then stop, and reply in this chat with the comment's link and the verdict.
SEALED APPENDIX. These are claims, not conclusions. Verify each independently, and report any that does not hold. The first group is the builder's, from the PR body. The second is the PM seat's, with the command and the time each ran.
- Builder: the preflight commit, the eight implementation commits and the spacing and contrast-sampler corrections passed their full root and Next checks at detached SHAs. The head passed 1,660 root tests, 174 Next tests, the typechecks, all four builds, check:client and check:css.
- Builder: deleting a caption or a record row, changing one byte of an encoded checksum, and reducing the scrim to 85% each made its test fail.
- Builder: report and --enforce each captured 96/96 matrix cells, 72 week cells, 144 Table cells and 50 states-harness cells, with 0 below-floor and 0 unreadable pairs. The photograph specimens covered 13 slots at 360, 390 and 1000 in each theme. The lowest ratio was 5.86.
- Builder: the first run flagged 12 false positives at 360 from titles fully removed by the Rack's 50% inset clip, and hiding them changed zero pixels. The reader asset hashes match before and after the sampler correction.
- Builder: all 6 delayed-arrival cells recorded 0 layout shift at 360, 375 and 390.
- Builder: against 0967c09, after masking pictures and the new copy, 93/96 cells matched exactly. Three 1,000 px Poster cells kept nine antialiased pixels each.
- Builder: the 112 files and both records regenerated byte-identically. The set is 4,027,512 bytes. Friday at 780 px is 31,446 bytes as AVIF and 53,764 as WebP.
- Builder: the offline index.html went from 1,460,223 to 1,463,569 bytes and the single file from 1,510,720 to 1,514,068, against 0967c09. The network-off disk comparison made zero host requests in 16 cells.
- Builder: the resting cover was High priority in both apps' Chrome request logs. The neighbouring Register and part plate started Low. Every page asked only its own origin.
- PM seat, 12:13 PM EST: gh pr view 404 showed head 01ca2cc, base overhaul/second-edition, a draft, MERGEABLE and CLEAN, and label tier-3. It showed 224 files, +18,509 and −2,115. verify, tier, vercel-smoke, Vercel and Vercel Preview Comments passed. git ls-remote showed main at 398a407 and the base at 0b924ff.
- PM seat, 12:14 PM EST: git diff --quiet 398a407 91627a6 -- src/data docs/sync-digest.md exited 0. The SKILL.md, CLAUDE.md and docs/README.md files at 91627a6 equal 398a407's, and git show --cc 91627a6 shows CHANGELOG.md joined both [Unreleased] lines. git diff --shortstat 91627a6 01ca2cc gave 148 files, +3,523 and −63.
- PM seat, 12:14 PM EST: git show 0967c09 changes 4 lines in tests/dom/ledgerCounts.test.tsx: the META import and the selector. git diff --stat 91627a6 01ca2cc over the brief's not-yours lib files, src/data and tests/dom/posterClock.test.tsx printed nothing. Two removed lines in tests/ and web/test/ contain expect(, both in web/test/fixtures-table.test.tsx.
- PM seat, 12:14 PM EST: grep over the head's public, src, scripts, web, tests and README for cost_usd, cost_basis, source_url and the fal media hosts found no fal field. Its only hits were the existing total_cost_usd in tests/fixtures/pm/. shasum -a 256 on the Friday and fog sources gave 3de2e784… and 4729c625…, matching their record entries. The record lists nine sources, two looked and seven pending.
````

## Pass 1.5: the rebuttal brief, the Pass 2 opener for the builder (Sat 28 Nov 2026, TZ=America/New_York)

The Kickoff Overall Planner wrote this from the PM seat (Claude Code, `claude-opus-5-5` at
`high`) at about 1:30 PM EST on Sat 28 Nov 2026. It is based on the
[Pass 1 comment](https://github.com/BeniCheni/kickoff/pull/404#issuecomment-7243642677), posted at
1:14 PM EST: "Mergeable after fixes", one medium finding, eight low ones and eight calls. When this
was written, `gh pr view 404` showed the head still at `01ca2cc`, a draft and CLEAN.

**The PM seat's spot-check.** Before writing this brief, the seat read the code at `01ca2cc` that
each finding cites. Every cited line reads as Pass 1 says it does:

| Finding | Where it reads |
|---|---|
| 1 | `Photograph.tsx:19` (`onError` only) |
| 2 | `FixturesPage.tsx:91-92` |
| 3 | `photographs.ts:45` (780) |
| 4 | `tests/photograph-scrim.test.ts:4-8` |
| 5 | `tests/photograph-record.test.ts:29-31`, `tests/dom/photographs.test.tsx:41-43`, `TablePage.tsx:161` |
| 6 | the README diff |
| 7 | `tests/dom/photographs.test.tsx:13-14` |
| 8 | `web/scripts/evidence.mjs:171` |

The seat re-ran none of Pass 1's browser probes. Pass 1 also caught an error in Pass 0: the merge
had eight conflicts, not five, counting the three `src/data` files.

**Beni's rulings on Pass 1's calls.** At about 1:25 PM EST, in the PM seat's session, Beni answered
"Yes, all nine" to the seat's recommendations:

| Call | Ruling |
|---|---|
| 1 | Approve (string 35) |
| 2 | Restore |
| 3 | Accept (weight) |
| 4 | README |
| 5 | Strip |
| 6 | Keep (`01ca2cc`) |
| 7 | Yes (the looks block the merge) |
| 8 | Fix (finding 3) |
| 9 | In (Pass 1's candidate 1, the single file and its scan in `verify`) |

This follows the #388 and #393 precedent: Beni rules Pass 1's calls before Pass 1.5 is written.

Delivered in chat. This copy is the archive.

````text
You are PR 7's builder, Codex on gpt-6.2-sol at xhigh, in /Users/benicheni/code/kickoff-pr7 on codex/overhaul-pr7-imagery. You are either the session that built #404 or a fresh session there on the same model and effort. If you are not, stop and say so. Confirm the model and effort from your own session record, and put them on the first line of your Pass 2 comment.
FIRST: read this brief from its archive with git -C /Users/benicheni/code/kickoff-planner-v060 show claude/overhaul-pr7-brief:docs/design-overhaul-pr7-review-prompt.md (section "Pass 1.5"). That branch is local and unpushed. If the two differ, the archive wins.
Kickoff PR #404 (overhaul PR 7: imagery and its licence): Pass 2, the builder's rebuttal and fix round
SEATS. You own Pass 2 and every fix round. This follows README.md's "When Codex builds" column. The PM seat (Claude Code, claude-opus-5-5) wrote Pass 0 and this brief. A fresh Claude Code session on claude-fable-5-2 at xhigh ran Pass 1, report-only. A fresh Claude Code session on claude-opus-5-5 takes Pass 2.5 and writes nothing. Beni holds Pass 3 and the word to merge.
READ. Read AGENTS.md, CLAUDE.md, .claude/skills/kickoff-pr-review/SKILL.md (Pass 2 and the fix policy) and its pr-comment.md. Then read the live #404 body and diff, and the whole Pass 1 comment: https://github.com/BeniCheni/kickoff/pull/404#issuecomment-7243642677. Your build contract is the build brief, git -C /Users/benicheni/code/kickoff-planner-v060 show claude/overhaul-pr7-brief:docs/design-overhaul-pr7-implementation-prompt.md, with plan 4.1 and 10.4. Spec precedence is template > design brief > implementation prompt. Beni's rulings below are newer than all three. Run TZ=America/New_York date before dating anything.
PIN THE START. Pass 1 reported "Mergeable after fixes" at H = 01ca2cc7e979b31a3106df1e094c71d04e5f9f69, against B = overhaul/second-edition at 0b924ff. At 1:15 PM EST on Sat 28 Nov, the PR was still a draft, CLEAN, with no formal review. Before you edit, check your worktree, branch, HEAD, the remote head and base, and git status. Reconcile any movement out loud. If main has moved, do not merge it in this round unless the suite needs it. Say which you did.
WHAT EACH FINDING NEEDS. Record one of "accept", "contest", or "accept, contest the characterisation". Give your own reproduction or contrary evidence, and your view of the severity where it differs. Then give a fix SHA or an explicit disposition. For finding 1, a jsdom test is neither a reproduction nor a proof of the fix. Reproduce it on the served Next build, and on Vite, with every /photographs/ request answered 404 and, separately, aborted. Show it red at H and green at your tip.
RECEIPTS, PORTS AND FOLDERS. Pass 1's evidence is in /Users/benicheni/code/kickoff-receipts/pr404/pass1/: comment.md, probes/*.mjs with lib.mjs, and the per-probe output folders (edge, followup, markup, mutation, sampler and the rest). The probes import from Pass 1's clone paths, so read them there and adapt copies. Edit none of theirs. Write fresh evidence to /Users/benicheni/code/kickoff-receipts/pr7-build/pass2/, and leave your build receipts as they are. Head servers run on 7576 (Vite preview), 7577 (Next) and 7578 (harness) from kickoff-pr7. Base servers run on 7676 to 7678 from kickoff-pr7-base. Set KICKOFF_VITE_ORIGIN, KICKOFF_NEXT_ORIGIN and KICKOFF_HARNESS_ORIGIN explicitly. Check each listener with lsof -nP -iTCP:<port> -sTCP:LISTEN, and its cwd with lsof -a -p <pid> -d cwd. Stop only your own processes. Leave Pass 1's clones (kickoff-pr404-pass1, -base, -ref), their ports 7591 to 7593 and 7691 to 7693, the PM seat's clone kickoff-planner-v060, and every other folder alone.
BENI'S RULINGS IN FORCE. Beni ruled Pass 1's eight calls and one from the PM seat in the PM seat's session at about 1:25 PM EST, Sat 28 Nov ("Yes, all nine"). Attribute each to him in the body.
Call 1, Approve: string 35 is approved as the body proposes it, both the notice in public/photographs/LICENCE.md and the README sentence. Change neither text.
Call 2, Restore: the README keeps the old sentence's meaning, "with one exception … instead", or equivalent words that still say the docs/design/ boards and photographs sit outside MIT. Add string 35's sentence beside it, word for word, and wrap the paragraph at 100 columns like the prose around it. Keep "Not betting advice" where it was, as part of that paragraph. Run git diff 0967c09 -- README.md and show that the only change in meaning is the added sentence.
Call 3, Accept: the weight is accepted as Pass 1 measured it. Take it off the open list.
Call 4, README: LICENSE stays the MIT text, unchanged. The README line and the folder's notice carry the carve-out. Record in the body that plan 4.1's LICENSE line was not taken, by Beni's ruling.
Call 5, Strip: neither hosted app serves RECORD.json, RECORD.md or LICENCE.md. They stay in public/photographs/ in the repository, so the folder keeps its own licence file (plan 4.1), and only the .avif and .webp crops reach dist/photographs/ and the Next build's public/photographs/. Do it in the Vite build and in web/scripts/copy-photographs.mjs. Add a check that fails if either output folder holds anything but .avif and .webp files. Prove it: GET /photographs/RECORD.json, RECORD.md and LICENCE.md each answer 404 on both served builds. The bundled files stay photograph-free, as now. The README links the notice in the repository, not on a site.
Call 6, Keep: the sampler change 01ca2cc stays in this PR. Finding 8's fix still applies to it.
Call 7, Yes: the seven pending full-size looks block the merge. The final record commit follows Beni's sitting and fills each "pending" entry with his word and the date. Do not write any look Beni has not given. Keep the PR a draft until then.
Call 8, Fix: finding 3 is fixed as Pass 1 proposes, at the cost Pass 1 measured.
Call 9, In: Pass 1's out-of-scope candidate 1 joins this PR. In .github/workflows/ci.yml, verify builds the single file (npm run build:single) and runs the single-file photograph scan (scan-offline-bundle.ts --single) next to the offline build and scan. That makes .github/workflows/ci.yml a Tier 3 path in this PR, so name it in the body. Show the verify run at your tip doing both steps.
THE NINE FINDINGS, in Pass 1's order. Pass 1 observed each at H in headless Chrome 158, in served production builds or in a scratch export of the head.
1. Medium, the required fix. The Next app never notices a photograph that fails to load. Photograph.tsx:19 learns of a failure only through onError. On the server-rendered page the image fails before hydration attaches the handler, so the picture, its caption and the foot's sentence stay. With every /photographs/ request answered 404, Next's Poster showed 7 of 7 broken images and 4 captions. The quiet week kept "ART & TITLE · ILLUSTRATIVE" and "The photograph is generated." The Table kept "ART · ILLUSTRATIVE" and its photograph sentence. Vite fell back to flat stock on the Table and the quiet week. Plan 4.1 holds both apps to this: "the foot's sentence is present when the page has a photograph". Pass 1's smallest change: on mount, read the image once through a ref and an effect. img.complete && img.naturalWidth === 0 takes the same path as onError. Pass 1 did not test it. Add one runner cell per app with /photographs/ blocked. That cell is also Pass 1's candidate 2 in part.
2. Low. The Poster's foot has no failure path. FixturesPage.tsx:91-92 prints "The cover and plates are generated photographs." whenever the build has photographs. The Rack and the plates cannot report a failure. Pass 1 saw no picture and no caption left on the Vite Poster after the 404s, with the sentence still printed. Pass 1 offered two smallest changes: report failures from the Rack and the plates the way the Table and the quiet week do, or accept it and write that into the spec. Give your choice and its reason. If you accept it, do not edit the plan. Put the proposed spec line in the body as a question for Beni.
3. Low, which Beni ruled Fix. The Table cover's maximum box in src/lib/photographs.ts:45 is 780, but its art window is 820 px wide at every viewport from 820 px up. At 1× Chrome takes register-short-780 and stretches it by 5%. The change is maximumBox 820. Pass 1 measured the cost as the 1170 file at 1× desktop, 29,761 bytes in place of 14,503. Re-measure, and say whether any other slot's declared box is narrower than its measured box at any viewport from 360 to 1920.
4. Low. Nothing in CI holds the scrims under the text at 0.9. tests/photograph-scrim.test.ts:4-8 asserts the token only. The rules that use it (src/shell.css:1639, the caption; :1650, the title block and plate) can stop using it unnoticed. Pass 1 set each to rgb(10 10 12 / 0.4), and no test failed in either suite. Smallest change: in the same test, read those rules from shell.css and assert that each background is var(--fb-scrim). Also cover any other photograph-over-text rule you find, and show each mutation red.
5. Low. Three more edits pass every test: (a) an absolute local path written into RECORD.json (tests/photograph-record.test.ts:29-31 rejects URLs and cost or URL keys only); (b) loading="lazy" on the priority face (tests/dom/photographs.test.tsx:41-43 never checks eager on the first); (c) a photograph on the empty Table, which has no foot to name it (TablePage.tsx:161 with showPhotograph={false} removed). Smallest change: three assertions. No /Users/, /home/, ~/ or drive-letter path in the record; loading="eager" on the fetchpriority="high" image; and no picture beside [data-empty-table], or whatever marks the empty Table. Show each red under its mutation.
6. Low. The README change rewrote more than string 35 lists. Beni's Restore (call 2) settles it.
7. Low. The new test repeats the hazard the preflight commit fixed. tests/dom/photographs.test.tsx:13-14 takes weeks.quiet.monday! and weeks.heavy.monday! from the rolling snapshot. Pass 1 found two whole fixture-free weeks inside the window today, 9 Nov 2026 and 22 Mar 2027. Once those roll out, the quiet pick is undefined. Smallest change: render the quiet case from a synthetic week, or assert that the pick exists with a message that names the snapshot. Prefer the synthetic week if the rig allows it. Pass 1 listed other tests that pick from the live snapshot by content: tests/dom/poster.test.tsx:79-81 and :174-177, tests/dom/rack.test.tsx:16 and :193-196, and tests/lensSelectors.test.ts:357. Do not change them in this PR. Say in your comment which of them could pick a week that straddles the window's start.
8. Low. The sampler's new skip is a string match on any ancestor (web/scripts/evidence.mjs:171). An ancestor with display: contents and clip-path: inset(50%) has no box and clips nothing, yet its visible text is skipped. No such element exists today, but this PR adds a display: contents wrapper (src/shell.css:1645). No test covers the skip. Smallest change: skip only when the clipped element has a box (el.getClientRects().length > 0). Keep Pass 1's clip specimens (probes/clip-specimen.html) as a test of your own, so that every row of Pass 1's item 8 table gives the same answer, except that the display: contents row is now read.
9. Low. At this snapshot the runner sees real covers only as specimens. The anchor (21 Nov) and all three runner weeks are in the past, so every book in its 96 matrix and 72 week cells is the closed-book plate. runMatrix and captureWeeks capture without making lazy photographs load. Pass 1 asked for nothing in this PR. You may add one upcoming week and load-before-capture to the runner if it fits this round. Otherwise record it as a candidate. Say which you chose.
FIX SCOPE AND FENCES. Fix what you reproduce, inside PR 7's files, plus .github/workflows/ci.yml for call 9 only. The build brief's "Not yours" list still holds: the layouts and positions PRs 2 to 6 set, the Rack's rotation and the opened book, src/lib/lensSelectors.ts, urlCodecs.ts, useUrlState.ts, time.ts and schema.ts, src/data/, the fonts and their record, and any motion. If a fix needs a fenced file, stop and ask Beni. Every behavioural fix gets a test, and finding 1's gets a served-build cell as well. Never weaken a data-honesty assertion. Add no dependency. Add no user-facing copy beyond string 35 and strings 6, 7, 8 and 10, already approved.
OPEN FOR BENI. Keep these open unless he answers. The seven full-size looks (Pass or Fix each): Saturday, Sunday, the Register, Europa and Conference, the quiet week, green smoke and dawn. Beyond the Snapshot, None or Shop. The phone check on the PR preview, and VoiceOver on macOS Safari and iOS. Your finding 2 spec question, if you take that path. Take weight, the licence line and string 35 off the open list as ruled.
VERIFICATION, GREEN AT EVERY COMMIT. At the root, run npm run typecheck, npm test with real counts, build, build:single and build:offline, the offline scan and the --single scan. In web/, run typecheck, test, build, check:client and check:css. Run the runner once with --enforce; Pass 1's retro says report mode adds nothing for this round. Repeat the browser matrix cell for cell on every surface a fix touches: 360, 375, 390 and 1000, both apps, both lenses and themes, scrollWidth === innerWidth, with the viewport set before every capture. Add the blocked-photographs cells in both apps. Open both disk files from disk with the network off. Show each fix red at H and green at your tip. Re-run scripts/crop-photographs.mjs and confirm byte-identical output if anything in the record or the crops changed.
COMMITS AND THE RECORD. Commit each one as git -c user.name=Codex -c user.email=noreply@openai.com commit, with small commits that say what broke, how you proved it and how you verified the fix. Stage explicit paths only. Push the fix commits to codex/overhaul-pr7-imagery. Do not mark the PR ready, approve, merge, tag, bump a version or deploy. Never run npm run sync, and leave sync/scheduled alone. Update the PR body with: Beni's nine rulings attributed to him; .github/workflows/ci.yml added to the Tier 3 paths; the corrected counts (eight merge conflicts, counting the three src/data files; 88/96 masked matches by Pass 1's mask); and the open list as above. Keep local paths and private material out of the public body and comments.
HANDOFF. Post one Pass 2 comment on #404 per pr-comment.md. Its first line gives your model and effort. Then give: a disposition for each of the nine findings with its fix SHA; how each of Beni's nine rulings landed; the red-then-green evidence; the matrix as run; what you could not verify; and the open questions for Beni as one-word answers. End in chat with the comment's link, your tip SHA, and the live folders and ports you leave running and until when. The PM seat writes the Pass 2.5 opener from your comment.
````

**Seat check, 1:43 PM EST.** Codex stopped at the brief's first line. Its session record shows
`gpt-6.2-sol` at `xhigh`, but the session's workspace is `/Users/benicheni/code`, not
`kickoff-pr7`. The PM seat clarified: the seat rule names the vendor, model and effort, and
`kickoff-pr7` is where the work happens, not where the session has to start. A Codex session on
that model and effort, rooted at `~/code`, holds the seat if it works only in `kickoff-pr7`. At
that time, `git -C /Users/benicheni/code/kickoff-pr7` showed `codex/overhaul-pr7-imagery` clean
at `01ca2cc`.

## Pass 2.5: the synthesis opener (Sat 28 Nov 2026, TZ=America/New_York)

The Kickoff Overall Planner wrote this from the PM seat (Claude Code, `claude-opus-5-5` at `high`)
at about 3:10 PM EST on Sat 28 Nov 2026. It is based on Codex's
[Pass 2 comment](https://github.com/BeniCheni/kickoff/pull/404#issuecomment-7244603117), posted at
2:31 PM EST ("Not mergeable while the seven full-size looks are pending"). Pass 2 accepted all nine
findings and pushed two commits, `0f40dbe` and `5a95417`. It fixed findings 1 and 3 to 8, left
finding 2 as a spec question for Beni (**Keep** or **Hide**), and recorded finding 9's
upcoming-cover capture as a follow-up candidate.

At 3:06 PM EST, `gh pr view 404` showed the head at `5a95417`, still a draft and CLEAN, labelled
`tier-3`, with `verify`, `tier` and both Vercel checks passing. The base `overhaul/second-edition`
is still `0b924ff`. `main` has moved from `398a407` to `7ea9a5e`, a scheduled sync that changes
only `src/data/` and the digest. Codex did not merge it.

**No new rulings since Pass 1.5.** Beni's nine rulings of about 1:25 PM EST still hold. Pass 2's
open list goes to Pass 3: the seven looks, Beyond the Snapshot, the phone, VoiceOver on macOS and
iOS, and finding 2's spec line.

The seat's own observations on the fix range are in the opener's sealed appendix, with the command
each came from. This seat wrote the build brief and Passes 0 and 1.5, so it gives no verdict on the
code.

Delivered in chat. This copy is the archive.

````text
You are Pass 2.5, the synthesis seat for Kickoff PR #404: a fresh Claude Code session on claude-opus-5-5 at high that wrote neither the build nor any fix, and writes nothing to the repo. If you are not, stop and say so. Name the model and effort that actually ran on your comment's first line.
FIRST: read this brief from its archive with git -C /Users/benicheni/code/kickoff-planner-v060 show claude/overhaul-pr7-brief:docs/design-overhaul-pr7-review-prompt.md (section "Pass 2.5"). That branch is local and unpushed. If the two differ, the archive wins; say so in your comment.
Kickoff PR #404 (overhaul PR 7: imagery and its licence): Pass 2.5, synthesis and the Executive Summary Brief
THE METHOD. Run under the repo skill: /kickoff-pr-review 404 --pass 2.5 --no-merge. CLAUDE.md, AGENTS.md ("Review tiers", "Tier 3 paths") and README.md's "How it gets built" outrank it. If the slash command is unknown because this session started before your clone existed, read .claude/skills/kickoff-pr-review/SKILL.md and its executive-brief.md, pr-comment.md and browser-matrix.md from your clone, and follow them as the method. Beni's rulings of 22 Nov 2026 (R1 risk tiers, R4 Codex the default builder, R6 the Claude Code Action on same-repo PRs only) are newer than any table that still shows the old routing; say so if a table is stale. Keep any Learning output style out of the deliverables.
SEATS. Codex (gpt-6.2-sol, xhigh) built #404 and ran Pass 2, with two fix commits. The PM seat (Claude Code, claude-opus-5-5) wrote the build brief and Passes 0 and 1.5. A fresh Claude Code session on claude-fable-5-2 at xhigh ran Pass 1, report-only. You wrote none of it. Beni holds Pass 3 and the word to merge.
READ, in this order. Pass 1's comment: https://github.com/BeniCheni/kickoff/pull/404#issuecomment-7243642677. Pass 2's comment: https://github.com/BeniCheni/kickoff/pull/404#issuecomment-7244603117. The live #404 body. Then the build brief, git -C /Users/benicheni/code/kickoff-planner-v060 show claude/overhaul-pr7-brief:docs/design-overhaul-pr7-implementation-prompt.md, with plan 4.1 and 10.4, and this file's Pass 0 and Pass 1.5 sections, which hold Beni's rulings. Spec precedence is template > design brief > implementation prompt, and Beni's rulings are newer than all three. Run TZ=America/New_York date before dating anything.
WHERE TO WORK. Beni's main checkout is gone. Make your own clone: git clone https://github.com/BeniCheni/kickoff.git /Users/benicheni/code/kickoff-pr404-pass25, fetch codex/overhaul-pr7-imagery and overhaul/second-edition, check out 5a95417f62a2bc546226fa47508e0416dd50b48a detached and confirm the full SHA. Add a worktree for the pre-fix head: git -C /Users/benicheni/code/kickoff-pr404-pass25 worktree add --detach /Users/benicheni/code/kickoff-pr404-pass25-h1 01ca2cc7e979b31a3106df1e094c71d04e5f9f69. Add the base at 0b924ff011b95855c484899b131fde0cea64e437 as kickoff-pr404-pass25-base only if a claim needs it. Run npm ci at the root and in web/ of each you build. Put the tip's servers on 7594 (Vite preview), 7595 (Next) and 7596 (harness), and H's on 7694 to 7696, all idle at 3:07 PM EST. Set KICKOFF_VITE_ORIGIN, KICKOFF_NEXT_ORIGIN and KICKOFF_HARNESS_ORIGIN explicitly. Before any browser claim, confirm each listener with lsof -nP -iTCP:<port> -sTCP:LISTEN and its cwd with lsof -a -p <pid> -d cwd. Codex left its tip servers running on 7576 to 7578 from kickoff-pr7 for you. You may compare against them, but no figure in your brief rests on a server you did not start. Leave Codex's folders (kickoff-pr7, kickoff-pr7-base) and its servers, Pass 1's clones (kickoff-pr404-pass1, -base, -c3775, -ref) and their ports 7591 to 7593 and 7691 to 7693, the PM seat's clone kickoff-planner-v060, and every other folder alone. Stop only your own processes. Keep receipts under /Users/benicheni/code/kickoff-receipts/pr404/pass25/. Pass 1's receipts are in /Users/benicheni/code/kickoff-receipts/pr404/pass1/ and Pass 2's in /Users/benicheni/code/kickoff-receipts/pr7-build/pass2/ (start at INDEX.md). Read them, but edit none; their probes import from their own clones, so adapt copies. The design template is at /Users/benicheni/Documents/Claude/Projects/Fergie Time Design System/. gh, tsx, clone and fetch, and listening on ports need the Bash sandbox off; ask through the harness and say what needed it.
PIN THE TIP. At 3:06 PM EST on Sat 28 Nov, #404 was a draft and CLEAN at 5a95417 on base 0b924ff, labelled tier-3, with verify, tier, Vercel and Vercel Preview Comments passing. main had moved from 398a407 to 7ea9a5e, a scheduled sync that touches only src/data/ and the digest. Pass 2 did not merge it, and the base has not moved. If the head or base has moved, re-pin and say so before you score anything.
BENI'S RULINGS TO HOLD THE TIP TO. These are from about 1:25 PM EST on Sat 28 Nov ("Yes, all nine"). 1 Approve: string 35 is verbatim in the README and in public/photographs/LICENCE.md. 2 Restore: the README keeps the "with one exception … instead" meaning for docs/design/, adds string 35 beside it, keeps "Not betting advice" in the same paragraph, and wraps at 100 columns. 3 Accept: the weight is closed. 4 README: LICENSE is the MIT text, unchanged from 0967c09, and the body records that plan 4.1's LICENSE line was not taken. 5 Strip: neither hosted output serves RECORD.json, RECORD.md or LICENCE.md, only .avif and .webp crops reach dist/photographs/ and the Next public/photographs/, a check fails on anything else, and the README links the notice in the repository. 6 Keep: 01ca2cc stays, with finding 8 fixed on it. 7 Yes: the seven full-size looks block the merge, the record keeps them "pending", and the PR stays a draft. 8 Fix: the 820 box at the measured cost. 9 In: verify runs build:single and the --single scan, and the body names .github/workflows/ci.yml as Tier 3. Score each ruling as met, unmet or not verified.
WHAT TO RE-RUN. Every number in your brief comes from a command you ran in this session. At the tip: npm run typecheck, npm test with real counts (Pass 2 claims 1,667 root tests in 126 files and 174 web tests in 28), build, build:single and build:offline, the offline scan and the --single scan. In web/: typecheck, test, build, check:client and check:css. Run each fix commit's gates on its own SHA, 0f40dbe and 5a95417, where the skill asks. Run the runner with --enforce (Pass 2 claims 96 matrix, 72 week, 144 Table and 50 harness cells, 12 blocked-photograph cells, ten clip specimens, and 3,747 colour pairs with none below the floor or unreadable). Read the verify and tier logs for the tip, and confirm in the verify log that both single-file steps ran and passed. Then check every fix against the code. Reproduce finding 1 red at H and green at the tip on the served Next build and on Vite, with every /photographs/ request answered 404 and, separately, aborted, across the Poster, the full quiet week and the Table. A jsdom test proves neither direction. Re-measure finding 3 at 1,000 px and 1× in both apps. Show each of finding 4's and 5's new guards red under its mutation and green restored. Re-run Pass 1's clip specimens against the tip's sampler. Re-run the browser matrix cell for cell on every surface the fixes touched, at 360, 375, 390 and 1000, both apps, both lenses and themes, with scrollWidth === innerWidth and the viewport set before every capture. Open both disk files from disk with the network off and confirm zero requests, pictures, captions and photograph disclosures. Fetch the three record files and one control crop from your own servers at the tip and at H.
THE QUESTIONS PASS 3 WILL ASK BENI. Finding 2: Pass 2 kept the regular Poster's disclosure when every photograph fails, and proposes the spec line "The regular Poster's foot describes the generated art for the edition and keeps that disclosure if all photographs fail to load." Confirm the behaviour in both apps and that the line describes it, give your reading of the trade Pass 2 names (shared failure tracking across the Rack, the parts and the opened volume), and put it to Beni as Keep or Hide. Finding 9: Pass 2 recorded the upcoming-cover capture and the load-before-capture as a follow-up candidate. Say whether that leaves any surface in this PR unverified at this snapshot. Still open from the body, for Beni's sitting: Saturday, Sunday, the Register, Europa and Conference, the quiet week, green smoke and dawn, each Pass or Fix; Beyond the Snapshot, None or Shop; the phone on the PR preview, Pass or Fix; VoiceOver on macOS Safari and on iOS, each Pass or Fix. Name any other question you find as a one-word choice.
THE LANDING. This is not a release: no version bump, CHANGELOG section or tag, and the PR goes into overhaul/second-edition, not main. By ruling 7 the merge waits for Beni's seven looks, and for a final record commit from Codex that fills each "pending" entry in public/photographs/RECORD.json and RECORD.md with his word and the date. So your gate escalates whatever you find. Write the handoff block for after that commit: first, the check that the new head differs from 5a95417 only in those two files (git diff --stat 5a95417 <new head>) and that verify is green on it; then gh pr ready 404; then the head-pinned squash, gh pr merge 404 --squash --match-head-commit <new head>, with its subject, body and both trailers (see git show -s 0b924ff for PR 6's squash message as the house precedent); then the tree check from the skill's §7 step 4, and the commands that must come back green after git pull on the integration branch. Mark nothing ready, merge nothing and approve nothing yourself.
DELIVERABLES. Two only. One short PR comment on #404 per pr-comment.md, recording the corroboration and the escalation, first line your model and effort. Then the Executive Summary Brief in chat per executive-brief.md, with the scored gate, what you could not verify (VoiceOver on macOS and iOS, a real phone, Safari, WebKit and Firefox, the signed-in Vercel preview, at least), the one-word questions for Beni, and the handoff block last as one fenced, paste-ready block. Push nothing and edit nothing in the PR or its body. Keep local paths, fal cost or source fields, and private material out of the public comment. End with the folders and ports you leave running and until when.
SEALED APPENDIX. These are the PM seat's observations from reading the fix range at 3:06 to 3:09 PM EST, not conclusions. Verify each independently, and say so where one does not hold. (1) git log 01ca2cc..5a95417 shows two commits, both authored Codex <noreply@openai.com>: 0f40dbe "Handle failed photographs during hydration" and 5a95417 "Serve photograph crops and keep provenance in Git". git diff --stat over the range gives 10 files, +213/−35: .github/workflows/ci.yml, README.md, src/components/Photograph.tsx, src/lib/photographs.ts, three test files, vite.config.ts, web/scripts/copy-photographs.mjs and web/scripts/evidence.mjs. Over the same range, git diff --stat on src/lib/lensSelectors.ts, urlCodecs.ts, useUrlState.ts, time.ts, schema.ts, src/data, LICENSE, package.json and package-lock.json prints nothing. (2) Photograph.tsx's mount check is useEffect(..., [fail]) reading image.complete && image.naturalWidth === 0 through a ref. Two things to probe: the effect re-runs whenever onError's identity changes, and a lazy image the browser has not started, or one still decoding inside a picture element, must not read as complete with zero width in any engine. Confirm in Chromium that no photograph that loads is removed on mount or on a later render. Say plainly that WebKit and Firefox are not verified unless you run them. (3) The vite.config.ts plugin adds configurePreviewServer middleware that answers 404 for any /photographs/ path that is not an existing [a-z-]+-<width>.(avif|webp) crop. So a 404 for RECORD.json from vite preview proves nothing about dist/photographs/ on its own. Prove the strip by listing dist/photographs/ and web/public/photographs/ after each build. Also say what the hosted Vite site (GitHub Pages, which has no such middleware) would serve. (4) One expect line is removed in tests/ over the range: .page-foot's textContent not.toMatch(generated) became textContent ?? '' not.toMatch(generated). With ?? '' the assertion also passes when there is no .page-foot at all. Check which case it guards (Pass 1's 5c, the empty Table, has no foot) and whether anything else still requires the foot to exist where it should. (5) git ls-tree 5a95417 public/photographs/ lists 112 .avif and .webp files and 3 others. The record says nine sources: 2 looked, 7 "pending: Beni's PR 7 sitting". Confirm the crops are byte-identical to H and that the record changed in no field but whatever Pass 2 states. (6) git show 0967c09:README.md shows the old licence paragraph as one paragraph ending in "The variance is undefeated." At the tip, that paragraph holds the docs/design/ exception, then string 35, then the betting sentence, wrapped within 100 columns. (7) Pass 2's figures to re-derive: Register 1× AVIF from 14,235 to 29,493 bytes (Pass 1 measured transfer from 14,503 to 29,761); 12 of 12 served failure cells passing at the tip; 96 of 96 matrix cells and 64 of 64 disk cells; 144 photographs decoded; zero image-attributed layout shift in six held-image cells; 3,747 colour pairs.
````

## Pass 2.5's result, and the calls for Pass 3 (Sat 28 Nov 2026, TZ=America/New_York)

A fresh Claude Code session on `claude-opus-5-5` at `high` sat Pass 2.5 from its own clone,
`kickoff-pr404-pass25`. It posted the
[Pass 2.5 comment](https://github.com/BeniCheni/kickoff/pull/404#issuecomment-7245488601) at
3:43 PM EST: "Fixes hold; escalated to Beni, not mergeable until the seven looks and the record
commit". It found that every fix holds, scored all nine of Beni's rulings met (ruling 5 met in
outcome only, see finding 11), and reproduced Pass 2's evidence-runner counts exactly. Its Executive Summary Brief
went to Beni in that session's chat and is not copied here. Its receipts are in
`~/code/kickoff-receipts/pr404/pass25/`.

It raised two new findings, both low:

- **10.** `tests/dom/photographs.test.tsx:61`: `assertNoPictures` reads `.page-foot` with `?? ''`,
  so it also passes when a foot that should exist is gone. A mutation that drops the Table's whole
  foot fails at H and passes at the tip.
- **11.** `web/scripts/copy-photographs.mjs:12-17` copies only crops and then checks that only crops
  arrived, so it cannot fail. Ruling 5 asked for a check that fails on anything else; Vite's does.

The PM seat read both cited lines at `5a95417` and they read as stated. At 4:38 PM EST, ports
7594 to 7596 and 7694 to 7696 were idle, and the head was still `5a95417`, a draft and CLEAN.

**Calls for Pass 3.** For Beni's sitting: the seven looks, each Pass or Fix; Beyond the Snapshot,
None or Shop; the phone, Pass or Fix; VoiceOver on macOS Safari and on iOS, each Pass or Fix. Also
finding 2, Keep or Hide: Pass 2 and Pass 2.5 both read Keep. And findings 10 and 11, Fold or
Later.

The PM seat recommends **Keep** and **Fold**. Keep, because the foot's sentence covers the whole
edition, and hiding it would need failure tracking across the Rack. Fold, because finding 11 is the part of ruling 5 that isn't met yet. Codex would
land both in its own commit before the record commit. A non-building seat would then show each
guard red under its mutation and green restored, and widen the handoff block's precondition from
the two record files to those two files plus `tests/dom/photographs.test.tsx` and
`web/scripts/copy-photographs.mjs`.

## Beni's rulings on Keep and Fold, and the fold brief for Codex (Sat 28 Nov 2026, TZ=America/New_York)

At about 4:38 PM EST, in the PM seat's session, Beni answered "Yes, Keep and Fold":

- **Finding 2, Keep.** The regular Poster keeps its foot's generated-art sentence when every
  photograph fails to load. Pass 2's spec line stands as written. The plan text is unchanged.
- **Findings 10 and 11, Fold.** Codex fixes both in one commit of its own, before the record commit
  and before Beni's sitting. A seat that did not build it then shows each guard red under its
  mutation and green when restored. The handoff block's precondition widens to four files: the two
  record files, plus `tests/dom/photographs.test.tsx` and `web/scripts/copy-photographs.mjs`.

When the PM seat wrote the brief below, at 4:38 PM EST, `gh pr view 404` showed `5a95417`, a draft
and CLEAN, and `kickoff-pr7` was clean on `codex/overhaul-pr7-imagery` at that SHA.

Delivered in chat. This copy is the archive.

````text
You are PR 7's builder, Codex on gpt-6.2-sol at xhigh. Your session may be rooted at /Users/benicheni/code, but you work only in /Users/benicheni/code/kickoff-pr7 on codex/overhaul-pr7-imagery. Confirm the model and effort from your own session record, and put them on the first line of your comment.
FIRST: read this brief from its archive with git -C /Users/benicheni/code/kickoff-planner-v060 show claude/overhaul-pr7-brief:docs/design-overhaul-pr7-review-prompt.md (the section "Beni's rulings on Keep and Fold"). That branch is local and unpushed. If the two differ, the archive wins.
Kickoff PR #404 (overhaul PR 7: imagery and its licence): the fold round, findings 10 and 11
READ. Pass 2.5's comment: https://github.com/BeniCheni/kickoff/pull/404#issuecomment-7245488601, its "New findings" table above all. Its receipts are in /Users/benicheni/code/kickoff-receipts/pr404/pass25/: mutations/summary.txt, mutations/foot-drop-* (finding 10) and mutations/stray-vite.log (finding 11). Read them and edit none. Run TZ=America/New_York date before dating anything.
PIN THE START. At 4:38 PM EST on Sat 28 Nov, #404 was a draft and CLEAN at 5a95417f62a2bc546226fa47508e0416dd50b48a on base overhaul/second-edition at 0b924ff, and kickoff-pr7 was clean at that SHA. Check your worktree, branch, HEAD, the remote head and base, and git status before you edit, and reconcile any movement out loud. main is at 7ea9a5e, a sync touching only data; do not merge it.
BENI'S RULINGS. These are from about 4:38 PM EST on Sat 28 Nov, in the PM seat's session ("Yes, Keep and Fold"). Attribute both to him in the body. Finding 2, Keep: the regular Poster keeps its disclosure when every photograph fails. Your proposed spec line stands word for word: "The regular Poster's foot describes the generated art for the edition and keeps that disclosure if all photographs fail to load." Record it in the body as ruled. Change no code and no plan text for it. Findings 10 and 11, Fold: fix both in this PR, now, in one commit.
FINDING 10. tests/dom/photographs.test.tsx: assertNoPictures reads .page-foot's text with ?? '', so it also passes when a foot that should exist is gone. Give it an explicit option, such as { foot: false }, used only for the empty Table, which has no foot. Every other call must require the .page-foot element to exist and its text not to match the generated-photograph pattern. Prove it with Pass 2.5's mutation: the Table drops its whole foot when its photograph fails. That mutation must fail the test at your commit, and the restored code must pass. Revert the mutation and commit only the test.
FINDING 11. web/scripts/copy-photographs.mjs filters the source to crops before it checks the output, so the check can never fail. Ruling 5 asked for one that can. Make it throw on any entry in public/photographs/ that is neither an .avif or .webp crop nor one of the three editorial files RECORD.json, RECORD.md and LICENCE.md. Copy only the crops, as now, and keep the output check. Prove it: a stray file such as stray.txt in public/photographs/ makes the Next build (or copyPhotographs() called directly) fail with a clear message, and removing it passes. Make that stray file in a scratch copy or delete it before you commit, and never stage it. Then list web/public/photographs/ after a clean Next build: 112 files, all crops.
FENCES. Touch those two files only. Change nothing under public/photographs/: the record stays as it is, with seven sources "pending: Beni's PR 7 sitting", and the record commit waits for his looks. Every fence from the Pass 1.5 brief still holds. Add no dependency and no user-facing copy. Never weaken a data-honesty assertion.
VERIFICATION AT YOUR COMMIT. At the root: npm run typecheck, npm test with real counts, build, build:single and build:offline, the offline scan and the --single scan. In web/: typecheck, test, build, check:client and check:css. No src/ or CSS file changes, so the browser matrix and the runner are not needed. Say so in your comment. Read verify and tier on the pushed tip.
COMMIT AND THE RECORD. Commit as git -c user.name=Codex -c user.email=noreply@openai.com commit, saying what broke, how you proved it and how you verified the fix. Stage the two paths explicitly. Push to codex/overhaul-pr7-imagery. Do not mark the PR ready, approve, merge, tag, bump a version or deploy. Never run npm run sync, and leave sync/scheduled alone. Update the PR body: Beni's Keep with the spec line, Beni's Fold with the commit SHA, findings 10 and 11 marked fixed, and the open list cut to the seven looks, Beyond the Snapshot, the phone and VoiceOver. Keep local paths and private material out of the public body and comment.
HANDOFF. Post one short comment on #404 per pr-comment.md. Its first line gives your model and effort and says the session's workspace and where the work was done. Then give the fold commit's SHA, each guard red under its mutation and green restored, the gates as run with real counts, the verify run at the new tip, and what you did not run and why. End in chat with the comment's link, the new tip SHA, and the live folders and ports you leave running and until when. A seat that did not build it checks this commit next, then the merge waits for Beni's sitting and your record commit.
````

## The fold commit, checked by the PM seat (Sat 28 Nov 2026, TZ=America/New_York)

Codex posted its [fold comment](https://github.com/BeniCheni/kickoff/pull/404#issuecomment-7246312732)
at 4:50 PM EST. The new tip is `69043e5`, "Require photograph fallback feet and reject stray Next
assets". At 4:54 PM EST, `gh pr view 404` showed it as a draft and CLEAN, with `verify`, `tier` and
Vercel Preview Comments passing. `git diff --stat 5a95417 69043e5` lists the two files named in the
brief, +16/−4, and the commit is authored by Codex.

The PM seat did not build this, so it checked each guard in a scratch export of `69043e5`, using
`kickoff-pr7`'s `node_modules` read-only:

- **Finding 10.** With the Table's `PageFoot` rendered only while `!photographFailed`,
  `npx vitest run tests/dom/photographs.test.tsx` gave 2 failed and 5 passed out of 7. With the
  original file restored, all 7 passed. The empty Table now asserts that it has no foot at all.
- **Finding 11.** A `stray.txt` in `public/photographs/` made `copyPhotographs()` throw
  "Unexpected entry in public/photographs/: "stray.txt"", and so did an empty subdirectory. With
  both removed, it returned normally, and `web/public/photographs/` held 112 files, all crops, each
  byte-identical to its source (`cmp`). `web/package.json`'s `build` runs it through
  `scripts/write-shell-css.mjs`.

Both guards hold. One step is left before the merge: Codex's record commit after Beni's sitting.
The handoff block's first check is now `git diff --stat 69043e5 <new head>`, which must list only
`public/photographs/RECORD.json` and `RECORD.md`. (Superseded in the next section. The record is
generated, so the record commit also changes `scripts/crop-photographs.mjs`, and the check lists
those three files.)

## Beni's sitting, and the record-commit brief for Codex (Sat 28 Nov 2026, TZ=America/New_York)

The PM seat built a local sitting sheet, kept outside every repository. It showed the seven pending
sources at full size, read from the Pencil design folder, with each shipped crop outlined. Each
source's SHA-256 matched `RECORD.json` at `69043e5`. At about 5:00 PM EST, in the PM seat's
session, Beni answered:

"Sat Pass, Sun Pass, Register Pass, Europa Pass, Quiet Pass, Smoke Pass, Dawn Pass, None, Phone
Pass, VO-mac Pass, VO-iOS Pass"

| Item | Ruling |
|---|---|
| Saturday, Sunday, the Register, Europa and Conference, the quiet week, green smoke, dawn | Pass, each, full size |
| Beyond the Snapshot | None (both forms keep flat stock, as built) |
| Phone on the PR preview | Pass |
| VoiceOver, macOS Safari | Pass |
| VoiceOver, iOS | Pass |

`public/photographs/RECORD.json` and `RECORD.md` are generated by `scripts/crop-photographs.mjs`.
Its sources without `looked: passed` fall back to the pending string. So the record commit changes
that script and regenerates the two files from it. The precondition for the merge steps is now
`git diff --stat 69043e5 <new head>`, which must list only those three files. In the two record
files, only the seven sources' review lines may change.

Delivered in chat. This copy is the archive.

````text
You are PR 7's builder, Codex on gpt-6.2-sol at xhigh. Your session may be rooted at /Users/benicheni/code, but you work only in /Users/benicheni/code/kickoff-pr7 on codex/overhaul-pr7-imagery. Confirm the model and effort from your own session record, and put them on the first line of your comment.
FIRST: read this brief from its archive with git -C /Users/benicheni/code/kickoff-planner-v060 show claude/overhaul-pr7-brief:docs/design-overhaul-pr7-review-prompt.md (the section "Beni's sitting, and the record-commit brief"). That branch is local and unpushed. If the two differ, the archive wins.
Kickoff PR #404 (overhaul PR 7: imagery and its licence): the record commit after Beni's sitting
PIN THE START. At 5:01 PM EST on Sat 28 Nov, #404 was a draft and CLEAN at 69043e51f809e06073b00716ed83a152164d7f09 on base overhaul/second-edition at 0b924ff, and kickoff-pr7 was at that SHA. The PM seat checked your fold commit: both guards fail under their mutations and pass when restored. Check your worktree, branch, HEAD, the remote head and base, and git status before you edit, and reconcile any movement out loud. Do not merge main.
BENI'S SITTING. At about 5:00 PM EST on Sat 28 Nov, in the PM seat's session, Beni answered: "Sat Pass, Sun Pass, Register Pass, Europa Pass, Quiet Pass, Smoke Pass, Dawn Pass, None, Phone Pass, VO-mac Pass, VO-iOS Pass". He looked at each of the seven sources at full size, from the Pencil design folder, with the shipped crops marked. Each source's SHA-256 matched the record at 69043e5. Attribute all eleven answers to him in the body.
THE RECORD. The record is generated, never typed. In scripts/crop-photographs.mjs, add looked: passed to the seven sources that lack it: round-2/R2/r2-run1 (Saturday), round-3/F1/f1-run2 (Sunday), round-2/R3/r3-g12-run2 (the Register), round-3/F2/f2-r5-nano-run4 (Europa and Conference), round-2/R4/r4-j1-run1 (the quiet week), round-2/R4/r4-j2-g8-run1 (green smoke) and round-1/J7b/j7b-run3-s858205303 (dawn). The passed string stays exactly 'Beni, Sat 28 Nov 2026, full size, Pass'. Then re-run the script as you did for the build, reading the Pencil folder and writing nothing there. Confirm that all 112 crops are byte-identical to 69043e5 (git status shows no change under public/photographs/ except the two record files). Confirm that in RECORD.json and RECORD.md only the seven sources' looked and Full-size review lines changed, and that neither file contains "pending" any more. Show git diff --stat 69043e5 and git grep -n pending -- public/photographs/.
FENCES. Change those three files only: scripts/crop-photographs.mjs, public/photographs/RECORD.json and public/photographs/RECORD.md. Beyond the Snapshot is None, so both forms keep flat stock as built, with no code change. Phone and VoiceOver passed, so there is no fix round. Never read, copy or write a cost field or a download link. Every fence from the Pass 1.5 brief still holds.
VERIFICATION AT YOUR COMMIT. At the root: npm run typecheck, npm test with real counts, build, build:single and build:offline, the offline scan and the --single scan. In web/: typecheck, test, build, check:client and check:css. No src/ or CSS file changes, so the browser matrix and the runner are not needed. Say so in your comment. Read verify and tier on the pushed tip.
COMMIT AND THE BODY. Commit as git -c user.name=Codex -c user.email=noreply@openai.com commit, with a message that quotes Beni's sitting answer and the date. Stage the three paths explicitly. Push to codex/overhaul-pr7-imagery. Update the PR body: under "Beni's sitting", record each of the eleven answers as Beni's with the date, the record commit's SHA, and an empty open list. Leave the PR a draft. Do not mark it ready, approve, merge, tag, bump a version or deploy; those wait for Beni's word. Never run npm run sync, and leave sync/scheduled alone. Keep local paths and private material out of the public body and comment.
HANDOFF. Post one short comment on #404 per pr-comment.md. Its first line gives your model and effort and says the session's workspace and where the work was done. Then give the record commit's SHA, the diff stat against 69043e5, the pending grep, the crop check, the gates as run with real counts, the verify run at the new tip, and what you did not run and why. End in chat with the comment's link, the new tip SHA, and the live folders and ports you leave running and until when. The PM seat checks the commit, then puts the merge to Beni.
````

## The record commit, checked, and the merge put to Beni (Sat 28 Nov 2026, TZ=America/New_York)

Codex posted its [record comment](https://github.com/BeniCheni/kickoff/pull/404#issuecomment-7246591181).
The new tip is `73c6b4c`, "Record Beni's PR 7 imagery sitting", authored by Codex. At 5:24 PM EST
the PM seat checked it:

- `git diff --stat 69043e5 73c6b4c` lists only `scripts/crop-photographs.mjs` (+7, `looked: passed`
  on seven sources), `RECORD.json` and `RECORD.md` (7 lines out and 7 in, each).
- Every removed line is the pending string, and every added line is
  "Beni, Sat 28 Nov 2026, full size, Pass". All nine sources in `RECORD.json` now read that.
  `git grep -i pending` under `public/photographs/` finds nothing.
- No `.avif` or `.webp` file changed.
- `gh pr view 404`: a draft and CLEAN on base `0b924ff`, unmoved. Verify, tier, Vercel,
  vercel-smoke and Vercel Preview Comments all pass. The hosted verify log (run 46195388399)
  shows 1,667 root tests in 126 files and 174 web tests in 28.
- `git merge-tree --write-tree 0b924ff 73c6b4c` gives `81d8320`, the head's own tree.

The merge block is in the receipts as `14-pr7-merge-block.sh`. It re-checks the base, the head and
the expected tree, then marks the PR ready and runs the head-pinned squash with both trailers. It
then checks the squash's tree and runs typecheck, test and build in a new detached worktree,
`kickoff-pr404-landed`. Everything up to `gh pr checks` was dry-run at about 5:27 PM EST and passed.
Nothing was marked ready or merged.

## Pass 3: Beni's word and the merge (Sat 28 Nov 2026, TZ=America/New_York)

At about 5:28 PM EST, in the PM seat's session, Beni answered "Merge". The PM seat ran the merge
block. The base was still `0b924ff`, the head still `73c6b4c` and every check passing. The block
marked #404 ready and squash-merged it, pinned to that head, at 22:28:24Z (5:28 PM EST), through
Beni's account.

- Squash: `ae2f985c9083fd442cd5c24f9c15cb68ce0586be` on `overhaul/second-edition`, first parent
  `0b924ff`, subject "Overhaul PR 7: imagery and its licence (#404)", with both `Co-authored-by`
  trailers.
- Tree check: the squash's tree is `81d8320`, the tree `git merge-tree --write-tree 0b924ff
  73c6b4c` predicted.
- After the merge, in a detached worktree at the squash (`~/code/kickoff-pr404-landed`), these
  were green: `npm ci`, `npm run typecheck`, `npm test` (1,667 tests in 126 files) and
  `npm run build`. `dist/photographs/` holds 112 files.

Not a release: no version, CHANGELOG section or tag. No landing comment has been posted on #404.
