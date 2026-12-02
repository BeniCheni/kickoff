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
