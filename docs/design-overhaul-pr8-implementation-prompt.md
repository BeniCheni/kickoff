# Kickoff design overhaul, PR 8: the decorative layer, the build brief (Sun 29 Nov 2026, TZ=America/New_York)

The Kickoff Overall Planner wrote this from the PM seat (Claude Code, `claude-opus-5-5` at `high`)
at about 10:00 AM EST on Sun 29 Nov 2026. It is based on a fresh read of `overhaul/second-edition`
at `60a772d` (PR 7b's squash) and `main` at `d7f7e6b` (#410).

**Beni's rulings this brief carries.**

- 17 Nov, the routing amendment ("Approve as drafted"): PR 8's builder is Beni's word, and the
  brief hands the builder PR 0's harness (`docs/design-overhaul-plan.md`, section 3).
- 28 Nov, about 5:55 PM EST, on the v0.6.0 estimate ("Yes, all seven"): Codex builds PR 8, after
  PR 7b. The estimate forecast Tier 3 and named a phone sitting for gap 20 as its dependency.
- 27 Nov, at #393's Pass 3: 220 ms for a tapped cover's growth (gap 21); "Yes", the title swap
  reads as one event (gap 19); APG, Resume and "Still, both" confirmed. Under "Still, both", the
  offline and single files ship the motion-off state and never rotate.
- 29 Nov, at #408 (PR 7b): "Later" sent the stale comment at `public/faces.css:21` to this brief,
  and "Merge, gap later" sent the evidence runner's split-text gap here.
- Handoff section 7: the Friday cover holds lightning and is never animated. The `slip-glow`
  shader stays fenced with the pay-out board (ruling D6; `docs/design/README.md`).

**What the PM seat read at `60a772d`.** Each line came from a command run in this session.

- `src/lib/rackRotation.ts` (79 lines) is PR 6's pure schedule with an injected time source:
  `FIRST_HOLD` 9000, `HOLD` 7000, `CROSS` 1800 and `SWAP` 1450. `src/lib/useRackRotation.ts`
  drives it with its own `requestAnimationFrame` and `setTimeout`, an `IntersectionObserver` and
  a `visibilitychange` listener. The only other `requestAnimationFrame` call under `src/` or
  `web/app/` is in `MomentsPage.tsx`, once, to move focus. No other module runs a frame loop.
- `src/lib/motion.ts` and `src/lib/useMotionController.ts` hold PR 2's motion control: the
  `kickoff-motion` key, the pre-paint read and the reduced-motion resolution.
- `tests/harness/` holds `states`, `table` and `moments` pages. `states.tsx` reads a `watch`
  parameter, which is PR 6's watch mode. No file in the harness, `scripts/` or `web/scripts/`
  has a bench mode. `web/scripts/evidence.mjs` says in its header that "the flash gate, the
  title-swap watch and the phone bench stay for the PRs that need them".
- `scripts/scan-offline-bundle.ts` has 22 markers plus three photograph markers. None names
  WebGL, a canvas context or shader source.
- `docs/design/shaders/` holds the spike's 14 WebGL 1 fragment shaders. `docs/design/LICENCE.md`
  puts them under the repository's MIT licence. `docs/design/README.md` says "The build will make
  its own shaders."
- `public/faces.css:21` says "Nothing renders either italic or Chakra Petch yet". #408's Pass 1
  measured both in the disk pages' computed styles.
- The version is `0.5.5`. PR 8 changes no version.

Delivered in chat. This copy is the archive.

````text
You are PR 8's builder, Codex on gpt-6.2-astra at xhigh, as the plan's seats table and the v0.6.0 estimate name. Confirm the model and effort from your own session record and put them on the first line of every PR comment. If your session runs another model, say so before you start, and go on. Your session may be rooted at /Users/benicheni/code. Work only in the folders this brief names.
FIRST: read this brief from its archive with git -C /Users/benicheni/code/kickoff-planner-v060 show claude/overhaul-pr8-brief:docs/design-overhaul-pr8-implementation-prompt.md. That branch is local and unpushed. If the two differ, the archive wins.
Kickoff overhaul PR 8: the decorative layer, into overhaul/second-edition
WHERE TO WORK. Make a fresh clone: git clone https://github.com/BeniCheni/kickoff.git /Users/benicheni/code/kickoff-pr8. Fetch overhaul/second-edition and confirm it is at 60a772d2aa82e660bab8a4bd5734620174a8d3f5 (PR 7b's squash). If it has moved, say so and build on the new tip. Create codex/overhaul-pr8-decorative from it. Add a detached base worktree at the same SHA as /Users/benicheni/code/kickoff-pr8-base. Run npm ci at the root and in web/ of each. Your PR 7b servers may still hold 7576 to 7578 and 7676 to 7678, and Pass 2.5's servers hold 7594 to 7596. Leave every one of them alone. Put your head's servers on 7579 (Vite preview), 7580 (Next) and 7581 (harness), and the base's on 7679 to 7681. Check each port is free, and each listener's cwd with lsof, before any browser claim. Keep receipts under /Users/benicheni/code/kickoff-receipts/pr8-build/. Leave every other folder alone. gh, clone, fetch, push and listening on ports need the Bash sandbox off.
READ. AGENTS.md, CLAUDE.md, .claude/rules/design-system.md and .claude/rules/sync.md. The handoff, docs/design/5-handoff/second-edition-handoff.md: section 8 entire (the effects table, the automatic crossing, the first nine seconds, the amendments, "Not measured") and section 7's note on the Friday cover, with board 17 (docs/design/5-handoff/17-B9-motion.webp). docs/design-overhaul-plan.md: section 3's PR 8 row and evidence line, section 5 entire, section 8.3's PR 8 row, and risks 1, 2, 3, 15 and 16 in 10.1. docs/design-overhaul-pr6-review-prompt.md: Pass 3, and the "Still, both" ruling in Pass 1.5. docs/design/README.md's shaders section and docs/design/LICENCE.md. Then src/lib/rackRotation.ts, useRackRotation.ts, motion.ts and useMotionController.ts, src/components/MotionControl.tsx, PosterRack.tsx, BookCover.tsx, the part opener, the shelf, the Table's foot and the Next shell, scripts/themeBootstrap.ts, scripts/scan-offline-bundle.ts, vite.config.ts (the single and offline modes), tests/harness/ and web/scripts/evidence.mjs. The spike's shaders are in docs/design/shaders/: read them as reference. Run TZ=America/New_York date before dating anything.
THE GOAL. The handoff's section 8 effects, built on top of the stills PRs 2 to 7 drew: one clock; a strong-effect scheduler; the canvases and their shaders (fog, rift, the push-in and depth, drip, burst, blood pool, smoulder and rim fire, vapour and smoke, the crossing's burn and develop, shake); the CSS effects (the foil sweep, the spine glitch, the torch); a runtime governor; and the flash gate's measurement. With motion off, every page is PR 7's, pixel for pixel. The decorative layer mounts after first paint, and only when all four of plan 5.1's conditions hold: motion is on, the region is in view, the tab is visible, and the layer is supported and inside its budget. Every failure ends on the designed still.
WHAT MUST STAY TRUE. (a) Motion off is PR 7's page. With the control off, with reduced motion, without WebGL, after a lost context and in a tab that is hidden, every cell equals the base's. (b) Text and digits are live type above the canvas, never pixels in it (D8). A canvas is aria-hidden, takes no pointer events, and draws no data: no team, time, score, count or date. Every data-honesty assertion holds unweakened. (c) The motion control's contract from PR 2 and the Rack's contract from PR 6 are unchanged: the stored key, the pre-paint read, Stop as the control's mirror, APG and Resume, the 9 s, 7 s and 1.8 s schedule, the 1.45 s swap, the 220 ms growth and its focus move. PR 6's and PR 2's tests stay as they are. (d) "Still, both": the offline and single files ship the motion-off state. They carry no canvas, no WebGL call and no shader source. (e) WCAG 2.3.1 (plan 5.2's flash gate): no window with more than three opposing pairs a second over a 341 × 256 px area; no opposing pair involving saturated red; the handoff's third-of-a-second rule for every face. The Friday cover is never animated. (f) Plan 5.2's rules: at most one canvas per visible region, one pipeline, never more than four live contexts, a context released when its region leaves view, and on webglcontextlost the still shows and the layer stops. (g) The state budget is unchanged: 150, 180 and 220 ms. (h) No dependency: raw WebGL, no three.js, GSAP or carousel library (docs/design-overhaul-proposal.md:863-865). The spike's shaders are a reference. Write your own, as docs/design/README.md says, and never ship slip-glow.
WHAT YOU MUST SETTLE, and put in the PR body as a short table each. First, WebGL 1 or 2, with the reason (plan 5.2 recommends 1 unless a shader needs more). Second, which handoff effects ship as canvas, which as CSS, and which you leave as their still in this PR, with the reason for each. An effect you leave still is a finding for Beni, not a silent omission. Third, how the one clock relates to PR 6's rotation: plan 5.2 asks for one requestAnimationFrame loop and PR 6 built its schedule so this PR's clock can drive it. Either move useRackRotation onto the one clock with PR 6's tests unchanged, or keep it apart and say why the page still has one loop. Fourth, the governor's budget and how a canvas measures its first second (plan 5.3: over budget, it stops and leaves the still for the visit, and nothing is stored). Fifth, how the disk builds keep the layer out (a build-time define, as PR 7 did for photographs, or another way) and the scan markers that prove it.
THE BENCH AND THE PHONE (gap 20). The plan says the harness "gains ... a bench mode in PR 8" (5.3). PR 0 left the states harness and the runner; neither has a bench mode, so it is yours to add, unshipped, beside PR 6's watch mode. It runs plan 5.3's five scenarios (a 30-second hold on the Rack, five automatic crossings, five swiped crossings, a scroll down the Poster through both openers, fifteen seconds of the shelf), times frames from the callback's own timestamp, and reports the median, the 95th percentile, the worst frame, frames over 16.7 and 33.4 ms, the device, the browser, and Low Power Mode if the page can tell. Neither vendor can hold a phone, so Beni runs it. Make it reachable from his iPhone on current Safari (the PR's Vercel preview, or a server you bind for the sitting and name), and give him a one-page sitting sheet: the URL, what to tap, and the numbers to read back. The pass marks are plan 5.3's proposals: hold and scroll at or under 16.7 ms at the 95th percentile; a crossing with no frame over 33.4 ms and at most three over 16.7 ms; a scenario that fails ships as its still. Run every scenario yourself in desktop Chromium first, with and without CPU throttling, and report those numbers. A desk number is not a phone number. Say so in the body.
PROOF. (1) Stills: the 96 cells at 360, 375, 390 and 1000, both apps, lenses and themes, all three tabs, with motion off, and the offline cells, compared pixel for pixel against the base. Capture each build at least twice and compare it with itself first: headless Chrome's disk captures flip between two raster states within one build, so a cell tells builds apart only if no capture of one equals any capture of the other. (2) Stops: the runner asserts that a hidden tab and an off-screen region each stop the clock, that pressing the control leaves two captures two seconds apart identical, and that reduced motion starts nothing. (3) Failure: WebGL refused, and a forced webglcontextlost, each leave the designed still with no console error. (4) Contexts: the runner counts live WebGL contexts through one full scroll of the Poster, twice, and fails over four. (5) The flash gate: plan 5.2's method in the harness, the clock stepped a sixtieth of a second through each crossing, with the report per third-of-a-second window and per 341 × 256 px area, and the pass mark. Show it fail on a deliberately harsh variant. (6) Contrast: text over every canvas and over the foil sampled at its worst frame, the foil's fallback colour measured as the contrast colour, and the torch pool's ground (plan 8.3; PR 1's finding 13). (7) Weight: JavaScript and shader bytes added per app and per tab, and the disk files' bytes against the base (they should not grow). (8) The timeline: the first nine seconds as the handoff states them, measured in the DOM and on the clock. (9) The runner's --enforce run green.
TWO CARRIES FROM PR 7B. (i) public/faces.css:21 says "Nothing renders either italic or Chakra Petch yet". #408's Pass 1 measured both on the disk pages. Correct the comment to what renders, and change nothing else in that file. (ii) The runner's drawn-text check (assertBundledDrawnText in web/scripts/evidence.mjs) misses a scanned string drawn as two adjacent text nodes. #408's Pass 2.5 split the venue that way in an Oswald span, and every check still passed while Ş and ğ fell to a system font. Also match each element's joined inline text, and show that mutation red and the unmutated run green.
FENCES. Not yours: src/lib/lensSelectors.ts, urlCodecs.ts, useUrlState.ts, time.ts, schema.ts and clock.ts; src/data/; src/curated/; the fonts and their record; public/faces.css beyond the one comment; the photographs, their crops and records; every layout, size and position PRs 2 to 7 set; Moments below the band (D5); the motion control's state, key and pre-paint read (read them, never change them); the copy. A new user-facing string (an accessible name, say) goes in the body as a proposal for Beni and is not shipped until he approves it. Add no dependency. Never run npm run sync, and leave sync/scheduled alone. Every new file under src/components/ joins the @source list in web/app/globals.css and the expected list in web/scripts/check-css.mjs, and web/src-allowlist.mjs if web/ imports it. If the work needs a fenced file, stop and ask Beni through the PM seat.
VERIFICATION, GREEN AT EVERY COMMIT. At the root: npm run typecheck, npm test with real counts, build, build:single and build:offline, the offline scan and the --single scan. In web/: typecheck, test, build, check:client and check:css. Run the runner with --enforce. Test the clock, the scheduler and the governor in the node project with an injected time source, and each mounting rule under the dom rig (tests/dom/rig.ts). Browser-verify every surface the layer touches at 360, 375, 390 and 1000, both lenses and themes, with motion on and off, scrollWidth === innerWidth, and the viewport set before every capture.
COMMITS AND THE PR. Commit as git -c user.name=Codex -c user.email=noreply@openai.com commit, in small commits that each say what changed, how you proved it and how you verified it. Stage explicit paths only. Push codex/overhaul-pr8-decorative and open a draft PR into overhaul/second-edition titled "Overhaul PR 8: the decorative layer". The body gives: the tier and the files that set it; the five tables you settled; the bench's desk numbers and the sitting sheet's link; the flash gate's report; the stills comparison; the weight; Beni's rulings with their dates; every new string proposed; what you could not verify; and the open questions as one-word choices. Do not mark it ready, approve, merge, tag, bump a version or deploy. Keep local paths and private material out of the public body.
HANDOFF. End in chat with the PR link, the head SHA, the tier, the sitting sheet's link, and the live folders and ports you leave running and until when. The PM seat writes the Pass 0 brief from the PR. A fresh Claude Code session on claude-fable-5-2 at xhigh sits Pass 1, report-only. You own Pass 2 and every fix round. A fresh Claude Code session on claude-opus-5-5 sits Pass 2.5. Beni's phone sitting and his word merge.
````

## Between build and PR: the swipe gate's scope (Sun 29 Nov 2026, TZ=America/New_York)

**Codex's stop.** Before pushing, Codex stopped at the PR 6 fence and asked for **Redesign** or
**Hold**. Its enforcing runner failed all five reader-driven swipes on must (e)'s "no opposing pair
involving saturated red", and so did the unchanged PR 7b base at `60a772d`, with zero canvases.
Dragging a cover carries its red publisher foot and its light letters through the same pixels: one
pixel at 390 × 844 went from RGB (235, 215, 203) to (178, 18, 27) to (230, 198, 188) over 14 px of
travel. Each gesture counted 10,558 to 14,076 saturated-red pixel pairs. All 16 automatic-crossing
cases passed with zero red pairs, and the deliberately harsh variant failed.

**The PM seat's reading.** The fault is in the gate as this brief worded it, not in PR 6's swipe.
Plan 5.2 measures the gate by stepping the clock through a crossing, which is motion the page
drives. WCAG 2.3.1 counts a red flash over an area (about 341 × 256 px) and more than three times a
second. Content that follows the reader's finger is the reader's own motion, as in a scroll, and a
per-pixel rule fails any page that moves red past light.

**Beni's ruling.** At about 11:07 AM EST, in the PM seat's session: **Scope**.

Delivered in chat. This copy is the archive.

````text
Beni rules Scope on PR 8's swipe gate (Sun 29 Nov 2026, about 11:07 AM EST, in the PM seat's session). It replaces must (e) of the build brief for this PR. Record it in the body with that date and word.
WHAT THE GATE MEASURES. Every motion the page drives: each automatic crossing, each decorative effect, and a swiped crossing from the moment the finger lifts until the Rack settles. Content that follows the reader's finger during a drag is the reader's own motion, like a scroll, and is not measured. PR 6's swipe, its drag, the cover's live ink and its red publisher foot stay as merged. Do not redesign them.
THE MARKS, unchanged except for how red is counted. (1) No third-of-a-second window with more than three opposing pairs over a 341 × 256 px area. (2) A red flash is counted the same way, over that area, and the mark for red is zero: no window in which saturated-red opposing transitions cover a 341 × 256 px area. A single pixel's red transition is not counted on its own. (3) The handoff's rule for every face: a change of 10% or more across most of a face takes at least a third of a second. (4) The handoff's stricter rule stays for the decorative layer: no effect you add animates saturated red's luminance at all, so saturated red never flickers. Show that with a test or the harness, effect by effect. (5) The Friday cover is never animated.
PROVE IT. Re-run the five swipes in the enforcing runner with the gate measuring from release, on the base and on your head, and give the per-window figures. Keep the five drags' per-pixel counts in the receipt as evidence, labelled as unmeasured reader motion. Re-run the 16 automatic cases and the harsh variant under the area rule: the cases pass and the variant fails. Say in the body, in one line, that the gate's scope follows Beni's ruling and why.
UNCHANGED. Every other must, fence and proof in the build brief. The desktop timing misses (the automatic crossing at both speeds, scroll and shelf at 4×) stay open for Beni's iPhone sitting. Under plan 5.3, a scenario that fails on the phone ships as its still. Then finish the first-nine-seconds proof, the full enforcing pass and the sitting sheet, commit, push and open the draft PR as the brief says.
````

## Between build and PR: the half-face rule (Sun 29 Nov 2026, TZ=America/New_York)

**Codex's stop.** After Scope, Codex asked whether to keep the half-face rule's per-window
calculation, offering **Retain pre-window coverage** or **Use common frame pairs**. On the PR 7b
base after lift, 58.96–65.28% of the centre face's screen pixels changed by 0.10 or more somewhere
within one window, but no single pair of frames differed by more than 37.15%.

**The PM seat's reading,** at about 11:37 AM EST. The handoff's rule is about how fast a face
changes as a whole, so the test takes any two frames less than a third of a second apart. The
union of pixels that changed anywhere in the window counts a sliding edge as the whole face
changing: that is motion, not flashing, the per-pixel red count's mistake on a smaller scale.
Keeping the union would fail PR 6's merged swipe again, which Scope had just kept as merged. The
guard is that the gate must still be able to fail.

**Beni's ruling,** Sun 29 Nov: **Use common frame pairs**. The word was given outside the PM
seat's session. #412's body records it with that date, and Codex's commit `43dc7e1` (12:09 PM)
implements it.

Delivered in chat by the PM seat. This copy is the archive.

````text
Beni rules "Use common frame pairs" for the half-face rule (Sun 29 Nov 2026, in the PM seat's session). The handoff's rule is that a change of 10% or more in relative luminance across most of a face takes at least a third of a second. Measure it as: for every pair of frames less than a third of a second apart (every pair in the window, not only neighbouring frames), the share of the face's screen pixels whose relative luminance differs by 10% or more between those two frames. Fail when that share exceeds half the face. Do not take the union of pixels that changed anywhere in the window: that counts a sliding edge as the whole face changing, which is motion, not flashing. Keep the per-window union as evidence in the receipt beside the new figure, labelled as such. Prove the gate still bites: under the new calculation the harsh variant fails, the 16 automatic cases pass, and the five swipes from release give their maximum pair share on base and head. Record this ruling in the body with its date, next to Scope.
````

The block says "in the PM seat's session" because it was drafted before Beni's word. Per the
#407 and #410 precedent the block stays verbatim, and this note is the correction.

## The merge (Mon 30 Nov 2026, TZ=America/New_York)

Codex built this brief as #412, "Overhaul PR 8: the decorative layer". After Pass 1, Pass 2, Pass
2.5, a second fix round and two iPhone sittings, Beni ruled Merge at about 7:09 PM EST, and the PM
seat squash-merged it into `overhaul/second-edition` at 7:10 PM EST as `237f148`, head-pinned to
`dc5f4f0`. The review record, the rulings and the landing's checks are in
`design-overhaul-pr8-review-prompt.md`.
