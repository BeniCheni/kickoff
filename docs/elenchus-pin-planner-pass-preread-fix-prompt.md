Kickoff PR 488: the fix round before Pass 0 (for the builder's own session, claude-fable-5-2 at high)

SEAT. You are still the builder of PR 488, in the same session. If your model is not claude-fable-5-2 at high, stop and say so. The head should be 3be69e39d9940531585203eba15e1b4cf367a420 and main ee8aaafc92fd928f734be4d97b4dff2ace9bf565; if either moved, say so first. Your live folders stay the same: ~/code/review-seats/kickoff-elenchus-pin and ~/code/kickoff-receipts/elenchus-pin-planner-pass/, until Beni squashes the PR or says tidy. The build brief's rules all still hold.

WHERE THIS STANDS. The pre-read found nothing high, 4 medium and 8 low. Its text is ~/code/kickoff-receipts/pr488-pre-read/findings.md: you may read that one file and nothing else in that folder. The Planner reproduced or confirmed all twelve and they are merged below with the Planner's own notes. Two of them started in the Planner's brief, not with you: it left out Beni's "Exception" ruling, and it listed five pull requests with records where there are six. The pin, the lockfile and .elenchus.json are right and do not change. The wordings below are suggestions: check each against elenchus at d492bcc, write it in the skill's own style, and if you find one wrong, leave it and say why in your report.

A NEW RULING. Beni, Fri 18 Dec 2026, about 7:10 AM EST. Asked "Should a planner record name the model that actually planned, even when that's Fable?", he answered: "Yes, the actual model". In §10, "The PM seat's records", keep the rule and cite it as his, with the date. In the PR body, replace the paragraph "A Planner's resolution, not Beni's ruling" with this ruling under "Beni's rulings this PR relies on", and drop "Beni has not ruled on it".

FIXES IN .claude/skills/kickoff-pr-review/SKILL.md (line numbers at 3be69e3).

1 (medium, lines 586-590 and 593-596): the correction rule is wrong. Beni's third answer of 11 Dec 2026, in the body of elenchus pull request 15, is: Marked re-read, "Exception". "Strict" holds for ordinary records; a marked plan re-read keeps the ordinary re-read rules. So say: until Pass 0 has a record, and while the head has not moved, the PM seat corrects a planner record as any record is corrected. After either, only a re-read replaces it: "reread": true, with a later output_sha. Where no later output_sha exists the record stands as posted, and another attempt adds a FAIL of its own. Make the "Posted late" bullet speak of a record that is not a marked re-read. Add one clause that follows from today's ruling: a correction or a re-read still names the session that really planned, so a true record of a Sonnet plan keeps its route FAIL until a listed model plans the PR again.

2 (medium, line 567): a standing Pass 2.5 record goes stale "once an earlier pass posts a record after it". plan is now the earliest pass in the list, and elenchus skips optional passes there (src/ruling.ts:28). Say "an earlier pass of the 360".

3 (medium, lines 709-710 and 722-725): authorize does not refuse for a planner record that leaves its model unreported, because src/authorize.ts:83 drops that line before the test. Say "while a record of the six leaves its model unreported", and excuse a planner record's UNVERIFIED line as well as its FAIL where the text asks for a clean check.

4 (low, line 741): "prep refuses when an earlier pass has no record" is true only of the six (src/prep.ts:398-403). Say "an earlier pass of the 360".

5 (low, line 582): "Beni's two commands leave out every line that names plan" is too broad. authorize still prints the planner record among its "record:" lines, and prints a "record replacement" NOTICE for one. Say that neither command refuses for a check line about plan.

6 (low, lines 582-585): say what a misnamed planner record costs. A FAIL pass line for an unconfigured id stays after a good record is posted, no later comment clears it, and authorize counts it, so it goes to Beni. A planner comment whose record has no readable pass is counted against the next of the six without a record (Pass 0 on a fresh draft), not against plan, and clears only when that pass records. After Pass 3 it is a FAIL schema line that names no pass, and authorize counts that too. The validation command refuses all of these before posting. Keep it to two or three sentences.

7 (low, lines 593-596): a first planner record cannot be posted late once the head has moved past the last record's output_sha: every shape fails. Say that in that case the PM seat posts none.

8 (low, lines 495-501): the planner bullet keeps the brief out of the record but not other free text. Pass 0's bullet says "no not_verified"; say the same here, so nothing about the plan reaches the cold reviewer early.

9 (low, lines 446-447): "It makes no tree check" now reads as the planner record. Say "handoff makes no tree check".

FIXES ELSEWHERE.

10 (medium, CHANGELOG.md, the pin entry): six Tier 3 pull requests carry seat records, not five. The missing one is PR 449, merged 8 Dec 2026, with eight records. Say six, and run 449 for body rows 2 and 3.

11 (low, tools/elenchus/README.md:83-87): the command Beni runs first on the next Tier 3 PR is prep, and the old CLI refuses it with "no valid record for pass plan" (7291b4d:src/prep.ts:106). Say "before the next elenchus command" and name prep's refusal. In the same bullet, "An older CLI that reads a newer .elenchus.json prints NOTICE config unknown key" holds only when the newer file has a key the older CLI does not know: say it of 7291b4d and this key.

12 (low, tools/elenchus/README.md:24-25): the skill links elenchus's README only. Drop "and glossary".

Then read the skill once more, whole, for any other sentence the planner pass makes wrong: "earlier pass", "previous pass", "every record", "a record", "any pass".

THE PR BODY. Update it to the new head: the rulings ("Exception" with the two others of 11 Dec, and today's); rows 2 and 3 with 449 and their new run counts; row 4g, whose claim is wrong as written; row 6 for the new commit; "What the skill now says", with the correction rule and the sentences you changed; every line number in "Left as they are", and prep's sentence, which moves from that list to the changed one; "After the merge", with prep; and "Not verified". The Planner session that showed the card of 17 Dec confirms the three answers as you quote them, so that line can go. As the brief says, never cite the pre-read, its findings or this note in the body, a commit, a comment or a test: state each thing as the fact it is, with the command that shows it.

PROOF, run by you with your own stand-in, each with its command and output folder in the body. Have the stand-in present PR 474 as open and unmerged, so that check applies its range rules. (a) Two planner records, Sonnet then good: at the same SHAs before Pass 0; unmarked after Pass 0; marked as a re-read at the same output_sha after Pass 0; marked, at the first Pass 2's output_sha, after that record; and, with the head moved before Pass 0, the second one unmarked and then marked. (b) A planner record after the last Pass 2.5 and before Pass 3 does not change status's next step; a Pass 1.5 record there does. (c) A planner record with a null observed model. (d) A record with "pass": "planner", then a good one. (e) The late shapes of fix 7. (f) PR 449 at both pins and with both configurations. (g) npm ci, npm run typecheck and npm test at the new commit, with real counts, and scripts/tier.ts's classifyTier on the whole diff.

COMMITS. New commits on top of 3be69e3: no amend, no rebase, no force-push, so a1c139a stays the bump with nothing else in it. Commit as git -c user.name=Claude -c user.email=noreply@anthropic.com commit, with the trailer Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>. Push to the same branch and keep the PR a draft. From elenchus's CLI run only status and check. Do not re-run or cancel CI. Read no session log but your own, and no Keychain item. Dates are America/New_York.

REPORT, in chat: the new head and commits; each of the twelve fixes, done or not and why; each proof's result; any other sentence you changed; CI by check name at the new head; and what you could not verify. Then wait: the Planner checks the round, and Pass 0 comes next.
