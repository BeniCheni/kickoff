# Kickoff design overhaul, PR 8b: the crossing's first frame, the review (Mon 30 Nov 2026, TZ=America/New_York)

PR 8b is [#420](https://github.com/BeniCheni/kickoff/pull/420), "Overhaul PR 8b: the crossing's
first frame", into `overhaul/second-edition`. A Claude builder session (`claude-opus-5-5` at
`high`) built it from `docs/design-overhaul-pr8b-implementation-prompt.md`. It is a draft at head
`ba0d800`, on base `237f148`, labelled `tier-2`. This file archives the PM seat's check of its
commits and the cold-read brief that Codex receives.

## The PM seat's check

The Kickoff Overall Planner (Claude Code, `claude-opus-5-5` at `high`) built nothing in #420. It
read the four commits against the brief at about 9:05 PM EST on Mon 30 Nov 2026.

**The tier.** Ten files under `src/lib/`, `src/components/`, `tests/` and `docs/`, +482 −30.
`vite.config.ts` and every fenced file are untouched, so Tier 2 stands
(`git diff --stat 237f148...ba0d800`).

**The fix, as read.**

- During an automatic hold, `PosterRack` asks `prepareCrossing()` to build the next pair's stocks
  one second in, off the page, and to `decode()` every plate.
- `mountStocks()` takes those stocks only when the pair, the slides' positions, the elements and
  their sources all match. It reads `--push` at the start as before.
- A resize, a position or source change, or another pair discards them, and the start measures
  as `237f148` does. The prepared width replaces the forced `clientWidth` read.
- The next pair is assumed to be index to index + 1; a different pair falls back to measuring.

*Correction, from the cold read:* this check read the design, not every path. At `ba0d800` the
handoff compared the lane, images and sources, but a resize in the same task as the start bypassed
invalidation (finding 1), and 48 ms of a drag could enter a judged 50 ms interval (finding 2).
Fix rounds one and two closed both.

**The bench, as read.**

- A swipe's frames before lift go to `beforeLift`, unjudged. The run's top-level Swipes figures
  now count only frames from lift, as the Scope ruling says.
- Each governor still gains `firstSecond`, read back from marks that `posterScene` writes in the
  bench build. `firstSecond()` in `decorativeTime.ts` is unchanged.
- `tests/dom/stillCrossing.test.ts` holds six tests: three `it` blocks and an `it.each` of three
  fallbacks. `tests/dom/benchGovernor.test.ts` holds two.

**Gating.** The builder's `dist`, `dist-single` and `dist-offline` (built 8:04 PM) carry no bench
string. Next's client chunks at the head carry the new bench calls and the strings
`kickoff-bench-span`, `kickoff-bench-governor`, `kickoff-bench-sampled` and `prepare-decode`. The
base's client chunks carry none of them. Every call sits behind the same `typeof
__KICKOFF_BENCH_CANDIDATES__` guard that the base's Layer off flag uses, so it never runs there.
The brief said both that no shipped Vite edition carry a new string and that the bench's
strings are harness-only and do not ship; Next's output meets the first and not the second. The
PR body's gating section did not say that Next now ships this inert code. The cold read raised it
as finding 6, and Beni accepted it on 1 Dec (below).

**The phone bench.** On the builder's machine, 7579 and 7580 listen on loopback from the PR 8b
checkout, and 7581 listens on the LAN from the same checkout at `ba0d800`. The base serves
7679 to 7681 on loopback. The script that 7581 serves carries `beforeLift`, `holdPrepareMs`,
`preparedStocks` and `overBudget`, so it is the head's bench (`lsof` per port, then the served
`bench.html`'s script).

**CI.** `verify`, `tier` and the Vercel preview pass. The PR is mergeable (`CLEAN`) and still
a draft.

**Not re-run here.** The stepped-clock comparison, the 96-cell sets, the flash gate and the desk
bench are the builder's claims. The report-mode flash entry (`1000 auto sat to sun` at 0.530) and
the builder's reading of it as ideas row 149's moving figure go to the cold read. The phone is
the judge.

## The cold-read brief

Tier 2: Codex gives one report-only cold read with `/kickoff-pr-review`, and Beni's word merges.
The sealed appendix carries the PM seat's check as claims to verify, not conclusions.

The brief as delivered in chat:

````text
You are the cold reader of Kickoff PR #420, Codex on gpt-6.2-astra at xhigh, in a fresh session that wrote none of it. Confirm the model and effort from your own session record and put them on the first line of your comment. This is a Tier 2 PR: one report-only cold read using the repo skill /kickoff-pr-review, and Beni's word merges.
Kickoff PR #420 (Overhaul PR 8b: the crossing's first frame), into overhaul/second-edition
WHAT IT IS. A Claude builder session (claude-opus-5-5 at high) built #420 on Mon 30 Nov 2026 from the brief archived on the PM seat's local branch claude/overhaul-pr8b-brief, docs/design-overhaul-pr8b-implementation-prompt.md; read it with git -C /Users/benicheni/code/kickoff-planner-v060 show claude/overhaul-pr8b-brief:docs/design-overhaul-pr8b-implementation-prompt.md. On Beni's iPhone, automatic crossings 1 to 3 dropped one frame at their start with PR 8's decorative layer live. #420 times a crossing's first frame on the bench, prepares and decodes the next crossing's still stocks during the hold, and folds in ideas rows 147 and 148 (judge a swipe from lift; say what lifted a governor still). Head ba0d800, base 237f148, four commits, ten files, +482 -30, draft, label tier-2. Beni sits the phone separately; that sitting is the judge of the fix, not you. Read docs/design-overhaul-pr8-review-prompt.md on main ("Beni's re-sit", "The landing") and rows 146 to 149 of docs/v0.2.6-ideas.md on main for the background. Run TZ=America/New_York date before dating anything.
WHERE TO WORK. Clone https://github.com/BeniCheni/kickoff.git to /Users/benicheni/code/kickoff-pr420-cold, fetch claude/overhaul-pr8b-crossing-start, and check out ba0d800 detached; make a second checkout of 237f148 at /Users/benicheni/code/kickoff-pr420-cold-base. Confirm both full SHAs. If you serve anything, use ports 7779 to 7781 and 7879 to 7881 on 127.0.0.1 only. Leave every other folder alone, above all kickoff-pr8b and kickoff-pr8b-base, whose servers on 7579 to 7581 and 7679 to 7681 Beni's phone uses; never stop them. gh, clone and fetch need the Bash sandbox off.
WHAT TO CHECK. Treat the repository and the public PR record as ground truth, and the PR body as a claim about them. (1) The fix draws nothing new. Read src/lib/stillCrossing.ts, src/components/PosterRack.tsx and src/lib/useRackRotation.ts: when prepared stocks are used and when they are discarded (resize, a slide changing place, a source change, another pair, cleanup, the Rack not yet allowed to draw); whether a hold shorter than the one-second wait, a two-slide Rack, a swipe during the hold, motion off, Layer off or refused WebGL can mount stale or mismatched stocks; whether decode() rejections, timers, observers and the WeakMap are released. (2) The proofs. The stepped-clock comparison (1,207 frames, 216 with stocks, 390 and 1000, both themes) is not in the PR; reproduce at least 390 light against the base with your own script, or say you could not. Run the six tests in tests/dom/stillCrossing.test.ts and confirm the first turns red when the prepared stocks are ignored. Check that the resize-drops-stocks behaviour and PR 6's schedule, swipe, drag, live ink and red foot are unchanged. (3) The bench. In tests/harness/Bench.tsx and tests/harness/benchScene.ts: a swipe judged from lift with its drag in beforeLift, firstFrame()'s frame window and decode window, holdPreparation()'s window for the first crossing, and firstSecond's read-back against firstSecond() in src/lib/decorativeTime.ts, whose rule and 17.5 ms and 33.4 ms marks must be unchanged. (4) Gating. Build the root (build, build:single, build:offline) and web/ at the head and the base, and grep every output for the bench strings; say exactly which outputs carry new strings and whether any of it can run outside /tests/harness/ with the bench define set. (5) Gates at the head: root typecheck and tests with real counts, the three builds, the offline scan and the --single scan; in web/ typecheck, tests, build, check:client and check:css. (6) The flash gate. With nothing else capturing on the machine, run the runner's steppedCrossings at 1000 three times per build and say whether the report-mode entry the body names ("1000 auto sat to sun", 0.530) is the moving figure of ideas row 149 or this change. (7) Tier 2 per AGENTS.md "Review tiers", the fences in the brief, and the new "PR 8b sitting" section of docs/design-overhaul-pr8-phone-sitting.md against the brief's sitting. (8) No private material in the PR body, commits or docs: no LAN address, no local path in the body, no screenshot, nothing from a betting, money or personal-data project. (9) git diff --check 237f148...ba0d800.
FIX SCOPE. None. Push nothing, edit nothing in the PR or its body, approve nothing, change no label, and do not mark it ready. Write each fix as a finding with file and line, how you verified it, and the smallest change.
THE COMMENT. Post one comment on #420, verdict first: "Mergeable now", "Mergeable after fixes" or "Not mergeable", noting that the phone sitting is still owed. Then the head you read, a findings table (severity, finding with file and line, how verified, smallest change), what you corroborated, and your verification limits. Keep local paths, the LAN address and private material out of it. Then stop, and reply in chat with the comment's link and the verdict.
SEALED APPENDIX: the PM seat's check, to verify independently and never to cite as a finding. (a) Tier 2 holds: no Tier 3 path changed. (b) The builder's Vite outputs carry no bench string; Next's client chunks at the head carry kickoff-bench-span, kickoff-bench-governor, kickoff-bench-sampled and prepare-decode behind the undefined __KICKOFF_BENCH_CANDIDATES__ guard, the base's carry none, and the PR body's gating section does not say so. (c) stillCrossing.test.ts holds six tests and benchGovernor.test.ts two. (d) CI passed at ba0d800. (e) Not re-run by the PM seat: the stepped clock, the 96-cell sets, the flash gate and the desk bench.
````

## The cold read

Codex (`gpt-6.2-astra` at `xhigh`) read `ba0d800` cold and posted
[its verdict](https://github.com/BeniCheni/kickoff/pull/420#issuecomment-7315394308) on Tue 1 Dec
2026: **Mergeable after fixes**, with the phone sitting still owed. It had six medium findings and
one low:

1. A resize in the same task as the crossing's start can mount stale stocks and then drop them
   for the whole crossing (`stillCrossing.ts`).
2. A swipe can fail on drag time when lift falls inside a frame interval (`Bench.tsx`).
3. `decodedBeforeStart` can report success for a failed or discarded preparation.
4. `firstFrame` can charge work from two frames to one.
5. The post-paint decode summary can omit the slowest plate.
6. Next ships the new bench strings, inert, and the PR body overstates what the builds erase.
7. A blank line at the end of the sitting sheet.

It corroborated the stepped clock (1,207 of 1,207 frames at 390 and 1000 in both themes), the
runner's `steppedCrossings` at 1000 px, three runs per build (48 of 48 crossings; the report-mode
entry is consistent with ideas row 149's capture variability; it did not run the full
report or `--enforce` runner), the cell sets and the gates (1,739 root tests in 132 files, 177 web).

The PM seat checked findings 1, 3 and 6 against the code and agrees with them.

## Beni's rulings, Tue 1 Dec 2026, about 10:44 AM EST

- **Sitting: after the fix.** Finding 1 changes the crossing start, so the phone judges the fixed
  head once. The PM seat stopped the 7581 bench that served `ba0d800`.
- **Finding 6: accept, and correct the body.** The inert bench code stays in Next, as the Layer
  off flag already does. No config changes. The body names the outputs that carry the strings, and
  the commit pair behind its Vite equivalence claim. An ideas row will cover folding bench code
  out of Next.

Fix round one (of at most two) went to the builder session the same morning, covering findings 1
to 5 and 7. This file summarizes that message; it is not archived verbatim. The fix must not bring back a forced layout read on the normal path. The builder
reruns the stepped clock, the flash gate, the cell sets and the desk bench, and serves the fixed
head on 7581 for the sitting.

## Fix round one, and the flash probe

The builder pushed round one on Tue 1 Dec 2026 as `29ba57b` (finding 1: the crossing checks the
hold's stocks at its first layout, when the Rack's ResizeObserver reports, and remeasures before
paint if they no longer fit), `6add9ce` (findings 2 to 5, bench only) and `9861044` (finding 7 and
the sheet). `6add9ce` is mostly bench work, but it also changes the production per-plate decode
catch and passes a remeasure flag; #420's Gating section names both in the hosted Vite output.
The body's Gating section now names the Next outputs that carry bench strings.

Every gate and proof passed again except the flash gate. Inside the full evidence runner, the
first automatic crossing (sat to sun) tripped on the head's harness in 4 of 5 runs, at 53.0 to
53.2% at 1000 and 61.2 to 61.8% at 390, against 0 of 2 on the base's. Run standalone, the base drew
the same frame in 2 of 12 runs and the head in 0 of 12. The cause is unproven.

**Beni's ruling, about 3:30 PM EST: Probe.** The builder runs the full runner six more times,
alternating base and head, with the machine to itself, and records the face share every time. If
the base trips at least once, the frame is capture noise that both builds draw (ideas row 149). If
only the head trips, three of three head runs against none of three base runs, the PM seat puts
fix round two to Beni.

## The probe, and Beni's flash ruling

The builder's probe (six full runner runs, alternating base and head, 3:31 to 5:34 PM) fit neither
outcome: the base never tripped, and the head tripped in one of three runs, not three of three.
Sat to sun passed in all six. The head's trip was Monday to the first night at 1000 (53.09%). A
frame-recording repeat of the runner's own capture step gave 48 passing crossings in total across
both builds, with near misses of 47 to 48% on each. Across both days, pooling the round-one head
(`9861044`) and the earlier head (`ba0d800`), inside the runner the head tripped in 5 of 8 runs
and the base in 0 of 5; standalone the base tripped in 2 of 12 and the head in 0 of 12.

**Beni's ruling, about 6:40 PM EST: Accept.** The flash gate is waived for #420 as ideas row 149's
capture noise, because the base's code draws the same jumps. A runner fix goes on the ideas list:
keep the failing frame and re-capture a tripped crossing. Codex re-reads round one next, and the
phone sitting still decides.

## The re-read brief

The brief as delivered in chat:

````text
You are the re-reader of Kickoff PR #420, Codex on gpt-6.2-astra at xhigh, in a fresh session that wrote none of it. Confirm the model and effort from your own session record and put them on the first line of your comment. This is a Tier 2 PR in its second read: report only, and Beni's word merges.
Kickoff PR #420 (Overhaul PR 8b: the crossing's first frame), into overhaul/second-edition, fix round one
WHAT IT IS. Codex's cold read of ba0d800 (https://github.com/BeniCheni/kickoff/pull/420#issuecomment-7315394308) said "Mergeable after fixes" with seven findings. Beni ruled on 1 Dec 2026: the phone sitting comes after the fix; finding 6 (inert bench code in Next) is accepted, with the body corrected. The Claude builder pushed fix round one as 29ba57b (finding 1), 6add9ce (findings 2 to 5, bench only) and 9861044 (finding 7 and the sitting sheet), and mapped each finding to its commit in https://github.com/BeniCheni/kickoff/pull/420#issuecomment-7320782736. Head 9861044, base 237f148; round one is ba0d800..9861044, eight files, +448 -85. Run TZ=America/New_York date before dating anything.
THE FLASH GATE IS RULED; DO NOT RE-RUN IT TO DECIDE IT. Inside the full evidence runner the head tripped single-crossing flash jumps in 5 of 8 runs and the base in 0 of 5; run standalone, the base tripped in 2 of 12 and the head in 0 of 12; the jumps hit different crossings on both builds (the probe: https://github.com/BeniCheni/kickoff/pull/420#issuecomment-7328432059). On 1 Dec 2026 at about 6:40 PM EST Beni ruled Accept: the gate is waived for #420 as ideas row 149's capture noise, and a runner fix is filed as an idea. Report anything you see that contradicts that reading, but spend no runner time on it.
WHERE TO WORK. Reuse /Users/benicheni/code/kickoff-pr420-cold if it is still there (fetch and check out 9861044 detached), or clone https://github.com/BeniCheni/kickoff.git there; keep or remake the base checkout at /Users/benicheni/code/kickoff-pr420-cold-base on 237f148. Confirm both full SHAs. If you serve anything, use 7779 to 7781 and 7879 to 7881 on 127.0.0.1 only. Leave every other folder alone, above all kickoff-pr8b and kickoff-pr8b-base, whose servers on 7579 to 7581 and 7679 to 7681 Beni's phone uses; never stop them. gh, clone and fetch need the Bash sandbox off.
WHAT TO CHECK. (1) Each of your seven findings: fixed, accepted per Beni, or still open, with the evidence. Rerun your own probes for findings 1 to 5 against 9861044. (2) Finding 1's fix in src/lib/stillCrossing.ts: the start reads no layout on the normal path; the ResizeObserver check at the first layout remeasures before paint when the width or a frame's size changed; no path mounts stale stocks; and the no-ResizeObserver fallback is sound. The builder names one behaviour change against the base: a resize in a crossing's first frames now keeps the stocks, remeasured at the new size, where the base drops them. Say whether that keeps what draws right, and whether it meets the brief's requirement that a resize during a crossing drops the stocks as Pass 2's fix for Pass 1's finding 7 made it, or should go to Beni. (3) The bench (tests/harness/Bench.tsx, tests/harness/benchCrossing.ts, src/lib/decorationFrames.ts): the lift split, firstFrame's bounds and leadIn, the per-batch hold decode states, the per-mount post-paint decodes, and that every new bench path stays behind the bench gate. (4) The new tests (tests/dom/stillCrossing.test.ts, tests/dom/benchSwipe.test.ts, tests/benchCrossing.test.ts): each fails on ba0d800 where the body says it does, and passes at the head. (5) Gates at the head: root typecheck and tests with real counts, build, build:single, build:offline, the offline scan and the --single scan; in web/, typecheck, tests, build, check:client and check:css. Grep the outputs: no bench string in the three Vite builds, and the Next outputs the body names. (6) Reproduce the stepped-clock comparison at 390 light at least, and the resize-mid-crossing drop, against the base. (7) The body and the sitting sheet match the code; no private address, local path, screenshot or private-project material in the body, comments, commits or docs. (8) git diff --check 237f148...9861044.
FIX SCOPE. None. Push nothing, edit nothing in the PR or its body, approve nothing, change no label, and do not mark it ready. Write each fix as a finding with file and line, how you verified it, and the smallest change.
THE COMMENT. Post one comment on #420, verdict first: "Mergeable now", "Mergeable after fixes" or "Not mergeable", noting that the phone sitting is still owed. Then the head you read, the seven findings' status, a table of any new findings (severity, finding with file and line, how verified, smallest change), what you corroborated, and your verification limits. Keep local paths, the LAN address and private material out of it. Then stop, and reply in chat with the comment's link and the verdict.
````

## The re-read, and fix round two

Codex re-read `9861044` and posted
[its verdict](https://github.com/BeniCheni/kickoff/pull/420#issuecomment-7329901421) at about
6:54 PM EST: **Mergeable after fixes**. Findings 2, 3 and 7 are fixed, and 6 is accepted. Still
open:

- finding 1 on two fallback paths: no ResizeObserver, and a window resize that arrives with no
  frame entries;
- finding 4 for the mount's own laps;
- finding 5 across remounts;
- an empty preparation that reports decoded stocks;
- two low items in the evidence text, and a pre-existing ordering dependence in
  `tests/dom/rack.test.tsx:295–322` that fails on both SHAs.

It also put one behaviour to Beni: a width change after the start but before the first paint
keeps the stocks, remeasured, where the base drops them.

**Beni's ruling, about 7:00 PM EST: accept the exception.** Matching the base there would need a
layout read at the start, which is the cost PR 8b removes. A resize after the first paint still
drops the stocks, as Pass 2 ruled.

Fix round two, the last under the seat rulings, went to the builder at about 7:00 PM EST. This
file summarizes that message; it is not archived verbatim. The
rack test's isolation is a test-only idea for the PM seat to file.

## Fix round two, and its read

The builder re-created round two after its checkout was deleted at 7:12 PM on 1 Dec, and pushed
`1e2b824` and `05ed667` that night. On Wed 2 Dec at about 10 AM EST the PM seat checked the
round-two diff, found the head servers down, and served the head bench from a scratch build on 7581
(lsof; the served script carries `decodeMounts` and `leadIn`; a photograph returns 200). CI passed at
`05ed667`. Round two was the last fix round, so Codex reads it report-only and Beni rules any
finding with the landing.

The brief as delivered in chat:

````text
You are the reader of Kickoff PR #420's fix round two, Codex on gpt-6.2-astra at xhigh, in a fresh session that wrote none of it. Confirm the model and effort from your own session record and put them on the first line of your comment. Tier 2, report only. Round two was the last fix round the seat rulings allow, so your findings go straight to Beni, who rules the landing.
Kickoff PR #420 (Overhaul PR 8b: the crossing's first frame), into overhaul/second-edition, fix round two
WHAT IT IS. Your re-read of 9861044 (https://github.com/BeniCheni/kickoff/pull/420#issuecomment-7329901421) said "Mergeable after fixes". Beni ruled on 1 Dec 2026: the flash gate is waived for #420 as ideas row 149's capture noise, and the pre-paint exception is accepted (a width change after the start but before the first paint keeps the stocks, remeasured; a resize after the first paint still drops them). The Claude builder pushed round two as 1e2b824 (the no-observer path and the frame-size check) and 05ed667 (bench laps, empty preparations, decodes across mounts, the low items), and mapped each finding in https://github.com/BeniCheni/kickoff/pull/420#issuecomment-7331478749. Both commits were re-created from saved copies after the builder's checkout was deleted; the body says so. Head 05ed667, base 237f148; round two is 9861044..05ed667, eight files, +195 -27. Run TZ=America/New_York date before dating anything.
WHERE TO WORK. Reuse /Users/benicheni/code/kickoff-pr420-cold (fetch, check out 05ed667 detached) and /Users/benicheni/code/kickoff-pr420-cold-base on 237f148, or re-clone them. Confirm both full SHAs. If you serve anything, use 7779 to 7781 and 7879 to 7881 on 127.0.0.1 only. Leave every other folder alone, above all kickoff-pr8b and kickoff-pr8b-base, and never stop the server on 7581: Beni's phone uses it. Don't run the flash runner. gh, clone and fetch need the Bash sandbox off.
WHAT TO CHECK. (1) Each still-open item from your re-read: fixed, accepted by Beni, or still open, with evidence. Rerun your own probes against 05ed667: the no-observer narrowing, the slide-only window resize, the empty preparation, the mount laps across a frame boundary, and the remount that lost mount 1's failures. (2) src/lib/stillCrossing.ts: the normal prepared start still reads no layout; the frame-size reads in stillFits happen only after layout or on the rare paths; nothing mounts stale stocks; the accepted pre-paint exception is the only behaviour difference from the base. (3) The new tests (tests/dom/stillCrossing.test.ts, tests/dom/benchMountLaps.test.ts, tests/benchCrossing.test.ts) fail on 9861044 where the body says so and pass at the head. (4) Gates at the head: root typecheck and tests with real counts, the three builds, the offline and --single scans; web/ typecheck, tests, build, check:client, check:css; no bench string in the Vite builds. (5) The stepped-clock comparison at 390 light at least, and the resize at +483 ms, against the base. (6) The body records Beni's rulings correctly and holds no private address, local path, screenshot or private-project material. (7) git diff --check 237f148...05ed667.
FIX SCOPE. None. Push nothing, edit nothing, approve nothing, change no label, and do not mark it ready. Write each issue as a finding with file and line, how you verified it, and the smallest change, so Beni can rule on it.
THE COMMENT. Post one comment on #420, verdict first: "Mergeable now", "Mergeable after fixes" or "Not mergeable", noting whether Beni's phone sitting is still owed. Then the head you read, each prior item's status, a table of any new findings, what you corroborated, and your limits. Keep local paths, the LAN address and private material out of it. Then stop, and reply in chat with the comment's link and the verdict.
````

## Beni's sitting on `05ed667`

Beni sat the seven runs on Wed 2 Dec 2026, about 10:10 to 10:30 AM EST, on Safari 27.2. The PM
seat read the 45 screenshots with macOS Vision. The screenshots stay out of the repo.

- **Automatic, Shipping, run 1** (layer live, 2,759 canvas samples). One frame over 33.4 ms,
  in crossing 2: frame 1, 35 ms. The bench's mutation observer saw the crossing 26 ms into that
  frame (`committedAtMs`), and `renderMs`, timed from the update request to the layout effect and
  so possibly including scheduling, read 10 ms.
  - All five crossings used the hold's stocks, decoded before the start, with zero width or
    mount reads and 0 to 1 ms of insertion.
  - The other first frames ran 31, 32, 28 and 27 ms.
- **Automatic, Shipping, run 2.** The governor stilled the Rack at 1,021 ms. Its first second had
  a p95 of 21 ms, with frames over 17.5 ms of 39, 40 and 21 ms at 92, 193 and 375 ms, none with a
  pointer down. No crossing drew live stocks (`stocks: none`), so this run did not test the
  crossing fix.
- **Automatic, Layer off, both runs.** No frame over 33.4 ms. First frames ran 16 to 31 ms.
- **Swipes, both runs.** No frame over 33.4 ms after lift in all ten swipes. Each drag held one
  40 to 46 ms frame, reported in `beforeLift`.
  - Run 1 departed from the sheet: its first swipe began before the two-second wait, at about
    0.9 s. The governor stilled at 1,033 ms. Its first second held two frames over 17.5 ms that
    overlapped that swipe (42 and 24 ms, pointer down). Those two alone do not lift the p95 past
    17.5 ms, so the still's cause is open. Run 1's post-lift result stands, as an early-swipe run.
  - Run 2 followed the wait, and the Rack stayed live.
- **Hold.** Two frames over 33.4 ms (worst 40 ms) around the early swipe, with the layer live.

Against the PR 8 re-sit, the drops went from six (crossings 1 to 3 of both runs) to one in five
live crossings.

**Beni's rulings, about 10:58 AM EST:**

- **Sitting: Pass, file the frame.** The 35 ms frame is waived, as in #412. Two ideas rows will
  follow: the crossing start's residual frame, and the governor stilling during startup with no
  pointer down.
- **Landing: merge after Codex's read of round two,** unless that read finds a blocking issue,
  which comes to Beni first.

## Codex's read of round two, and the landing

Codex read `05ed667` and posted
[its verdict](https://github.com/BeniCheni/kickoff/pull/420#issuecomment-7351291566) at about
11:00 AM EST on Wed 2 Dec: **Mergeable after fixes**. All five items still open from the re-read
are fixed. Its comment said the sitting was still owed, but Beni had sat at about 10:10 AM. One new
medium finding: the first-layout check compares the hold's sizes but not their positions, so a
slide that moves without changing size keeps its old position for that crossing. Codex showed
10 px when the Rack's container widens without the Rack resizing, and about 1 px when rounding
hides a fractional width change (`src/lib/stillCrossing.ts:68` and `:247–252`). Three low items
came with it: four tests run without an observer (the push-scale test and three fallback cases), the zero-read spy misses the offset
getters, and the body's line 44 overstates the observer's role. The PM seat confirmed the medium
finding in the code.

**Beni's ruling, about 11:52 AM EST: merge, fix before PR 9.** The PM seat marked #420 ready and
squashed it into `overhaul/second-edition` as `6052579` at 11:53 AM EST, with `--match-head-commit
05ed667`. Its parent is `237f148`, and its tree equals `05ed667`'s. A small follow-up PR adds the
position check and the three low items, gets Codex's read, and lands before the v0.6.0 release PR.
The phone bench was stopped.

## The follow-up

At about 11:55 AM EST the PM seat sent the builder the follow-up: at the first layout, check the
hold's stock positions relative to the Rack, and their scale, as well as their sizes. The prepared
start stays layout-free. Codex's two cases become tests, and the three low items are fixed. It
goes into `overhaul/second-edition` from `6052579` as its own draft PR with Codex's read, and it
lands before the v0.6.0 release PR. Ideas rows 151 to 155 hold the rest.

## #424: the follow-up's cold read

The builder opened the follow-up as
[#424](https://github.com/BeniCheni/kickoff/pull/424) at about 12:54 PM EST on Wed 2 Dec, at head
`20c5292` on base `6052579`, four files, +103/−29. It opened with "places" in its title and was
renamed eight seconds later to "Overhaul PR 8b follow-up: check the hold's stock positions"; it
was labelled `tier-2` at about 1:11 PM. `a545958` records each frame's place relative
to the Rack and checks it at the first layout. `20c5292` runs the push-in test and the three
measured-start fallbacks with a working observer and counts offset reads. GitHub Actions was
dropping events that day, so neither `verify` nor the tier job ran until the builder closed and
reopened the PR. The first `verify` then failed on the Rack ticket test that ideas row 155
describes; its re-run passed. While the read waited, #425 landed (below), so the brief names its
squash. Tier 2: one report-only cold read with `/kickoff-pr-review`, and Beni's word merges.

The brief as delivered in chat:

````text
You are the cold reader of Kickoff PR #424, Codex on gpt-6.2-astra at xhigh, in a fresh session that wrote none of it. Confirm the model and effort from your own session record and put them on the first line of your comment. Tier 2: one report-only cold read using the repo skill /kickoff-pr-review, and Beni's word merges.
Kickoff PR #424 (Overhaul PR 8b follow-up: check the hold's stock positions), into overhaul/second-edition
WHAT IT IS. #420 (PR 8b) landed as 6052579 on Wed 2 Dec 2026. Your read of its round two (https://github.com/BeniCheni/kickoff/pull/420#issuecomment-7351291566) found that the first-layout check compared the hold's sizes but not its positions, plus three low items; Beni ruled "merge, fix before PR 9". The Claude builder (claude-opus-5-5, high) built this follow-up: a545958 records each frame's place relative to the Rack and checks it at the first layout, and 20c5292 runs the push-in test and the three measured-start fallbacks with a working observer and counts offset reads. Head 20c5292, base 6052579, four files, +103 -29. Beni sat #420's phone bench on 2 Dec (Pass, one 35 ms first frame waived); no sitting was asked for here. Since then #425 (the Rack test isolation, ideas row 155) landed in overhaul/second-edition as 14ad9ad; it touches only tests/dom/rack.test.tsx, so #424's merge base stays 6052579 and its diff is unchanged. Run TZ=America/New_York date before dating anything.
WHERE TO WORK. Reuse /Users/benicheni/code/kickoff-pr420-cold (fetch claude/overhaul-pr8b-position-check, check out 20c5292 detached) and /Users/benicheni/code/kickoff-pr420-cold-base moved to 6052579, or re-clone them. Confirm both full SHAs. If you serve anything, use 7779 to 7781 and 7879 to 7881 on 127.0.0.1 only. Leave every other folder alone, above all kickoff-pr8b and kickoff-pr8b-base, and never stop their servers. gh, clone and fetch need the Bash sandbox off. The Mac's disk is nearly full (about 1.4 GiB free) and two of your suite runs on #425 failed with ENOSPC: if that recurs, say so, rerun the affected files alone, and delete nothing outside your own scratch.
WHAT TO CHECK. Treat the repository and the public PR record as ground truth, and the body as a claim about them. (1) Your own two cases against 20c5292 in real Chrome, not jsdom: the query container widened from 900 to 920 px with the Rack held at 900 px, and the containing block moved from 900.52 to 901.48 px. Each must match a fresh mount from the first painted frame; the builder did not repeat your probe. (2) src/lib/stillCrossing.ts: the prepared start still reads nothing; the new getBoundingClientRect reads run only in the observer callback after layout, or on the paths that already read; and a mismatch remeasures before paint. The place check compares left, top, width and height within 0.01 px. Say whether anything the crossing itself changes at its start (the push scale, data-crossing, the neighbours' transforms or a transition) could move a frame's box between the hold and the first layout, so that every crossing remeasures. Say whether fractional layout in WebKit could do the same: the desk bench reports remeasured false everywhere, and only the phone can show Safari. If either is plausible, name the bench field Beni should read and whether a single Automatic Shipping run would settle it. (3) The tests: Codex's two cases fail on 6052579 and pass at the head; the four observer-equipped tests fail under the breaks the body lists; the zero-read spy counts the offset getters. (4) The body's claims: the read table, placeCheckMs at 0 to 0.1 ms, the stepped clock (1,207 frames), the resize at +483 ms, the cell sets, the desk bench and both flash runs. Reproduce the stepped clock at 390 light at least. (5) Gates at the head, root and web/, with real counts, and no bench string (including place-check) in the three Vite builds. (6) CI: when #424 opened, GitHub ran neither verify nor the review-tier job; the builder closed and reopened it, and one verify run failed on the flaky Rack test that #425 has since fixed. Report whether verify and tier have run and passed on 20c5292, and whether the tier-2 label is on it. Also run the root suite once with 14ad9ad merged into 20c5292 locally (do not push it), since that is what will land. (7) The body states the follow-up's rulings correctly, and holds no private address, local path, screenshot or private-project material. (8) git diff --check 6052579...20c5292.
FIX SCOPE. None. Push nothing, edit nothing, approve nothing, change no label, and do not mark it ready. Write each issue as a finding with file and line, how you verified it, and the smallest change.
THE COMMENT. Post one comment on #424, verdict first: "Mergeable now", "Mergeable after fixes" or "Not mergeable". Then the head you read, a findings table (severity, finding with file and line, how verified, smallest change), what you corroborated, and your verification limits. Keep local paths, the LAN address and private material out of it. Then stop, and reply in chat with the comment's link and the verdict.
````

Codex read `20c5292` cold and posted
[its verdict](https://github.com/BeniCheni/kickoff/pull/424#issuecomment-7363319191) at about
7:33 PM EST on Wed 2 Dec: **Mergeable after fixes**. Both of its #420 cases matched a fresh mount
from the first painted frame, with zero differing pixels. It had three medium findings and three
low:

1. **F1.** A window `resize` that reaches the crossing before its first observer delivery runs
   the check on that moment's layout and clears the pending confirmation. A responsive frame can
   then move a stock at the same Rack width, and the observer, seeing the width unchanged, does
   nothing (`src/lib/stillCrossing.ts:278–293`). Codex showed a first frame painted with the old
   left stock at +0.161 px where a fresh mount drew −9.839 px.
2. **F2.** `firstFrame.placeCheckMs` counts only the part of a check inside the committing frame,
   so checks after its end read 0 (raw spans of 0.1, 0.7, 0.4, 0 and 0 ms all showed 0).
3. **F3.** One frame pair in its stock-report flash run (390 px, automatic sun → mon, frames 0 and
   17) changed 55.79% of the right face, over the 50% gate. The separate `--enforce` run passed,
   and a focused replay read 24.26% on the base and 24.25% on the head. The body claimed all green.
4. **F4.** The body's read table counted the successful three-stock path as if it were every path.
5. **F5.** The phone sheet defined `remeasured` by the Rack's width alone.
6. **F6.** The first-layout read assertion did not count the Rack's `clientWidth`.

Its limits named one open case: WebKit might snap a transformed frame differently between the
hold and the crossing, so that every prepared crossing remeasures. One live Automatic / Shipping
run on Beni's phone would answer it. The PM seat checked F1, F2 and F4 to F6 against the code and
the body, and agrees with them.

## Beni's rulings, Wed 2 Dec 2026, about 7:38 PM EST

- **F3: accept as noise.** The body records the mixed result and the failing frame pair, and
  cites ideas rows 149 and 154. No code change.
- **The phone: one run after the fix round.** The PM seat serves the fixed head, and Beni runs
  Automatic once on Shipping. The PM seat reads `firstFrame.stocks`, `remeasured` and the new
  place-check total.

The builder's session had been archived, and a cleanup that evening emptied four checkouts (the
builder's two and Codex's two) and the PM seat's receipts folder. Nothing was lost on GitHub,
because `20c5292` was pushed. Beni started fix round one (of at most two) in a fresh builder
session from the PM seat's brief, which this file summarizes: fix F1 to F6 under the two rulings,
push after every commit, and keep #424 a draft.

## #424: fix round one, and the phone run

The builder pushed four commits on `20c5292`, each on its own, ending at `c41620b`, six files,
+72/−12, and mapped them in
[a comment](https://github.com/BeniCheni/kickoff/pull/424#issuecomment-7364827180):

- `3c6c87c` (F1): while prepared stocks await the first observer delivery, the window handler
  leaves the confirmation to that delivery. A new test runs Codex's event order; it fails with
  `20c5292`'s `stillCrossing.ts` and passes at the head.
- `12083f9` (F6): the first-layout assertion counts exactly one `clientWidth` read.
- `d92063c` (F2): each crossing's `firstFrame` adds `placeChecks` and `placeCheckTotalMs`, the
  whole of every place check in the crossing's window, totalled when the bench reports.
- `c41620b` (F5): the phone sheet defines `remeasured` by the Rack's width, a frame's size or a
  frame's place relative to the Rack.
- F3 and F4 were body edits.

`verify` and `tier` passed on `c41620b`. The builder also noted a problem outside #424: the
stepped clock's clipped screenshots fire a window `resize` on every frame at an unchanged 390 ×
844, and in both builds a crossing could drop its stocks part of the way through. Ideas row 156
holds it.

The PM seat checked the four commits against the six findings, then built the bench from
`c41620b` and served it to Beni's phone. **Beni ran Automatic on Shipping at about 10:03 AM EST on
Thu 3 Dec** (Safari 27.2), with the phone charging at 18 to 21%:

| Crossing | First frame | Committed at | `renderMs` | `stocks` | `remeasured` | Place checks, total |
|---|---|---|---|---|---|---|
| 1 | 41 ms | 33 ms | 22 ms | prepared | false | 1, 0 ms |
| 2 | 28 ms | 19 ms | 11 ms | prepared | false | 1, 0 ms |
| 3 | 25 ms | 13 ms | 8 ms | prepared | false | 1, 0 ms |
| 4 | 40 ms | 28 ms | 9 ms | prepared | false | 1, 0 ms |
| 5 | 36 ms | 24 ms | 9 ms | prepared | false | 1, 0 ms |

Decoration ran live for the whole run, and every plate had decoded before its crossing started.
The width read, mount layout, insertion, ticket and in-frame place check read 0 ms in every
crossing. So Safari did not remeasure the prepared crossings, which answers Codex's open case for
this run. The run did not pass timing: three of five first frames ran over 33.4 ms, against one in
five in #420's sitting. **Beni's ruling, about 10:12 AM EST: record the run, and send #424 to
Codex.** The three frames go to ideas row 151 as evidence, not as a #424 regression. The PM seat
stopped the bench. Beni's screenshots stay out of the repo.

## #424: the re-read, fix round two and the landing

The re-read brief for fix round one, as delivered in chat. It calls this read the last fix round's;
in fact one round remained, and F7 used it.

````text
You are the re-reader of Kickoff PR #424, Codex on gpt-6.2-astra at xhigh, in a fresh session that wrote none of it. Confirm the model and effort from your own session record and put them on the first line of your comment. Tier 2, second read, report only, and Beni's word merges. This is the last fix round's read: at most one more round follows, then Beni rules.
Kickoff PR #424 (Overhaul PR 8b follow-up: check the hold's stock positions), into overhaul/second-edition, fix round one
WHAT IT IS. Your cold read of 20c5292 (https://github.com/BeniCheni/kickoff/pull/424#issuecomment-7363319191) said "Mergeable after fixes": F1 to F3 medium, F4 to F6 low. The Claude builder pushed fix round one as c41620b, four commits on 20c5292 (3c6c87c F1, 12083f9 F6, d92063c F2, c41620b F5; F3 and F4 are body-only), six files, +72 -12 against 20c5292, and mapped them in https://github.com/BeniCheni/kickoff/pull/424#issuecomment-7364827180. Base 6052579; overhaul/second-edition is now at 14ad9ad (#425, tests/dom/rack.test.tsx only). Beni ruled F3 "Accept as noise" on 2 Dec 2026 at about 7:38 PM EST. Run TZ=America/New_York date before dating anything.
THE PHONE RUN. Beni ruled one live Automatic / Shipping run on his iPhone after this round, served by the PM seat from c41620b, and ran it on Thu 3 Dec at about 10:03 AM EST (Safari 27.2). All five crossings drew live with stocks "prepared", remeasured false, placeChecks 1 and placeCheckTotalMs 0, and every plate decoded before the start. So Safari did not remeasure every prepared crossing. The run did not pass timing: three of five first frames ran 41, 40 and 36 ms (committedAtMs 33, 28 and 24; renderMs 22, 9 and 9), with widthReadMs, mountLayoutMs, mountInsertMs, ticketMs and placeCheckMs all 0 in each. The battery was at 18 to 21% and charging. Beni ruled at about 10:12 AM EST: record it as evidence for ideas row 151 (the residual crossing-start frame), not as a #424 regression. The screenshots are private and not in the PR; the figures above are the PM seat's reading of them.
WHERE TO WORK. Your earlier checkouts kickoff-pr420-cold and kickoff-pr420-cold-base were emptied by a cleanup on 2 Dec. Clone fresh into /Users/benicheni/code/kickoff-pr424-reread (claude/overhaul-pr8b-position-check at c41620b, detached) and /Users/benicheni/code/kickoff-pr424-reread-base (6052579), and confirm both full SHAs. If you serve anything, use 7779 to 7781 and 7879 to 7881 on 127.0.0.1 only. Leave every other folder alone, above all kickoff-pr424-fix (the builder's). gh, clone and fetch need the Bash sandbox off. If a run fails with ENOSPC, say so, rerun the affected files alone, and delete nothing outside your own scratch.
WHAT TO CHECK. (1) F1: your own Chrome case (a trusted window resize, then the responsive rAF widening the query container from 900 to 920 px with the Rack at 900, then the first observer delivery) now matches a fresh mount from the first painted frame. The new test at tests/dom/stillCrossing.test.ts:258 fails with 20c5292's stillCrossing.ts and passes at the head. Say whether skipping the window path while confirming && size can ever leave confirmation pending with no observer delivery to settle it (an eligibility change, a cleared mount, a frame removed before delivery), and whether the no-observer path and the post-paint width-change drop are unchanged. (2) F2: placeChecksOf counts only this crossing's place-check spans, whole, and the new test covers a check after the commit-frame boundary; the body's cost claim uses the raw totals. (3) F3 to F5: the body and docs/design-overhaul-pr8-phone-sitting.md:46 now say what your findings asked, and the F3 ruling is stated correctly. (4) F6: the clientWidth assertion fails under a second read. (5) Whether anything in 20c5292...c41620b could add render or commit time at a crossing's start, given the phone figures above. (6) The builder's out-of-scope note: the stepped clock's clipped captureBeyondViewport screenshots fire a window resize every frame at an unchanged 390 x 844, so a crossing can drop its stocks mid-way in base and head alike. Say whether you reproduce it and whether it plausibly explains ideas rows 149 and 154; it is not a #424 finding. (7) Gates at the head, root and web/, with real counts; no bench string (place-check, placeChecks, placeCheckTotalMs) in the three Vite builds; the root suite once with 14ad9ad merged into c41620b locally (do not push it). (8) CI: verify and tier on c41620b, and the tier-2 label. (9) The body holds no private address, local path, screenshot or private-project material. (10) git diff --check 6052579...c41620b.
FIX SCOPE. None. Push nothing, edit nothing, approve nothing, change no label, and do not mark it ready. Write each issue as a finding with file and line, how you verified it, and the smallest change.
THE COMMENT. Post one comment on #424, verdict first: "Mergeable now", "Mergeable after fixes" or "Not mergeable". Then the head you read, each of F1 to F6's status, a table of any new findings, what you corroborated, and your limits. Keep local paths, the LAN address and private material out of it. Then stop, and reply in chat with the comment's link and the verdict.
````

Codex read `c41620b` and posted
[its verdict](https://github.com/BeniCheni/kickoff/pull/424#issuecomment-7383517152) at about
10:39 AM EST on Thu 3 Dec: **Mergeable after fixes**. F1, F2, F4, F5 and F6 are fixed, and Beni's
ruling closes F3. On F1 the first frame differed from a fresh mount by 185,532 pixels at `20c5292`
and by none at `c41620b`. It found no case that leaves a confirmation waiting on a live, rendered
Rack: a frame removed before the delivery rebuilds the surviving stocks, and lost art eligibility
or a crossing ended first clears the mount. Nothing in the round adds render or commit work that
would explain the phone's three frames. One new low finding, **F7**: the body said that no read in
its table forces layout, but on a mismatch, clearing the old layers can force a layout when the
rebuild reads the Rack's box
(`src/lib/stillCrossing.ts:272–284` and `:55–57`). The PM seat confirmed it in the code. Codex
also reproduced the builder's out-of-scope note: in one stepped run the window handler read a 1 px
Rack in a 1 × 1 viewport and removed all three stocks mid-crossing.

Fix round two went to the same builder session at about 10:41 AM EST: replace that sentence with
Codex's wording, change no code, and post a mapping comment. The builder did, and the head stayed
`c41620b`. The PM seat checked that the body carries Codex's sentence word for word.

**Beni's ruling: merge.** The PM seat marked #424 ready and squashed it into
`overhaul/second-edition` as `2c08883` at 10:41 AM EST on Thu 3 Dec, with `--match-head-commit
c41620b`. Its parent is `14ad9ad` (#425). Its tree differs from `c41620b`'s only in #425's
`tests/dom/rack.test.tsx`, and its change against `14ad9ad` is the six files Codex counted,
+168/−34. Nothing from PR 8b's follow-ups stands before the v0.6.0 release PR.

## #425: the Rack ticket tests

Ideas row 155 recorded two Rack ticket tests that failed now and then, depending on the tests
before them, and the same assertion had just failed #424's first `verify` in CI. That job logged no
release time, so the cause below is the one proved locally, and the CI failure is attributed to it
by inference. At about 1:27 PM EST on Wed 2 Dec Beni ruled "Yes, fix it now", and a Claude builder
session opened [#425](https://github.com/BeniCheni/kickoff/pull/425), "Isolate the Rack ticket
tests from earlier tests", at about 1:36 PM EST, head `818bc27` on base `6052579`, one file. It
was labelled `tier-2` at about 1:38 PM.

**The cause.** One module-level scheduler, `strong`, is shared by every test in the file.
Testing Library's cleanup runs after the file's `vi.useRealTimers()`, so the unmounting Rack
releases its ticket at the real `performance.now()` and leaves the scheduler quiet until that time
plus 400 ms. The next test's fake clock starts at 0 and expects its crossing at 9,000 ms, so once
the worker has lived longer than about 8.6 s, the crossing waits. **The fix** is a `beforeEach`
that gives `strong` a fresh scheduler's methods. Nothing in `src/` changes.

The cold-read brief as delivered in chat:

````text
You are the cold reader of Kickoff PR #425, Codex on gpt-6.2-astra at xhigh, in a fresh session that wrote none of it. Confirm the model and effort from your own session record and put them on the first line of your comment. Tier 2, test-only: one report-only cold read using the repo skill /kickoff-pr-review, and Beni's word merges.
Kickoff PR #425 (Isolate the Rack ticket tests from earlier tests), into overhaul/second-edition
WHAT IT IS. Ideas row 155 on main records that tests/dom/rack.test.tsx:322 ("keeps the granted crossing ticket on repeated visible samples") fails now and then; your reads of #420 reproduced it on both the base and the head with a ten-second delay, and blamed the shared scheduler plus fake timers advancing performance.now(). On Wed 2 Dec 2026 Beni said "Yes, fix it now". The Claude builder (claude-opus-5-5, high) built one commit, 818bc27, on 6052579; one file, tests/dom/rack.test.tsx, +21 -1. Its diagnosis differs from yours: a Rack unmounted by the setup file's cleanup, after the timers are real again, releases its strong-effect ticket at the real performance.now(), so the module-level scheduler holds its quiet interval until that real time plus 400 ms, which the next test's fake clock (starting at 0) cannot reach. The fix gives each test a fresh scheduler with beforeEach(() => Object.assign(strong, strongScheduler())), and adds a test that releases a granted ticket at 60,000 ms so that, at the base, the following test fails. Run TZ=America/New_York date before dating anything.
WHERE TO WORK. Reuse /Users/benicheni/code/kickoff-pr420-cold (fetch claude/overhaul-rack-test-isolation, check out 818bc27 detached) and its base checkout on 6052579, or re-clone them. Confirm both full SHAs. Start no servers. Leave every other folder alone, above all kickoff-pr8b and kickoff-pr8b-base. gh, clone and fetch need the Bash sandbox off.
WHAT TO CHECK. (1) The cause: prove or refute the builder's account against yours, in src/lib/decorativeTime.ts, src/lib/decorationFrames.ts, src/lib/useRackRotation.ts and the test setup file, including the order of afterEach, vi.useRealTimers and Testing Library's cleanup. Say which account explains the failures seen in CI and in your ten-second-delay probe. (2) The fix: Object.assign copies a fresh scheduler's methods onto the shared strong object. Say whether any importer keeps a reference to the old methods or state (destructured, bound or captured at module load) that the reset misses, and whether other test files share the hazard without the reset. (3) The new test: at 6052579 it must make the following test fail deterministically, and at 818bc27 that test must pass. Say whether a test whose own assertions do not check isolation is the right guard, or whether an explicit order-independent assertion would serve better. (4) Your own ten-second-delay probe passes at the head. Run tests/dom/rack.test.tsx alone at least 50 times and the full root suite at least 5 times at the head, with real counts. (5) No production source changed, no assertion weakened, and the root and web/ gates pass. (6) CI: GitHub Actions was in a major outage when #425 opened, so verify and the review-tier job had not run. Report whether they have since run and passed and whether the tier-2 label is on it. (7) git diff --check 6052579...818bc27.
FIX SCOPE. None. Push nothing, edit nothing, approve nothing, change no label, and do not mark it ready. Write each issue as a finding with file and line, how you verified it, and the smallest change.
THE COMMENT. Post one comment on #425, verdict first: "Mergeable now", "Mergeable after fixes" or "Not mergeable". Then the head you read, a findings table (severity, finding with file and line, how verified, smallest change), what you corroborated, and your verification limits. Keep local paths and private material out of it. Then stop, and reply in chat with the comment's link and the verdict.
````

Codex read `818bc27` and posted [its
verdict](https://github.com/BeniCheni/kickoff/pull/425#issuecomment-7355197970) at about 1:49 PM
EST: **Mergeable after fixes**. It confirmed the cause with a ten-second control. One medium
finding: the new guard left its isolation check to the following test, so it could not fail on its
own. Without the reset, the guard passed when run alone, and the test after it failed in 4 of 4
paired runs: in the file's normal order the guard threw before releasing its ticket, and its
abandoned request won the next turn. One low: the body overstated which tests depend on the
scheduler; only the two original ticket tests add the ornament that makes the Rack request a
ticket. The builder pushed fix round one as `7fd1905` at about 2:05 PM EST: the guard became its
own `describe`, with a scoped `beforeAll` and a `finally` that leaves nothing queued, and the body
names the two tests.

The re-read brief as delivered in chat:

````text
You are the re-reader of Kickoff PR #425, Codex on gpt-6.2-astra at xhigh, in a fresh session that wrote none of it. Confirm the model and effort from your own session record and put them on the first line of your comment. Tier 2, test-only, second read: report only, and Beni's word merges.
Kickoff PR #425 (Isolate the Rack ticket tests from earlier tests), into overhaul/second-edition, fix round one
WHAT IT IS. Your cold read of 818bc27 (https://github.com/BeniCheni/kickoff/pull/425#issuecomment-7355197970) said "Mergeable after fixes": the new guard left its isolation check to the following test (medium), and the body overstated which tests depend on the scheduler (low). The Claude builder pushed fix round one as 7fd1905, one file, tests/dom/rack.test.tsx, +22 -12 against 818bc27, and mapped both findings in https://github.com/BeniCheni/kickoff/pull/425#issuecomment-7355598621. Base 6052579. Run TZ=America/New_York date before dating anything.
WHERE TO WORK. Reuse /Users/benicheni/code/kickoff-pr420-cold (fetch claude/overhaul-rack-test-isolation, check out 7fd1905 detached) and its base checkout on 6052579. Confirm both full SHAs. Start no servers. Leave every other folder alone. gh and fetch need the Bash sandbox off.
WHAT TO CHECK. (1) The guard fails alone, for the reason it names, with the reset removed (or at 6052579 with only the guard added), and passes alone at 7fd1905; it leaves no abandoned request in the scheduler's queue, and it passes in the file's normal order and in reverse or shuffled order. (2) The visible-samples test still checks its own behaviour, and no pre-existing assertion is weakened. (3) The body now limits the dependence to the two original ticket tests. (4) Run the file alone at least 50 times and the full root suite at least 5 times at the head, with real counts, plus the root and web/ gates. (5) CI: GitHub Actions has been unreliable today; report whether verify and tier ran and passed on 7fd1905. (6) git diff --check 6052579...7fd1905.
FIX SCOPE. None. Push nothing, edit nothing, approve nothing, change no label, and do not mark it ready. Write each issue as a finding with file and line, how you verified it, and the smallest change.
THE COMMENT. Post one comment on #425, verdict first: "Mergeable now", "Mergeable after fixes" or "Not mergeable". Then the head you read, the two findings' status, a table of any new findings, what you corroborated, and your limits. Keep local paths and private material out of it. Then stop, and reply in chat with the comment's link and the verdict.
````

Codex read `7fd1905` and posted
[its verdict](https://github.com/BeniCheni/kickoff/pull/425#issuecomment-7355950867) at about
2:18 PM EST: **Mergeable now**. Without the reset the guard failed alone, and it was the only
failure in the file. The file passed 50 of 50 runs and three shuffled orders. Two of nine local
full-suite runs failed with the disk out of space (`ENOSPC`); the Rack tests passed in both, and
the affected files passed together on a separate run.
`verify` and `tier` passed on `7fd1905`.

**Beni's ruling: merge.** The PM seat marked #425 ready and squashed it into
`overhaul/second-edition` as `14ad9ad` at 6:06 PM EST on Wed 2 Dec, with `--match-head-commit
7fd1905`. Its parent is `6052579`, and its tree equals `7fd1905`'s. Ideas row 155 is done.
