# Design overhaul PR 8 (#412, the decorative layer): the review cycle

## Pass 0: the cold-review opener for Pass 1

The Kickoff Overall Planner wrote this from the PM seat (Claude Code, `claude-opus-5-5` at
`high`) at about 1:55 PM EST on Sun 29 Nov 2026. It comes from a fresh read of PR #412 at
`43dc7e1` and of its base, `overhaul/second-edition` at `60a772d`.

- **Builder.** Codex built #412 on `gpt-6.2-astra` at `xhigh`, from the build brief archived
  beside this file (`design-overhaul-pr8-implementation-prompt.md`), on Beni's word of 28 Nov
  ("Yes, all seven").
- **Seats.** Beni's 29 Nov rulings make Claude the default builder and give Codex the cold
  reads. They wait in kickoff#411, so the README and `AGENTS.md` seats tables are stale. PR 8 is
  a build Codex was given by Beni's word, so the "When Codex builds" routing applies and a Claude
  session gives the cold read.
- **Cycle.** The PR is Tier 3 (`vite.config.ts`, `scripts/scan-offline-bundle.ts`,
  `web/src-allowlist.mjs`), so this is the six-pass 360:
  - the PM seat writes Passes 0 and 1.5;
  - a fresh Claude Code session on `claude-fable-5-2` runs Pass 1, report-only;
  - Codex answers Pass 2 and every fix;
  - a fresh Claude Code session on `claude-opus-5-5` runs Pass 2.5 and writes nothing;
  - Beni's iPhone sitting and his word merge.
- **Rulings that bind the build.** PR 6 Pass 3's 220, Yes, APG, Resume and "Still, both" (27
  Nov); "Yes, all seven" (28 Nov); "Later" and "Merge, gap later" (29 Nov, the two carries); and
  the two gate rulings of 29 Nov, **Scope** and **Use common frame pairs**.
- **Open for Beni.** The body asks four Pass 3 choices: depth maps (Still or Supply), the held
  crossing details (Still or Prototype), each phone scenario (Pass or Still) and landing (Merge
  or Hold). Pass 1 neither takes nor needs them.

This seat wrote the build brief and read both gate questions for Beni before he ruled, so it is
not neutral about the spec or the gate's method. It gives no opinion of the code. Its own
observations are in the appendix, each with the command and the time it ran.

Delivered in chat. This copy is the archive.

````text
You are Pass 1, the cold reviewer of Kickoff PR #412, a fresh Claude Code session on claude-fable-5-2 at xhigh, report-only. If you are not, stop and say so.
FIRST: read this whole brief from its archive with git -C /Users/benicheni/code/kickoff-planner-v060 show claude/overhaul-pr8-brief:docs/design-overhaul-pr8-review-prompt.md. That branch is local and unpushed. A long paste can drop lines without telling you, and the archive is the copy of record. If what you see here differs from it, follow the archive and say so.
Kickoff PR #412 (overhaul PR 8: the decorative layer): Pass 1, cold review
You are Pass 1 of the 360 cycle for PR #412 in github.com/BeniCheni/kickoff. The PR merges branch codex/overhaul-pr8-decorative into the integration branch overhaul/second-edition, not main. You wrote none of this PR. The head is 43dc7e14f664037eaf66ba7769380a55b60f1fc4. The base is overhaul/second-edition at 60a772d2aa82e660bab8a4bd5734620174a8d3f5 (PR 7b's squash). Name the model and effort that actually ran at the top of your comment. The PM seat (Claude Code, Opus 5.5) wrote this at about 1:55 PM EST on Sun 29 Nov 2026. Treat the repository as ground truth. This brief, the PR body and the build brief are maps of it. Run TZ=America/New_York date before you write any date.
THE METHOD. The repo skill kickoff-pr-review cannot be invoked by a model, so follow it by hand: read .claude/skills/kickoff-pr-review/SKILL.md, then executive-brief.md, pr-comment.md and browser-matrix.md beside it, and run Pass 1 as they say. CLAUDE.md, AGENTS.md ("Review tiers", "Tier 3 paths") and README.md's "How it gets built" outrank the skill. The README and AGENTS.md seats tables are stale under Beni's 29 Nov rulings (kickoff#411, not merged): Claude is now the default builder and Codex gets the cold reads. PR 8 was given to Codex by Beni's word of 28 Nov, so the "When Codex builds" routing applies and you are the right seat. Say in one line of your comment that the table is stale. If this session runs in the Learning output style, keep it out of the deliverable: no Learn-by-Doing request, no TODO(human) and no insight box.
WHERE TO WORK. Make your own clone with git clone https://github.com/BeniCheni/kickoff.git /Users/benicheni/code/kickoff-pr412-pass1. Fetch with git -C /Users/benicheni/code/kickoff-pr412-pass1 fetch origin codex/overhaul-pr8-decorative overhaul/second-edition. Check out the head detached and confirm the full SHA. Add a base worktree with git worktree add --detach /Users/benicheni/code/kickoff-pr412-pass1-base 60a772d2aa82e660bab8a4bd5734620174a8d3f5. Run npm ci at the root and in web/ of each. Never touch any other session's folder. Codex's evidence is in kickoff-pr8 and kickoff-pr8-base, its receipts are in /Users/benicheni/code/kickoff-receipts/pr8-build/ (read them, never write there), and the PM seat's clone is kickoff-planner-v060. Ports 7579 to 7581 and 7679 to 7681 are Codex's, and 7576 to 7578, 7594 to 7596 and 7676 to 7678 belong to earlier sessions: leave all of them alone even if nothing answers there. Put your head's servers on 7591 (Vite preview), 7592 (Next) and 7593 (harness), and the base's on 7691 to 7693. Check each port is free first, and confirm each listener's cwd with lsof before any browser claim. Keep receipts under /Users/benicheni/code/kickoff-receipts/pr412/pass1/. gh, tsx and listening on ports need the Bash sandbox off. Ask through the harness, and say what needed it.
WHO BUILT IT AND FROM WHAT. Codex built #412 on gpt-6.2-astra at xhigh. Read the build brief, with its two ruling sections at the end, through git -C /Users/benicheni/code/kickoff-planner-v060 show claude/overhaul-pr8-brief:docs/design-overhaul-pr8-implementation-prompt.md. The spec lineage, highest first: the design template and handoff (docs/design/, including section 7's Friday still and the flash rules); then docs/design-overhaul-plan.md (section 3's PR 8 row, section 5 with 5.2 and 5.3, and 8.3); then the PR 6 cycle's rulings in docs/design-overhaul-pr6-review-prompt.md ("Still, both", APG, Resume, 220); then the build brief; then Beni's two 29 Nov gate rulings, Scope and Use common frame pairs, which replace must (e)'s measurement and nothing else. The shaders in docs/design/shaders/ are MIT reference, not shipped code. Note every precedence resolution you make.
THE SHAPE OF THE DIFF. Three Codex commits on top of 60a772d: dbe5fc9 (the two PR 7b carries), 7cc2873 (the layer and the bench) and 43dc7e1 (the gate under both rulings). 28 files, +7,160 and −34, of which 5,211 lines are docs/design-overhaul-pr8-flash-windows.csv. New modules sit in src/lib/ (decorationFrames, decorativeTime, decorativeCanvas, decorativeShader, posterScene, stillCrossing, crossingArt, photographicMotion). Changed: src/components/FixturesPage.tsx, PosterRack.tsx, src/lib/useRackRotation.ts, src/shell.css (one fenced section), public/faces.css (one comment), vite.config.ts, scripts/scan-offline-bundle.ts, web/src-allowlist.mjs, web/scripts/evidence.mjs, and new web/scripts/flash-gate.mjs, decoration-evidence.mjs and decoration-colour.mjs, the bench under tests/harness/, two test files and the phone-sitting sheet.
WHAT TO CHECK. Reproduce each item before you report it, and say how.
1. The house. Run npm run typecheck and npm test, and give the real counts (the body claims 1,701 root tests in 128 files and 174 web in 28). Run npm run build, build:single and build:offline, the offline scan on dist-offline and the --single scan. In web/, run typecheck, test, build, check:client and check:css. Read the CI checks at the tip and name which workflow each comes from.
2. The fences. Confirm unchanged: src/lib/lensSelectors.ts, urlCodecs.ts, useUrlState.ts, time.ts, schema.ts, clock.ts; src/data/; src/curated/; the fonts and public/fonts/RECORD.md; public/faces.css beyond the one comment; the photographs, crops and records; the motion control's state, key and pre-paint read (useMotionController.ts, motion.ts, MotionControl.tsx, themeBoot.ts); Moments below the band; the copy; package.json and the lock files (no dependency). Then judge the edges the diff does touch. (a) useRackRotation.ts now routes PR 6's frames through the shared clock and makes an automatic crossing wait for a strong-effect ticket when a .poster-ornament is present. Prove, with the clock stepped, whether PR 6's 9 s first hold, 7 s holds, 1.8 s crossing, 1.45 s marker swap and 220 ms growth still hold, whether a crossing can start late or stretch, and whether Resume (a reader's pause keeps its slide and unspent hold) and APG still hold. Then show that with the layer absent (WebGL refused, reduced motion, motion off) the rotation behaves exactly as at the base. (b) The same file now returns early when onlineDecoration is false, so a disk build never rotates even with motion on. Square that with "Still, both" and with what PR 6's body proved about a reader's Start in a disk file. (c) src/shell.css adds opacity: 1 !important to the Rack's neighbours under data-still-crossing, and replaces the centre's stock with .rack-still-stock layers measured at crossing start. Say whether any layout, size or position PRs 2 to 7 set changes, including on a resize mid-crossing. (d) Every new src/ file against web/app/globals.css's @source list, web/scripts/check-css.mjs's expected list and web/src-allowlist.mjs. The allowlist gained only src/lib/photographicMotion.ts; read the allowlist's header on transitive imports and say whether that is right.
3. The disk editions. The build brief's "Still, both" means the single and offline files ship motion-off and carry none of the layer. Build both and grep them for the layer's traces, including names the scan does not list: rack-still-stock, data-art-capable, data-still-crossing, data-foil, --push, crossing-art, data-torch, frameClock, strongScheduler, and the shader source. Read DECORATIVE_MARKERS and the kickoff-disk-still-styles plugin in vite.config.ts, then try two reverted mutations: leave the shell.css section in the disk CSS, and force onlineDecoration true in a disk build. Report which the scans catch. Both disk files shrank (−458 and −404 bytes): say what code left them and why.
4. The clock, stops, scheduler and governor, as code. In decorativeTime.ts, decorationFrames.ts and posterScene.ts: (a) one pending animation callback for the page, and no second requestAnimationFrame, setInterval or CSS animation anywhere in the layer (grep src/ at head against base); (b) a hidden tab, an off-screen region, reduced motion, the motion control and a context loss each stop the clock and spend no time; (c) the four-context cap, how live is counted, and whether a stopped region frees its slot; (d) the strong scheduler's order (opening, swipe, burst, glitch, foil, auto) and the 400 ms quiet interval against plan section 5; (e) the governor. firstSecond stills an effect kind when the p95 of one second's callback intervals exceeds 16.700001 ms. Say what that does on a 60 Hz screen whose intervals jitter around 16.67 ms, on a 120 Hz iPhone, and under Low Power Mode's 60 Hz cap, and whether the desktop bench's "frames with canvas" counts (for example 60 of 2,765) show the governor stilling the layer rather than the layer missing frames. (f) Whether tests/decorativeTime.test.ts (two cases) and tests/dom/posterScene.test.tsx (four cases) cover the scheduler, the governor and each mounting rule as the brief asked, and name any rule with no test.
5. The flash gate under Beni's two rulings. Read web/scripts/flash-gate.mjs and the runner's use of it. (a) Scope: the gate measures every motion the page drives, each automatic crossing, each decorative effect and a swipe from lift until the Rack settles, and not the reader's drag. Check where measurement starts and stops for a swipe. The CSV's release rows run windows 0 to 5 per swipe at 390 only: say whether capture continues until the Rack has settled, and whether 1000 px swipes were measured. (b) Common frame pairs: every pair of frames less than a third of a second apart, the share of the face's screen pixels whose relative luminance changes by 0.10 or more, failing above half. Check the pair set (20 samples at 60 Hz), the luminance formula, the face masks in screen coordinates, and that the union is kept only as evidence. (c) The area rules: no window with more than three opposing pairs over a 341 × 256 px area, and zero saturated-red events covering that area. Check the definition of saturated red and of an opposing pair against WCAG 2.3.1 and the handoff. (d) Make it fail: re-run the harsh variant, and add your own reverted mutation that animates a saturated red's luminance inside the layer. The handoff's stricter rule (Scope's mark 4) is that no effect the layer adds animates saturated red at all. (e) Reconcile the CSV's unmeasured drag counts (944 to 1,392 red pixel-pairs per gesture) with Codex's stop before Scope (10,558 to 14,076 per gesture, quoted in the build brief's archive). (f) Re-run the five swipes from lift and the 16 automatic cases on base and head and give your own worst pair, worst general bound and largest red area.
6. Red, effect by effect. For each effect that can ship (fog and rift on the Rack and quiet sky, push-in, foil, torch, and the still crossing's stock blend and cut) and each bench candidate, say what it animates and whether saturated red's luminance can change. Look hard at: the foil, which sets color: var(--fb-cover-ink) and a moving white gradient under @supports (background-clip: text), so say which titles can take it and what ink each normally has; the push-in's scale on photographs with protected red rows; and safeFraction in src/lib/photographicMotion.ts, a hand table of each photograph's red-safe fraction. Re-derive at least the 1-valued rows and the .12, .36 and .55 rows from the decoded crops, and say whether an unlisted or new photograph falls safely to 0. Confirm the Friday cover and its midweek reuse never animate.
7. Stills and fallbacks. Compare the 96 online motion-off cells (360, 375, 390 and 1000, both apps, lenses and themes, all three tabs) and the 80 disk cells at base and head. Then the fallback cells: reduced motion, refused WebGL, hidden tab and a forced webglcontextlost, each against the base, with zero console errors. Capture each build at least twice and compare it with itself first: headless Chrome's disk captures flip between two raster states within one build, so a cell tells builds apart only if no capture of one equals any capture of the other. Set the viewport before every capture, and check scrollWidth === innerWidth in every cell, motion on and off.
8. Contrast, weight and the first nine seconds. Re-measure text over each canvas and the foil at its worst frame, the foil's fallback ink as the contrast colour, and the dark torch pool (body: rack 5.864:1, quiet and part 6.338:1, shelf 5.864:1, torch 4.907:1), and name the floor each meets. Reproduce the weight table (Vite Fixtures +18,877 decoded, Next Fixtures +17,949, 3,222 bytes of GLSL) and say why Table and Moments each grow by 5,967 (Vite) and 4,737 (Next) when nothing decorates there. Reproduce the first nine seconds (fog 233.3 ms, rift 616.7 ms, foil 1,400 to 2,800 ms, drip 3,216.7 ms, first crossing 9,000 ms) and say whether the drip ships or is a bench candidate.
9. The bench and the sitting. Read tests/harness/Bench.tsx, bench-entry.tsx, bench.html, the bench mode in vite.config.ts and docs/design-overhaul-pr8-phone-sitting.md. Say whether the bench runs the production Poster, whether __KICKOFF_BENCH_CANDIDATES__, __KICKOFF_HARNESS__ or benchCandidates can switch on candidates in any shipped build, and whether the sitting's pass marks match the build brief and plan 5.3. Check that no private address or local path reached the public docs or body. Give Beni what the sitting must settle, scenario by scenario. Do not ask for or run the sitting yourself.
10. The two carries. (i) Check the new public/faces.css comment against what renders: italic for the cover taglines and Chakra Petch for part headings and spine titles, in the Vite and Next apps and both disk files, through CDP's CSS.getPlatformFontsForNode. (ii) The split-text fix in web/scripts/evidence.mjs: re-run the venue split across two text nodes in an Oswald span (red) and in Kickoff Mono Text (green), and say whether the joined-text match covers runs split across elements as well as text nodes.
11. The runner. Run web/scripts/evidence.mjs in report and --enforce mode on the head and the base. The body claims 3,759 contrast pairs with zero below the floor and zero unread. Give your counts.
12. The body. Check its claims against the code, including "no proposed shipping strings" (grep the diff for every new visible or accessible string), the two rulings and their dates, the timing tables and the owner choices. Name any claim that does not hold.
FIX SCOPE. None. This pass is report-only. Push no commit, edit no file in the PR or its body, and do not mark it ready. Write each fix as a finding: file and line, the command that shows it, expected against observed, and the smallest change you would make. Keep probes outside the repo, with absolute paths.
THE COMMENT. Post one PR comment on #412 with the verdict first: "Mergeable now", "Mergeable after fixes" or "Not mergeable". Then give:
- the model and effort that ran, and the head you read;
- the test counts;
- the matrix as run;
- a findings table (severity, finding with file and line, how verified, smallest change);
- findings killed as unreproducible;
- your item 2(a), 4(e), 5 and 6 judgements;
- what Beni's iPhone sitting must settle;
- a "Not verified" list, Safari and physical devices included;
- calls for Beni, each answerable in one word (do not rule on the body's four owner choices).
Keep local paths, the private bench address and anything private out of it. Then stop, and reply in this chat with the comment's link and the verdict.
SEALED APPENDIX. These are claims, not conclusions. Verify each independently, and report any that does not hold. The first group is the builder's, from the PR body. The second is the PM seat's, with the command and the time each ran.
- Builder: root 1,701 tests in 128 files and web 174 in 28 passed, with typecheck, all three builds, both disk scans, check:client and check:css. The enforcing runner passed.
- Builder: all 16 automatic crossings (8 at 390, 8 at 1000) and the five swipes from lift pass. The worst common face pair is 38.18% on base and 38.23% on head; the largest red area is 677 px against a full-area event of 87,296. The harsh variant fails with a 100% pair, 87,296 red pixels and a general bound of 5. A moving stripe passes at 10% despite a 100% union; a gradual ramp fails at 100% between non-neighbouring frames.
- Builder: each of the ten isolated shader effects had zero samples outside the conservative red bound; all 112 AVIF and WebP crops were decoded; the Friday plate stayed flat.
- Builder: 96 online and 80 disk motion-off cells were byte-identical on both builds after repeat captures, one cell flipping between two raster states within one build. 384 fallback cells matched base after repeats; some first attempts differed at PR 6's hold-progress pixel. Two Poster scrolls peaked at one live WebGL context.
- Builder: desktop timing missed on the automatic crossing at 1× and 4×, swipes at 1× and scroll at 1×; the first desktop run showed a 150.0 ms worst frame at native speed. The rich crossing, opener burst and shelf effects are bench candidates, and the shipping build keeps their stills.
- Builder: offline fell from 1,263,185 to 1,262,727 bytes and single from 1,313,684 to 1,313,280.
- PM seat, 1:43 PM EST: gh pr view 412 showed head 43dc7e1, base overhaul/second-edition, a draft, CLEAN, label tier-3, and verify, tier, Vercel, Vercel Preview Comments and vercel-smoke passed.
- PM seat, 1:44 PM EST: git log over the base..head range shows three commits, all authored by Codex: dbe5fc9 (10:18 AM), 7cc2873 (12:04 PM) and 43dc7e1 (12:09 PM). git diff --stat shows 28 files, +7,160 and −34.
- PM seat, about 1:46 PM EST: curl to 127.0.0.1 on 7576 to 7581, 7594 to 7596 and 7676 to 7681 got no answer, and lsof listed no listener on any 75xx or 76xx port. The bench address in the handoff also gave no answer.
- PM seat, about 1:50 PM EST, reading the head with git show: useRackRotation.ts returns early when onlineDecoration is false; firstSecond in decorativeTime.ts stills when p95 exceeds 16.700001 ms; posterScene.ts skips part and shelf regions unless candidates is true; the foil rule in shell.css sets color: var(--fb-cover-ink) under @supports (background-clip: text); shell.css gives the Rack's left and right slides opacity: 1 !important under data-still-crossing; DECORATIVE_MARKERS lists ten strings and none of rack-still-stock, data-art-capable or data-foil; web/src-allowlist.mjs gained only src/lib/photographicMotion.ts.
- PM seat, 1:47 PM EST: in docs/design-overhaul-pr8-flash-windows.csv, the scenario counts are base and head release at 390 (90 rows each), head automatic at 390 and 1000 (2,184 each), harness rack, quiet, part, shelf and torch at 390, and synthetic harsh (42). The release rows' window_first runs 0 to 5 per swipe, and the unmeasured drag column reads 944 to 1,392.
````

## Pass 1.5: the rebuttal brief, the Pass 2 opener for the builder (Mon 30 Nov 2026, TZ=America/New_York)

The Kickoff Overall Planner wrote this from the PM seat (Claude Code, `claude-opus-5-5` at
`high`) at about 9:25 AM EST on Mon 30 Nov 2026. It is based on the
[Pass 1 comment](https://github.com/BeniCheni/kickoff/pull/412#issuecomment-7263390108), posted at
5:05 PM EST on Sun 29 Nov: "Mergeable after fixes", no high finding, five medium, six low and
five calls. At 9:15 AM EST on Mon 30 Nov the head was still `43dc7e1` and the PR a draft.

**The PM seat's spot-check.** Before writing this brief, the seat read the code at `43dc7e1` that
the main findings cite. Each cited line reads as Pass 1 says it does:

| Finding | Where it reads |
|---|---|
| 1 | `src/lib/decorativeTime.ts:95` (`p95 <= 16.700001`); `tests/harness/Bench.tsx:61` (`over16<=3`, `p95<=16.700001`) |
| 2 | `src/lib/posterScene.ts:35` removes `--push`; `:51-52` take a new painter's first delta from `previous = 0` |
| 3 | `web/scripts/flash-gate.mjs:142`: `area.pixels>=field/4` for the general rule, `redArea.pixels>=field` for red |
| 5 | `tests/harness/Bench.tsx:128` loads its frame with `candidates=1` |
| 6 | Pass 1's built `dist/assets/posterScene-*.js` holds ``createElement(`canvas`)``, backtick-quoted |

The seat re-ran none of Pass 1's browser probes. Finding 3 traces to the seat's own wording: the
Scope reply block said "no window in which saturated-red opposing transitions cover a 341 × 256
px area". WCAG 2.3.1 treats 341 × 256 px as the 10° field and sets both thresholds at a quarter
of it, so the block made the red rule four times looser than the general one.

**Beni's rulings on Pass 1's calls.** At about 9:17 AM EST, in the PM seat's session, on an
AskUserQuestion card, each with the seat's recommendation first:

| Pass 1 call | Ruling |
|---|---|
| 1, the 16.7 ms mark | Widen |
| 2, the red area | Quarter |
| 3, the two motions over half a face on base and head alike | Later |
| 4, whether a 22 px neighbour strip is a face | not asked: it goes with call 3's Later |
| 5, a shipping-path run on the bench | Yes |

Findings 1, 2, 3, 5 and 6 to 11 are fixed in this PR. Finding 4 is filed as a follow-up for the
PM seat's ideas list. This follows the #388, #393, #404 and #408 precedent: Beni rules Pass 1's
calls before Pass 1.5 is written.

Delivered in chat. This copy is the archive.

````text
You are PR 8's builder, Codex on gpt-6.2-astra at xhigh, in /Users/benicheni/code/kickoff-pr8 on codex/overhaul-pr8-decorative. You are either the session that built #412 or a fresh session there on the same model and effort. If you are not, stop and say so. Confirm the model and effort from your own session record, and put them on the first line of your Pass 2 comment.
FIRST: read this brief from its archive with git -C /Users/benicheni/code/kickoff-planner-v060 show claude/overhaul-pr8-brief:docs/design-overhaul-pr8-review-prompt.md (section "Pass 1.5"). That branch is local and unpushed. If the two differ, the archive wins.
Kickoff PR #412 (overhaul PR 8: the decorative layer): Pass 2, the builder's rebuttal and fix round
SEATS. You own Pass 2 and every fix round. PR 8 was given to Codex by Beni's word of 28 Nov, so README.md's "When Codex builds" column applies; the README and AGENTS.md seats tables are otherwise stale under Beni's 29 Nov rulings (kickoff#411, unmerged), which also cap a cycle at two fix rounds before Beni rules. The PM seat (Claude Code, claude-opus-5-5) wrote Pass 0 and this brief. A fresh Claude Code session on claude-fable-5-2 at xhigh ran Pass 1, report-only. A fresh Claude Code session on claude-opus-5-5 takes Pass 2.5 and writes nothing. Beni holds Pass 3, the iPhone sitting and the word to merge.
READ. Read AGENTS.md, CLAUDE.md, .claude/skills/kickoff-pr-review/SKILL.md (Pass 2 and the fix policy) and its pr-comment.md. Then read the live #412 body and diff, and the whole Pass 1 comment: https://github.com/BeniCheni/kickoff/pull/412#issuecomment-7263390108. Your build contract is the build brief with its two ruling sections, git -C /Users/benicheni/code/kickoff-planner-v060 show claude/overhaul-pr8-brief:docs/design-overhaul-pr8-implementation-prompt.md, with plan section 5 and handoff section 7. Beni's rulings below are newer than all of them. Run TZ=America/New_York date before dating anything.
PIN THE START. Pass 1 reported "Mergeable after fixes" at H = 43dc7e14f664037eaf66ba7769380a55b60f1fc4, against B = overhaul/second-edition at 60a772d2aa82e660bab8a4bd5734620174a8d3f5. At 9:15 AM EST on Mon 30 Nov, the PR was still a draft with no formal review. Before you edit, check your worktree, branch, HEAD, the remote head and base, and git status. Reconcile any movement out loud.
WHAT EACH FINDING NEEDS. Record one of "accept", "contest", or "accept, contest the characterisation". Give your own reproduction or contrary evidence, and your view of the severity where it differs. Then give a fix SHA or an explicit disposition.
RECEIPTS, PORTS AND FOLDERS. Pass 1's evidence is in /Users/benicheni/code/kickoff-receipts/pr412/pass1/. Its probes import from Pass 1's clone paths, so read them there and adapt copies. Edit none of theirs. Write fresh evidence to /Users/benicheni/code/kickoff-receipts/pr8-build/pass2/, and leave your build receipts as they are. At about 1:46 PM EST on Sun 29 Nov nothing answered on your ports 7579 to 7581 or 7679 to 7681, nor at the bench address in your handoff, so restart them: head servers on 7579 (Vite preview), 7580 (Next) and 7581 (harness and bench) from kickoff-pr8, base servers on 7679 to 7681 from kickoff-pr8-base. Set KICKOFF_VITE_ORIGIN, KICKOFF_NEXT_ORIGIN and KICKOFF_HARNESS_ORIGIN explicitly. Check each listener with lsof -nP -iTCP:<port> -sTCP:LISTEN, and its cwd with lsof -a -p <pid> -d cwd. Stop only your own processes. Leave Pass 1's clones (kickoff-pr412-pass1 and -base), their ports 7591 to 7593 and 7691 to 7693, the PM seat's clone kickoff-planner-v060, and every other folder and port alone.
CAPTURE NOISE. Headless Chrome's full-page captures flip between raster states within one build: Pass 1 saw 22 of 96 online motion-off cells do so. Before any base-against-head pixel claim, capture each build at least twice and compare it with itself. A cell tells builds apart only if no capture of one equals any capture of the other. Run the evidence runner alone on the machine: Pass 1's base runner lost its page twice while other captures shared the servers.
BENI'S RULINGS IN FORCE. Beni ruled Pass 1's calls in the PM seat's session at about 9:17 AM EST, Mon 30 Nov. Attribute each to him in the body, with the date.
Call 1, Widen: the frame mark tolerates a whole-millisecond clock. The governor stills an effect kind when the p95 of its first second's callback intervals exceeds 17.5 ms. On the bench, Hold, Scroll and Shelf pass at p95 ≤ 17.5 ms, and a crossing (automatic or swipe) passes with zero frames over 33.4 ms and at most three over 17.5 ms. Keep reporting the counts over 16.7 and over 33.4 beside the new count as evidence.
Call 2, Quarter: the gate's saturated-red area mark is a quarter of the 341 × 256 px field (21,824 px), as WCAG 2.3.1 and the gate's general rule have it. The full-area wording in the Scope reply block was the PM seat's error, and this replaces it. The zero-tolerance count, Scope's mark 4 (no effect animates saturated red at all) and every other mark stay.
Call 3, Later: the two motions that exceed the half-face mark on base and head alike (the 1000 px light-theme swipe release, about 66% of a face; the Rack's 22 px neighbour strips at 77% when the layer is absent) predate PR 8 and stay as merged. Pass 1's call 4, whether a strip that narrow counts as a face, goes with them. Do not add them to the runner's enforced set in this PR. Report them in the body as a known gap on the base, with Pass 1's figures, and say the PM seat files them as a follow-up.
Call 5, Yes: the bench gains a shipping-path run (candidates off) before Beni's sitting.
THE FINDINGS, in Pass 1's order. Finding 4 is call 3's Later; every other finding is fixed in this PR.
1. Medium, the frame mark. src/lib/decorativeTime.ts:95 and tests/harness/Bench.tsx:61 judge against 16.700001 ms. Apply call 1 in both, from one shared constant. Add firstSecond tests: 60 Hz stamped 16, 17, 17 passes; 0.1 ms stamps pass; three dropped frames in the second still; 30 Hz stills. Re-run Pass 1's twenty real-clock visits of the built head app in headless Chrome and report how many keep the layer at one second.
2. Medium, the push-in. src/lib/posterScene.ts:35 drops --push on the first frame of every automatic crossing, and :51-52 make a new painter's first delta the region's whole elapsed time, so every cover after the first starts at 105%. Handoff line 382 asks for 100% to 105% over each 7 s hold. Start each painter's hold at its first timestamp, and carry the outgoing scale into the crossing (src/lib/stillCrossing.ts measures the stocks without it) or ease it out, instead of dropping it in one frame. Prove on the stepped clock at 390 and 1000: each of three covers eases from 1 to 1.05 over its hold, and the share of the centre face changing between the last resting frame and the first crossing frame is near the resting figure (Pass 1: 67.93% and 71.18% at H, against 0.47% and 0.43% at rest).
3. Medium, the red area. web/scripts/flash-gate.mjs:142 fails red at redArea.pixels >= field. Apply call 2: field/4. Add a negative test: Pass 1's dark-red (178, 0, 0) square wave at 7.5 Hz over half the field, which the gate passed at H with a 50,710 px red area, now fails the gate itself, not only the effect windows. Then re-run the 16 automatic cases, the five swipes from lift on base and head, and the harsh variant: the cases and swipes pass (Pass 1's largest red area was 677 px), and the harsh variant fails.
5. Medium, the bench's path. tests/harness/Bench.tsx:128 always loads candidates=1, so no scenario runs what ships. Add a switch: shipping path (candidates off) and candidates, with the shipping path first, and a result field naming the path that ran. Correct docs/design-overhaul-pr8-phone-sitting.md line 3, and give the sheet the order: every scenario on the shipping path first, then the candidate scenarios, and say that a candidate Miss changes nothing that ships. Re-run the desktop bench on both paths at 1× and 4× under call 1's marks and put both tables in the body.
6. Low, the bundle scan. scripts/scan-offline-bundle.ts:29: five of the ten DECORATIVE_MARKERS cannot match the minifier's backtick quoting, and nothing tests the scan. Add the backtick forms, add rack-still-stock, data-art-capable and data-foil, and add a unit test that checks each marker against a fixture string. Show Pass 1's two disk mutations (the shell.css section left in; decoration forced on) red at your tip, and the unmutated scans green.
7. Low, resize mid-crossing. src/lib/stillCrossing.ts:8 and :20-27 measure once at mount. Re-measure on resize, or fall back to PR 6's plain crossing when the Rack's width changes mid-crossing. Prove with Pass 1's probe (390 → 1000 and back, 483 ms into a crossing), scrollWidth === innerWidth throughout and zero errors.
8. Low, the faces comment. The new public/faces.css comment says "including in the disk readers"; Pass 1 measured the disk files drawing taglines in Libre Caslon Text Regular with a synthesised slant, and part headings and spine titles in the system's Helvetica Bold. Correct the comment to what each build draws. Change nothing else in that file.
9. Low, the foil's replay. src/lib/posterScene.ts:59-65 and :94 replay the foil for every new painter, so a tab return or a scroll back replays the sweep and can hold the next crossing back by up to about 1.8 s. The handoff's foil is one 1.40 s sweep, no loop. Run it once per cover. Prove with Pass 1's probe (tab hidden and shown at 7,000 ms): no second sweep on the same cover.
10. Low, the Rack's context. src/lib/posterScene.ts:164-166, :184 and :202 tear down the Rack's canvas and re-run the governor's one-second test at every automatic crossing. Keep the context and pause the painter through the crossing, or carry the first verdict across painters. Prove on the stepped clock that the Rack's canvas count stays at one across three crossings, or that no second governor test runs.
11. Low, the tests and the verifier. Add one DOM test per mounting rule under tests/dom/rig.ts: the Rack region, the Friday rule and its midweek reuse, staticCrossing, the torch, the foil and push (including fixes 2 and 9), the crossing's wait for a ticket, and the tested and art-capable step. Add a test that safeFraction's table holds for the committed crops, if one can run in the node project without the runner; if not, say why. Say in the drawn-text verifier's comment in web/scripts/evidence.mjs that it joins inline runs only: a venue split across inline-block boxes or flex items is not caught.
FENCES. As the build brief: src/lib/lensSelectors.ts, urlCodecs.ts, useUrlState.ts, time.ts, schema.ts and clock.ts; src/data/; src/curated/; the fonts and their record; public/faces.css beyond its one comment; the photographs, crops and records; every layout, size and position PRs 2 to 7 set; Moments below the band; the motion control's state, key and pre-paint read; the copy. A new user-facing string goes in the body as a proposal and does not ship. Add no dependency. Never run npm run sync, and leave sync/scheduled alone. Every new file under src/components/ joins the @source list in web/app/globals.css and the expected list in web/scripts/check-css.mjs, and web/src-allowlist.mjs if web/ imports it. If a fix needs a fenced file, stop and ask Beni through the PM seat.
VERIFICATION, GREEN AT EVERY COMMIT. At the root: npm run typecheck, npm test with real counts, build, build:single and build:offline, the offline scan and the --single scan. In web/: typecheck, test, build, check:client and check:css. Run the runner once at your tip in report mode and once with --enforce. Repeat the motion-off stills (96 online and 80 disk cells) and the four fallback sets (reduced motion, refused WebGL, hidden tab, forced context loss) against the base under the capture-noise rule. Show each medium fix red at H and green at your tip with real input. Browser-verify every surface a fix touches at 360, 375, 390 and 1000, both lenses and themes, motion on and off, scrollWidth === innerWidth, with the viewport set before every capture.
COMMITS, THE BODY AND THE COMMENT. Commit as git -c user.name=Codex -c user.email=noreply@openai.com commit, one commit per finding where that is natural, each saying what changed, how you proved it and how you verified it. Stage explicit paths only. Push to codex/overhaul-pr8-decorative. Update the body: Beni's four rulings with their date, the finding dispositions, the widened marks and the quarter red area, both bench tables, finding 4 as a known base gap with its follow-up, the corrected sitting sheet's link, and the open questions as one-word choices (the four owner choices stay). Then post one Pass 2 comment on #412: the model and effort on the first line, the start pin, a table of the eleven findings (disposition, evidence, fix SHA), the verification with real counts, what you could not verify, and the new tip. Keep the PR a draft. Do not approve, merge, tag, bump a version or deploy. Keep local paths, the private bench address and private material out of the body and the comment.
HANDOFF. End in chat with the comment's link, the new head SHA, the bench's private address for Beni's sitting, and the live folders and ports you leave running and until when. A fresh Claude Code session on claude-opus-5-5 sits Pass 2.5 next, from the PM seat's opener.
````

## Pass 2.5: the synthesis opener (Mon 30 Nov 2026, TZ=America/New_York)

The Kickoff Overall Planner wrote this from the PM seat (Claude Code, `claude-opus-5-5` at `high`)
at about 11:30 AM EST on Mon 30 Nov 2026. It is based on Codex's
[Pass 2 comment](https://github.com/BeniCheni/kickoff/pull/412#issuecomment-7284181828), posted
at 11:08 AM EST. Pass 2 accepted all eleven findings (finding 6 with "accept, contest the
characterisation"), fixed ten in seven commits, `e477209`, `807e818`, `6dc035a`, `e1a7c32`,
`8a3a237`, `11cef04` and `2a147ff`, and recorded finding 4 as Beni's Later.

At 11:20 AM EST, `gh pr view 412` showed the head at `2a147ff`, still a draft and CLEAN, with
`verify`, `tier`, `Vercel`, `Vercel Preview Comments` and `vercel-smoke` passing. The base
`overhaul/second-edition` is still `60a772d`. Codex's servers answered HTTP 200 on 7579 to 7581
and 7679 to 7681 at 11:21 AM EST.

**No ruling since Pass 1.5.** Beni's iPhone sitting (gap 20) has not happened. It comes before
the merge, and its per-scenario Pass or Still is one of the body's four owner choices.

The seat's own observations on the fix range are in the opener's sealed appendix, with the command
each came from. This seat wrote the build brief and Passes 0 and 1.5, and worded the Scope block
whose red-area error Pass 1 found, so it gives no verdict on the code.

Delivered in chat. This copy is the archive.

````text
You are Pass 2.5, the synthesis seat for Kickoff PR #412: a fresh Claude Code session on claude-opus-5-5 at high that wrote neither the build nor any fix, and writes nothing to the repo. If you are not, stop and say so. Name the model and effort that actually ran on your comment's first line.
FIRST: read this brief from its archive with git -C /Users/benicheni/code/kickoff-planner-v060 show claude/overhaul-pr8-brief:docs/design-overhaul-pr8-review-prompt.md (section "Pass 2.5"). That branch is local and unpushed. If the two differ, the archive wins; say so in your comment.
Kickoff PR #412 (overhaul PR 8: the decorative layer): Pass 2.5, synthesis and the Executive Summary Brief
THE METHOD. The repo skill kickoff-pr-review is marked disable-model-invocation, so you cannot run it as a slash command. Read .claude/skills/kickoff-pr-review/SKILL.md and its executive-brief.md, pr-comment.md and browser-matrix.md from your clone, and follow them as the method for Pass 2.5, without merging. CLAUDE.md, AGENTS.md ("Review tiers", "Tier 3 paths") and README.md's "How it gets built" outrank it. The README and AGENTS.md seats tables are stale under Beni's 29 Nov rulings (kickoff#411, unmerged): Claude is the default builder, Codex gets the cold reads, and a cycle has at most two fix rounds before Beni rules. PR 8 was given to Codex by Beni's word of 28 Nov, so the "When Codex builds" routing applies. Say in one line that the table is stale. Keep any Learning output style out of the deliverables.
SEATS. Codex (gpt-6.2-astra, xhigh) built #412 and ran Pass 2, fix round one, with seven fix commits. The PM seat (Claude Code, claude-opus-5-5) wrote the build brief, both gate-ruling sections and Passes 0 and 1.5. A fresh Claude Code session on claude-fable-5-2 at xhigh ran Pass 1, report-only. You wrote none of it. Beni holds Pass 3, the iPhone sitting and the word to merge.
READ, in this order. Pass 1's comment: https://github.com/BeniCheni/kickoff/pull/412#issuecomment-7263390108. Pass 2's comment: https://github.com/BeniCheni/kickoff/pull/412#issuecomment-7284181828. The live #412 body and the phone-sitting sheet at the tip. Then the build brief, git -C /Users/benicheni/code/kickoff-planner-v060 show claude/overhaul-pr8-brief:docs/design-overhaul-pr8-implementation-prompt.md, with its two ruling sections (Scope; Use common frame pairs), plan section 5 and handoff section 7, and this file's Pass 0 and Pass 1.5 sections, which hold Beni's rulings of 30 Nov. Beni's rulings are newer than the plan and the build brief. Run TZ=America/New_York date before dating anything.
WHERE TO WORK. Make your own clone: git clone https://github.com/BeniCheni/kickoff.git /Users/benicheni/code/kickoff-pr412-pass25, fetch codex/overhaul-pr8-decorative and overhaul/second-edition, check out 2a147fffa52131e192fffd04a1e578b77dcf56ff detached and confirm the full SHA. Add two worktrees with git worktree add --detach: /Users/benicheni/code/kickoff-pr412-pass25-h1 at 43dc7e14f664037eaf66ba7769380a55b60f1fc4 (the head Pass 1 read) and /Users/benicheni/code/kickoff-pr412-pass25-base at 60a772d2aa82e660bab8a4bd5734620174a8d3f5 (the base). Run npm ci at the root and in web/ of each you build. Put the tip's servers on 7594 (Vite preview), 7595 (Next) and 7596 (harness), and the base's on 7694 to 7696 if a claim needs them. Check each port is free first. Set KICKOFF_VITE_ORIGIN, KICKOFF_NEXT_ORIGIN and KICKOFF_HARNESS_ORIGIN explicitly. Before any browser claim, confirm each listener with lsof -nP -iTCP:<port> -sTCP:LISTEN and its cwd with lsof -a -p <pid> -d cwd. Codex's servers are running for Beni's sitting: the tip on 7579 to 7581 from kickoff-pr8 (7581 carries the private bench) and the base on 7679 to 7681 from kickoff-pr8-base. Do not load, stop or restart them, and no figure in your brief rests on a server you did not start. Leave Codex's folders, Pass 1's clones (kickoff-pr412-pass1 and -base) and their ports 7591 to 7593 and 7691 to 7693, the PM seat's clone kickoff-planner-v060, and every other folder alone. Stop only your own processes. Keep receipts under /Users/benicheni/code/kickoff-receipts/pr412/pass25/. Pass 1's receipts are in /Users/benicheni/code/kickoff-receipts/pr412/pass1/ and Pass 2's in /Users/benicheni/code/kickoff-receipts/pr8-build/pass2/. Read them, but edit none; their probes import from their own clones, so adapt copies. gh, tsx, clone and fetch, headless Chrome, and listening on ports need the Bash sandbox off; ask through the harness and say what needed it.
PIN THE TIP. At 11:20 AM EST on Mon 30 Nov, #412 was a draft and CLEAN at 2a147ff on base 60a772d, with verify, tier, Vercel, Vercel Preview Comments and vercel-smoke passing. If the head or base has moved, re-pin and say so before you score anything.
CAPTURE NOISE. Headless Chrome's full-page captures flip between raster states within one build (Pass 1 saw 22 of 96 online motion-off cells do so, Pass 2 saw 13). Before any build-against-build pixel claim, capture each build at least twice and compare it with itself. A cell tells builds apart only if no capture of one equals any capture of the other. Run the evidence runner alone on the machine: Pass 1's base runner lost its page twice while other captures shared the servers. Capture on a quiet machine.
BENI'S RULINGS TO HOLD THE TIP TO. The build brief's musts, fences and proofs, with two replacements. Sun 29 Nov: Scope (the gate measures every motion the page drives, each automatic crossing, each decorative effect, and a swipe from lift until the Rack settles, not the reader's drag; PR 6's swipe, drag, live ink and red foot stay as merged; no effect added animates saturated red's luminance; the Friday cover is never animated) and Use common frame pairs (every pair of frames under a third of a second apart; fail above half the face; the union kept as evidence only). Mon 30 Nov, about 9:17 AM EST: call 1 Widen (the governor's first-second p95 and the bench's marks at 17.5 ms; a crossing has zero frames over 33.4 ms and at most three over 17.5 ms; counts over 16.7 kept as evidence); call 2 Quarter (red fails at a quarter of the 341 × 256 px field, 21,824 px, zero tolerance on count); call 3 Later (the 1000 px light swipe release and the Rack's 22 px neighbour strips when the layer is absent stay as merged, outside the enforced set, with Pass 1's call 4 going with them, and the body reports them as a known base gap); call 5 Yes (the bench runs every scenario on the shipping path first, then on candidates). Earlier rulings that still bind: PR 6 Pass 3's 220, Yes, APG, Resume and "Still, both", and the two PR 7b carries. Score each ruling and each must as met, unmet or not verified.
WHAT TO RE-RUN. Every number in your brief comes from a command you ran in this session. At the tip: npm run typecheck, npm test with real counts (Pass 2 claims 1,731 root tests in 130 files and 177 web tests in 29, up from 1,701 in 128 and 174 in 28 at 43dc7e1; account for the new tests and files), build, build:single and build:offline, the offline scan and the --single scan. In web/: typecheck, test, build, check:client and check:css. Run each fix commit's root gates on its own SHA (e477209, 807e818, 6dc035a, e1a7c32, 8a3a237, 11cef04, 2a147ff), since Pass 2 claims each was green. Read the verify and tier logs for the tip. Run the runner in report mode and with --enforce (Pass 2 claims 3,759 contrast pairs, none below the floor or unread, the 16 automatic cases and five releases per build passing, and the harsh control failing). Then check every fix against the code, and prove each the way Pass 1 framed it, red at 43dc7e1 and green at the tip with real input: finding 1 with whole-ms and 0.1 ms stamp streams and twenty real-clock visits; finding 2 with the stepped push-in through three covers and the last-rest-to-first-crossing share at 390 and 1000; finding 3 with Pass 1's dark-red half-field square wave failing the gate itself; finding 5 by building the bench and confirming its result names the path that ran and that no shipped build can turn candidates on; finding 6 with Pass 1's two disk mutations and the unmutated scans; finding 7 with Pass 1's mid-crossing resize; finding 8 with CSS.getPlatformFontsForNode in all four builds; finding 9 with the tab hidden and shown at 7,000 ms; finding 10 with the Rack's canvas count across three crossings; finding 11 by reading the new tests and naming any mounting rule still untested. Two new changes need their own proof. (a) The fix range changes PR 6's own rotation: sync() in src/lib/useRackRotation.ts no longer calls stop() on a visible sample while active, and starts the pass only when no crossing ticket is waiting. Re-run Pass 1's rotation probe at the tip: with the layer absent (WebGL refused; reduced motion with the Rack's Start pressed; motion off) head equals base state for state over 21 stepped seconds at 390 and 1000 in both apps, and Resume and APG hold with the layer live, including a tab hidden and shown mid-hold and mid-crossing. (b) src/shell.css now hides the Rack's ornament through a crossing and fades the centre's ornament as opacity clamp(0, 1 − 6 × progress, 1) during the still crossing. Say whether the gate's measured set includes that fade, and its worst common face pair. Repeat the motion-off stills (96 online and 80 disk cells) and the four fallback sets against the base under the capture-noise rule, and check scrollWidth === innerWidth in every cell, motion on and off.
THE IPHONE SITTING. Beni sits the bench on his iPhone before the merge, and the body's choice "Each phone scenario: Pass / Still" comes from it. Read the sheet at the tip and say whether it gives Beni everything he needs to read back: device, iOS and Safari versions, path, median, p95, worst, counts over 17.5 and 33.4, the per-crossing figures, and whether the governor chose the still. Then, for each shipping scenario (Hold, Automatic, Swipes, Scroll, Shelf), say exactly what a Still means at the tip: whether the governor already ships that still on a failing phone with no code change, or whether a Still needs a change in this PR and so a second fix round. A candidate Still changes nothing that ships. Do not run the sitting, and do not load the private bench.
THE QUESTIONS PASS 3 WILL ASK BENI. The body leaves four owner choices open: depth maps (Still / Supply), the remaining crossing pairs, wire and smoke details and the spine dim (Still / Prototype), each phone scenario (Pass / Still), and landing after the review loop (Merge / Hold). Give your evidence for each. Name any other question you find as a one-word choice. Do not reopen a ruling Beni has given unless the tip fails it. If a fix fails its proof, say whether it needs fix round two, the last before Beni rules.
THE LANDING. This is not a release: no version bump, CHANGELOG section or tag, and the PR goes into overhaul/second-edition, not main. The merge takes Beni's word, after the sitting. Write the handoff block for that word: first, a re-pin that the head is still 2a147ff (or whatever head the sitting leaves) and verify is green on it; then gh pr ready 412; then the head-pinned squash, gh pr merge 412 --squash --match-head-commit <full head SHA>, with its subject "Overhaul PR 8: the decorative layer (#412)", a body and both trailers (see git show -s 60a772d for PR 7b's squash message as the house precedent: Co-authored-by: Codex <noreply@openai.com> and Co-authored-by: Claude <noreply@anthropic.com>); then the tree check from the skill's §7 step 4 (the squash's tree must equal git merge-tree --write-tree of the base and the head); and the commands that must come back green after git pull on the integration branch. The squash body must name the sitting's outcome, so leave a marked slot for it. Write the squash body to a file and pass --body-file, because the body holds apostrophes. Mark nothing ready, merge nothing and approve nothing yourself.
DELIVERABLES. Two only. One short PR comment on #412 per pr-comment.md, recording the corroboration and the escalation, first line your model and effort. Then the Executive Summary Brief in chat per executive-brief.md, with the scored gate, what you could not verify (physical iPhone Safari, Low Power Mode, a 120 Hz screen, WebKit and Firefox, assistive technology, the Node 22 engines floor, and the signed-in Vercel preview, at least), the one-word questions for Beni, and the handoff block last as one fenced, paste-ready block. Push nothing and edit nothing in the PR or its body. Keep local paths, the private bench address and private material out of the public comment. End with the folders and ports you leave running and until when.
SEALED APPENDIX. These are the PM seat's observations from reading the fix range at 11:20 to 11:28 AM EST, not conclusions. Verify each independently, and say so where one does not hold. (1) git log 43dc7e1..2a147ff shows seven commits, all authored Codex, at 9:33 to 9:52 AM EST: e477209 "Apply the quarter-field red threshold to the flash gate", 807e818 "Time both Poster bench paths against the whole-millisecond budget", 6dc035a "Recognise minified canvas calls and decorative stock in disk scans", e1a7c32 "Describe the Poster typefaces drawn by each reader", 8a3a237 "Preserve the outgoing Poster and time each cover's hold", 11cef04 "Exercise the Poster mounting rules and certify the committed crops" and 2a147ff "Keep the crossing ticket on repeated visible samples". git diff --stat over the range gives 19 files, +352/−55. Against the base the PR is 33 files, +7,460/−37. (2) git diff --stat from 60a772d to the tip over src/lib/lensSelectors.ts, urlCodecs.ts, useUrlState.ts, time.ts, schema.ts, clock.ts, useMotionController.ts, motion.ts, src/components/MotionControl.tsx, src/themeBoot.ts, src/data, src/curated, public/fonts and the four package files printed nothing. (3) src/lib/decorativeTime.ts:75 exports FRAME_BUDGET_MS = 17.5, and frameStats still counts over16 at 16.700001 beside overBudget. web/scripts/flash-gate.mjs:142 fails both the general and the red area at quarterField. (4) DECORATIVE_MARKERS in scripts/scan-offline-bundle.ts now lists 15 strings, adding `canvas` and getcontext(`webgl with backticks, and rack-still-stock, data-art-capable and data-foil. Pass 2 calls finding 6 "accept, contest the characterisation": the old markers could match literal markup and single- or double-quoted JavaScript. (5) The public/faces.css diff from the base is the one comment, which now says what the online and disk readers each draw. (6) In src/lib/useRackRotation.ts, sync() used to call stop() and then, if active, pass.start() and tick(). It now returns through stop() only when inactive, otherwise cancels the pending wakeup, calls pass.start() only when no crossing is waiting, then tick(). tests/dom/rack.test.tsx gains two cases (the ticket and quiet-interval wait; the ticket kept on repeated visibilitychange) and no line of it is removed. (7) src/lib/decorationFrames.ts now gates benchCandidates on __KICKOFF_BENCH_CANDIDATES__ (bench mode) and a ?candidates parameter under /tests/harness/; the __KICKOFF_HARNESS__ term is gone. (8) Pass 2's stills table gives 96 online motion-on cells at one capture per build, with no base comparison, and the others at two to four. (9) Pass 2 says all 20 desktop bench runs passed (both paths, five scenarios, 1× and 4×), and that the shipping shelf sampled zero canvas frames at both speeds. (10) At 11:21 AM EST curl to 127.0.0.1 on 7579 to 7581 and 7679 to 7681 returned 200, and nothing answered on 7594 to 7596 or 7694 to 7696.
````

## Pass 2.5's result and Beni's rulings before the sitting (Mon 30 Nov 2026, TZ=America/New_York)

Pass 2.5 posted its
[comment](https://github.com/BeniCheni/kickoff/pull/412#issuecomment-7288571908) at 1:55 PM EST:
**Mergeable now** at `2a147ff`. It corroborated all ten fixes at the tip and reproduced seven of
them red at `43dc7e1` (findings 5, 8 and 11 have tip checks only), the seven root gates pass on
each fix commit's own SHA, and with the layer absent the Rack equals the
base state for state. It found two things:

- **Medium, the sitting sheet.** Line 17 of `docs/design-overhaul-pr8-phone-sitting.md` says "A
  shipping Miss keeps that scenario at its designed still". Nothing in the code does that. The
  only runtime stills are the governor's first-second test and a refused or lost context
  (`src/lib/posterScene.ts:210`, `:216`, `:228`), and the bench reports `pass` without requiring a
  canvas. Its per-scenario reading: Shelf is already still on the shipping path; for Hold,
  Automatic, Swipes and Scroll a Still ships with no change only where the governor stilled the
  region at one second, and otherwise needs fix round two.
- **Low, a moving gate figure.** One automatic case read 16.11% in one runner pass and 42.78% in
  the next, both under the 50% mark. It is for the ideas list.

It also corrected the PM seat's appendix item (7): the `__KICKOFF_HARNESS__` term is still in
`src/lib/decorationFrames.ts`. What changed is that the harness also needs `?candidates` under
`/tests/harness/`. The seat re-read lines 1 to 9 at 3:00 PM EST and agrees.

**Beni's rulings.** At about 3:00 PM EST, in the PM seat's session, on an AskUserQuestion card,
each with the seat's recommendation first:

| Question | Ruling |
|---|---|
| Sit the bench now, or have the sheet fixed first | Sit first: the sheet's correction and whatever any Still needs go into one fix round two, the last before Beni rules |
| Depth maps | Still |
| The remaining crossing pairs, wire and smoke details and the spine dim | Still |

Each phone scenario's Pass or Still, and the landing, wait for the sitting.

## Beni's iPhone sitting (Mon 30 Nov 2026, TZ=America/New_York)

Beni sat the bench at `2a147ff` on his iPhone in Safari 27.2 (the frozen user agent reads "iPhone
OS 18_7"), on the shipping path from 3:38 to 3:41 PM EST and on the candidate path from 3:43 to
3:46 PM EST. The PM seat read the figures from his screenshots, which stay outside the repo. The
model was not recorded, and the Low Power Mode run of Hold was not taken.

Every stamp is a whole millisecond (medians of 17), as Pass 1 read from WebKit's source. The
governor kept the layer in every run that mounts one: frames with a canvas were 1,789 of 1,791
(Hold), 2,758 of 2,761 (Automatic) and 464 of 539 (Swipes) on the shipping path.

| Scenario | Shipping | Candidates |
|---|---|---|
| Hold | Pass: p95 17 ms; 2 frames over 33.4 ms, worst 167 ms | Pass: p95 17 ms; none over 33.4 ms, worst 32 ms |
| Automatic | Miss: frames over 33.4 ms per crossing 2, 0, 0, 1, 1 (worst 43, 26, 27, 41, 36 ms); over 17.5 ms 3, 1, 1, 1, 1 | Miss: 0, 1, 1, 0, 0 over 33.4 ms (worst 33, 35, 34, 33, 32 ms); over 17.5 ms 2, 1, 1, 1, 1 |
| Swipes | Miss: one frame over 33.4 ms in each of the five swipes (worst 38 to 46 ms); over 17.5 ms 2 to 3 | Miss: the same, one per swipe (worst 39 to 41 ms); over 17.5 ms 2 to 4 |
| Scroll | Pass: p95 17 ms; none over 33.4 ms; canvas in 139 of 362 frames | Pass: p95 17 ms; none over 33.4 ms; two live canvases at the end |
| Shelf | Pass: no canvas (0 of 902), as designed | Pass: canvas in 900 of 902 frames |

On Shipping, both misses fail only the rule of zero frames over 33.4 ms per crossing: every
automatic crossing and every shipping swipe stayed within three frames over 17.5 ms. On
Candidates, the second swipe had four, so it also missed that allowance. On a whole-millisecond clock one dropped 60 Hz frame reads 33 or 34
ms, so the candidates' 34 and 35 ms frames are single drops, and the shipping path's 36 to 46 ms
frames are longer. The bench has no run with the layer absent, so the sitting does not say
whether PR 6's own crossing and swipe drop the same frames on this phone.

**Beni's rulings on the sitting.** At about 3:50 PM EST, in the PM seat's session, on an
AskUserQuestion card, each with the seat's recommendation first:

| Question | Ruling |
|---|---|
| Automatic and Swipes, which missed on both paths | Measure first: round two fixes the sheet and adds a bench path with the layer absent; Beni re-sits Automatic, Swipes and Hold with Low Power Mode, then rules Pass or Still with the cause known |
| Hold, Scroll and Shelf | Pass |

## Round two: the builder's last fix round (Mon 30 Nov 2026, TZ=America/New_York)

The PM seat wrote this at about 3:50 PM EST. It is fix round two, the last before Beni rules,
under his 29 Nov rulings. It carries Pass 2.5's medium finding (the sheet) and the measurement
Beni ruled. Pass 2.5's low finding (a gate figure that moves between runs) goes to the ideas list
with finding 4, not to this round.

Delivered in chat. This copy is the archive.

````text
You are PR 8's builder, Codex on gpt-6.2-astra at xhigh, in /Users/benicheni/code/kickoff-pr8 on codex/overhaul-pr8-decorative. You are either the session that built #412 and ran Pass 2, or a fresh session there on the same model and effort. If you are not, stop and say so. Put the model and effort on the first line of your comment.
FIRST: read this brief from its archive with git -C /Users/benicheni/code/kickoff-planner-v060 show claude/overhaul-pr8-brief:docs/design-overhaul-pr8-review-prompt.md (section "Round two"). That branch is local and unpushed. If the two differ, the archive wins. The same file's sections "Pass 2.5's result and Beni's rulings before the sitting" and "Beni's iPhone sitting" hold the figures and rulings this round rests on.
Kickoff PR #412 (overhaul PR 8: the decorative layer): fix round two, the last
SEATS. You own this round. Under Beni's 29 Nov rulings a cycle has at most two fix rounds; this is the second, and after it Beni rules. The PM seat (Claude Code, claude-opus-5-5) wrote this brief and checks the round before Beni re-sits. Beni holds the re-sit, Pass 3 and the word to merge.
READ. Pass 2.5's comment: https://github.com/BeniCheni/kickoff/pull/412#issuecomment-7288571908, above all its finding 1 and its table of what a Still means per scenario. The live #412 body and the sitting sheet at the tip. Run TZ=America/New_York date before dating anything.
PIN THE START. Pass 2.5 reported "Mergeable now" at 2a147fffa52131e192fffd04a1e578b77dcf56ff on base 60a772d2aa82e660bab8a4bd5734620174a8d3f5. Check your worktree, branch, HEAD, the remote head and base, and git status before you edit. Reconcile any movement out loud.
BENI'S RULINGS SINCE PASS 2. Record each in the body with its date and time, attributed to him. Mon 30 Nov, about 3:00 PM EST: Sit first (the sheet's correction and whatever the sitting needs go into this one round); depth maps Still; the remaining crossing pairs, wire and smoke details and the spine dim Still. About 3:50 PM EST, after the sitting: Hold, Scroll and Shelf Pass; Automatic and Swipes Measure first.
THE SITTING, for the body. Beni sat the bench at 2a147ff on his iPhone in Safari 27.2, shipping path 3:38 to 3:41 PM EST, candidates 3:43 to 3:46 PM EST. Every stamp was a whole millisecond (medians of 17). The governor kept the layer in every run that mounts one (shipping Hold 1,789 of 1,791 frames with a canvas, Automatic 2,758 of 2,761, Swipes 464 of 539). Hold, Scroll and Shelf passed on both paths. Automatic missed on both: frames over 33.4 ms per crossing were 2, 0, 0, 1, 1 on shipping (worst 43, 26, 27, 41, 36 ms) and 0, 1, 1, 0, 0 on candidates (worst 33, 35, 34, 33, 32 ms). Swipes missed on both: one frame over 33.4 ms in each of the five swipes (worst 38 to 46 ms shipping, 39 to 41 candidates). No crossing had more than three frames over 17.5 ms. Put this table in the body. Keep the private address, the screenshots and any device detail beyond "iPhone, Safari 27.2" out of the body and the comment.
WHAT THIS ROUND DOES. Three changes, nothing else.
1. A layer-off path on the bench. Add a third path, "Layer off", beside Shipping and Candidates: the production Poster with the decorative layer never mounted, so the Rack's rotation, crossing and swipe run exactly as PR 6 merged them (no canvas, no still stocks, no strong-effect ticket, no push, foil or torch). Gate it like the candidates path: only in the bench build and only under /tests/harness/, so that no shipped build can reach it. Prove that: the built Vite dist carries no new parameter or harness string, and in Next the gating defines are undefined. Prove the path is PR 6's: on the stepped clock at 390 and 1000, the layer-off Rack equals the base 60a772d state for state through 21 seconds and two crossings, and through five swipes from lift. Order the path menu Layer off, Shipping, Candidates.
2. Locate the long frames. For each crossing and each swipe, the bench reports the position of every frame over 33.4 ms: its index within the crossing and its milliseconds from the crossing's start (for a swipe, from the finger's lift). Add a result field naming what the decorative layer did in the run: "live", "stilled by the governor" (with the time it stilled) or "absent" (layer-off path, or a path that mounts nothing). Report pass for timing as now, and keep the decoration field separate from it. Keep every existing field.
3. Correct the sheet (Pass 2.5's finding 1). docs/design-overhaul-pr8-phone-sitting.md line 17 says "A shipping Miss keeps that scenario at its designed still"; nothing in the code does that. Say instead that the governor stills a region only from its first second, and that a later Miss keeps the decoration until Beni rules a Still. Tell the reader to read the new decoration field. Then give the re-sit as its own short section, in this order: Automatic on Layer off, then on Shipping, then on Layer off and Shipping again; Swipes the same way, four runs of five swipes; then Hold on Shipping with Low Power Mode on. Ask for a screenshot of each result and the iPhone model and iOS version from Settings.
Do not change the governor, the marks (17.5 ms and 33.4 ms), the gate, the layer's effects or anything that ships, beyond the gating that change 1 needs. If you find the cause of the long frames while doing this, report it with evidence and do not fix it: Beni rules after the re-sit.
FENCES. As the build brief and Pass 1.5: src/lib/lensSelectors.ts, urlCodecs.ts, useUrlState.ts, time.ts, schema.ts and clock.ts; src/data/; src/curated/; the fonts and their record; public/faces.css; the photographs, crops and records; every layout, size and position PRs 2 to 7 set; Moments below the band; the motion control's state, key and pre-paint read; the copy. The bench's own strings are harness-only and do not ship. Add no dependency. Never run npm run sync, and leave sync/scheduled alone. If a change needs a fenced file, stop and ask Beni through the PM seat.
VERIFICATION, GREEN AT EVERY COMMIT. At the root: npm run typecheck, npm test with real counts, build, build:single and build:offline, the offline scan and the --single scan. In web/: typecheck, test, build, check:client and check:css. Run the runner alone, once in report mode and once with --enforce. Because change 1 touches src/, repeat the 96 online motion-off cells and the refused-WebGL set against the base under the capture-noise rule (each build captured at least twice and compared with itself first), with scrollWidth === innerWidth in every cell. Run the desktop bench on all three paths at 1× for Automatic and Swipes, and say whether the layer-off path drops frames on the desk where Shipping does or does not.
COMMITS, THE BODY AND THE COMMENT. Commit as git -c user.name=Codex -c user.email=noreply@openai.com commit, one commit per change, each saying what changed, how you proved it and how you verified it. Stage explicit paths only. Push to codex/overhaul-pr8-decorative. Update the body: the rulings above with their times, the sitting table, Pass 2.5's two findings and their dispositions (finding 1 fixed here; the moving gate figure to the PM seat's ideas list), the three changes, and the open questions: Automatic and Swipes, each Pass or Still after the re-sit, and landing, Merge or Hold. Post one comment on #412 headed "Fix round two": the model and effort on the first line, the start pin, the three changes with their SHAs and proofs, the verification with real counts, what you could not verify, and the new tip. Keep the PR a draft. Do not approve, merge, tag, bump a version or deploy. Keep local paths, the private address and private material out of the body and the comment.
SERVERS AND HANDOFF. Rebuild and restart the head's bench on 7581 from kickoff-pr8 at your new tip so the re-sit runs it, and keep 7579, 7580 and the base's 7679 to 7681 up. Check each listener and its cwd with lsof. Leave every other session's folders and ports alone. End in chat with the comment's link, the new head SHA, the bench's private address, that the bench serves the new tip, and the live folders and ports you leave running and until when.
````

## Round two: the PM seat's check (Mon 30 Nov 2026, TZ=America/New_York)

Codex posted "Fix round two" on #412 at 4:54 PM EST. The draft tip is `dc5f4f0` on base `60a772d`,
three Codex commits on `2a147ff`, with `verify` green. The PM seat read the whole diff
(`git diff 2a147ff dc5f4f0`, 8 files, +104 / −17) between 4:57 and 5:00 PM EST.

| Change | What the code does | Check |
|---|---|---|
| Layer off, `62d4769` | `posterDecoration` in decorationFrames.ts is `onlineDecoration` unless the build defines `__KICKOFF_BENCH_CANDIDATES__` as true (bench mode only; Vite's other modes define it false), the path is under `/tests/harness/` and `layerOff` is in the query. It gates `<PosterDecoration />`, `stillCrossing`, the crossing CSS variables and the strong-ticket lookup. | Holds. Every decorative attribute the CSS keys on (`data-foil`, `data-glitch`, `--push`, `data-torch-ready`, `data-art-capable`, `data-still-crossing`, `data-art-crossing`) is set only by posterScene.ts, stillCrossing.ts or crossingArt.ts (`data-art-crossing`, a helper posterScene.ts creates only for a candidate Rack), and none runs on Layer off, so the online CSS section is inert. |
| Long frames, `062f93c` | Each crossing row gains `longFrames`: one-based index, duration and the frame's end in ms from the crossing's start (a MutationObserver on `data-crossing`) or from lift (`pointerup` timestamp), with `frameFromLift` on Swipes. `decoration` reads "stilled by the governor" with `governorStills`, "live" or "absent". | Holds. The governor's marks come from a bench-only wrapper (`tests/harness/benchScene.ts`) that a Vite alias swaps in only in bench mode and the dev server; production builds keep the ordinary import. `pass` is unchanged. |
| Sheet, `dc5f4f0` | Line 17's false sentence is gone. The sheet says the governor stills a region only from its first second and a later Miss keeps the decoration until Beni rules. It adds a Re-sit section with the nine runs in the brief's order and asks for the model and iOS version. | Holds. |

The PR body records the 3:00 and 3:50 PM rulings with times, the sitting table, both Pass 2.5
findings with dispositions, the three changes and the three open questions. Neither the body nor
the comment carries the private address, a local path or a device detail beyond "iPhone, Safari
27.2". The bench on 7581 serves the round-two build: its HTML, JavaScript and CSS hash the same as
the build in Codex's acceptance folder named for `dc5f4f0` (a docs-only commit over `062f93c`).
Listeners 7579 to 7581 run from kickoff-pr8 and 7679 to 7681 from kickoff-pr8-base.

Notes, none blocking the re-sit:

1. Layer off is PR 8's Rack with the switch off, not PR 6's file. Its rotation still runs through
   `nextFrame` (the shared frame clock) and the reworked `sync()`. Codex's stepped-clock check
   (1,261 states per width, plus five swipes) shows the same states as the base. The remaining
   difference is one frame-clock subscription in place of a bare `requestAnimationFrame`.
2. Next's client chunk carries the `layerOff` string, as it already carried `candidates`. The
   `layerOff` switch needs `__KICKOFF_BENCH_CANDIDATES__` true; the `candidates` switch needs it or
   `__KICKOFF_HARNESS__` true. Both also need a `/tests/harness/` path. Next defines neither flag
   and serves no such path. The brief asked only that the defines be undefined in Next, which holds.
3. Correction to "Beni's iPhone sitting" above. Its summary first said "No crossing exceeded three
   frames over 17.5 ms". That is true of every automatic crossing and of every shipping swipe (2 to
   3), but not of Candidates: its second swipe had 4 (Beni's screenshot, 3:44 PM). After #417's
   cold read the summary itself says so. The same sentence in the round-two brief stays as
   delivered. Candidates ships nothing, so no ruling changes. The PR body words it correctly
   ("Every automatic crossing").

## Beni's re-sit (Mon 30 Nov 2026, TZ=America/New_York)

Beni re-sat the bench at `dc5f4f0` on his iPhone in Safari 27.2 (the UA's frozen "iPhone OS 18_7";
Beni gives the OS as 27.2.1; no model recorded), from 6:44 to 7:01 PM EST, and shared 36
screenshots at 7:04 PM. The PM seat read them at 7:05 to 7:08 PM, with macOS text recognition
for every figure and the images themselves for the shipping Automatic run, the shipping swipe
run's footer and the Hold run. The battery icon is green in every run before Hold and yellow in
Hold, which shows Low Power Mode on only there. Two screenshots dated 6:55 PM sit in the first
layer-off swipe folder but are the footer of the first shipping swipe run: their last swipe
(22 frames, worst 46 ms, frame 1 at −83 ms) matches that run's last swipe, and they read "stilled
by the governor", which Layer off cannot.

**Automatic**, four runs in order. Every long frame on Shipping is frame 1 of a crossing, 3 or 4 ms
after it starts, in crossings 1 to 3. Layer off has none.

| Run | Time | Over 33.4 ms by crossing | Long frames | Worst | Result | Decoration |
|---|---|---|---|---|---|---|
| Layer off | 6:44 PM | 0, 0, 0, 0, 0 | none | 28 ms | pass | absent (0 of 2,763 samples with a canvas) |
| Shipping | 6:45 PM | 1, 1, 1, 0, 0 | frame 1 at +3, +3, +4 ms: 40, 39, 34 ms | 40 ms | miss | live (2,757 of 2,760) |
| Layer off | 6:47 PM | 0, 0, 0, 0, 0 | none | 30 ms | pass | absent (0 of 2,763) |
| Shipping | 6:49 PM | 1, 1, 1, 0, 0 | frame 1 at +3 ms each: 40, 40, 38 ms | 40 ms | miss | live (2,760 of 2,762) |

**Swipes**, four runs of five. The bench's swipe window opens at finger-down. On both paths almost
every swipe drops its first frame, the one that spans finger-down, 50 to 133 ms before lift
(`frameFromLift` −5 to −9). After lift, Shipping has no long frame and Layer off has two.

| Run | Time | Over 33.4 ms by swipe | Before lift (frame 1) | After lift | Most over 17.5 ms | Decoration |
|---|---|---|---|---|---|---|
| Layer off | 6:52 PM | 1, 2, 1, 2, 1 | all five: 44–46 ms | 35 ms at +31 ms and 34 ms at +38 ms (`frameFromLift` 1) | 4 | absent |
| Shipping | 6:54 PM | 1, 1, 1, 1, 1 | all five: 40–47 ms | none | 4 | stilled by the governor, rack at 1,024 ms (61 of 248 samples with a canvas) |
| Layer off | 6:56 PM | 1, 1, 1, 1, 1 | all five: 45–46 ms | none | 4 | absent |
| Shipping | 6:58 PM | 1, 1, 0, 1, 1 | four: 42–45 ms | none | 5 | stilled by the governor, rack at 1,054 ms (61 of 270) |

**Hold on Shipping, Low Power Mode on**, 7:01 PM: the governor stilled the Rack at 1,090 ms
(canvas in 26 of 619 samples). The median and p95 read 42 ms, so the phone ran at about 24 frames a
second. The run reads interrupted, with one 28,625 ms gap where Safari left the front, so its
timing verdict is void. The still came well before the gap.

**The PM seat's reading.**

1. Automatic: the miss is PR 8's. With the layer absent, PR 6's crossing drops no frame in ten
   crossings. With it live, crossings 1 to 3 drop one frame each (34 to 40 ms) at their first
   frame, the same in both runs. The likeliest source is work done as a crossing starts:
   `stillCrossing` mounting the still stocks, the strong-effect ticket and the canvas. The bench
   locates the frame but does not name the work in it, so that cause is unproven. Under the rule,
   a Still for Automatic needs a code change, and both fix rounds are spent, so Beni rules.
2. Swipes: the miss is not PR 8's. The dropped frame is the one that spans finger-down, and it
   comes at the same size with the layer absent. Beni's Scope ruling of 29 Nov measures a swipe
   from lift, not the reader's drag. From lift, Shipping drops nothing in ten swipes and Layer
   off drops two frames. In both shipping swipe runs the governor stilled the Rack at about one
   second, so this re-sit did not measure swipes with the layer live after that point. The first
   sitting did (464 of 539 samples with a canvas), but it recorded no frame positions, so where its
   38 to 46 ms frames fell is unknown.
3. Hold with Low Power Mode: the designed still appeared at 1,090 ms.
4. For the ideas list: (a) the bench counts the drag in a swipe's window, against the Scope ruling;
   (b) in both shipping swipe runs the governor stilled the Rack at about one second. The bench
   gives the region and time but not which intervals lifted the first second's p95 over 17.5 ms.
   One 46 ms frame among 17 ms frames does not (#417's cold read fed it to `firstSecond()`); a
   swipe begun within the first second, with its several frames over 17.5 ms, may. That wants
   measuring before the crossing-start follow-up.

**Beni's rulings.** At about 7:09 PM EST, in the PM seat's session, on an AskUserQuestion card,
each with the seat's recommendation first: Automatic **Pass, file a fix** (the dropped frame at
the start of crossings 1 to 3 is waived in #412, and a follow-up PR finds and fixes the work done
as a crossing starts, proven on the bench); Swipes **Pass** (the bench's counting of the drag goes
to the ideas list); landing **Merge** (squash into overhaul/second-edition after re-pinning the
head).

## The landing (Mon 30 Nov 2026, TZ=America/New_York)

At 7:10 PM EST the PM seat re-pinned #412: head `dc5f4f0` on base `60a772d`, both unchanged
since round two; `verify`, `tier`, `vercel-smoke` and both Vercel checks green; GitHub "clean". It
marked the PR ready and squash-merged it with `--match-head-commit dc5f4f0` as `237f148`
("Overhaul PR 8: the decorative layer (#412)"), with the squash body Pass 2.5 drafted and the
sitting outcome filled in. The squash's parent is `60a772d` and its tree, `0d93aed`, is the
head's tree. In a fresh folder at `237f148`, from 7:12 to 7:13 PM EST, these checks passed:

- root typecheck, 1,731 tests in 130 files, the hosted, single and offline builds, and both
  bundle scans;
- in `web/`, typecheck, 177 tests in 29 files, build, `check:client` (19 client files, 17
  markers) and `check:css`.

**What moved to later PRs.**

- A follow-up PR: the work done as an automatic crossing starts, which drops one frame on the
  iPhone in crossings 1 to 3 with the layer live (waived here by Beni's ruling).
- The follow-up Beni ruled Later: the two base motions over half a face (Pass 1's finding 4).
- The ideas list: the bench counts a swipe's drag, against the Scope ruling; why the governor
  stilled the Rack at about one second in both shipping swipe runs, which the bench does not yet
  show; Pass 2.5's moving gate figure.
