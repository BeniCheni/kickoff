# Kickoff design overhaul, PR 7b: the offline trim, the build brief (Sat 28 Nov 2026, TZ=America/New_York)

The Kickoff Overall Planner wrote this from the PM seat (Claude Code, `claude-opus-5-5` at `high`)
at about 6:15 PM EST on Sat 28 Nov 2026. It is based on a fresh read of `overhaul/second-edition`
at `ae2f985` (PR 7's squash) and `main` at `b26be6f`. The plan requires that read: PR 7b's brief
"is written from a fresh read once PR 7 merges, and not before" (`docs/design-overhaul-plan.md`,
section 4.2, amended Wed 18 Nov).

**Beni's rulings this brief carries.**

- 18 Nov, at #341's Pass 3: "Trim", then "Merge now, trim later", and "Yes, PR 7b".
- 28 Nov, about 5:55 PM EST, on the v0.6.0 estimate ("Yes, all seven"): Codex builds PR 8 and PR 9.
  PR 7b and PR 8 go **in order**. #389 waits for v0.6.0. `main`'s `[Unreleased]` lines fold into
  v0.6.0. #402 starts after v0.6.0. #379 is refreshed.
- R4 of 22 Nov: Codex is the default builder. The estimate set PR 7b's seats as PR 7's.

**What the PM seat measured at `ae2f985`.** Each line came from a command run in this session.

- `scripts/inline-faces.ts` inlines both halves of six faces into the offline and single files:
  12 woff2 files (Oswald, Inter, Kickoff Mono 400, 500 and 600, Caslon 400).
- In `public/faces.css`, every extended half of those faces declares the same `unicode-range`.
  Every Latin half also declares one range, shared by all six.
- Outside the Latin halves, the three `src/data` files hold two characters, Ş (U+015E) and
  ğ (U+011F), three times each. That is true at `ae2f985` and on `main` at `b6617c1`.
- No `.ts`, `.tsx`, `.css` or `.html` file under `src/` (excluding `src/data/`), and neither
  `index.html` nor `offline.html`, holds a character in the extended range. The arrows and emoji
  the app's own copy uses fall outside both halves.
- At #341, each file grew by 148,593 bytes for the six-face set (#341's Pass 2), and 106,864
  bytes of base64 were five extended halves that no snapshot character needed (#341's Pass 1).
  Only Inter's was used, for Şükrü Saracoğlu (`docs/design-overhaul-pr1b-review-prompt.md`).
  (Attribution corrected Sun 29 Nov 2026, from #410's cold read.)

Delivered in chat. This copy is the archive. Codex built it as #408, which squash-merged into
`overhaul/second-edition` as `60a772d` on Sun 29 Nov 2026.

````text
You are PR 7b's builder, Codex on gpt-6.2-sol at xhigh. Confirm the model and effort from your own session record and put them on the first line of every PR comment. Your session may be rooted at ~/code. Work only in the folders this brief names.
FIRST: read this brief from its archive with git -C ~/code/kickoff-planner-v060 show claude/overhaul-pr7b-brief:docs/design-overhaul-pr7b-implementation-prompt.md. That branch is local and unpushed. If the two differ, the archive wins.
Kickoff overhaul PR 7b: the offline trim, into overhaul/second-edition
WHERE TO WORK. Every earlier kickoff-pr* folder is gone. Make a fresh clone: git clone https://github.com/BeniCheni/kickoff.git ~/code/kickoff-pr7b. Fetch overhaul/second-edition and confirm it is at ae2f985c9083fd442cd5c24f9c15cb68ce0586be (PR 7's squash). If it has moved, say so and build on the new tip. Create codex/overhaul-pr7b-offline-trim from it. Add a detached base worktree at the same SHA as ~/code/kickoff-pr7b-base for before-and-after comparisons. Run npm ci at the root and in web/ of each. Servers: head on 7576 (Vite preview), 7577 (Next) and 7578 (harness), base on 7676 to 7678. Check each port is free, and each listener's cwd with lsof, before any browser claim. Keep receipts under ~/code/kickoff-receipts/pr7b-build/. Leave every other folder alone. gh, clone, fetch, push and listening on ports need the Bash sandbox off.
READ. AGENTS.md, CLAUDE.md, .claude/rules/design-system.md and .claude/rules/sync.md. In docs/design-overhaul-plan.md: section 3's PR 7b row and section 4.2's amendment of Wed 18 Nov ("the offline set, six faces now and trimmed later"). In docs/design-overhaul-pr1b-review-prompt.md: the B5 and B9 lines and the section "The re-run's result, Beni's rulings and the merge handoff". Then scripts/inline-faces.ts, scripts/strip-face-css-comments.ts, public/faces.css, public/fonts/RECORD.md, tests/faces.test.ts, tests/font-record.test.ts, scripts/scan-offline-bundle.ts, offline.html, vite.config.ts (the single and offline modes) and web/scripts/evidence.mjs (the offline cells). Run TZ=America/New_York date before dating anything.
THE GOAL. The offline file and the single file carry a face's extended half only when that face draws a character from the inlined data that needs it. Today that should be Inter's extended half alone, for the Ş and ğ of Şükrü Saracoğlu. Confirm it from the rendered page. Do not take it from the plan or from this brief.
WHAT MUST STAY TRUE (plan 4.2; Beni's rulings 3 and 9). (a) No glyph changes. For the snapshot a file is built from, the trimmed file draws exactly what the six-face set draws, so the offline cells are pixel-identical to the base. (b) A sync never turns verify red. Sync PRs merge once verify is green, so no test may fail just because a new snapshot brings a new character. Either the build decides from the data it inlines whether each face carries its extended half, or the rule is conservative enough that no snapshot can need more. (c) No local() face, and no page contacts a font host. (d) The hosted Vite and Next apps, public/faces.css and every font file stay byte-identical. Only the two bundled files change.
WHAT YOU MUST SETTLE, and put in the PR body as a short table. First, which faces draw which data fields (team names, venues, competition and matchday text, dates and times, standings cells, the band's provenance line, the page foot and the staleness banner) on the offline page and in the single file, in each lens and theme the file can show. Second, how that map stays true when a later PR moves a field to another face. Either the evidence runner reads it from the rendered page, or it is declared in code and a test pins it against the rendered page. Choose one and give the reason. Third, the decision rule. The PM seat's preference is a build-time rule over the data being inlined: a face gets its extended half when any character in a field that face draws falls in the extended range. If the map is too costly to hold, the fallback is a conservative rule: every face that draws any data field gets its extended half whenever the data holds any extended-range character. Show what each rule ships today and its byte cost.
PROOF. (1) Bytes: the offline file and the single file at base and at your tip, with the saving per file and which halves remain. (2) Pixels: every offline cell of the runner, and every Fixtures and Table cell of the single file at 360, 375, 390 and 1000 in both lenses and themes, at base and tip with the network off, compared pixel for pixel. Include the week whose venue is Şükrü Saracoğlu. Report any differing cell as a finding. (3) The rule follows the data: with a synthetic snapshot in a test (never by editing src/data), adding an extended-range character to each mapped field makes that field's face carry its extended half. A snapshot with no extended-range character ships no extended half. Show each red before the change and green after. (4) Faces: tests/faces.test.ts still refuses a local() face, and the offline scan still passes. (5) A note in public/fonts/RECORD.md or the PR body, whichever the repo's convention favours, recording which halves the bundled files carry and why.
FENCES. Change only what the trim needs: scripts/inline-faces.ts and its tests, vite.config.ts if the build hook needs the data, scripts/scan-offline-bundle.ts if a marker changes, and web/scripts/evidence.mjs for the map check. vite.config.ts and scripts/scan-offline-bundle.ts are Tier 3 paths, so name any you touch in the body. Do not touch src/data/, the fonts or their record's measurements, public/faces.css, the hosted apps' markup or CSS, any copy, the photographs, motion, or the lens and URL code (src/lib/lensSelectors.ts, urlCodecs.ts, useUrlState.ts, time.ts, schema.ts). Add no dependency. Never weaken a data-honesty assertion. Never run npm run sync, and leave sync/scheduled alone. If the trim needs a fenced file, stop and ask Beni through the PM seat.
VERIFICATION, GREEN AT EVERY COMMIT. At the root: npm run typecheck, npm test with real counts, build, build:single and build:offline, the offline scan and the --single scan. In web/: typecheck, test, build, check:client and check:css. Run the runner once with --enforce. Repeat the browser matrix cell for cell wherever the bundled files render (360, 375, 390 and 1000, both lenses and themes, scrollWidth === innerWidth, viewport set before every capture). Confirm the hosted Vite and Next builds are byte-identical to base outside the two bundled files.
COMMITS AND THE PR. Commit as git -c user.name=Codex -c user.email=noreply@openai.com commit, in small commits that each say what changed, how you proved it and how you verified it. Stage explicit paths only. Push codex/overhaul-pr7b-offline-trim and open a draft PR into overhaul/second-edition titled "Overhaul PR 7b: the offline trim". The body gives the tier and the file that sets it, the face-to-field table, the decision rule and its reason, the byte table, the pixel comparison, Beni's rulings with their dates, what you could not verify, and the open questions as one-word choices. Do not mark it ready, approve, merge, tag, bump a version or deploy. Keep local paths and private material out of the public body.
HANDOFF. End in chat with the PR link, the head SHA, the tier, and the live folders and ports you leave running and until when. The PM seat writes the Pass 0 brief from the PR. A fresh Claude Code session on claude-fable-5-2 at xhigh sits Pass 1, report-only. You own Pass 2 and every fix round. A fresh Claude Code session on claude-opus-5-5 sits Pass 2.5. Beni's word merges.
````
