# PR 484 fix round 1 — prompt for the builder session (archive; delivered in chat 17 Dec 2026, Brooklyn time)

Beni ruled "Fix all nine" on 17 Dec 2026 after the Codex cold read (comment 7825569159, findings.md sha256 06d58f5ae21dc4e72b5a8d5065e01450873e24e038661820ffbec7cacf71a964). Round 1 of at most two.

Fix round 1 for PR 484 (Living Editions slice 1, the open Sunday book). You built this PR, so this is a fix round on your own work: you fix, you do not review. A fresh Codex seat reads the new head afterwards.

Beni ruled "Fix all nine" on Thu 17 Dec 2026 (Brooklyn time): fix every finding in the Tier 2 cold read, which is round 1 of at most two.

The report is posted at https://github.com/BeniCheni/kickoff/pull/484#issuecomment-7825569159 and saved at ~/code/kickoff-receipts/pr484/cold/findings.md (sha256 06d58f5ae21dc4e72b5a8d5065e01450873e24e038661820ffbec7cacf71a964).

Read that file in full first.

Start from head fa4d21091dfbae239ecba6a7d1074d525e7974da on branch claude/living-editions-slice-1 in your worktree ~/code/kickoff-le-slice-1. If the PR head is anything else, stop and tell Beni.

The findings, in the reader's numbering:

1. High, desktop ticket date at 200% text spills off the paper onto the photograph, contrast 2.25 to 2.94 to 1 in both themes (src/shell.css:2174). Let the ticket's paper grow with its text and reserve the space in the picture leaf or register.

2. Medium, the picture and the exit are dead scroll surfaces: wheel, touch and scrolling keys over them do not move the list (src/components/OpenedBook.tsx:175). Route them to the active scroller and keep Enter and Space on the ticket.

3. Medium, on short phones the picture, title and illustration disclosure scroll away with the rows and can already be above the leaf on opening (src/shell.css:2156 and 2183). Keep the picture and the ART · ILLUSTRATIVE caption fixed and let only the list scroll, down to 400 px tall. If this needs a larger restructure than a fix round should hold, stop, write what it needs, and tell Beni before building it.

4. Medium, the one-page ticket paints over the stale-snapshot warning at 1000 x 400 (src/shell.css:2215). Reserve a fixed ticket area outside the warning's reading column.

5. Medium, the ticket covers part of the picture title at 1440 x 400 (src/shell.css:2241). Give the title a clear area at short heights.

6. Low, the PR body's zero-overflow table overstates zoom coverage: at 195 x 422 and 180 x 400 (fixed CSS viewport, DPR 1) the document is 248 px wide on main and on the head, and the builder's zero holds only in its mobile emulation, where Chrome widens the layout viewport to 248 px. Correct the table with the effective widths and the mode, qualify the legacy Tab order, and say the overflow is on main. Do not fix the legacy sheet in this PR.

7. Low, the shipped-sheet unit test compares the head with its own fallback (tests/dom/openBookLayouts.test.tsx:52). Rename and describe it as a current fallback equality check, and cite the browser base/head diff for shipping parity in the body.

8. Low, the body and the CSS comment say the warning colours are unchanged, but light stock changes the amber text and border (src/shell.css:2140). Fix both to say the words and thresholds stay and the ink follows the stock.

9. Low, the handoff says the one-page layout always rests with a whole match at 844 x 340 and 932 x 380, but at the last rest both show zero (finding 9 in the file). These heights are under the brief's 400 px floor. Qualify the handoff and the body, and add that Beni should try End and a full downward flick on the iPhone. Do not widen the layout work for them unless it falls out of finding 3 or 4.

How to work.

Reproduce each finding before you change anything, using the reader's own probes in ~/code/kickoff-receipts/pr484/cold/ (browser-probe.mjs modes core, input-matrix, short, zoom, mobile-zoom, text, landscape-end, receipt-short; surfaces-probe.mjs modes deep, text-detail, shell; ticket-contrast.mjs). Read them as instruments, not verdicts: read-only, copy them into your own receipts folder before you run them, and note any case you cannot reproduce instead of fixing it blind.

Keep the rulings in force: Theme (the leaf follows the theme), Yes, fresh (Check 1 is judged on the fresh snapshot, with the warning-bearing clock reported separately), the highlighted match is slice 3, no editions, FixtureRow.tsx and all data, clocks, URL codecs and storage untouched, no added CHANGELOG release heading (entries stay under [Unreleased]), no Tier 3 path, and no change to package.json, the README or anything under .github. Do not touch the legacy sheet's layout.

Do not regress what the reader reproduced: Check 1 counts (brief clock 6/3/3, fresh 7/4/4), the flash gates (book and wall swap), Escape, Back and exit behaviour, filtered cases, the Tab order, and whole-row rests from 400 px up.

Re-run on the new head: npm run typecheck, npm test, npm run build, and from web/ npm run typecheck, npm test, npm run build, npm run check:css, npm run check:client, plus the flash runners, and re-run each reader probe that reproduced a finding so the body can cite before and after numbers. Every figure in the body carries the command that reproduces it.

Commit per fix as Claude: git -c user.name=Claude -c user.email=noreply@anthropic.com commit, with the trailer Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>. Never as Beni, never through git config. Push to the PR branch (no workflow files change, so gh is enough). Keep the PR a draft and keep the tier-2 label.

Update the PR body to the new head: a short "Fix round 1" section mapping each finding 1 to 9 to its commit and to the evidence, with any finding you did not fix or fixed differently named plainly, and every corrected claim from findings 6 to 9. Update the CHANGELOG only where behaviour changed.

Keep receipts under ~/code/kickoff-receipts/pr484/fix-round-1/ (not /private/tmp). Do not read any other seat's session logs under ~/.claude or ~/.codex.

Do not merge, un-draft, tag, release, lower the tier or post a review verdict. Do not edit anything outside the PR's branch and your receipts folder. If this prompt and the repo's CLAUDE.md or AGENTS.md conflict, stop and report it instead of choosing.

When you are done, reply with: the new head sha, the commit list, one line per finding (fixed, fixed differently, or not fixed, with the commit), the numbers before and after for findings 1 to 5, the check results, anything you could not verify, and what you need from Beni.
