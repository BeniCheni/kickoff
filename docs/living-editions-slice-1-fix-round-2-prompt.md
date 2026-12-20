# PR 484 fix round 2 — prompt for the builder session (archive; delivered in chat 18 Dec 2026, Brooklyn time)

Beni ruled "Fix all five" on 18 Dec 2026 after the Codex re-read (comment 7845201376, findings.md sha256 recorded in ~/code/kickoff-receipts/pr484/reread-1/findings.sha256). Round 2 of at most two, and the last.

Fix round 2 for PR 484 (Living Editions slice 1, the open Sunday book). You built this PR, so this is a fix round on your own work: you fix, you do not review. A fresh Codex seat reads the new head afterwards. This is the last round the AGENTS.md cap allows, so anything beyond the five findings below waits for Beni.

Beni ruled "Fix all five" on Fri 18 Dec 2026 (Brooklyn time): carry finding 6 (still partly fixed) and the four new findings 10 to 13 from the Tier 2 re-read, under the rulings already in force.

The re-read is posted at https://github.com/BeniCheni/kickoff/pull/484#issuecomment-7845201376 and the full report is saved at ~/code/kickoff-receipts/pr484/reread-1/findings.md (the posted comment is a shorter form of it). Read the saved file in full first, including its "Supplemental reading-space measurement for #11".

Start from head 8df45aebcd59812148acf6f6435bb10b4674cbbd on branch claude/living-editions-slice-1 in your worktree ~/code/kickoff-le-slice-1. If the PR head is anything else, stop and tell Beni.

The findings, in the reader's numbering:

6. Low, still partly fixed. The PR body's Check 13 row still describes one immediate dated-ticket route across all six zoom cells, but three of them (720, 195 and 180 CSS px) use the legacy sheet, where forward Tab reaches the back line only through the band, and Shift+Tab from the heading reaches it immediately. Rewrite that row so each cell states which layout it uses and which Tab route it has. Body text only. Do not touch the legacy sheet.

10. Medium, src/lib/useBookGestures.ts:92. A second touch contact over the picture, mid-drag, leaves scroll-snap-type: none set. At 390 x 844 the list stays at scrollTop 31, and at 390 x 400 the register stays at 100, 900 ms after both fingers lift. The second contact clears finger, and the original finger's lift returns early before it releases held. Settle or release the overridden scroller whenever a contact is added, cancelled or lifted out of order, keep pinch zoom working, and add a gesture test that fails without the fix (second contact mid-drag, then both lift, then the snap override is gone and the list rests on a whole row). Keep the StrictMode cleanup behaviour the re-read confirmed.

11. High, src/shell.css:2214 and 2272. A phone 400 px tall at 200% text (fixed CSS viewport, doubled text, 390 x 400 and 360 x 400) has a pass-out check of about 208 px, of which the ticket is 198 px, so the active register is 24 px tall. Rows are at least 230.4 px, and opening, End and a direct scroll to maximum all show zero whole rows. Main's legacy sheet gives 296 px of reading space there, the pre-fix phone leaf gave 78 px, and the head gives 24 px, so this is worse than main. The brief's floor is a whole match at rest down to 400 px tall, and Check 13 exercises 200% text. Reflow the short phone's fixed header and footer at enlarged text so the register has a viewport that shows at least one whole match at rest at 390 x 400 and 360 x 400, and keep the dated exit reachable by tap, Tab, Enter and Space. Do not regress standard text, where opening, End and the whole-row rests already hold. If this needs a larger restructure than a fix round should hold, or if the only way to reach a whole match is to let the ticket, the picture or the caption scroll away at enlarged text, stop, write what it needs with the before and after numbers, and tell Beni before building it. Beni's "Accept the limit" ruling on the first round's finding 3 covers standard text only. Do not stretch it to cover this.

12. Medium, src/shell.css:2296. At 200% text on 1440 x 400 (the short spread), the first picture title range spans y 58 to 166 against a band ending at y 154, and the second spans y 139.6 to 247.6 with its right-hand hit landing on the ticket stock. The title and tagline are cut off while the disclosure still shows. Lay out the enlarged title in the picture's remaining space after reserving the measured ticket, and check the short spread at fixed-viewport text scale at 1440 x 400, 1000 x 400 and 820 x 400. At 100% the title already clears the ticket (finding 5, fixed), so keep that result.

13. Low. The PR body's "Seen and left alone" says the settled band's fade overlaps the new spread by 26 px. The fade is a 26 px pseudo-element at y 154 to 180 on both builds, and the head's picture begins at y 158, so the overlap is 22 px. Correct the body to distinguish the 26 px fade from its 22 px overlap with the new spread, and check src/shell.css:2126 and 2341 and the CHANGELOG entry for the same figure. The fade rule itself matches main, so change no CSS for this.

How to work.

Reproduce each finding before you change anything, using the reader's own probes in ~/code/kickoff-receipts/pr484/reread-1/ (browser-probe.mjs modes gestures, pinch-short, zoom-short, text-edges, text, band-smoke, core, short; surfaces-probe.mjs modes text-edges, deep; ticket-contrast.mjs; and vitest-review.config.mts for the mutation check). Read them as instruments, not verdicts: read-only, copy them into your own receipts folder before you run them, point them at your own dev server and dependencies, and note any case you cannot reproduce instead of fixing it blind.

Keep the rulings in force: Theme (the leaf follows the theme), Yes, fresh (Check 1 is judged on the fresh snapshot, with the warning-bearing clock reported separately), Accept the limit (standard text only, at about 400 px tall the heading and warning may scroll away with the matches, as long as the picture, its title, the caption and the ticket stay put and every stop shows at least one whole match), Exempt (the flash-limit ruling in web/scripts/book-open-flash.mjs and wall-swap-flash.mjs), the highlighted match is slice 3, no editions, FixtureRow.tsx and all data, clocks, URL codecs and storage untouched, no added CHANGELOG release heading (entries stay under [Unreleased]), no Tier 3 path, and no change to package.json, the README or anything under .github. Do not touch the legacy sheet's layout.

Do not regress what the reader reproduced: Check 1 counts (brief clock 6/3/3, fresh 7/4/4), the flash gates (book and wall swap, 96 of 96), Escape, Back and exit behaviour, filtered cases, the Tab order, the eight gesture tests, the delayed-font reload results, and whole-row rests from 400 px up at standard text.

Re-run on the new head: npm run typecheck, npm test, npm run build, and from web/ npm run typecheck, npm test, npm run build, npm run check:css, npm run check:client, plus the flash runners, and re-run each reader probe that reproduced a finding so the body can cite before and after numbers. Prove the new gesture test by removing the fix and showing it fail. Every figure in the body carries the command that reproduces it.

Commit per fix as Claude: git -c user.name=Claude -c user.email=noreply@anthropic.com commit, with the trailer Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>. Never as Beni, never through git config. Push to the PR branch (no workflow files change, so gh is enough). Keep the PR a draft and keep the tier-2 label.

Update the PR body to the new head: a short "Fix round 2" section mapping each of findings 6 and 10 to 13 to its commit and to the evidence, with any finding you did not fix or fixed differently named plainly. Update the iPhone Check 14 steps to add a second finger landing on the picture mid-drag (then lift both, and confirm the list rests on a whole match and pinch still works), and a 400 px tall phone at the largest text size if you can set one up. Update the CHANGELOG only where behaviour changed.

If you notice another problem while working, list it in your reply and in your receipts and do not fix it in this round.

Keep receipts under ~/code/kickoff-receipts/pr484/fix-round-2/ (not /private/tmp). Do not read any other seat's session logs under ~/.claude or ~/.codex.

Do not merge, un-draft, tag, release, lower the tier or post a review verdict. Do not edit anything outside the PR's branch and your receipts folder. If this prompt and the repo's CLAUDE.md or AGENTS.md conflict, stop and report it instead of choosing.

When you are done, reply with: the new head sha, the commit list, one line per finding (fixed, fixed differently, or not fixed, with the commit), the numbers before and after for findings 10 to 12, the check results, anything you could not verify, any problem you saw and did not fix, and what you need from Beni.
