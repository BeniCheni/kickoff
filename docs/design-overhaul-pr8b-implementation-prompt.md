# Kickoff design overhaul, PR 8b: the crossing's first frame, the build brief (Mon 30 Nov 2026, TZ=America/New_York)

The Kickoff Overall Planner wrote this from the PM seat (Claude Code, `claude-opus-5-5` at `high`)
at about 7:35 PM EST on Mon 30 Nov 2026. It is based on a fresh read of `overhaul/second-edition`
at `237f148` (PR 8's squash) and `main` at `7819d05` (#417, PR 8's record).

**Beni's rulings this brief carries.**

- 29 Nov, the seat rulings: Claude builds by default, Codex cold-reads, at most two fix rounds,
  then Beni rules.
- 29 Nov, Scope: the swipe gate measures a swipe from lift until the Rack settles, not the
  reader's drag.
- 30 Nov, about 7:09 PM EST, after the iPhone re-sit of #412: Automatic **Pass, file a fix**. The
  dropped frame at the start of automatic crossings 1 to 3 is waived in #412, and a follow-up PR
  finds and fixes the work done as a crossing starts, proven on the bench.
- 30 Nov, about 7:28 PM EST ("Do these!"): ideas rows 147 and 148 are folded into this PR. The
  follow-up itself was authorized at 7:09 PM; the PM seat started it in its exchange with Beni.

**What the re-sit measured** (`docs/design-overhaul-pr8-review-prompt.md`, "Beni's re-sit"). On
Beni's iPhone in Safari 27.2, with the decorative layer live, crossings 1 to 3 each drop one frame
(34 to 40 ms) at frame 1, 3 or 4 ms after the crossing starts, the same in both runs. With the
layer off, ten crossings drop none. The bench locates the frame but not the work in it. The
desktop bench at 1× does not reproduce it (worst 16.8 ms on every path).

**What the PM seat read at `237f148`.** As a crossing starts, `PosterRack.tsx`'s layout effect
calls `stillCrossing()`, whose `mountStocks()` reads the Rack's box once per mount, then three
geometry values per eligible slide (`getBoundingClientRect`, `offsetWidth`, `offsetHeight`), and
inserts up to three layers of two or three new `<img>` elements from `currentSrc`, with clip paths
and transforms (`src/lib/stillCrossing.ts:5-57`). In the same frame, `useRackRotation.ts` requests
the strong-effect ticket. Once the crossing is active, `posterScene.ts` pauses the Rack's painter
for a Shipping crossing; only a draw that runs before the crossing is active clears `--push`,
writes the canvas clip and height, and reads `offsetTop` and `clientHeight`
(`src/lib/posterScene.ts:33-38`, `:126-143`, `:220-225`). Any of these, or the first decode of
the new images, could be the frame. None is proven.

*Corrected after #423's cold read: the brief as delivered (below) is unchanged.*

**Folded in from the ideas list** (#418, rows 147 and 148), because the same sitting can settle
them and both are bench-only: the bench judges a swipe from lift, and each governor still reports
what lifted its first second.

**The seat.** Claude builds (the 29 Nov rulings). Codex cold-reads; the PM seat writes that brief
from the PR. The tier follows the files: Tier 2 unless the change touches a Tier 3 path
(`vite.config.ts` is one).

The brief as delivered in chat:

````text
You are PR 8b's builder, Claude Code on claude-opus-5-5 at high, in a fresh session that wrote none of PR 8 and will review nothing it builds. Put the model and effort on the first line of every PR comment you write.
FIRST: read this brief from its archive with git -C /Users/benicheni/code/kickoff-planner-v060 show claude/overhaul-pr8b-brief:docs/design-overhaul-pr8b-implementation-prompt.md. That branch is local and unpushed. If the two differ, the archive wins. Then read, on main, docs/design-overhaul-pr8-review-prompt.md (above all "Round two: the PM seat's check", "Beni's re-sit" and "The landing"), docs/design-overhaul-pr8-phone-sitting.md on overhaul/second-edition, and rows 146 to 149 of docs/v0.2.6-ideas.md on the branch claude/pr8-ideas (PR #418). Run TZ=America/New_York date before dating anything.
Kickoff overhaul PR 8b: the crossing's first frame, into overhaul/second-edition
WHY. On Beni's iPhone (Safari 27.2), with PR 8's decorative layer live, automatic crossings 1 to 3 each drop one frame, 34 to 40 ms, at frame 1, 3 or 4 ms after the crossing starts, in both runs of the re-sit. With the layer off (the bench's Layer off path) ten crossings drop none. Beni waived the frame in #412 and ruled that a follow-up finds and fixes the work done as a crossing starts, proven on the bench. The desktop bench at 1x does not reproduce it, so the phone is the judge.
WHERE TO WORK. Clone https://github.com/BeniCheni/kickoff.git to /Users/benicheni/code/kickoff-pr8b, check out overhaul/second-edition at 237f14807ef6e50ed4687c592cdd83f3b33d47b0 (PR 8's squash), and create claude/overhaul-pr8b-crossing-start from it. Make a second checkout of the same commit at /Users/benicheni/code/kickoff-pr8b-base for the base. Confirm both SHAs. Leave every other folder alone, including the PM seat's kickoff-planner-v060. gh, clone, fetch and push need the Bash sandbox off.
WHAT THIS PR DOES. Three changes, one commit or more each.
1. Find the work. Add bench-only timing for a crossing's first frame: measure, on the frame the crossing starts, the main-thread time spent in stillCrossing's mount (layout reads and image insertion separately), the strong-effect ticket request, posterScene's draw for the rack, and the time until the new stock images are decoded (HTMLImageElement.decode or the first paint after insertion). Report it per crossing in the bench result as its own field, beside longFrames. Gate it exactly as the Layer off path is gated: only in the bench build and only under /tests/harness/, so no shipped Vite edition carries a new string and Next's gating defines stay undefined. Prove that as round two did. Read the PM seat's account of the candidates in the archive, but take nothing from it as proven.
2. Fix it. Move whatever the timing names out of the crossing's first frame, without changing what draws. The PM seat's guess, to be confirmed or discarded by your measurement: prepare the next pair's still stocks during the hold before the crossing (the next index is known), decode their images before the crossing starts, and mount or reveal them at the start without reading layout in that frame. Whatever you change must keep, and you must prove: the still crossing holds the neighbours at full opacity as now; the stocks match today's boxes, scales, clip paths and push scale frame for frame on the stepped clock at 390 and 1000 in both themes; a resize during a crossing still drops the stocks, as Pass 2's fix for Pass 1's finding 7 made it; PR 6's schedule, swipe, drag, live ink and red foot are unchanged; the Layer off Rack still equals the base state for state; the flash gate passes in report and --enforce; no new animation, dependency or effect.
3. The bench, from lift and with the governor's reasons (ideas rows 147 and 148). Swipes: judge timing from lift until the Rack settles, as Beni's Scope ruling and the flash gate do, and report the frames before lift in their own field, unjudged. Governor: with each still in governorStills, report the first second's p95, its frames over 17.5 ms with their times, and whether a pointer was down during each. Do not change the governor's rule, the 17.5 ms and 33.4 ms marks, or the gate's thresholds.
FENCES. src/lib/lensSelectors.ts, urlCodecs.ts, useUrlState.ts, time.ts, schema.ts and clock.ts; src/data/; src/curated/; the fonts and their record; public/faces.css; the photographs, crops and records; every layout, size and position PRs 2 to 8 set; Moments below the band; the motion control's state, key and pre-paint read; the copy; the governor's rule and marks; the flash gate's rules. The bench's own strings are harness-only and do not ship. Touch vite.config.ts only if the bench gating cannot be done without it, and if you do, the PR is Tier 3: say so in the body. Add no dependency. Never run npm run sync, and leave sync/scheduled alone. If a change needs a fenced file, stop and ask Beni through the PM seat.
VERIFICATION, GREEN AT EVERY COMMIT. At the root: npm run typecheck, npm test with real counts, build, build:single and build:offline, the offline scan and the --single scan. In web/: typecheck, test, build, check:client and check:css. Run the evidence runner alone on the machine, once in report mode and once with --enforce. Because the fix touches src/, run the 96 online motion-off cells and the refused-WebGL set against the base under the capture-noise rule (each build captured at least twice and compared with itself first), with scrollWidth === innerWidth in every cell. Run the desktop bench on all three paths at 1x and 4x CPU slowdown for Automatic and Swipes, and report the new first-frame timing on each. Say plainly that the desktop is not the judge.
THE PHONE. Rebuild the head's bench and serve it on the LAN on port 7581 from kickoff-pr8b (7579 Vite preview, 7580 Next, 7581 harness and bench), and the base's on 7679 to 7681 from kickoff-pr8b-base. Check each listener and its cwd with lsof. Update docs/design-overhaul-pr8-phone-sitting.md with a short "PR 8b sitting" section: Automatic four times (Layer off, Shipping, Layer off, Shipping), then Swipes twice on Shipping, waiting two seconds after each run starts before the first swipe, then Hold on Shipping once with a swipe in the first second. A screenshot of each result, scrolled to include the crossing details and the new timing fields. The pass for the fix: zero frames over 33.4 ms in every Shipping crossing of both Automatic runs.
COMMITS AND THE PR. Commit as git -c user.name=Claude -c user.email=noreply@anthropic.com commit, with the trailer Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>, in small commits that each say what changed, how you proved it and how you verified it. Stage explicit paths only. Push claude/overhaul-pr8b-crossing-start and open a draft PR into overhaul/second-edition titled "Overhaul PR 8b: the crossing's first frame". The body gives the tier and the file that sets it, Beni's rulings with their dates (above), what the first-frame timing found on the desk, the fix and its proofs, the bench changes, what you could not verify (the phone above all), and the open questions as one-word choices for Beni: the sitting's outcome (Pass / Still) and landing (Merge / Hold). End the body with "🤖 Generated with [Claude Code](https://claude.com/claude-code)". Keep the PR a draft. Do not approve, merge, tag, bump a version or deploy. Keep local paths, the private LAN address, screenshots and private material out of the body and every comment.
HANDOFF. End in chat with the PR link, the head SHA, the tier, the bench's private address for Beni's phone, and the live folders and ports you leave running and until when. The PM seat checks your commits and writes Codex's cold-read brief. Beni sits the phone. Beni's word merges.
````
