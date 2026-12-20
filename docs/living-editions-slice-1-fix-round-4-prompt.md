# PR 484 fix round 4 — prompt for the builder session (archive; delivered in chat 18 Dec 2026, Brooklyn time)

Beni ruled "Fix all three" on 18 Dec 2026 after the third Codex re-read (comment 7860075133, findings.md sha256 1590f70516b8e32a3a57b9f72330c89cceedd3bff1f590bf1c8d63b5e72eed7c, saved with its probes in ~/code/kickoff-receipts/pr484/reread-2/). This is a fourth builder round, over the Tier 2 cap of two; AGENTS.md leaves what is open after two rounds to Beni and he has ruled. It covers findings 14, 15 and 16 only. A fifth round needs his ruling again.

Fix round 4 for PR 484 (Living Editions slice 1, the open Sunday book). You built this PR, so this is a fix round on your own work: you fix, you do not review. Whether a further Codex read follows is Beni's call, not yours.

Start from head 33c3e191dee189b0d9b9bfbd72b07d41b928ead5 on branch claude/living-editions-slice-1 in your worktree ~/code/kickoff-le-slice-1. If the PR head is anything else, stop and tell Beni.

Read the saved report ~/code/kickoff-receipts/pr484/reread-2/findings.md in full first. The findings, in the reader's numbering:

14. Medium, src/lib/useTicketRoom.ts:58–65 and src/shell.css:2252. Beni's "Scroll" ruling says the ticket holds on one line. At fixed 200% text, the year-spanning week Dec 28, 2026–Jan 3, 2027 wraps its date onto two lines (y 353.7–373.7 and 374–394) at 390 x 400 and 360 x 400 while the ticket stays 44 px tall; the reader also reproduces it on the March Rack widths and the 360 px February Rack. The height test compares the date with the label, so two reduced lines pass for one enlarged label. Measure the unwrapped date's width against the space the label leaves, size or cut so the date fits on one line, and check the actual text line count and the accessible name. Count visible line ranges in the ticket text, not heights.

15. Medium, src/lib/useBookGestures.ts:38 and 108–125. A one-finger upward drag that starts on the ticket at 200% text, 390 x 645, with the height then changed to 636 while the finger is down (so the leaf starts and the scrolling box changes), moves the register 396 → 427 px, the new leaf settles at 607 px (whole match 2), and on lift jumps back to 334 px (whole match 1). At 360 x 645 → 636 it goes 631 → 358 px. The 100% case 390 x 308 → 290 also jumps back, 256 → 189 px. The no-drag controls hold 607 and 631 px. Track which box owns the live drag; when that box changes, end or rebase the drag so lifting keeps the place the resize settled on, and the snap override is restored. Keep finding 10's second-finger fix and the StrictMode cleanup behaviour. Add a gesture or DOM test that fails without the fix.

16. Medium, src/shell.css:2238–2245. In the new leaf, a horizontal touch pan at the illustration's top rest moves the leaf by 125 px at 390 x 400 and 155 px at 360 x 400 (and 125 px at 390 x 844 register), and the "ART · ILLUSTRATIVE" caption goes from x 23 to −102 and −132, outside its clip. On the prior tip the same overwide rows allow the same offsets in the register but the picture and caption keep their x. Either reflow the overwide row text inside the phone leaf, or contain the horizontal movement to the wide content, so the picture, title and caption stay put and legible. Do not touch the legacy sheet.

How to work.

Reproduce each finding before you change anything, with the reader's probes in ~/code/kickoff-receipts/pr484/reread-2/ (leaf-probe.mjs modes detail, transition and audit-edges; browser-probe.mjs; surfaces-probe.mjs). Read them as instruments, not verdicts: read-only, copy them into your own receipts folder before you run them, point them at your own dev server and dependencies, and note any case you cannot reproduce instead of fixing it blind. Cite before and after numbers from the same probe commands.

Keep the rulings in force: Theme, Yes fresh, Accept the limit (standard text only), Scroll (where a short phone at enlarged text has no room for a whole match, the picture, title and caption scroll away with the matches and the ticket holds on one line), Exempt (flash limit), Push the repair, the highlighted match is slice 3, no editions, FixtureRow.tsx and all data, clocks, URL codecs and storage untouched, no added CHANGELOG release heading (entries stay under [Unreleased]), no Tier 3 path, no change to package.json, the README or anything under .github. The disclosed limits stay as they are (the 273 px last row at 360, the no-warning Rack room of 175 px); do not widen the fix round into them.

Do not regress: Check 1 counts (brief clock 6/3/3, fresh 7/4/4), the flash gates (book and wall swap on Vite and Next, and the enlarged-leaf supplement), Escape, Back and exit behaviour, filtered cases, the Tab order, the gesture tests, the leaf thresholds (297 px at 100%, 425 at 150%, about 639/640 at 200%), the plaquePlace timing (the repair in 33c3e19 must stay in effect; report the "does not depend" test timing before and after), and whole-row rests from 400 px up at standard text.

Re-run on the new head: npm run typecheck, npm test, npm run build, and from web/ npm run typecheck, npm test, npm run build, npm run check:css, npm run check:client, plus the flash runners, and re-run each probe that reproduced a finding. Prove each new test by removing its fix and showing it fail. Every figure in the body carries the command that reproduces it.

Commit per fix as Claude: git -c user.name=Claude -c user.email=noreply@anthropic.com commit, with the trailer Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>. Never as Beni, never through git config. Push to the PR branch (no workflow files change, so gh is enough). Keep the PR a draft and keep the tier-2 label. Wait for the hosted checks and read them once; if verify is red, say so, do not re-run it.

Update the PR body to the new head: a short "Fix round 4" section mapping each of findings 14 to 16 to its commit and to the evidence, with any finding you did not fix or fixed differently named plainly. In iPhone Check 14, add a year-spanning week at the largest text size (date on one line), a drag started on the ticket while Safari's toolbar resizes the viewport, and a sideways pan on the leaf at the picture's rest (picture and caption stay put). Update the CHANGELOG only where behaviour changed.

If you notice another problem while working, list it in your reply and in your receipts and do not fix it in this round.

Keep receipts under ~/code/kickoff-receipts/pr484/fix-round-4/ (not /private/tmp). Do not read any other seat's session logs under ~/.claude or ~/.codex.

Do not merge, un-draft, tag, release, lower the tier or post a review verdict. Do not edit anything outside the PR's branch and your receipts folder. If this prompt and the repo's CLAUDE.md or AGENTS.md conflict, stop and report it instead of choosing.

When you are done, reply with: the new head sha, the commit list, one line per finding (fixed, fixed differently, or not fixed, with the commit), the numbers before and after for each, the check results, anything you could not verify, any problem you saw and did not fix, and what you need from Beni.
