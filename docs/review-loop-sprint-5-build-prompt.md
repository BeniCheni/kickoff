# The review loop, Sprint 5, the elenchus half (elenchus PR 12, `7291b4d`): the build brief (Mon 7 Dec 2026, TZ=America/New_York)

The Planner seat for the review-loop track (Claude Code 2.1.337, `claude-opus-5-5`) wrote this on
Mon 7 Dec 2026, at about 12:00 PM EST, after Beni's four Sprint 5 rulings of about 11:30 AM EST
(under "Rulings received" in [`review-loop-proposal.md`](review-loop-proposal.md)). It is for the
builder: Claude Code on `claude-fable-5-2` at `high`, in a fresh session (the original builder
session that Pass 2's prompt calls "Sprint 5 gate blockers"). The Planner asked Beni at about
12:16 PM EST whether the Fable share was clear, and he answered "Fable, clear". The builder built
elenchus PR 12, which Beni squash-merged as `7291b4d` on Thu 10 Dec 2026.

One reading in it is wrong, and the archive leaves it as delivered. Part B's F8 line names
"Kickoff's Pass 3 record and its read-only passes" as the cases for a no-commits rule on pull
requests whose `seat_kind` is `read-only`. Kickoff's Pass 3 is `seat_kind` `none`, so the rule as
worded left it alone. That was the Planner's error, which the builder named among its
disagreements. Beni ruled on it at about 8:15 PM EST the same day, on the Planner's card: "Widen:
any non-writing pass (Recommended)". The builder's commit `d2a36fc` holds a pass whose
`seat_kind` is `read-only` or `none` to the rule. The cycle's prompts and rulings are in
[`review-loop-sprint-5-review-prompt.md`](review-loop-sprint-5-review-prompt.md).

This file has no `-kickoff-` in its name on purpose: that name is for Kickoff's own half of Sprint
5, which comes later.

Delivered in chat in a fenced block, one line per paragraph. This copy is the archive. Local paths
are shortened to `~`, and the scratch folders to `<scratch>`; the brief names no scratch folder.

````text
elenchus, Sprint 5 — the gate's blockers (Claude build brief, claude-fable-5-2, high)

You are the builder for the elenchus half of Sprint 5 in BeniCheni/elenchus, a controller for multi-pass, cross-vendor AI code review on GitHub. Each pass of a pull request's review is a seat run by one vendor's agent, and each seat ends its comment with a seat record. elenchus reads the records back: status and check say what the review needs next, prep makes a seat, handoff prints the release block, and authorize posts the review gate's status as a GitHub App. Sprints 1 to 4 are merged; main is 9daa76e. Kickoff pins that commit and has run status and check on two real Tier 3 reviews, Kickoff PRs 438 and 442. Sprint 5 puts a required review status on Kickoff's main. Beni ruled on Mon 7 Dec 2026 that this pull request comes first and carries only what must hold before a real main trusts the gate. The second half, a Kickoff Tier 3 pull request, follows in a brief of its own: the pin bump, Kickoff's gate configuration, its sync workflow's post, its ruleset and the canary. Nothing here touches Kickoff. The Planner seat (Claude Code, claude-opus-5-5) wrote this brief. Its resolutions are marked "(the Planner's resolution)", and Pass 1 may challenge any of them.

CONFIRM YOUR MODEL FIRST. Beni starts you in Claude Code on claude-fable-5-2 at high, in a fresh session. Before anything else, state the model and effort your session reports, and your Claude Code version. If either differs, stop. If a usage limit stops you partway, push only what is green, say exactly where you stopped, and do not finish on another model or effort.

WHERE TO WORK. Create ~/code/review-seats/elenchus-sprint-5-build, clone BeniCheni/elenchus into it, and work only there. It stays in use until this pull request merges. Keep every receipt in that folder and in the pull request, never only under /tmp, which a restart empties. Ignore the AGENTS.md, CLAUDE.md and skills of any other folder your session starts in. Touch nothing in ~/code/elenchus, any ~/code/kickoff* or ~/code/keel* checkout, or any other folder under ~/code/review-seats. Read BeniCheni/kickoff and BeniCheni/keel only with gh api GET calls or a fresh clone in a temporary directory.

READ FIRST.
- elenchus at 9daa76e: README.md, AGENTS.md, GLOSSARY.md, every file in src/, and examples/kickoff.elenchus.json.
- The tests of the code you change.
- In BeniCheni/kickoff on main, docs/review-loop-proposal.md:
  - Sprint 5 in "The sprint plan", with its "Carried from" lists;
  - T1, T3, T6, T7, T9 and T13 in "Acceptance tests";
  - D1, D2, D3 and D9 in "Decision packet";
  - in "Rulings received": "D1, D2, D3 and D9 — as recommended", "Sprint 3's third Pass 3" and "Sprint 4's Pass 3".
- Kickoff's .elenchus.json and .claude/skills/kickoff-pr-review/SKILL.md §10, which holds the hand-run rules this pull request turns into elenchus's own.
- The comments the items come from:
  - https://github.com/BeniCheni/elenchus/pull/8#issuecomment-6969080448 (Sprint 3's Pass 1: 13, 14, 15);
  - https://github.com/BeniCheni/elenchus/pull/9#issuecomment-7150581217 (Sprint 4's Pass 2.5: 25-1 to 25-4);
  - https://github.com/BeniCheni/elenchus/pull/9#issuecomment-7151372275 (its Pass 3);
  - Kickoff PR 438's comments 7458968981 and 7460154320, each under "Follow-ups that are elenchus's" (the eight follow-ups, F2, F4 to F9 and F13 below).

Where this brief and a finding's own smallest fix differ, this brief governs. Where the brief is silent, the smallest fix is the target. Name every disagreement you find between this brief, the plan and the code.

THE LIMITS.
- Kickoff and keel stay read-only in every way. Name no pull request of theirs as owner/repo#number or as a link anywhere you write, because GitHub adds a cross-reference to their public timelines. Write "Kickoff PR 438".
- In elenchus your writes are:
  - commits on a new branch sprint-5;
  - one pull request sprint-5 → main;
  - edits of that pull request's body;
  - at most one comment of yours on it, for receipts the body cannot hold.
- Nothing else in elenchus. Do not touch replay/main, replay/gate or any other replay/* branch, or pull requests #1, #3 and #6. Do not touch rulesets, environments, secrets, labels or settings. No merge, tag, release, force-push, review request or approval.
- Your gh login is Beni's admin account, so GitHub will stop nothing. Check the target of every write before you run it.
- Push only through gh's own login, with every inherited credential helper cleared: git -c credential.helper= -c 'credential.helper=!gh auth git-credential' push origin sprint-5.
- Commit as Claude <noreply@anthropic.com>, set on every commit (git -c user.name=Claude -c user.email=noreply@anthropic.com commit …). Check git log --format='%an <%ae>' before every push.
- This half needs neither the App's key nor a seat token. Never run /usr/bin/security. Run neither prep nor authorize against GitHub; their offline tests are fine. If macOS shows a Keychain prompt, stop and tell Beni.
- These stay as they are: the dependencies, package-lock.json, anything under .github/, the record schema (v1.2), and every captured fixture under test/fixtures/, byte for byte. New fixtures may be added. A configuration field may be added. If a fix needs any of the others to change, stop and ask first.
- Every new rule must leave the captured replay outputs unchanged. Where a rule would change them, it is configuration that defaults to today's behaviour, and examples/kickoff.elenchus.json turns it on (the Planner's resolution). Say which rules are default-on and which are opt-in, and why.

BEFORE ANY WRITE, confirm with GET calls. If anything differs, stop and report. Run the same checks again after your last push, and report that nothing moved.
- main is 9daa76e8742c0daccce878e5438fd0abb031186c, or a descendant Beni merged.
- GET /repos/BeniCheni/elenchus/tags and /releases are both empty.
- No branch sprint-5 exists.
- The replay/* branches are at the SHAs test/ and the README record.
- #1, #3 and #6 are open, draft and locked.
- The three rulesets on replay/main are active.

REPRODUCE FIRST. For every item below, show it failing at 9daa76e, with a test or a command, before you change code. If an item does not reproduce, say so, cite what you ran, and leave the item for Beni rather than building a fix for it.

PART A — WHICH CONFIGURATION A GATE TRUSTS (Sprint 3's 13).
- The finding: authorize reads the configuration of the pull request's base branch and posts on the head SHA. A second pull request with the same head, against a base whose .elenchus.json is lax, can be authorized, and that status then satisfies the first pull request's ruleset. Seats can push branches.
- What must hold:
  - No pull request can choose the configuration its status rests on by choosing its base.
  - authorize's output, and the status's description, name the base ref and the commit the configuration was read from.
- The mechanism is the Planner's resolution. authorize serves only pull requests whose base is the repository's default branch, unless the operator names another base on the command line (for the replay, replay/main). The configuration is read at that base's tip when authorize runs, not at the pull request's merge base. If you choose another mechanism, name it and say why it closes the same path.
- Tests: the second-PR path, and a pull request whose base is not the default branch, refused without the flag and served with it.

PART B — WHO MAY POST WHICH PASS, AND THE ROUTE AT THE GATE (Sprint 3's 14 and 15; F8).
- 14: every Kickoff record is posted by BeniCheni, the one login in record_authors, so posted_by cannot tell seats apart. Any seat can post any pass's record, Pass 3's included. What must hold: the configuration can name, per pass, the logins whose comments count as that pass's record, falling back to record_authors. authorize lists each standing record's pass, comment id and poster, so Beni reads them before he allows the key. This changes nothing while all seats post as Beni. It is the hook for D9's follow-up, a machine account, and the README says so.
- 15: blocking_unverified can name route, but route blocks on every unreported value, effort included. What must hold: the configuration can block on an unreported model without blocking on an unreported effort (the field names are yours).
- F8: hold the ruling pass to the carried finding ids. Allow a per-pass route and a no-commits rule for read-only seats: a record from a pass whose seat_kind is read-only, with a non-empty commits list, fails check. Kickoff's Pass 3 record and its read-only passes are the cases.

PART C — THE RECORDS' CARRY AND REPLACEMENT RULES (F2, F4, F13, F5).
- F2: a correction can replace a re-read at the same SHAs.
- F4: a record cannot replace a standing one when it drops that record's finding ids.
- F13, the most important: every finding id is followed from the record that first carries it, whichever pass that is, into every later Pass 2, Pass 2.5 and ruling record, earlier rounds included. Today an id first opened after Pass 1 can drop out of later records while check prints ok. The pinned scratch replay that showed it is in Kickoff PR 438's comment 7459690294, and SKILL.md §10's by-hand comparison is the stand-in this replaces.
- F5: a non-null observed model or effort needs a source, and a pass the configuration marks for coverage needs coverage.
- Tests: each rule fails a constructed chain and passes its repair. Run status and check live, read-only, on Kickoff PRs 438 and 442 with --config set to Kickoff's .elenchus.json at their bases, and report the output. Kickoff PR 442 carries ids 1 to 11 through four fix rounds, and its Pass 2.5 opened 8 to 11, so F13's rule must pass it.

PART D — WHAT STATUS AND CHECK SAY ABOUT A MOVED HEAD (25-15, F6, F7, F9).
- 25-15: status makes no head compare, so a re-read that check asks for comes before the pass status names. What must hold: status compares the head itself and names that re-read. The README sentence that stands in for it today then changes to match.
- F6: check, not only status, reports a head past the last read-only record's output_sha.
- F7: status names the synthesis pass while a later Pass 2 re-read stands past the standing synthesis. In Kickoff PR 438's round two, with the head two commits past every record, status still named Pass 3 and check printed ok.
- F9: the error for a merged pull request without a configuration says the configuration is read from the merge's first parent, and names --config.

PART E — THE RELEASE BLOCK'S READ AND PUSH (25-1 to 25-4, the design question Sprint 4's Pass 3 set).
- The rule: anything the block can know before the merge that would keep the merge commit's tag from reaching the pull request's repository is refused before the merge, and the read before the merge reaches the place the push writes. The plan asks for one channel for the read and the push, not another refusal list.
- The four cases:
  - 25-1: a tag that is absent but cannot be created (a space or control in it, a leading -, a ref below refs/tags/<tag>/).
  - 25-2: checkout states that stop the tag after the merge (a stale tracking ref, mirror, a broken loose ref).
  - 25-3: remote.origin.uploadpack and receivepack.
  - 25-4: origin not being the pull request's repository.
- The mechanism is the Planner's resolution, for you to accept or replace with reasons: the block reads and writes the tag through gh against the repository it merges. The read is GET of the tag ref. The write creates the annotated tag object and its ref with gh api after the merge commit is known. No git remote is part of the tag's path. The local checkout only fetches afterwards, so its state can no longer stop the tag. Validate the tag name with git check-ref-format before the merge, and refuse a control in the tag, the version or the base rather than folding it.
- The tag stays annotated, because Kickoff's tags are annotated. The block still never tags by itself: Beni pastes it.
- Tests: every row of 25-1's and 25-2's tables, and 25-3 and 25-4, either stopped before the merge or now irrelevant to the tag's path, each shown in sh, bash and zsh as Sprint 4's suite does.

NOT IN THIS PULL REQUEST (Beni's ruling 2; a later elenchus sprint):
- prep for a Grok seat, and read_only_seat for xai (6);
- trailer order for integer-like vendor names (8);
- separate push URLs (Amendment 2), unless part E's channel makes the question moot, which you say;
- 25-5 to 25-7;
- 25-31 and 25-32's second half;
- Sprint 3's 7 and 12, A6 and A7;
- the App-id binding candidate;
- any workflow-side poster. Kickoff's sync and tier workflows post with GitHub's own app-token action (Beni's ruling 4), so elenchus gains no key path outside the Keychain.

ORDER. Offline, each commit on sprint-5 passing npm run typecheck and npm test on its own: parts C and D first, because they are read-side; then B, then A, then E. Then the deletion test, T9 and the README. Push, and open the pull request when everything is green.

ALSO.
- The deletion test: delete each rule and refusal you add, alone in a copy, and each deletion must fail a test. Name any that does not.
- Every test you add pins at least one value taken from its own input, never only a comparison of two runs of the code under test (the ninth Pass 3's rule).
- T1, T3 and T13 on the replay's records and on the two live Kickoff reviews: name the tests that carry each, with their results at your head.
- T9 at your head, after the push: npm run build && npm pack, then install the tarball alone in an empty directory; and install from the commit spec the README names. From each, run status and check live on #1 and compare byte for byte with the captured replay outputs, and run them on #3 and on Kickoff PRs 438 and 442. Give each command, each tarball's sha256 and each comparison's result.
- README.md moves with the code:
  - Configuration gains every new field;
  - Commands gains authorize's base rule and its listing of posters;
  - handoff's section describes part E's channel;
  - Boundaries names any new gh write the printed block runs;
  - the roadmap's adoption item says what this half did and what Kickoff's half will do.
- Keep the README's opening, its status and package.json's description free of anything true only at this stage (Beni's rule: no "today", no "not yet").

THE PULL REQUEST. Open sprint-5 → main, not a draft, titled "Sprint 5: what the gate must hold before an adopter's main trusts it". The body carries:
- your model, effort and Claude Code version;
- each part with its commits and tests;
- every item by its number (13, 14, 15, F2, F4 to F9, F13, 25-15, 25-1 to 25-4), each with its reproduction, commit and test;
- each of the Planner's resolutions in this brief, and any you made, named;
- which rules are default-on and which are opt-in;
- the deletion test;
- T1, T3, T9 and T13 with their receipts;
- the start checks, run again at the end;
- a "Not verified" list.

Every figure carries the command that reproduces it, and dates are Brooklyn time. Keep the body well under GitHub's 65,536-character limit; receipts that do not fit go in your one comment. No Kickoff link. You post no seat record: the build is not a pass. Tier: sensitive (src/**, test/**, examples/*.elenchus.json, under AGENTS.md).

THE REVIEW is the sensitive tier's, as elenchus's AGENTS.md routes a Claude build:
1. A pre-read, before the brief: a fresh Claude Code session on claude-opus-5-5 at xhigh. Its findings reach only you; fix what you accept before Pass 0.
2. Pass 0, the brief: Codex, gpt-6.2-sol, high.
3. Pass 1, the cold review: a fresh Codex session, gpt-6.2-astra, xhigh.
4. Pass 1.5, the rebuttal brief: Codex, gpt-6.2-sol, high.
5. Pass 2: you, answering each finding and pushing fixes, on this model and effort.
6. Pass 2.5, the synthesis: a fresh Codex session with --sandbox read-only, gpt-6.2-sol, high, re-reading each round.
7. Pass 3: Beni's ruling.
8. Execution: Claude Code, claude-sonnet-5-5, high.

At most two rebuttal rounds; then Beni rules. Stop once the pull request is open, and tell Beni it is ready for the pre-read.

STOP AND REPORT if any of these happens:
- the model or effort is not what Beni named;
- anything in the start check differs;
- an item does not reproduce;
- a write would land outside the list above;
- a dependency, package-lock.json, the record schema, anything under .github/ or a captured fixture would change;
- a Keychain prompt appears;
- part E's channel cannot tag an annotated tag through gh;
- a usage limit stops you.

Your last message, in chat, gives:
- the pull request's URL and sprint-5's head;
- each part's result, with every item's number;
- the default-on and opt-in list;
- the deletion test;
- T1, T3, T9 and T13;
- the end-of-run checks;
- what you did not do.
````
