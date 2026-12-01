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
The brief asked only that no shipped Vite edition carry a new string, so this is within it. But
the PR body's gating section does not say that Next now ships this inert code. Low, for the
cold read to weigh.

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
flash gate (48 of 48 crossings; the report-mode entry is consistent with ideas row 149's capture
variability), the cell sets and the gates (1,739 root tests in 132 files, 177 web).

The PM seat checked findings 1, 3 and 6 against the code and agrees with them.

## Beni's rulings, Tue 1 Dec 2026, about 10:44 AM EST

- **Sitting: after the fix.** Finding 1 changes the crossing start, so the phone judges the fixed
  head once. The PM seat stopped the 7581 bench that served `ba0d800`.
- **Finding 6: accept, and correct the body.** The inert bench code stays in Next, as the Layer
  off flag already does. No config changes. The body names the outputs that carry the strings, and
  the commit pair behind its Vite equivalence claim. An ideas row will cover folding bench code
  out of Next.

Fix round one (of at most two) went to the builder session the same morning, covering findings 1
to 5 and 7. The fix must not bring back a forced layout read on the normal path. The builder
reruns the stepped clock, the flash gate, the cell sets and the desk bench, and serves the fixed
head on 7581 for the sitting.

## Fix round one, and the flash probe

The builder pushed round one on Tue 1 Dec 2026 as `29ba57b` (finding 1: the crossing checks the
hold's stocks at its first layout, when the Rack's ResizeObserver reports, and remeasures before
paint if they no longer fit), `6add9ce` (findings 2 to 5, bench only) and `9861044` (finding 7 and
the sheet). The body's Gating section now names the Next outputs that carry bench strings.

Every gate and proof passed again except the flash gate. Inside the full evidence runner, the
first automatic crossing (sat to sun) tripped on the head's harness in 4 of 5 runs, at 53.0 to
53.2% at 1000 and 61.2 to 61.8% at 390, against 0 of 2 on the base's. Run standalone, the base drew
the same frame in 2 of 12 runs and the head in 0 of 12. The cause is unproven.

**Beni's ruling, about 3:30 PM EST: Probe.** The builder runs the full runner six more times,
alternating base and head, with the machine to itself, and records the face share every time. If
the base trips, the frame is capture noise that both builds draw (ideas row 149). If only the head
trips, the PM seat puts fix round two to Beni.
