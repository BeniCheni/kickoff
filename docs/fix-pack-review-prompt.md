# PR #449 — the Pass 1 opener and its sealed appendix, by Pass 0 (7 Dec 2026, TZ=America/New_York)

Written by the Pass 0 seat for #449 (Codex, `gpt-6.2-sol` at `high`) on Mon 7 Dec 2026, between the
PM seat's Pass 0 opener of about 10:25 PM EST and the seat's own record at 10:31:52 PM (comment
7504833979). The receipts' file times are 10:29:18 PM for the appendix and 10:29:40 PM for the
opener. It briefs a fresh Codex session on `gpt-6.2-astra` at `xhigh`, report-only, for Pass 1 at
Tier 3. The cycle that used it is in [`fix-pack-pass-0-prompt.md`](fix-pack-pass-0-prompt.md).

**Provenance.** The Codex seat archived this opener as `docs/fix-pack-review-prompt.md` in a commit
of its own, on a local branch `codex/fix-pack-review-archive` in its clone. That branch and clone
were deleted on 9 Dec 2026, so the commit cannot be cherry-picked as #447 did. What follows is the
plain copy the Codex seat wrote next to its archive commit, in `~/code/kickoff-receipts/pr449/`
(`pass1-opener.md` and `pass1-sealed-appendix.md`), committed here as Claude. Nobody checked that
the copy equals the archive commit while the commit existed. The one change to the text is that the
home-folder prefix is written `~`.

The opener and its appendix were delivered as two pastes: the opener first, and the appendix only
after Pass 1 said its findings were written, so Pass 1 could not read the leads before its own
findings. They are two blocks here.

## Paste one: the opener, as written by Pass 0

````text
You are the Pass 1 cold reviewer for BeniCheni/kickoff PR #449, a fresh Codex session on GPT-6.2 Astra (`gpt-6.2-astra`) at `xhigh`, report-only, in the README's "When Claude builds" Tier 3 seat. If you are not, or you built, pre-read or reviewed any part of #449, stop and say so.

ARCHIVE. If this paste is cut short, use `git -C ~/code/kickoff-pr449-pass0 show codex/fix-pack-review-archive:docs/fix-pack-review-prompt.md` or the plain copy at `~/code/kickoff-receipts/pr449/pass1-opener.md`. This is paste one. Open no sealed appendix until Beni sends paste two.

FIRST. Confirm the model and effort from `turn_context` in your own Codex session log, located by chat ID, and record the CLI version from the executable for your session. Stop if the seat does not match. Run `TZ=America/New_York date` before dating evidence. Use `/kickoff-pr-review 449 --pass 1`. If the command is unavailable in Codex, read and apply `.claude/skills/kickoff-pr-review/SKILL.md` directly. Read `AGENTS.md`, `CLAUDE.md` and the README's tiers and seats first, then read the skill, `pr-comment.md`, `browser-matrix.md`, `docs/HONESTY.md`, the applicable design, sync and release rules, and the current and previous ideas process notes as §1 directs.

LIMITS. Use a fresh isolated checkout at the detached PR head and your own browser context. Read the PR and check results without changing GitHub state. After paste two, the only authorized GitHub write is your single Pass 1 report with its §10 seat record. Fixes are the builder's, and adjudication and merge are Beni's. Leave the builder's worktree, the main checkout and `sync/scheduled` alone. Never run `npm run sync`; leave CI dispatch, reruns and cancellation alone. Keep host paths and private data out of the public comment.

COLD READ. Fetch `main` and `claude/calibration-fix-pack`. Start with `gh pr view 449 --repo BeniCheni/kickoff --json title,headRefName,baseRefName,headRefOid,files` and `git log --format=%H origin/main..<tip>`. Read the tree, diff, spec and tier result. Keep the PR body, commit messages, builder receipts and appendix closed. Save and date your numbered findings in a local file and tell Beni they are written before paste two. Then read the appendix, body and commit messages, recording each lead's disposition and adding any new findings below the saved ones. Leave the saved findings intact.

TARGET. Draft [PR #449](https://github.com/BeniCheni/kickoff/pull/449), "The fix pack: a Rack you can see and drive, and type you can read", from `claude/calibration-fix-pack` into `main`. Pass 0 pinned `ccafeace68f646d2185af611bf96cb63092c6b5a` (`git rev-parse origin/claude/calibration-fix-pack`), with `origin/main` at `fb4b29295cacb467dbfa3b90a5311216c8b65771` and merge base `cabfd7d288327643e45c2370c64c277259d17696` (`git rev-parse origin/main`; `git merge-base origin/main origin/claude/calibration-fix-pack`). Re-pin both and stop for Beni if the PR head moved beyond Pass 0's recorded SHA. At those pins, `git rev-list --count cabfd7d..ccafeac` gave 12, and `git diff --shortstat cabfd7d ccafeac` gave 30 files, +806/−210. The tier label is `tier-3`. The `tier` job used main at `fb4b292` and computed Tier 3 because `tests/dom/posterClock.test.tsx` matches AGENTS.md (`gh run view 47977532668 --repo BeniCheni/kickoff --job 147178519162 --log`). `gh pr checks 449 --repo BeniCheni/kickoff` showed `verify`, `tier`, Vercel, Vercel Preview Comments and `vercel-smoke` passing. Pull current results for the reviewed tip.

ROUTING AND SCOPE. This is Stage A of the Cosmic Horror calibration after Beni's desktop review of v0.6.1. The planning seat reports that Claude Code built it on Opus 5.5 at High in "Cosmic Horror fix pack", as requested in its build brief. The README seats table names Fable 5.2 `high` as the default Tier 3 builder, with a pre-read for Fable builds only. This Opus build went directly to Pass 0. Record the routing fact with its attribution, outside the code findings. Beni owns the release number. Verify the non-release scope with `git diff cabfd7d..ccafeac -- CHANGELOG.md package.json package-lock.json web/package.json web/package-lock.json studio/package.json studio/package-lock.json README.md` and `git tag --points-at ccafeac`. Pass 0 saw only `[Unreleased]` additions there and no tag at the tip.

SPEC OF RECORD. Use the tracked boards, then Beni's dated rulings, then the build brief, applying its precedence line below. The 7 Dec motion ruling amends the earlier one as quoted. The plan and build brief are untracked in Beni's main checkout. The governing build lines and rulings are quoted here so this paste is sufficient. Inspect the three board images at the pinned tree and read the tracked `docs/design/5-handoff/second-edition-handoff.md` and ideas rows named below. Record each precedence resolution. Scope questions the sources leave open belong to Beni.

BUILD BRIEF, Mon 7 Dec 2026, verbatim excerpts from `docs/cosmic-horror-fix-pack-build-prompt.md`.

L7 | You are the builder seat for Kickoff's Cosmic Horror fix pack: a Claude Code session on Opus 5.5 at High effort, started to build this one pull request. If you are not that session, stop and say so. If this paste looks cut short, the full brief is on disk at ~/code/kickoff/docs/cosmic-horror-fix-pack-build-prompt.md (untracked in the main checkout); read it there.

L17 | 3. The boards this work answers to: docs/design/5-handoff/09-B4-the-rack.webp, docs/design/5-handoff/05-B1t-friday-poster-1000.webp, docs/design/2-the-paperback/b4-the-rack.webp.

L18 | 4. docs/v0.2.6-ideas.md rows 148, 151 and 152 (the decorative layer's frame governor).

L21 | Precedence is the repo's: the boards, then the plan's rulings, then this brief. Where the 7 Dec rulings and an earlier ruling disagree, the 7 Dec ruling wins. Note every resolution in the pull request body.

L33 | F1 · The +5 joins the wordmark. Today PlusFive (src/components/glyphs.tsx:54-63) is an aria-hidden SVG in the controls row (src/components/ImprintBand.tsx:67), drawn in an outlined box, so readers take it for a button that does nothing. Ruling 1: move it into the wordmark lockup, beside "Kickoff" and its strap, as the imprint's mark. It stays aria-hidden and focusable="false", gets no handler and no pointer cursor, and loses the cover-ink outline on its ground (src/shell.css .plus-five-ground) so it no longer reads as a control. It must not push the controls off the 44 px row at 360 px; web/test/hit-areas.test.ts's band checks must still pass (including "covers the strap"). Show it at 360, 390 and 1440 in both themes in the pull request.

L35 | F2 · The controls say what they do. Ruling 2 splits them. (a) The band's motion control stays the one saved, site-wide preference (`kickoff-motion`), with every rule it has today (reduced motion, the visit-only "Start motion", the pre-paint read). From 600 px up its name is shown as visible text beside the disc. The visible word is the accessible name, "Stop motion" or "Start motion", so WCAG 2.5.3 (label in name) holds; this deliberately departs from the plan's draft words "Motion on / Motion off", and the pull request says why. (b) The Rack's "Stop rotation / Start rotation" button (src/components/PosterRack.tsx:121-126), which today flips the site-wide preference, becomes the Rack's own control for the visit, never saved. With site motion on and the Rack turning it reads "Pause" with a pause glyph; pressed, the Rack stops on the book it shows and the button reads "Play"; pressed again, it resumes from that book with a fresh hold. A pointer, a finger or keyboard focus resting on the Rack still makes it wait, as now, and the button keeps reading "Pause" through that wait. With site motion off the Rack does not turn, and its button reads "Start motion" and performs exactly the band's toggle, so a reader looking at the Rack has a way to start it; once motion is on, the button reads "Pause". The Rack's Pause stops rotation only: the decorative layer follows the site preference, as today. A reload starts the Rack turning again (nothing is stored). This amends the 13 Nov 2026 ruling of "one app-wide motion control"; say so in CHANGELOG [Unreleased].

L37 | F3 · A cadence a reader can see. Ruling 3. In src/lib/rackRotation.ts: FIRST_HOLD 9000 → 4000, HOLD 7000 → 5000. CROSS (1800) and SWAP (1450) stay as they are, so every crossing is one the flash gate has already measured. The Rack no longer makes one pass and rests: after the last book it crosses to the first and keeps turning for as long as it is in view, the tab is visible and nothing pauses it. The clock still suspends off-screen and in a hidden tab, exactly as now. Choosing a book (a marker, an arrow, a swipe) shows it with a fresh 5 s hold and the loop continues from it. The marker's hold bar follows the new holds. Update tests/rackRotation.test.ts and tests/dom/rack.test.tsx to the ruled numbers and the loop; the tests that pin the waits under pointer, finger and focus, the off-screen and hidden-tab suspension, and the motion-off still keep their substance.

L39 | F4 · Markers a person can read. Today each marker prints the book's full title at 10 px squeezed to 60% width (src/shell.css:1671 and :1676), about 6 px wide. Print the book's Brooklyn weekday in three capitals (MON … SUN), as board B4 draws them (FRI SAT SUN REG), and REG for the Register, at 12 px or more with no horizontal squeeze. Take the weekday from the book's date through the existing helpers in src/lib/time.ts; time.ts is a Tier 3 file, so do not change it unless you must, and say so if you do. The full name stays the marker's accessible name (`names[i]` in PosterRack.tsx). Add a test that a Mon–Sun week never gives two markers the same label.

L41 | F5 · A Rack a mouse can drive. Today it takes a drag and nothing else: no arrows, no keys, no trackpad. Add previous and next buttons beside the markers, shown where `(hover: hover) and (pointer: fine)` matches, each with a 44 × 44 px hit area and an accessible name that names the book it will show. While focus is inside the Rack region, ← and → step one book (never while focus is in a text field elsewhere on the page). A horizontal trackpad gesture (|deltaX| greater than |deltaY|) steps one book per gesture, by an accumulated threshold and a short settle, and a vertical wheel is never prevented. A fine pointer gets a grab cursor over the faces, grabbing during a drag; the drag thresholds stay. The phone's swipe and tap are unchanged. The hint under the Rack names the inputs that exist on that device: "Tap to open · swipe" on touch, "Click to open · drag or ← →" with a fine pointer, at 12 px or more.

L43 | F6 · A type floor. 73% of the Poster's visible characters are set at 10–12 px, at 1440 and at 390 alike (40% at 10 px), measured with the snippet in the plan's appendix. `src/shell.css` has 40 rules at 11.5 px or less, and src/components/TablePage.tsx:119 has `text-[10px]`; regenerate the list with the plan's method rather than trusting this count. The floor: no text under 12 px at any width; the fixture meta line, the stadium clocks, the cover band, the book date line and the Register's cells at 13 px or more on a phone. From 1024 px up, one desktop step: reading and data text about 2 px larger (fixture names, meta lines, clocks, the Register's rows), labels unchanged above the floor. The Rack's faces stay 360 px wide in this pull request (the gallery widens them later), so cover type only meets the floor. Consequences to handle, not avoid: the band's measured height and `--band-height` (118 px today) move with the provenance line, together with tests/bandPins.test.ts and the Table's pinned offsets; at 360 px a line that no longer fits wraps by design (dotted leaders, both clocks, date lines, the shelf's spines, the form pips) instead of shrinking back under the floor. No data-honesty assertion changes. Moments' own CSS is out of scope; its band takes the change because the band is shared.

L45 | F7 · Decoration that survives its first second. Ideas row 152: the governor (src/lib/decorativeTime.ts `firstSecond`, used at src/lib/posterScene.ts:212) stilled the Rack's decorative layer for the whole visit at startup, with no input, on a p95 of 21 ms. Find what runs in those startup frames with the bench (tests/harness/Bench.tsx) and web/scripts/decoration-evidence.mjs, then fix the cause, or start the governor's first second after the startup work it is wrongly charging, and decide row 148's question (whether frames that overlap input are set aside) with evidence. FRAME_BUDGET_MS stays 17.5. Done when three Shipping Automatic bench runs on this Mac keep the layer live, with their first-second p95s reported. If the cause cannot be found in a day's work, stop this item, report what the bench showed and leave the governor as it is. Close row 151 only if it falls out of the same fix.

L49 | The gallery wall, full-bleed art, the band's transparency, a next-kickoff line in the band, new photographs, the 640 px page measure, the Ledger, the Table's structure, Moments beyond the shared band, the Next.js cutover, ideas rows 146, 149, 154 and 156, any version bump, release, tag or merge.

L53 | 1. `npm run typecheck` and `npm test` green at every commit, at the root and in web/.

L54 | 2. The browser matrix in both apps: Fixtures, Table and Moments × Poster and Ledger × light and dark × 360, 375, 390, 1000, 1440 and 1920 px, with `document.documentElement.scrollWidth === window.innerWidth` asserted in every cell. Extend the existing runner (web/scripts/evidence.mjs, as web/scripts/clearing.mjs uses it) rather than writing a new one. Set the viewport before any screenshot.

L55 | 3. Motion on, motion off, a reduced-motion device with no saved choice, and WebGL refused.

L56 | 4. The flash gate (web/scripts/flash-gate.mjs) on the looping Rack, including the crossing from the last book back to the first.

L57 | 5. Hit areas: every new control at least 44 × 44 px with no overlap, measured (web/test/hit-areas.test.ts and the matrix).

L58 | 6. The plan's type snippet at 390 and 1440, before and after: the share under 12 px must be 0%.

L59 | 7. The keyboard path through the Rack: Pause, the arrows, the markers, the centre face; ← and → only inside the Rack.

L60 | 8. Write a short iPhone checklist into the pull request body for Beni's own sitting in Safari: load the Poster, rotate once, swipe the Rack, open a book, Pause and Play, toggle motion and theme, scroll to the shelf, read the smallest text.

L64 | Open it as a draft from claude/calibration-fix-pack against main, titled for a reader ("The fix pack: a Rack you can see and drive, and type you can read" or better). The body names the tier and the file that sets it (expect Tier 3 if tests/dom/appHeader.test.tsx or a src/lib file on the Tier 3 list changes; the tier workflow computes it), lists each item with its evidence, every precedence resolution (F2's label words at least), and anything you could not verify. Add CHANGELOG [Unreleased] entries under Changed and Fixed, written for a reader of the public repository, and say there that the motion-control ruling was amended. No version bump, no tag, no merge: the review follows the repo's tiers, and the release number is Beni's.

L68 | If the baseline is red; if an item would need a data-honesty test weakened; if F2 cannot meet WCAG 2.2.2 and 2.5.3 together; if F6 at 360 px forces a layout change beyond wrapping; if F7 runs past a day. Report: the pull request link, its head commit, a table of items with evidence, the measured numbers, and open questions for Beni, each answerable in one word.

BENI'S RULINGS, Mon 7 Dec 2026, 12:27 PM ET. Verbatim binding rows from "Rulings received" in `docs/cosmic-horror-calibration-plan.md`.

| 1 | The +5: move it into the wordmark as a mark, give it a job (needs a design), or remove it? | **Move** it into the wordmark, without the framed-button box. |

| 2 | Split the controls: the Rack's button pauses the Rack for the visit, the band's stays the site-wide motion preference? | **Split.** This amends the second edition's "one app-wide motion control" ruling (D2–D14, 13 Nov 2026): the band's control stays the one saved preference, and the Rack gains a pause for the visit that the preference overrides. |

| 3 | New cadence: 4 s first hold, 5 s holds, the Rack keeps turning while in view? | **Yes, 4 s / 5 s and keeps looping** while in view. It replaces v0.6.0's 9 s / 7 s single pass. |

| 4 | Ship the fix pack first, on its own, before the gallery? | **Fix pack first,** as its own pull request and release. |

BENI'S RULINGS, Mon 7 Dec 2026, about 9:55 PM ET. The PM seat relayed Beni's exact option labels from the questions at `4853383`. (1) Band gaps under 375 px, "Keep (Recommended)". (2) The spine words READING and matches, "Squeeze (Recommended)". (3) The club tile, "Label, 12 px (Recommended)". (4–5) Handle Moments' own sub-12 px type in a later PR and re-sit the bench on Beni's iPhone before closing row 152, "Yes to both (Recommended)". (6) Beni reserved the release number. The PR is unnumbered. Treat the late picks as PM-relayed rulings and the builder's record in the PR body as a claim to check after the cold findings are saved.

TYPE MEASUREMENT. The plan's "Appendix — the text-size snippet" (Mon 7 Dec 2026) is reproduced below. Re-run it before and after at 390 and 1440. Also measure unrounded computed font sizes against the floor at every required width, since the snippet rounds sizes and the shares. Apply the approved Moments scope and test its shared band.

Run in the page's console after load; it weights each visible text node by its character count.

```js
const t = {}; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n
while ((n = w.nextNode())) {
  const s = n.textContent.trim(); if (!s) continue
  const cs = getComputedStyle(n.parentElement)
  if (cs.visibility === 'hidden' || cs.display === 'none') continue
  if (!n.parentElement.getBoundingClientRect().width) continue
  const k = Math.round(parseFloat(cs.fontSize)); t[k] = (t[k] || 0) + s.length
}
const sum = Object.values(t).reduce((a, b) => a + b, 0)
Object.fromEntries(Object.entries(t).map(([k, v]) => [k + 'px', Math.round(100 * v / sum) + '%']))
```

HEAD AND LANDING. Run root and web typechecks and tests at the pinned head (`npm run typecheck`, `npm test`, `npm --prefix web run typecheck`, `npm --prefix web test`), then the production builds and evidence. Inspect the repo CI recipe for other triggered gates. Use `git diff origin/main...<tip>` for scope and coverage, and `cabfd7d..<tip>` for the historical assertions. Reproduce the landing tree with `git merge-tree --write-tree <tip> origin/main`, and exercise the cadence and wrapping on the merged snapshot's week in an isolated checkout. Run any affected gates there, name the head and landing base separately, and list exactly what ran where. A clean merge is a Git check. Report the browser behavior separately.

FULL BROWSER MATRIX. Both the built Vite reader and the production Next reader, every Poster/Ledger × light/dark × Fixtures/Table/Moments cell at 360, 375, 390, 1000, 1440 and 1920 px. Set the viewport before any screenshot and assert `document.documentElement.scrollWidth === window.innerWidth` in every cell. Confirm each server process's checkout before testing. Use `node web/scripts/clearing.mjs <scratch-dir>` or the full `node web/scripts/evidence.mjs <scratch-dir>` with the documented `KICKOFF_*_ORIGIN` settings and a separate dev harness. Audit that the assertions actually ran. Record missing cells, browser limits and the difference between synthetic inputs, emulation and a physical phone.

F1–F7 VERIFICATION. Give each item a result against its quoted paragraph and the boards. For F1, check the mark's semantics and the band at the narrow end. For F2, check the label and accessible name, saved site preference, reduced-motion default, visit-only override, pre-paint read and throwing storage, and verify Rack Pause/Play write no preference. Prove reload rotates anew when site motion permits, Rack Start motion uses the band's behavior, and the decoration follows the site's setting. For F3, compare CROSS and SWAP with `cabfd7d`; verify manual selection and suspended states, last-to-first and later cycles, the hold indicator and flash gate. Measure the wrap crossing under the same flash thresholds and verify the runner actually visits it. For F4 and F5, verify full accessible book names, distinct weekday labels, keyboard scope, one step per horizontal gesture, vertical scroll, grab/drag and touch swipe/tap. For F6, measure the 12 px floor and the phone/desktop steps, a 4.5:1 contrast floor for the changed text pairs in both themes, including edge/spill states, and every hit area against 44 × 44 px with overlap checks. The full runner's contrast report can exit zero with failures. Inspect raw results and distinguish its large-text exception from this brief's requested check. For F7, establish the shipped behavior, measure what the new bench shows in Shipping/Automatic, compare the governor policy and its budget, and state what still needs Beni's iPhone.

DATA HONESTY. Compare test and evidence assertions one by one with `cabfd7d`, beginning with `git diff cabfd7d..<tip> -- tests/dom/posterClock.test.tsx`. The resting marker now comes from the first field of `aria-label` (split at a comma) where the test formerly read the marker's `<b>`. Ask what regressions each version would catch and use a negative control where semantic equivalence is unclear. Count retimed timing checks and changed selectors separately from any weakened behavioral assertion. Confirm `src/data/*.json` and `.github/workflows/sync.yml` are unchanged in the PR and verify the `?only=` / `&date=` contract through the affected entry points. Handle latent fixture states with repo test specimens and the serve-only harness.

REPORT. After paste two, use `pr-comment.md` and §7 for one report with the exact reviewed SHA, verdict, numbered findings against the spec and against standards, the smallest fix for each, F1–F7 outcomes, precedence resolutions, actual commands and coverage, sealed-lead dispositions, limits and a §9 retro. Use repo-relative paths or public evidence links in that comment. Cite the quoted requirement and date for a spec finding. Leave row 152's closure to Beni's iPhone sitting. Install the pinned elenchus, check the incoming chain, validate the §10 v1.2 Pass 1 seat record including path coverage and findings, re-fetch the PR head immediately before posting and stop for Beni if it changed. Post once, then report the comment link and both elenchus readbacks in chat.
````

## Paste two: the sealed appendix, as written by Pass 0

```text
# verify independently

Paste two for Kickoff PR #449, after Pass 1 has saved its numbered cold findings and told Beni they are written. The PM seat supplied these leads from its Mon 7 Dec 2026, 10:20 PM EST read. The quoted measurements below are builder claims, with the retrieval command used by Pass 0 where applicable. Re-run the measurement yourself at the pinned head. Mark each lead reproduced, not reproduced or not checked, attach the command, and give any new finding the next unused number below the saved findings.

L1. Spine squeeze (`ccafeac`). `cat spine-fit.json` in the local builder receipts shows claimed READING scaleX .939 at 360 and .981 at 375, none at 390, and matches .861, .898 and .937. It shows all spine lines inside the inner edges at 360/375/390/1000, with squeezed words within 0.06 px of the edges. Use `git diff 4853383..ccafeac -- src/shell.css src/components/BookShelf.tsx` and re-measure both apps. Compare text content, transformed word boxes and border-adjusted inner edges, and confirm desktop type is unsqueezed.

L2. Contrast. `rg -n '4179|5\.73|2\.83|3\.59|7\.08|5\.86' pr-body.md evidence.log` in the builder receipts retrieves its claim of 4,179 samples, zero below the floor, worst 5.73:1 (POSTPONED). It says the earlier 2.83:1 ("3 matches") and 3.59:1 ("NOW READING") spills are gone, with the upcoming spine's ink at least 7.08:1 and the red reading head at least 5.86:1. Re-run `node web/scripts/evidence.mjs <scratch-dir> --enforce`, inspect the raw samples under the brief's 4.5:1 criterion and reproduce the before/after pairs with a controlled viewport and ink/background probe.

L3. F7 as shipped. `git show -s --format='%h %s' 157987c` reads "157987c F7 (in progress): the bench reports every governor's first second". Use `git show 157987c -- tests/harness src/lib/posterScene.ts src/lib/decorativeTime.ts web/scripts/decoration-evidence.mjs`, the changelog, the PR body and an independent Shipping/Automatic bench run. Establish what instrumentation and behavior this PR actually delivers, where the reader would learn what remains, and whether row 152 remains open for Beni's iPhone re-sit.

L4. Gate counts. `rg -n '1789|182 passed|144/144|full runner' pr-body.md` in the builder receipts retrieves the claim at `ccafeac`: root 140 files, 1,789 passed and 2 skipped; web 29 files, 182 passed; both typechecks clean. The claimed evidence run exits 0 with 144/144 matrix cells, 72 week cells, 144 Table cells, 42 Table states, 8 harness cases, a 44-entry face map and no flash failures. Run the root and web gate commands in the opener and the full evidence runner. Inspect the receipt and flash CSV for what was sampled, including the loop wrap.

L5. F2 wording and amendment. The spec records "Motion on / Motion off" as the draft wording and calls for the visible "Stop motion" / "Start motion" label and accessible name. Check both states at the 600 px threshold, the label below it and what the accessibility tree reports. Use `git diff cabfd7d..ccafeac -- CHANGELOG.md src/components/ImprintBand.tsx src/shell.css` and check the Nov 13 amendment in `[Unreleased]`. Test the saved and temporary paths in the opener.

L6. F1 semantics and hit areas. Use `git diff cabfd7d..ccafeac -- src/components/ImprintBand.tsx src/components/glyphs.tsx web/test/hit-areas.test.ts` to check the +5 has `aria-hidden`, `focusable="false"`, no handler and no pointer cursor. At 360 px measure the band's 44 px row and strap clearance. Compare the "covers the strap" and other band assertions against the base, including any changes to what the runner considers a control.

L7. Base drift. `git diff --name-status cabfd7d..fb4b292` shows only snapshot and digest changes. `git merge-tree --write-tree ccafeac fb4b292` produced a tree. Re-pin main and drive the Rack on the merged snapshot at `?lens=poster&tab=fixtures&date=2026-12-07`. Test the PM's seven-book premise and report whether the longer week affects cadence, wrap or the marker assertions.

L8. Offline face-map exemption. `git diff cabfd7d..ccafeac -- web/scripts/evidence.mjs` exposes a weekday-marker exemption in the bundled-text check. Test the builder's MON/Monaco collision explanation. Confirm whether the exemption is scoped to generated weekday labels and whether a genuine missing bundled face, including on fixture or club text, can still fail the check.
```
