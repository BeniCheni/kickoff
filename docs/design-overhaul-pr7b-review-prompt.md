# Kickoff design overhaul, PR 7b (#408): the review cycle, from Pass 0 to the merge (from 28 Nov 2026, TZ=America/New_York)

## Pass 0: the cold-review opener for Pass 1

The Kickoff Overall Planner wrote this from the PM seat (Claude Code, `claude-opus-5-5` at
`high`) at about 7:00 PM EST on Sat 28 Nov 2026. It comes from a fresh read of PR #408 at
`b678a4b` and of its base, `overhaul/second-edition` at `ae2f985`.

- **Builder.** Codex built #408 on `gpt-6.2-sol` at `xhigh`, from the build brief archived beside
  this file (`design-overhaul-pr7b-implementation-prompt.md`).
- **Cycle.** The PR is Tier 3 (`vite.config.ts`), so this is the six-pass 360 under
  `README.md`'s "When Codex builds" column:
  - the PM seat writes Passes 0 and 1.5;
  - a fresh Claude Code session on `claude-fable-5-2` runs Pass 1, report-only;
  - Codex answers Pass 2 and every fix;
  - a fresh Claude Code session on `claude-opus-5-5` runs Pass 2.5 and writes nothing;
  - Beni's word merges.
- **Rulings that bind the build.** 14 Nov ruling 9 (self-host, no font host), 16 Nov ruling 3
  (no `local()`), 17 Nov "Yes, extend it" (the six-face disk set), 18 Nov "Trim", "Merge now,
  trim later" and "Yes, PR 7b", and 28 Nov "Yes, all seven" (PR 7b before PR 8).
- **Open for Beni.** The body asks two Pass 3 choices: the trim rule (Mapped or Conservative)
  and landing (Merge or Hold). Pass 1 neither takes nor needs them.

This seat wrote the build brief, so it is not neutral about the spec. Its brief predicted that
Inter's extended half would be the one kept; the PR reports Kickoff Mono Text 400's instead.
It gives no opinion of the code. Its own observations are in the appendix, each with the
command and the time it ran.

Delivered in chat. This copy is the archive.

````text
You are Pass 1, the cold reviewer of Kickoff PR #408, a fresh Claude Code session on claude-fable-5-2 at xhigh, report-only. If you are not, stop and say so.
FIRST: read this whole brief from its archive with git -C /Users/benicheni/code/kickoff-planner-v060 show claude/overhaul-pr7b-brief:docs/design-overhaul-pr7b-review-prompt.md. That branch is local and unpushed. A long paste can drop lines without telling you, and the archive is the copy of record. If what you see here differs from it, follow the archive and say so.
Kickoff PR #408 (overhaul PR 7b: the offline trim): Pass 1, cold review
You are Pass 1 of the 360 cycle for PR #408 in github.com/BeniCheni/kickoff. The PR merges branch codex/overhaul-pr7b-offline-trim into the integration branch overhaul/second-edition, not main. You wrote none of this PR. The head is b678a4b822e6995a9cb30b1f2b7f96663c328c68. The base is overhaul/second-edition at ae2f985c9083fd442cd5c24f9c15cb68ce0586be (PR 7's squash). Name the model and effort that actually ran at the top of your comment. The PM seat (Claude Code, Opus 5.5) wrote this at about 7:00 PM EST on Sat 28 Nov 2026. Treat the repository as ground truth. This brief, the PR body and the build brief are maps of it. Run TZ=America/New_York date before you write any date.
THE METHOD. Run under the repo skill: /kickoff-pr-review 408 --pass 1. CLAUDE.md, AGENTS.md ("Review tiers", "Tier 3 paths") and README.md's "How it gets built" outrank it. If this session runs in the Learning output style, keep it out of the deliverable: no Learn-by-Doing request, no TODO(human) and no insight box.
WHERE TO WORK. Make your own clone with git clone https://github.com/BeniCheni/kickoff.git /Users/benicheni/code/kickoff-pr408-pass1. Fetch with git -C /Users/benicheni/code/kickoff-pr408-pass1 fetch origin codex/overhaul-pr7b-offline-trim overhaul/second-edition. Check out the head detached and confirm the full SHA. Add a base worktree with git worktree add --detach /Users/benicheni/code/kickoff-pr408-pass1-base ae2f985c9083fd442cd5c24f9c15cb68ce0586be. Run npm ci at the root and in web/ of each. Never touch any other session's folder. Codex's evidence is in kickoff-pr7b and kickoff-pr7b-base, its receipts are in /Users/benicheni/code/kickoff-receipts/pr7b-build/ (read them, never write there), and the PM seat's clone is kickoff-planner-v060. Codex's servers listen on 7576 to 7578 and 7676 to 7678. Leave them alone. Put your head's servers on 7591 (Vite preview), 7592 (Next) and 7593 (harness), and the base's on 7691 to 7693. Check each port is free first, and confirm each listener's cwd with lsof before any browser claim. Keep receipts under /Users/benicheni/code/kickoff-receipts/pr408/pass1/. gh, tsx and listening on ports need the Bash sandbox off. Ask through the harness, and say what needed it.
WHO BUILT IT AND FROM WHAT. Codex built #408 on gpt-6.2-sol at xhigh from the build brief. Read it with git -C /Users/benicheni/code/kickoff-planner-v060 show claude/overhaul-pr7b-brief:docs/design-overhaul-pr7b-implementation-prompt.md. The spec lineage, highest first: the design template; then docs/design-overhaul-plan.md (section 3's PR 7b row and section 4.2 with its amendment of Wed 18 Nov); then docs/design-overhaul-pr1b-review-prompt.md (the B5 and B9 lines and "The re-run's result, Beni's rulings and the merge handoff"); then the build brief. Note every precedence resolution you make. The build brief's four musts bind: (a) no glyph changes, so the trimmed files draw exactly what the six-face set draws; (b) a sync never turns verify red; (c) no local() face and no font host; (d) the hosted Vite and Next apps, public/faces.css and every font file stay byte-identical, so only the two bundled files change.
THE SHAPE OF THE DIFF. One Codex commit, b678a4b, on top of ae2f985: scripts/inline-faces.ts, tests/faces.test.ts, vite.config.ts (one line, passing the build mode to the inliner) and web/scripts/evidence.mjs. Four files, +326 and −36. vite.config.ts is the Tier 3 path. Nothing under src/, public/ or the package files changes.
WHAT TO CHECK. Reproduce each item before you report it, and say how.
1. The house. Run npm run typecheck and npm test, and give the real counts (the body claims 1,689 root tests and 174 web). Run npm run build, build:single and build:offline, the offline scan on dist-offline and the --single scan. In web/, run typecheck, test, build, check:client and check:css. Read the CI checks at the tip and name which workflow each comes from.
2. The fences. Confirm the diff touches only the four files above, and that src/data/, src/curated/, the fonts, public/fonts/RECORD.md, public/faces.css, the hosted apps' markup and CSS, copy, photographs, motion and src/lib/lensSelectors.ts, urlCodecs.ts, useUrlState.ts, time.ts and schema.ts are unchanged. The build brief's proof (5) asked for a note in public/fonts/RECORD.md or the PR body, "whichever the repo's convention favours". The note is in the body only. Read RECORD.md and say which the convention favours.
3. The rule, read as code. neededExtendedFiles in scripts/inline-faces.ts keeps a face's extended half when a mapped field's text holds a code point in that face's extended range less its Latin range. Check each part. (a) The range parser and the subtraction, against every unicode-range in public/faces.css. (b) The field list, bundledFieldFaces. Do a reverse audit on both disk pages, in both lenses, themes and tabs: walk every drawn text node whose text comes from src/data or src/curated (including the band, covers, Next Up, the Register, UCL stages, the provenance line, the page foot and the staleness banner), and name any whose face is not in the map, or whose text the inliner never scans. (c) opponentCodes copies the fallback in src/lib/standings.ts (lines 121 to 124) instead of importing it, and keeps only fixtures with status "scheduled". Check that against stillToKickOff and hasKickedOff in src/lib/lensSelectors.ts, and say whether the copy can drift. (d) Only the venue is scanned uppercased. Check every computed text-transform, font-variant and font-feature setting on mapped fields, and whether any case mapping (CSS or JavaScript toUpperCase) can produce a code point the raw text does not hold. (e) The Moments fields in the single file, against what src/components/MomentsPage.tsx draws and with which face. (f) Re-measure, at the head, whether any app copy (not data) drawn by a trimmed face holds a code point in that face's extended range. A glyph from app copy would break must (a) without any data change.
4. Which face needs the extended half today. The build brief and plan expected Inter's, for Şükrü Saracoğlu. The body reports that Kickoff Mono Text 400 draws that venue, and that only its extended half ships. Establish it from the rendered page, not from either document: the font actually used for the Ş and ğ (and Ledger's Ş and Ğ), for example through CDP's CSS.getPlatformFontsForNode, in both files, lenses and themes. Say when the venue moved faces, if it did, and why #341's Pass 2.5 measured Inter.
5. A sync never turns verify red. Read every new and changed test in tests/faces.test.ts. Name any assertion that reads the committed snapshot and would fail if a sync added or removed a character, for example one that pins which extended halves the current files carry. Then prove the rule follows data without touching the repo's files: through inlineFaceCss with synthetic snapshots, add an extended-range character to each mapped field in turn and confirm that field's face, and only it, gains its half; a snapshot with none ships no extended half. If you also build with altered data to see the bundle, do it in a scratch copy outside both clones and delete it after. Confirm git status is clean in your clone at the end. Say whether a character outside every range (Cyrillic, say) changes anything compared with the base.
6. Keeping the map true. The body chose a map declared in the build and checked by the evidence runner. The build brief allowed that only if "a test pins it against the rendered page". Read captureBundledFaceMap and its site lists in web/scripts/evidence.mjs. Say whether CI runs the runner, and so whether a later PR that moves a data field to another face, or draws data under a selector the lists do not name, turns anything red. Try it: in a probe outside the repo or a reverted local edit, move one mapped field to another face, and separately draw data text under a new class, and report what fails. The runner now imports scripts/inline-faces.ts (and through it src/lib/competitions.ts) straight into Node. Say which Node feature makes that work, and whether it holds on CI's Node 24 and the engines floor in package.json.
7. Bytes. Build both bundled files at base and head and give their sizes, the saving per file and which halves remain. Reproduce the body's table (offline 1,463,717 to 1,263,185, single 1,514,216 to 1,313,684, 200,532 saved, 19,793 for the one kept rule, and the conservative column's 88,659 more). Say which faces the conservative column counts as data faces, and whether Inter should count in the single file, where it draws Moments body text. Reconcile the saving with #341's figures (148,593 bytes for the set, 106,864 in five unused halves): units, base64 and what changed since. The body says removing the five rules from the base HTML reproduces the head HTML byte for byte. Check it.
8. Pixels. Compare every offline cell of the runner, and every Fixtures and Table cell of both files at 360, 375, 390 and 1000 in both lenses and themes, at base and head with the network off and the viewport set before every capture. Include the week with Şükrü Saracoğlu. Pin the clock the same way for both builds: Table's next and underway lanes read the current time. The body's first comparison differed in 35 cells by up to 17,374 pixels, and its settled pass kept three cells of 31 to 34 pixels that matched on repeat. Say what caused each, and whether any is a glyph change. Report any differing cell that remains as a finding. Check scrollWidth === innerWidth in each cell, and that no page asks for any host.
9. Byte-identity outside the bundled files. Compare the hosted Vite dist, the Next public and static output, public/faces.css and every font file between base and head. The body normalised Next build IDs, keys and worktree paths for 216 files. Say whether that normalisation could hide a real difference.
10. Faces. Confirm tests/faces.test.ts still refuses local(), LOCAL() and a mixed source, and that the Next copy of the faces still refuses them. Confirm inlineFaceCss's new snapshot parameter defaults to an empty snapshot, name every caller, and say what each now ships. Confirm the offline file cannot render Moments, so excluding src/curated/moments.json there is safe.
11. The runner. Run web/scripts/evidence.mjs in report and --enforce mode on the head. The body claims 3,759 contrast samples with zero below the floor and zero unread, and 33 face-map cases. Give your counts.
FIX SCOPE. None. This pass is report-only. Push no commit, edit no file in the PR or its body, and do not mark it ready. Write each fix as a finding: file and line, the command that shows it, expected against observed, and the smallest change you would make. Keep probes outside the repo, with absolute paths.
THE COMMENT. Post one PR comment on #408 with the verdict first: "Mergeable now", "Mergeable after fixes" or "Not mergeable". Then give:
- the model and effort that ran, and the head you read;
- the test counts;
- the matrix as run;
- a findings table (severity, finding with file and line, how verified, smallest change);
- findings killed as unreproducible;
- your item 3, 5 and 6 judgements;
- a "Not verified" list;
- calls for Beni, each answerable in one word, including evidence for the body's Mapped or Conservative choice (do not rule on it).
Keep local paths and anything private out of it. Then stop, and reply in this chat with the comment's link and the verdict.
SEALED APPENDIX. These are claims, not conclusions. Verify each independently, and report any that does not hold. The first group is the builder's, from the PR body. The second is the PM seat's, with the command and the time each ran.
- Builder: the root ran 1,689 tests and web 174. Typecheck, all builds, both bundle scans, check:client and check:css passed. The 21 synthetic selection cases fail against the base inliner and pass with the trim.
- Builder: Chromium resolved Ş and ğ in Şükrü Saracoğlu to Kickoff Mono glyphs and decoded only Kickoff Mono Text 400's extended subset in both files, lenses and themes. The measured venue week starts 2 Nov 2026. The single file's Moments edition has zero curated entries.
- Builder: offline 1,463,717 to 1,263,185 bytes and single 1,514,216 to 1,313,684, 200,532 saved each. The kept rule costs 19,793 bytes. The conservative rule would add 88,659 bytes per file. Removing the five unused rules from the base HTML reproduces each head HTML byte for byte.
- Builder: 96 requested matrix cells matched in settled captures, plus 166 runner images. The first comparison differed in 35 cells. The settled pass kept three differences of 31 to 34 pixels, each exact across three repeats per build.
- Builder: hosted Vite output, Next public and static chunks, font sources and both disk builds' sidecars matched byte for byte. 216 Next production files matched after normalising build IDs, keys and worktree paths.
- Builder: --enforce passed on base and head with 3,759 contrast samples, zero below the floor and zero unread. The face map passed 33 cases. A browser-only mutation moving the venue to Inter failed the check.
- Builder: Safari, Firefox and physical devices are unverified.
- PM seat, 6:55 PM EST: gh pr view 408 showed head b678a4b, base overhaul/second-edition, a draft, CLEAN, label tier-3, and verify, tier and Vercel Preview Comments passed. git merge-base of the base and head is ae2f985. git log shows one commit, authored by Codex <noreply@openai.com>. git diff --stat shows the four files, +326 and −36.
- PM seat, 6:57 PM EST: git diff of the base against the head over src, public, package.json and package-lock.json printed nothing. grep -c evidence on the head's .github/workflows/ci.yml printed 0. src/data/fixtures.json at the head holds Saracoğlu three times.
- PM seat, 6:56 PM EST: the head's src/lib/standings.ts lines 121 to 124 hold the opponent fallback abbrevById.get(...) ?? name.slice(0, 3).toUpperCase(), which scripts/inline-faces.ts repeats rather than imports. hasKickedOff in src/lib/lensSelectors.ts (line 100) requires status "scheduled".
- PM seat, 6:15 PM EST, at ae2f985 (from the build brief): outside the Latin halves, the three src/data files hold Ş (U+015E) and ğ (U+011F), three times each, and no .ts, .tsx, .css or .html file under src/ outside src/data/, nor index.html or offline.html, holds a character in the extended range.
````

## Pass 1.5: the rebuttal brief, the Pass 2 opener for the builder (Sun 29 Nov 2026, TZ=America/New_York)

The Kickoff Overall Planner wrote this from the PM seat (Claude Code, `claude-opus-5-5` at
`high`) at about 7:25 AM EST on Sun 29 Nov 2026. It is based on the
[Pass 1 comment](https://github.com/BeniCheni/kickoff/pull/408#issuecomment-7249188021), posted at
9:03 PM EST on Sat 28 Nov: "Mergeable after fixes", three medium findings, two low ones and four
calls. When this was written, `gh pr view 408` showed the head still at `b678a4b`, a draft and
CLEAN.

**The PM seat's spot-check.** Before writing this brief, the seat read the code at `b678a4b` that
the findings cite. Each cited line reads as Pass 1 says it does:

| Finding | Where it reads |
|---|---|
| 1 | `public/faces.css`: the Latin and extended ranges share U+0131, U+0152–0153, U+0304, U+0308, U+0329 and U+2020; `scripts/inline-faces.ts:136` (`extended(point) && !latin(point)`); `tests/faces.test.ts:122` ("overlap already covered by Latin", `Œ` + U+0304, expecting no half) |
| 2 | `.github/workflows/ci.yml` has no evidence step |
| 3 | `public/fonts/RECORD.md:38-48` ("inline both halves of the same six faces") |
| 4 | `src/lib/standings.ts:121-124`, repeated in `scripts/inline-faces.ts` |
| 5 | not re-read by the seat |

The seat re-ran none of Pass 1's browser probes. It confirmed the precedence note's history:
`1e09592` (#349, 21 Nov) adds `.fixture-meta` and its Ledger `text-transform: uppercase`.

**Beni's rulings on the PM seat's four recommendations after Pass 1.** At about 7:20 AM EST, in
the PM seat's session, Beni answered "Yes, all four" to the seat's recommendations:

| Recommendation | Ruling |
|---|---|
| 1, the trim rule | Mapped |
| 2, findings 1 and 3 (and the lows 4 and 5) | Yes, fixed in this PR |
| 3, how the map stays true | Runner: the runner walks the drawn text; `verify` does not run it, and the body says so |
| 4, the stale lines outside the fences | Later: the plan's "Inter" sentences go to #408's record PR; the `public/faces.css:21` comment goes to PR 8's brief |

The four regroup Pass 1's calls. Pass 1's calls were the trim rule, the combining-mark fix
(finding 1), whether the runner is enough (finding 2) and the font record (finding 3). The
seat's second recommendation covers Pass 1's second and fourth, and its fourth is the two stale
lines that Pass 1 listed apart from its calls. The delivered brief below calls them "Pass 1's four
calls"; it is kept as delivered.

This follows the #388, #393 and #404 precedent: Beni rules Pass 1's calls before Pass 1.5 is
written.

Delivered in chat. This copy is the archive.

````text
You are PR 7b's builder, Codex on gpt-6.2-sol at xhigh, in /Users/benicheni/code/kickoff-pr7b on codex/overhaul-pr7b-offline-trim. You are either the session that built #408 or a fresh session there on the same model and effort. If you are not, stop and say so. Confirm the model and effort from your own session record, and put them on the first line of your Pass 2 comment.
FIRST: read this brief from its archive with git -C /Users/benicheni/code/kickoff-planner-v060 show claude/overhaul-pr7b-brief:docs/design-overhaul-pr7b-review-prompt.md (section "Pass 1.5"). That branch is local and unpushed. If the two differ, the archive wins.
Kickoff PR #408 (overhaul PR 7b: the offline trim): Pass 2, the builder's rebuttal and fix round
SEATS. You own Pass 2 and every fix round. This follows README.md's "When Codex builds" column. The PM seat (Claude Code, claude-opus-5-5) wrote Pass 0 and this brief. A fresh Claude Code session on claude-fable-5-2 at xhigh ran Pass 1, report-only. A fresh Claude Code session on claude-opus-5-5 takes Pass 2.5 and writes nothing. Beni holds Pass 3 and the word to merge.
READ. Read AGENTS.md, CLAUDE.md, .claude/skills/kickoff-pr-review/SKILL.md (Pass 2 and the fix policy) and its pr-comment.md. Then read the live #408 body and diff, and the whole Pass 1 comment: https://github.com/BeniCheni/kickoff/pull/408#issuecomment-7249188021. Your build contract is the build brief, git -C /Users/benicheni/code/kickoff-planner-v060 show claude/overhaul-pr7b-brief:docs/design-overhaul-pr7b-implementation-prompt.md, with plan 4.2. Beni's rulings below are newer than both. Run TZ=America/New_York date before dating anything.
PIN THE START. Pass 1 reported "Mergeable after fixes" at H = b678a4b822e6995a9cb30b1f2b7f96663c328c68, against B = overhaul/second-edition at ae2f985c9083fd442cd5c24f9c15cb68ce0586be. At 7:25 AM EST on Sun 29 Nov, the PR was still a draft, CLEAN, with no formal review. Before you edit, check your worktree, branch, HEAD, the remote head and base, and git status. Reconcile any movement out loud.
WHAT EACH FINDING NEEDS. Record one of "accept", "contest", or "accept, contest the characterisation". Give your own reproduction or contrary evidence, and your view of the severity where it differs. Then give a fix SHA or an explicit disposition.
RECEIPTS, PORTS AND FOLDERS. Pass 1's evidence is in /Users/benicheni/code/kickoff-receipts/pr408/pass1/. Its probes import from Pass 1's clone paths, so read them there and adapt copies. Edit none of theirs. Write fresh evidence to /Users/benicheni/code/kickoff-receipts/pr7b-build/pass2/, and leave your build receipts as they are. Head servers run on 7576 (Vite preview), 7577 (Next) and 7578 (harness) from kickoff-pr7b. Base servers run on 7676 to 7678 from kickoff-pr7b-base. Set KICKOFF_VITE_ORIGIN, KICKOFF_NEXT_ORIGIN and KICKOFF_HARNESS_ORIGIN explicitly. Check each listener with lsof -nP -iTCP:<port> -sTCP:LISTEN, and its cwd with lsof -a -p <pid> -d cwd. Stop only your own processes. Leave Pass 1's clones (kickoff-pr408-pass1 and -base), their ports 7591 to 7593 and 7691 to 7693, the PM seat's clone kickoff-planner-v060, and every other folder alone.
CAPTURE NOISE. Pass 1 showed that headless Chrome's full-page captures of the disk pages, above all Table cells, flip between two raster states within one build: differences of one level in 255, plus 17 to 36 levels on the club-code tile corners. Before any base-against-head pixel claim, capture each build at least twice and compare it with itself. A cell tells builds apart only if no capture of one equals any capture of the other.
BENI'S RULINGS IN FORCE. Beni ruled Pass 1's four calls in the PM seat's session at about 7:20 AM EST, Sun 29 Nov ("Yes, all four"). Attribute each to him in the body, with the date.
Call 1, Mapped: the mapped rule ships. Take the Conservative column off the open list. Pass 1 showed it keeps every extended half but Inter's, which is not the build brief's conservative rule. Say so in the body in one line, and keep the byte figures as evidence.
Call 2, Yes: findings 1 and 3 are fixed in this PR, and so are the low findings 4 and 5.
Call 3, Runner: the map stays declared in the build, and the evidence runner keeps it true. verify does not run the runner. The body says so plainly, and replaces "The check keeps the map accountable to the CSS" with what the check now does. Finding 2's fix below makes the runner look at the drawn text, not only at named selectors. Do not add a browser step to .github/workflows/ci.yml.
Call 4, Later: two stale lines stay outside this PR. The plan's two "Inter" sentences (section 3's PR 7b row and section 4.2) are fixed in #408's record PR, which the PM seat writes. The comment at public/faces.css:21 ("Nothing renders either italic or Chakra Petch yet") goes to PR 8's brief. public/faces.css must stay byte-identical in this PR. Touch neither.
THE FIVE FINDINGS, in Pass 1's order.
1. Medium, combining marks. scripts/inline-faces.ts:136 counts a code point as needing the extended half only when it is in the extended range and not the Latin one. Seven code points are in both: U+0131, U+0152, U+0153, U+0304, U+0308, U+0329 and U+2020. Pass 1 measured on the built offline pages, with CSS.getPlatformFontsForNode, that Libre Caslon Text 400's Latin half cannot draw some base-plus-mark pairs that the six-face file draws from the extended half as a precomposed letter: 10 pairs with U+0304 (a e i o u, both cases) and 3 with U+0308 (W, w, Y). The other five faces drew 0 of 123 pairs differently. The four spacing code points were drawn by the bundled face in all six faces. End to end, a team name "Ange" + U+0304 + "rs SCO" drew one glyph in Palatino at the head and none at the base. The sync stores provider strings unnormalised. Today's snapshot holds no combining mark. Pass 1's smallest change: subtract only U+0131, U+0152, U+0153 and U+2020, so U+0304, U+0308 and U+0329 keep their face's half, and change the case at tests/faces.test.ts:122 to expect the half. If you prefer a more general rule (for example, keep the half for any combining mark in the extended range), give the reason and the evidence. Prove it three ways: the changed test red at H and green at your tip; the decomposed-name build from a scratch copy (never by editing src/data), Caslon-only at your tip as at the base; and today's dist-offline/index.html and dist-single/index.html byte-identical to H's, since today's snapshot holds no mark.
2. Medium, the map's check. captureBundledFaceMap (web/scripts/evidence.mjs:2704) checks family, weight and casing at 24 named selectors and requires six of them to match. It does not look at snapshot text drawn anywhere else, and it has no Moments list. Pass 1's mutation M2 (the venue also drawn in a new span in Oswald) passed all 33 cases, with Ş and ğ drawn by Helvetica. Make the check walk the drawn text: on both disk pages, in the states it already opens, find every drawn text node that holds a string the inliner scanned, and fail unless its computed face (family and weight) is one whose extended half the inliner scanned that string for. The cleanest way is probably for scripts/inline-faces.ts to export, per face, the strings it scanned for a given snapshot, so the runner and the build cannot disagree. Add the Moments harness for the single file's Moments fields. Keep the existing selector cases if they still earn their place. Show M1 (.fixture-meta moved to Inter) and M2 each red at your tip, and the unmutated run green, in report and --enforce mode.
3. Medium, the record. public/fonts/RECORD.md:38-48 says the bundled files "inline both halves of the same six faces" and that "the other five latin-ext halves are carried". Line 46 also names Inter's half as the one the week of 19 Oct decodes; Pass 1 measured Kickoff Mono Text 400's at the base. Rewrite that paragraph's prose, dated, to say: which halves the two files carry and why, the rule that decides it (mapped, from the inlined data, with the combining-mark case), that the runner holds the map and verify does not, this PR, and Beni's 29 Nov ruling. Change no measurement, hash or table in the record, and keep tests/font-record.test.ts green.
4. Low, the copied opponent rule. opponentCodes (scripts/inline-faces.ts:112-130) repeats the Table's opponent lanes and three-letter fallback from src/lib/standings.ts:108-124 and the scheduled gate in src/lib/lensSelectors.ts:90-102, and nothing ties them. Pass 1's smallest change: one test in tests/faces.test.ts that derives the codes both ways from a synthetic snapshot (several clocks, a club outside the table, a missing sourceId) and asserts the inliner's set holds every code the Table can draw. If importing the app's own helper is cleaner and adds no clock to the build, do that instead and say why. src/lib/standings.ts stays unchanged either way.
5. Low, the default snapshot. inlineFaceCss(css, read, snapshot = EMPTY_SNAPSHOT) (scripts/inline-faces.ts:177) ships no extended half when a caller forgets the argument. Make the parameter required, and update every caller and test.
FENCES. As the build brief: only scripts/inline-faces.ts and its tests, vite.config.ts if needed, scripts/scan-offline-bundle.ts if a marker changes, web/scripts/evidence.mjs, and now public/fonts/RECORD.md's prose (finding 3). Do not touch src/data/, src/curated/, src/lib/, the fonts, public/faces.css, the plan, the hosted apps' markup or CSS, or .github/. Add no dependency. Never run npm run sync, and leave sync/scheduled alone. If a fix needs a fenced file, stop and ask Beni through the PM seat.
VERIFICATION, GREEN AT EVERY COMMIT. At the root: npm run typecheck, npm test with real counts, build, build:single and build:offline, the offline scan and the --single scan. In web/: typecheck, test, build, check:client and check:css. Run the runner once at your tip in report mode and once with --enforce, and give the face-map case count. Confirm both bundled files at your tip are byte-identical to H's, and the hosted Vite and Next builds byte-identical to the base's outside them, as before. If the bundled files are byte-identical to H's, cite that in place of a new base-against-head pixel matrix, and say so. If either differs, explain every byte and run the matrix with the capture-noise rule above.
COMMITS, THE BODY AND THE COMMENT. Commit as git -c user.name=Codex -c user.email=noreply@openai.com commit, one commit per finding where that is natural, each saying what changed, how you proved it and how you verified it. Stage explicit paths only. Push to codex/overhaul-pr7b-offline-trim. Update the body: Beni's four rulings with their date, the finding dispositions, the corrected map paragraph, the byte table with the Conservative column marked as evidence only, and the open questions as one-word choices. Then post one Pass 2 comment on #408: the model and effort on the first line, the start pin, a table of the five findings (disposition, evidence, fix SHA), the verification with real counts, what you could not verify, and the new tip. Keep the PR a draft. Do not approve, merge, tag, bump a version or deploy. Keep local paths and private material out of the body and the comment.
HANDOFF. End in chat with the comment's link, the new head SHA, and the live folders and ports you leave running and until when. A fresh Claude Code session on claude-opus-5-5 sits Pass 2.5 next, from the PM seat's opener.
````

## Pass 2.5: the synthesis opener (Sun 29 Nov 2026, TZ=America/New_York)

The Kickoff Overall Planner wrote this from the PM seat (Claude Code, `claude-opus-5-5` at `high`)
at about 8:07 AM EST on Sun 29 Nov 2026. It is based on Codex's
[Pass 2 comment](https://github.com/BeniCheni/kickoff/pull/408#issuecomment-7256228759) ("Pass 2 —
five findings fixed"). Pass 2 accepted all five findings and pushed five commits, `c18e05b`,
`ca61f05`, `b524968`, `270bbc5` and `7dcb9fd`, one per finding.

At 8:05 AM EST, `gh pr view 408` showed the head at `7dcb9fd`, still a draft and CLEAN, with
`verify`, `tier`, `Vercel`, `Vercel Preview Comments` and `vercel-smoke` passing. The base
`overhaul/second-edition` is still `ae2f985`.

**One ruling since Pass 1.5.** During Pass 2, Codex asked whether the font record's prose edit
could be the one exception to the hosted builds' byte identity. Between 7:25 and 8:05 AM EST, in the PM
seat's session, Beni ruled Option 1, the Markdown-only exception: every output copy of
`public/fonts/RECORD.md` may differ from the base, each must equal the tip's source byte for byte,
and every other output file must match the base under Pass 1's Next normalisation.

The seat's own observations on the fix range are in the opener's sealed appendix, with the command
each came from. This seat wrote the build brief and Passes 0 and 1.5, so it gives no verdict on the
code.

Delivered in chat. This copy is the archive.

````text
You are Pass 2.5, the synthesis seat for Kickoff PR #408: a fresh Claude Code session on claude-opus-5-5 at high that wrote neither the build nor any fix, and writes nothing to the repo. If you are not, stop and say so. Name the model and effort that actually ran on your comment's first line.
FIRST: read this brief from its archive with git -C /Users/benicheni/code/kickoff-planner-v060 show claude/overhaul-pr7b-brief:docs/design-overhaul-pr7b-review-prompt.md (section "Pass 2.5"). That branch is local and unpushed. If the two differ, the archive wins; say so in your comment.
Kickoff PR #408 (overhaul PR 7b: the offline trim): Pass 2.5, synthesis and the Executive Summary Brief
THE METHOD. The repo skill kickoff-pr-review is marked disable-model-invocation, so you cannot run it as a slash command. Read .claude/skills/kickoff-pr-review/SKILL.md and its executive-brief.md, pr-comment.md and browser-matrix.md from your clone, and follow them as the method for Pass 2.5, without merging. CLAUDE.md, AGENTS.md ("Review tiers", "Tier 3 paths") and README.md's "How it gets built" outrank it. Beni's rulings of 22 Nov 2026 (R1 risk tiers, R4 Codex the default builder, R6 the Claude Code Action on same-repo PRs only) are newer than any table that still shows the old routing; say so if a table is stale. Keep any Learning output style out of the deliverables.
SEATS. Codex (gpt-6.2-sol, xhigh) built #408 and ran Pass 2, with five fix commits. The PM seat (Claude Code, claude-opus-5-5) wrote the build brief and Passes 0 and 1.5. A fresh Claude Code session on claude-fable-5-2 at xhigh ran Pass 1, report-only. You wrote none of it. Beni holds Pass 3 and the word to merge.
READ, in this order. Pass 1's comment: https://github.com/BeniCheni/kickoff/pull/408#issuecomment-7249188021. Pass 2's comment: https://github.com/BeniCheni/kickoff/pull/408#issuecomment-7256228759. The live #408 body. Then the build brief, git -C /Users/benicheni/code/kickoff-planner-v060 show claude/overhaul-pr7b-brief:docs/design-overhaul-pr7b-implementation-prompt.md, with plan 4.2, and this file's Pass 0 and Pass 1.5 sections, which hold Beni's rulings. Beni's rulings are newer than the plan and the build brief. Run TZ=America/New_York date before dating anything.
WHERE TO WORK. Make your own clone: git clone https://github.com/BeniCheni/kickoff.git /Users/benicheni/code/kickoff-pr408-pass25, fetch codex/overhaul-pr7b-offline-trim and overhaul/second-edition, check out 7dcb9fdc418c7f3d07ddf78093e155d72fc67bac detached and confirm the full SHA. Add two worktrees with git worktree add --detach: /Users/benicheni/code/kickoff-pr408-pass25-h1 at b678a4b822e6995a9cb30b1f2b7f96663c328c68 (the head Pass 1 read) and /Users/benicheni/code/kickoff-pr408-pass25-base at ae2f985c9083fd442cd5c24f9c15cb68ce0586be (the base). Run npm ci at the root and in web/ of each you build. Put the tip's servers on 7594 (Vite preview), 7595 (Next) and 7596 (harness), and the base's on 7694 to 7696 if a claim needs them. Check each port is free first. Set KICKOFF_VITE_ORIGIN, KICKOFF_NEXT_ORIGIN and KICKOFF_HARNESS_ORIGIN explicitly. Before any browser claim, confirm each listener with lsof -nP -iTCP:<port> -sTCP:LISTEN and its cwd with lsof -a -p <pid> -d cwd. Codex left its servers running for you: the tip on 7576 to 7578 from kickoff-pr7b and the base on 7676 to 7678 from kickoff-pr7b-base. You may compare against them, but no figure in your brief rests on a server you did not start. Leave Codex's folders and servers, Pass 1's clones (kickoff-pr408-pass1 and -base) and their ports 7591 to 7593 and 7691 to 7693, the PM seat's clone kickoff-planner-v060, and every other folder alone. Stop only your own processes. Keep receipts under /Users/benicheni/code/kickoff-receipts/pr408/pass25/. Pass 1's receipts are in /Users/benicheni/code/kickoff-receipts/pr408/pass1/ and Pass 2's in /Users/benicheni/code/kickoff-receipts/pr7b-build/pass2/. Read them, but edit none; their probes import from their own clones, so adapt copies. gh, tsx, clone and fetch, headless Chrome, and listening on ports need the Bash sandbox off; ask through the harness and say what needed it.
PIN THE TIP. At 8:05 AM EST on Sun 29 Nov, #408 was a draft and CLEAN at 7dcb9fd on base ae2f985, with verify, tier, Vercel, Vercel Preview Comments and vercel-smoke passing. If the head or base has moved, re-pin and say so before you score anything.
CAPTURE NOISE. Headless Chrome's full-page captures of the disk pages, above all Table cells, flip between two raster states within one build: differences of one level in 255, plus 17 to 36 levels on the club-code tile corners. Before any build-against-build pixel claim, capture each build at least twice and compare it with itself. A cell tells builds apart only if no capture of one equals any capture of the other. Capture on a quiet machine.
BENI'S RULINGS TO HOLD THE TIP TO. The build brief's four musts: (a) no glyph changes for the snapshot each file is built from; (b) a sync never turns verify red; (c) no local() face and no font host; (d) the hosted Vite and Next apps, public/faces.css and every font file byte-identical to the base, with only the two bundled files changing. Then Beni's 29 Nov rulings. At about 7:20 AM EST ("Yes, all four"): 1 Mapped: the mapped rule ships, and the body marks the Conservative column as evidence only and says it is not the build brief's conservative rule. 2 Yes: findings 1 and 3 and the lows 4 and 5 are fixed in this PR. 3 Runner: the map stays declared in the build, the evidence runner checks it against the drawn text, .github/ is untouched, and the body says verify does not run the runner. 4 Later: the plan and public/faces.css are untouched; the plan's two "Inter" sentences go to #408's record PR and the faces.css:21 comment to PR 8's brief. Between 7:25 and 8:05 AM EST, Option 1, the Markdown-only exception: every output copy of public/fonts/RECORD.md (dist/, dist-offline/, dist-single/ if written, web/public/, and any Next output copy) equals the tip's source byte for byte, and every other output file matches the base under Pass 1's Next normalisation (build IDs, checkout paths, previewModeId and its two keys, encryptionKey, nothing else). Score each ruling and each must as met, unmet or not verified.
WHAT TO RE-RUN. Every number in your brief comes from a command you ran in this session. At the tip: npm run typecheck, npm test with real counts (Pass 2 claims 1,693 root tests in 126 files and 174 web tests in 28), build, build:single and build:offline, the offline scan and the --single scan. In web/: typecheck, test, build, check:client and check:css. Run each fix commit's root gates on its own SHA (c18e05b, ca61f05, b524968, 270bbc5, 7dcb9fd), since Pass 2 claims each was green. Read the verify and tier logs for the tip. Confirm both bundled files at the tip are byte-identical to b678a4b's and 200,532 bytes below the base's. Hash every output file at the tip and the base, and score the Markdown-only exception. Run the runner in report mode and with --enforce (Pass 2 claims 44 face-map cases, 4,445 text-to-face matches, 96 matrix, 72 week and 144 Table cells, and 3,759 contrast samples with none below the floor or unread). Then check every fix against the code, and prove each the way Pass 1 framed it. Finding 1: the three shared-mark cases red at b678a4b and green at the tip, and the decomposed "Ange" + U+0304 + "rs SCO" build, made in a scratch copy outside every clone and never by editing src/data, drawn by bundled Caslon alone at the tip as at the base (CSS.getPlatformFontsForNode). Finding 2: Pass 1's M1 (.fixture-meta moved to Inter) and M2 (the venue also drawn in a new Oswald span) each red at the tip in both modes, green unmutated. Then try one mutation Pass 1 did not: draw a scanned string split across two elements or text nodes, or under a text-transform other than uppercase, and say whether the check sees it. Finding 3: the record's paragraph against the rulings, with no measurement, hash or table changed and tests/font-record.test.ts green. Finding 4: remove the opponent-code fallback in a scratch copy and show the new test red. Finding 5: confirm every caller passes a snapshot and an untyped omission throws before any font read. Open both disk files from disk with the network off and confirm zero host requests and that Ş, ğ and the Ledger's Ğ are drawn by the bundled Kickoff Mono Text.
THE QUESTIONS PASS 3 WILL ASK BENI. The body leaves one choice open: landing after review, Merge or Hold. Give your evidence for it. Name any other question you find as a one-word choice. Do not reopen a ruling Beni has given unless the tip fails it.
THE LANDING. This is not a release: no version bump, CHANGELOG section or tag, and the PR goes into overhaul/second-edition, not main. The merge takes Beni's word. Write the handoff block for that word: first, a re-pin that the head is still 7dcb9fd and verify is green on it; then gh pr ready 408; then the head-pinned squash, gh pr merge 408 --squash --match-head-commit 7dcb9fdc418c7f3d07ddf78093e155d72fc67bac, with its subject, body and both trailers (see git show -s ae2f985 for PR 7's squash message as the house precedent: Co-authored-by Codex and Co-authored-by Claude); then the tree check from the skill's §7 step 4 (the squash's tree must equal git merge-tree --write-tree of the base and the head); and the commands that must come back green after git pull on the integration branch. Write the squash body to a file and pass --body-file, because the body holds apostrophes. Mark nothing ready, merge nothing and approve nothing yourself.
DELIVERABLES. Two only. One short PR comment on #408 per pr-comment.md, recording the corroboration and the escalation, first line your model and effort. Then the Executive Summary Brief in chat per executive-brief.md, with the scored gate, what you could not verify (Safari, WebKit and Firefox, a real phone, the Node 22 engines floor, and the signed-in Vercel preview, at least), the one-word questions for Beni, and the handoff block last as one fenced, paste-ready block. Push nothing and edit nothing in the PR or its body. Keep local paths and private material out of the public comment. End with the folders and ports you leave running and until when.
SEALED APPENDIX. These are the PM seat's observations from reading the fix range at 8:05 to 8:07 AM EST, not conclusions. Verify each independently, and say so where one does not hold. (1) git log b678a4b..7dcb9fd shows five commits, all authored Codex: c18e05b "Keep the extended font half for shared combining marks", ca61f05 "Record the mapped extended-font trim for PR 7b", b524968 "Check the shared disk font map against drawn snapshot text", 270bbc5 "Pin the inliner against the Table opponent lanes" and 7dcb9fd "Require a snapshot for inlineFaceCss". git diff --stat over the range gives 4 files, +206/−54: public/fonts/RECORD.md, scripts/inline-faces.ts, tests/faces.test.ts and web/scripts/evidence.mjs. Against the base the PR is 5 files, +498/−56. (2) The finding 1 rule is extended(point) && (!latin(point) || /\p{Mark}/u.test(char)), a general form of Pass 1's four-point exclusion. The only marks in both ranges of public/faces.css are U+0304, U+0308 and U+0329, so the two forms agree today. Say whether they could diverge if a range changes. (3) The drawn-text check (assertBundledDrawnText) matches a whole text node against the scanned strings, or bounded substrings of it, and skips weekday summaries in .more-stories, .week-count and .week-gap. It maps a Kickoff Mono weight of 400 to the 500 file, and treats only none and uppercase as allowed transforms. Its Moments cases run on the Vite dev harness (tests/harness/moments.html, the hosted CSS) with the gallery fixture, not on the single file. Say whether that proves the single file's Moments faces. (4) tests/faces.test.ts now imports tableFor from src/lib/standings and the edge fixtures, and replaces the "overlap already covered by Latin" case with four cases. The root count rose from 1,689 to 1,693. Account for the four. (5) The RECORD.md change is one hunk at lines 38 onward. It drops three sentences: "Neither file carries Kickoff Display", "That is a decision and not an omission" and the 19 Oct Inter sentence. It keeps the Georgia fallback with its PR #352 reference. Judge whether any dropped sentence held a fact the record still needs. Also note "In this snapshot both files also carry Kickoff Mono Text 400's latin-ext half": a sync can change which half ships, and the paragraph is dated "As of 29 Nov 2026". (6) Pass 2 lists one sha256, 3f29053e…, for the source and four copies: dist/, dist-offline/, dist-single/ and web/public/. It says the Next production output has no second copy. (7) Pass 2 says Codex moved untracked Finder metadata out of its worktrees, then restored it, for clean Vite builds. So a local Vite build copies stray untracked files from public/ into dist/. A CI checkout has none. Say whether that touches any claim of byte identity. (8) The body at 8:06 AM EST holds the five 29 Nov rulings, the Conservative column headed "historical estimate, evidence only" with the build brief's conservative figures (1,318,978 offline, 1,514,216 single), the line "The `verify` workflow does not run the evidence runner", and one open choice, "Landing after review — Merge / Hold".
````

**A correction, from #410's cold read.** Item (8) of the appendix above says the body's
Conservative column gives the build brief's conservative figures. It does not. The column holds
the historical estimate, 1,351,844 bytes offline and 1,402,343 single. The figures 1,318,978 and
1,514,216 are the build brief's conservative rule, which the body gives in the paragraph under the
table. The opener is kept as delivered.

## Pass 2.5's result, Beni's ruling and the merge (Sun 29 Nov 2026, TZ=America/New_York)

**Pass 2.5.** A fresh Claude Code session on `claude-opus-5-5` posted the
[Pass 2.5 comment](https://github.com/BeniCheni/kickoff/pull/408#issuecomment-7256865271) at
8:52 AM EST: "Mergeable now". Its first line says it could not read its own effort setting, so it
does not claim `high`. It re-ran all five fixes at `7dcb9fd` the way Pass 1 framed them and found:

- every clause of the merge gate met;
- the build brief's four musts met;
- all five of Beni's 29 Nov rulings met, including the Markdown-only exception.

Its pixel comparison captured 96 disk cells twice per build, and every cell had a tip capture
identical to a base capture.

It raised one new low finding: the split-text gap. The runner's drawn-text check misses a scanned
string drawn as two adjacent text nodes. Its mutation M3c split the venue that way in an Oswald
span, every check still passed, and Ş and ğ were drawn by Helvetica. Nothing shipped today draws a
value split that way. It asked two questions: Merge or Hold, and the gap Later or Now. Its
Executive Summary Brief went to Beni in its own session and is not copied here.

**The PM seat's check.** The posted comment has no leftover placeholder and no local paths. The
squash body names the change, the seats and Beni's rulings, and ends with both trailers. At
9:13 AM EST, `git merge-tree --write-tree ae2f985 7dcb9fd` gave `07212b8`, the tree Pass 2.5's
handoff expected.

**Beni's ruling.** At about 9:15 AM EST, in the PM seat's session: "Merge, gap later". The
split-text gap goes to PR 8's brief.

**The merge.** The PM seat ran Pass 2.5's handoff from its own clone:

| Time (EST) | Step | Result |
|---|---|---|
| 9:16:03 | Re-pin | Head `7dcb9fd`, base `ae2f985`, draft, CLEAN; `verify` at the head succeeded |
| 9:16:13 | `gh pr ready 408` | Marked ready |
| 9:16:17 | `gh pr merge 408 --squash --match-head-commit 7dcb9fd…` | Merged as `60a772d`, "Overhaul PR 7b: the offline trim (#408)" |
| 9:16:27 | Tree check in a fresh clone | Tree `07212b8` as predicted; parent `ae2f985` |

The landed gates on `overhaul/second-edition` at `60a772d`, in that fresh clone, were all green:

- root typecheck, 1,693 tests in 126 files, the hosted, offline and single builds, and both
  bundle scans;
- offline 1,263,185 bytes and single 1,313,684 bytes, as predicted;
- in `web/`, typecheck, 174 tests in 28 files, build, `check:client` and `check:css`.

**What moved to later PRs.**

- PR 8's brief: the split-text gap (fix by also matching each element's joined inline text), and
  the stale comment at `public/faces.css:21`, which says nothing renders italic or Chakra Petch.
  Pass 1 measured both on the disk pages.
- This record PR fixes the plan's two "Inter" sentences (section 3's PR 7b row and section 4.2),
  as Beni's "Later" ruled.
