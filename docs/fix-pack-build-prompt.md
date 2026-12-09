# PR #449 — the fix pack: build brief (7 Dec 2026, TZ=America/New_York)

Written by the PM seat (Claude Code, Opus 5.5) and delivered in chat on Mon 7 Dec 2026 as the
opening prompt of the builder's own session (Claude Code, `claude-opus-5-5`, `high`). The archived
copy's file time is 12:33 PM EST, six minutes after the rulings it answers. The builder opened draft
#449 at 8:53 PM EST the same day (`gh pr view 449 --repo BeniCheni/kickoff --json createdAt` prints
2026-12-08T01:53:14Z). The review cycle, from Pass 0 to the squash, is in
[`fix-pack-pass-0-prompt.md`](fix-pack-pass-0-prompt.md).

It answers the six rulings Beni made on Mon 7 Dec 2026 at 12:27 PM, all as recommended (the PM
seat's calibration plan, "Rulings received"; the time is the plan's):

- **1.** Move the +5 into the wordmark as a mark, without the framed-button box.
- **2.** Split the controls: the band's control stays the one saved, site-wide motion preference,
  and the Rack gains its own pause for the visit. This amends the second edition's "one app-wide
  motion control" ruling.
- **3.** A 4 s first hold and 5 s holds, with the Rack looping while it is in view, in place of
  v0.6.0's 9 s and 7 s single pass.
- **4.** Ship the fix pack first, as its own pull request and release.
- **5.** A new landscape photograph set for the gallery wall, through fal under the $1.50-a-job and
  $6-a-session caps.
- **6.** Design the gallery in pen.dev first, then build from the boards.

Rulings 1 to 4 are the fix pack's. Rulings 5 and 6 belong to the gallery stages that follow, which
the brief lists as out of scope. The brief below is the text under the archived copy's rule, as
delivered, one line per paragraph; the archived copy already wrote its paths with `~`, so nothing in
it changed.

```text
You are the builder seat for Kickoff's Cosmic Horror fix pack: a Claude Code session on Opus 5.5 at High effort, started to build this one pull request. If you are not that session, stop and say so. If this paste looks cut short, the full brief is on disk at ~/code/kickoff/docs/cosmic-horror-fix-pack-build-prompt.md (untracked in the main checkout); read it there.

## Context

Kickoff (github.com/BeniCheni/kickoff) shipped Fergie Time's second edition as v0.6.0 on 5 Dec 2026 and v0.6.1 on 6 Dec. On Mon 7 Dec Beni reviewed it on a desktop and found the art boxed in, the motion controls unclear and the animation invisible, the text too small to read without zooming, a +5 in the band that does nothing when clicked, and an empty band. The plan that answers him is ~/code/kickoff/docs/cosmic-horror-calibration-plan.md (untracked; read it whole before you start). Beni ruled its six decisions on Mon 7 Dec 2026 at 12:27 PM, all as recommended. This pull request is its Stage A, "the fix pack", which ships on its own before the gallery redesign. It needs no new design: each item below is a defect against the boards in docs/design/ or against what a reader can use.

## Read first

1. CLAUDE.md, "Verification discipline". AGENTS.md, "Review tiers" and "Tier 3 paths". .claude/rules/design-system.md.
2. ~/code/kickoff/docs/cosmic-horror-calibration-plan.md, whole, including "Rulings received".
3. The boards this work answers to: docs/design/5-handoff/09-B4-the-rack.webp, docs/design/5-handoff/05-B1t-friday-poster-1000.webp, docs/design/2-the-paperback/b4-the-rack.webp.
4. docs/v0.2.6-ideas.md rows 148, 151 and 152 (the decorative layer's frame governor).
5. The code: src/components/ImprintBand.tsx, MotionControl.tsx, glyphs.tsx (PlusFive), PosterRack.tsx; src/lib/rackRotation.ts, useRackRotation.ts, decorativeTime.ts, posterScene.ts; src/shell.css; and their tests, tests/rackRotation.test.ts, tests/dom/rack.test.tsx, tests/dom/motion.test.tsx, tests/dom/glyphs.test.tsx, tests/dom/appHeader.test.tsx, tests/bandPins.test.ts, web/test/hit-areas.test.ts, web/test/header-shared.test.tsx.

Precedence is the repo's: the boards, then the plan's rulings, then this brief. Where the 7 Dec rulings and an earlier ruling disagree, the 7 Dec ruling wins. Note every resolution in the pull request body.

## Setup

1. Make your worktree outside the sandbox (the repository's .git/worktrees is read-only inside it): `git -C ~/code/kickoff fetch origin && git -C ~/code/kickoff worktree add ~/code/kickoff-fix-pack -b claude/calibration-fix-pack origin/main`. Base is origin/main; at the time of writing that is cabfd7d. Work only in ~/code/kickoff-fix-pack.
2. `node --version` (24.x). `npm ci` at the root and `npm --prefix web ci` (both need registry.npmjs.org).
3. Baseline: `npm run typecheck` clean and `npm test` green at the root; `npm --prefix web run typecheck` and `npm --prefix web test` green. Record the test and file counts. If any is red, stop and report.

## The items

Build them in this order, one storytelling commit per item at least, typecheck and tests green at every commit. Commit as yourself: `git -c user.name=Claude -c user.email=noreply@anthropic.com commit …`.

F1 · The +5 joins the wordmark. Today PlusFive (src/components/glyphs.tsx:54-63) is an aria-hidden SVG in the controls row (src/components/ImprintBand.tsx:67), drawn in an outlined box, so readers take it for a button that does nothing. Ruling 1: move it into the wordmark lockup, beside "Kickoff" and its strap, as the imprint's mark. It stays aria-hidden and focusable="false", gets no handler and no pointer cursor, and loses the cover-ink outline on its ground (src/shell.css .plus-five-ground) so it no longer reads as a control. It must not push the controls off the 44 px row at 360 px; web/test/hit-areas.test.ts's band checks must still pass (including "covers the strap"). Show it at 360, 390 and 1440 in both themes in the pull request.

F2 · The controls say what they do. Ruling 2 splits them. (a) The band's motion control stays the one saved, site-wide preference (`kickoff-motion`), with every rule it has today (reduced motion, the visit-only "Start motion", the pre-paint read). From 600 px up its name is shown as visible text beside the disc. The visible word is the accessible name, "Stop motion" or "Start motion", so WCAG 2.5.3 (label in name) holds; this deliberately departs from the plan's draft words "Motion on / Motion off", and the pull request says why. (b) The Rack's "Stop rotation / Start rotation" button (src/components/PosterRack.tsx:121-126), which today flips the site-wide preference, becomes the Rack's own control for the visit, never saved. With site motion on and the Rack turning it reads "Pause" with a pause glyph; pressed, the Rack stops on the book it shows and the button reads "Play"; pressed again, it resumes from that book with a fresh hold. A pointer, a finger or keyboard focus resting on the Rack still makes it wait, as now, and the button keeps reading "Pause" through that wait. With site motion off the Rack does not turn, and its button reads "Start motion" and performs exactly the band's toggle, so a reader looking at the Rack has a way to start it; once motion is on, the button reads "Pause". The Rack's Pause stops rotation only: the decorative layer follows the site preference, as today. A reload starts the Rack turning again (nothing is stored). This amends the 13 Nov 2026 ruling of "one app-wide motion control"; say so in CHANGELOG [Unreleased].

F3 · A cadence a reader can see. Ruling 3. In src/lib/rackRotation.ts: FIRST_HOLD 9000 → 4000, HOLD 7000 → 5000. CROSS (1800) and SWAP (1450) stay as they are, so every crossing is one the flash gate has already measured. The Rack no longer makes one pass and rests: after the last book it crosses to the first and keeps turning for as long as it is in view, the tab is visible and nothing pauses it. The clock still suspends off-screen and in a hidden tab, exactly as now. Choosing a book (a marker, an arrow, a swipe) shows it with a fresh 5 s hold and the loop continues from it. The marker's hold bar follows the new holds. Update tests/rackRotation.test.ts and tests/dom/rack.test.tsx to the ruled numbers and the loop; the tests that pin the waits under pointer, finger and focus, the off-screen and hidden-tab suspension, and the motion-off still keep their substance.

F4 · Markers a person can read. Today each marker prints the book's full title at 10 px squeezed to 60% width (src/shell.css:1671 and :1676), about 6 px wide. Print the book's Brooklyn weekday in three capitals (MON … SUN), as board B4 draws them (FRI SAT SUN REG), and REG for the Register, at 12 px or more with no horizontal squeeze. Take the weekday from the book's date through the existing helpers in src/lib/time.ts; time.ts is a Tier 3 file, so do not change it unless you must, and say so if you do. The full name stays the marker's accessible name (`names[i]` in PosterRack.tsx). Add a test that a Mon–Sun week never gives two markers the same label.

F5 · A Rack a mouse can drive. Today it takes a drag and nothing else: no arrows, no keys, no trackpad. Add previous and next buttons beside the markers, shown where `(hover: hover) and (pointer: fine)` matches, each with a 44 × 44 px hit area and an accessible name that names the book it will show. While focus is inside the Rack region, ← and → step one book (never while focus is in a text field elsewhere on the page). A horizontal trackpad gesture (|deltaX| greater than |deltaY|) steps one book per gesture, by an accumulated threshold and a short settle, and a vertical wheel is never prevented. A fine pointer gets a grab cursor over the faces, grabbing during a drag; the drag thresholds stay. The phone's swipe and tap are unchanged. The hint under the Rack names the inputs that exist on that device: "Tap to open · swipe" on touch, "Click to open · drag or ← →" with a fine pointer, at 12 px or more.

F6 · A type floor. 73% of the Poster's visible characters are set at 10–12 px, at 1440 and at 390 alike (40% at 10 px), measured with the snippet in the plan's appendix. `src/shell.css` has 40 rules at 11.5 px or less, and src/components/TablePage.tsx:119 has `text-[10px]`; regenerate the list with the plan's method rather than trusting this count. The floor: no text under 12 px at any width; the fixture meta line, the stadium clocks, the cover band, the book date line and the Register's cells at 13 px or more on a phone. From 1024 px up, one desktop step: reading and data text about 2 px larger (fixture names, meta lines, clocks, the Register's rows), labels unchanged above the floor. The Rack's faces stay 360 px wide in this pull request (the gallery widens them later), so cover type only meets the floor. Consequences to handle, not avoid: the band's measured height and `--band-height` (118 px today) move with the provenance line, together with tests/bandPins.test.ts and the Table's pinned offsets; at 360 px a line that no longer fits wraps by design (dotted leaders, both clocks, date lines, the shelf's spines, the form pips) instead of shrinking back under the floor. No data-honesty assertion changes. Moments' own CSS is out of scope; its band takes the change because the band is shared.

F7 · Decoration that survives its first second. Ideas row 152: the governor (src/lib/decorativeTime.ts `firstSecond`, used at src/lib/posterScene.ts:212) stilled the Rack's decorative layer for the whole visit at startup, with no input, on a p95 of 21 ms. Find what runs in those startup frames with the bench (tests/harness/Bench.tsx) and web/scripts/decoration-evidence.mjs, then fix the cause, or start the governor's first second after the startup work it is wrongly charging, and decide row 148's question (whether frames that overlap input are set aside) with evidence. FRAME_BUDGET_MS stays 17.5. Done when three Shipping Automatic bench runs on this Mac keep the layer live, with their first-second p95s reported. If the cause cannot be found in a day's work, stop this item, report what the bench showed and leave the governor as it is. Close row 151 only if it falls out of the same fix.

## Out of scope

The gallery wall, full-bleed art, the band's transparency, a next-kickoff line in the band, new photographs, the 640 px page measure, the Ledger, the Table's structure, Moments beyond the shared band, the Next.js cutover, ideas rows 146, 149, 154 and 156, any version bump, release, tag or merge.

## Verification

1. `npm run typecheck` and `npm test` green at every commit, at the root and in web/.
2. The browser matrix in both apps: Fixtures, Table and Moments × Poster and Ledger × light and dark × 360, 375, 390, 1000, 1440 and 1920 px, with `document.documentElement.scrollWidth === window.innerWidth` asserted in every cell. Extend the existing runner (web/scripts/evidence.mjs, as web/scripts/clearing.mjs uses it) rather than writing a new one. Set the viewport before any screenshot.
3. Motion on, motion off, a reduced-motion device with no saved choice, and WebGL refused.
4. The flash gate (web/scripts/flash-gate.mjs) on the looping Rack, including the crossing from the last book back to the first.
5. Hit areas: every new control at least 44 × 44 px with no overlap, measured (web/test/hit-areas.test.ts and the matrix).
6. The plan's type snippet at 390 and 1440, before and after: the share under 12 px must be 0%.
7. The keyboard path through the Rack: Pause, the arrows, the markers, the centre face; ← and → only inside the Rack.
8. Write a short iPhone checklist into the pull request body for Beni's own sitting in Safari: load the Poster, rotate once, swipe the Rack, open a book, Pause and Play, toggle motion and theme, scroll to the shelf, read the smallest text.

## The pull request

Open it as a draft from claude/calibration-fix-pack against main, titled for a reader ("The fix pack: a Rack you can see and drive, and type you can read" or better). The body names the tier and the file that sets it (expect Tier 3 if tests/dom/appHeader.test.tsx or a src/lib file on the Tier 3 list changes; the tier workflow computes it), lists each item with its evidence, every precedence resolution (F2's label words at least), and anything you could not verify. Add CHANGELOG [Unreleased] entries under Changed and Fixed, written for a reader of the public repository, and say there that the motion-control ruling was amended. No version bump, no tag, no merge: the review follows the repo's tiers, and the release number is Beni's.

## Stop and report instead of guessing

If the baseline is red; if an item would need a data-honesty test weakened; if F2 cannot meet WCAG 2.2.2 and 2.5.3 together; if F6 at 360 px forces a layout change beyond wrapping; if F7 runs past a day. Report: the pull request link, its head commit, a table of items with evidence, the measured numbers, and open questions for Beni, each answerable in one word.
```
