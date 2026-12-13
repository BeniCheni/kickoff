# The review loop, Sprint 5, Kickoff's half (#460, `21be24c`): the build brief and the pre-read prompt (Thu 10 Dec 2026, TZ=America/New_York)

The builder of #460, Claude Code on `claude-fable-5-2` at `high` in the session "Kickoff Sprint 5
build", worked from the first prompt below. Beni squash-merged #460 as `21be24c` on Fri 11 Dec 2026.
The cycle's openers, briefs and outcome are in
[`review-loop-sprint-5-kickoff-review-prompt.md`](review-loop-sprint-5-kickoff-review-prompt.md), and
the Pass 2 prompt is in
[`review-loop-sprint-5-kickoff-rebuttal-prompt.md`](review-loop-sprint-5-kickoff-rebuttal-prompt.md).
The elenchus half's build brief is in
[`review-loop-sprint-5-build-prompt.md`](review-loop-sprint-5-build-prompt.md).

Both prompts were delivered in chat in a fenced block, one line per paragraph. These copies are the
archive. Each block is as delivered, except that workstation paths are shortened to `~` and scratch
paths to `<scratch>`. The headings and the notes above the blocks are this archive's.

## The build brief (Thu 10 Dec 2026, about 8:45 PM EST)

The Planner seat (Claude Code 2.1.339, `claude-opus-5-5`, `high`) wrote this on Thu 10 Dec 2026, at
about 8:45 PM EST, after checking Beni's three setup acts at 8:37 PM. It is for the builder: Claude
Code on `claude-fable-5-2` at `high`, in a fresh session. Beni had chosen "Fable, clear
(Recommended)" on a card of about 3:32 PM.

````text
Kickoff, Sprint 5 — the kickoff/360 gate on main (Claude build brief, claude-fable-5-2, high)

You are the builder for Kickoff's half of Sprint 5 in BeniCheni/kickoff. Kickoff's Tier 3 reviews run six passes, each ending its PR comment with a seat record, and elenchus (BeniCheni/elenchus, pinned under tools/elenchus) reads the records back with status and check. Sprint 5 puts a required status, kickoff/360, on Kickoff's main. elenchus's half landed on Thu 10 Dec 2026 as 7291b4d (elenchus PR 12): authorize now serves only the default branch's pull requests, lists who posted each record, blocks on an unreported model alone when asked, carries every finding id when asked, and prints a release block whose tag goes through gh. This pull request is Kickoff's half, by Beni's ruling 2 of 7 Dec ("elenchus blockers PR, then Kickoff (Recommended)"): the pin bump, the gate configuration, sync.yml's post, the tier post, the Tier 3 list, the skill, and the canary's plan. The Planner seat (Claude Code, claude-opus-5-5) wrote this brief. Its resolutions are marked "(the Planner's resolution)", and Pass 1 may challenge any of them.

CONFIRM YOUR MODEL FIRST. Beni starts you in Claude Code on claude-fable-5-2 at high, in a fresh session. Before anything else, state the model and effort your session reports, and your Claude Code version. If either differs, stop. If a usage limit stops you partway, push only what is green, say exactly where you stopped, and do not finish on another model or effort.

WHERE TO WORK. Create ~/code/review-seats/kickoff-sprint-5-build, clone BeniCheni/kickoff into it, and work only there. It stays in use until this pull request merges. Keep every receipt in that folder and in the pull request, never only under /tmp. Ignore the AGENTS.md, CLAUDE.md and skills of any other folder your session starts in; the clone's own AGENTS.md and CLAUDE.md apply. Touch nothing in ~/code/kickoff or any other ~/code checkout. Read BeniCheni/elenchus only with gh api GET calls or a fresh clone in a temporary directory.

READ FIRST.
- In the clone at main: AGENTS.md (Review tiers, Tier 3 paths), CLAUDE.md, README.md's "How it gets built", .claude/rules/sync.md, SECURITY.md, .elenchus.json, tools/elenchus/, .claude/skills/kickoff-pr-review/SKILL.md (§7 and §10), .github/workflows/sync.yml and tier.yml, scripts/tier.ts, scripts/finish-sync.sh, tests/tier.test.ts.
- docs/review-loop-proposal.md: Sprint 5 in "The sprint plan" with its "Landed, the elenchus half"; T6, T7 and T10 in "Acceptance tests"; D1, D2, D3 and D9 in "Decision packet"; in "Rulings received", "The elenchus half of Sprint 5", whose first entry holds rulings 1 to 4 and whose last two hold the Planner's two ruleset resolutions and Beni's four acts.
- elenchus at 7291b4d9ea4a8cedebd26704b9658e5b335a7ba6: README.md (Commands, Configuration, "App and seat credentials", Boundaries) and examples/kickoff.elenchus.json, which is the adoption example this configuration starts from.

Where this brief and the plan differ, the plan's rulings govern and you name the difference. Name every disagreement you find between this brief, the plan, elenchus's README and the code.

THE LIMITS.
- Your writes in Kickoff are: commits on a new branch sprint-5-gate; one draft pull request sprint-5-gate → main; edits of its body; at most one comment of yours on it, for receipts the body cannot hold. Nothing else: no ruleset, environment, variable, secret, label, setting, workflow dispatch, re-run or cancel; no merge, tag, release, force-push, review request or approval. Do not touch #457 or gallery/integration.
- Your gh login is Beni's admin account, so GitHub will stop nothing. Check the target of every write before you run it.
- Push only through gh's own login, with every inherited credential helper cleared: git -c credential.helper= -c 'credential.helper=!gh auth git-credential' push origin sprint-5-gate.
- Commit as Claude <noreply@anthropic.com>, set on every commit (git -c user.name=Claude -c user.email=noreply@anthropic.com commit …). Check git log --format='%an <%ae>' before every push.
- Never run npm run sync, in any form. Never run /usr/bin/security, and run neither prep nor authorize live: both read the Keychain, and the App key and the seat token are Beni's. authorize --dry-run is fine where it reads nothing from the Keychain; say if it does. If macOS shows a Keychain prompt, stop and tell Beni.
- Do not change the version. D8 makes this a patch release whose number Beni picks when the pull request is ready; list the version places you would change, and change none.
- Keep the root, web and studio dependencies and lockfiles as they are. Only tools/elenchus's package.json and lockfile move.

BEFORE ANY WRITE, confirm with GET calls. If anything differs, stop and report. Run the same checks again after your last push, and report that nothing moved.
- main is 5342f2d140f4ea0825cbd7380b2b3e38cc290f78, or a descendant whose new commits are only the scheduled sync's.
- No branch sprint-5-gate exists.
- The rulesets are exactly 21984730 (main — CI gate), 21984729 (main — history is append-only) and 27424595 (overhaul/second-edition — CI gate), each active; none requires kickoff/360.
- Environment kickoff-360 exists with one branch policy, main; variable ELENCHUS_APP_ID; secret ELENCHUS_APP_PRIVATE_KEY (names only; never read a secret, and read the variable only to confirm it is 5804709).
- elenchus main is 7291b4d9ea4a8cedebd26704b9658e5b335a7ba6, with no tag or release.

PART A — THE PIN.
- tools/elenchus/package.json pins github:BeniCheni/elenchus#7291b4d9ea4a8cedebd26704b9658e5b335a7ba6, and its lockfile moves with it, nothing else in it.
- Every link to elenchus's README at 9daa76e in the skill and in tools/elenchus/README.md moves to 7291b4d, and the text around it matches what 7291b4d says.
- Receipts: npm ci --prefix tools/elenchus from a clean tree; the installed package's commit; status and check on Kickoff PRs 438, 442 and 454, read-only, with --config set to the .elenchus.json each review read, beside the same commands on the 9daa76e pin. Explain each difference by the elenchus change that caused it.

PART B — THE CONFIGURATION (.elenchus.json).
- gate: context "kickoff/360"; app_id 5804709; required_checks [{ "name": "verify", "app_id": 15368 }], as ruleset 21984730 pins it; blocking_unverified ["model"] by Beni's card of 10 Dec on item 15 ("Model only (Recommended)"); allowed_changes as D3 ruled ("as recommended"), in the example's form (paths CHANGELOG.md, **/README.md, CLAUDE.md, docs/**; reread_pass "2.5"; version_only on package.json with the example's test globs). Say where the example's form departs from D3's three cases, if anywhere.
- finding_flow.carry_every_id true, and coverage "required" on passes 1 and 2.5 (the Planner's resolution: F13 is the hole SKILL.md §10's by-hand comparison covers today, and a Pass 1 or 2.5 record without coverage should fail, not pass as UNVERIFIED). Report what check says on PRs 438, 442 and 454 with this file, and name each record that would now fail. If a past review fails, that is evidence, not a reason to drop the opt-in: say so and leave the choice to Beni.
- Passes stay the six Kickoff runs, with their seats and seat kinds. No exec pass, no per-pass record_authors and no per-pass route (the Planner's resolution: each is opt-in and no ruling asks for it; the README names record_authors as the hook for D9's machine account).
- handoff: start from the example and check every template against Kickoff's own releases. git cat-file -p v0.6.2, v0.6.1 and v0.6.0, and their squash commits' subjects and bodies, are the evidence. merge_args, never merge_command. green holds the checks CLAUDE.md and ci.yml's verify job run; name the lines you took them from.
- forbidden and installs, for prep: from the example, checked against Kickoff's three lockfiles.
- No unknown key: run status and check against a pull request with the new file and show no notice for one.

PART C — THE SYNC'S POST (Tier 0; D2 Workflow, ruling 4).
- After the rolling branch is pushed and before the merge step, the run posts one success status, context kickoff/360, on the SHA it pushed (steps.commit.outputs.head_sha), as the App: an installation token from actions/create-github-app-token, pinned by a full commit SHA that you resolve from a release tag with gh api and name in a comment beside it, narrowed to this repository and to commit statuses write if the action takes those inputs.
- Before it posts, its own data-only path check: every path that commit changes against its parent, and against main's tip at the time, is one the sync's own git add stages (src/data/fixtures.json, src/data/meta.json, src/data/standings.json, docs/sync-digest.md). Anything else, or a failed read, posts nothing and fails the run loudly. Say whether you chose that list or AGENTS.md's wider Tier 0 wording (src/data/**), and why.
- The App's key and id come only from the kickoff-360 environment, read only by the step that mints the token. A dry_run dispatch from a feature branch must still run, with no environment and no post. A run on main that does not publish touches neither. Design the job layout for those three, and say how: GitHub documents what happens to a job whose environment expression is empty, so cite that page, and cite the page on whether an environment job must create a deployment. Do not guess either.
- The status lands before finish-sync.sh's ten-minute wait starts, so auto-merge can see it once the ruleset requires it.
- Logic that can live in a script lives in one, under scripts/, with tests beside the others; the workflow calls it. Any new script and test that decides the post joins the Tier 3 list.

PART D — THE TIER POST (Tiers 1 and 2; ruling 1).
- Ruling 1, quoted: "Tier 3 by records, rest by tier (Recommended)". The tier workflow, which runs on pull_request_target and never checks out pull-request code, posts kickoff/360 after computing the tier from main's list, ignoring labels. Tiers 1 and 2 stay as unproven as today.
- Post only when the computed tier is 1 or 2 and the base is main. Tier 0 is the sync's own post, and Tier 3 is authorize's. A manual tier label neither raises nor lowers the post; the PR body says so.
- The labelling job stays as it is, on every base. The post runs in its own job, conditioned on base main, because the kickoff-360 environment admits main alone and a job carrying it on gallery/integration would fail (the Planner's resolution).
- Same-repo pull requests only; a fork pull request gets no post (the Planner's resolution, matching "Forks get a summary only"). Name it as a limit in the body.
- The status lands only on the head SHA whose file list was classified. If the head moved during the run, post nothing; the synchronize event's run serves the new head. Test that path.
- It reuses Part C's token step, by ruling 4.

PART E — THE TIER 3 LIST AND THE WORDS.
- AGENTS.md's Tier 3 list gains tools/elenchus/** and .elenchus.json (Beni, 5 Dec: "Yes, with Sprint 5 (Recommended)"), and any new script and test from Parts C and D. scripts/tier.ts parses that list: show tests/tier.test.ts passing at your head with each new entry matched.
- SKILL.md §10: Pass 3 ends with Beni running authorize for kickoff/360 (never a seat), after a dry run whose record lines he reads; seats are prepared with prep --seat-keychain-service kickoff-seat-token once Beni starts using it; the "Tier 1 and Tier 2 reads post no record" paragraph says the tier workflow now posts their gate and they still post no record. §7's release steps use handoff's block if that is what Part B makes true; say which.
- .claude/rules/sync.md's "no secret, no PAT", SECURITY.md where it speaks of secrets, and README.md's tier table: each says what is now true, the environment and its main-only policy included. Name every other place that says the repo holds no secret.
- CHANGELOG.md: an [Unreleased] entry only.
- Keep every sentence free of anything true only at this stage (Beni's rule: no "today", no "not yet").

PART F — WHAT BENI APPLIES AFTER THE MERGE, AND THE CANARY (written, not run).
- The ruleset, in the body as the JSON for POST /repos/BeniCheni/kickoff/rulesets, for Beni to apply after the merge: name "main — kickoff/360"; target ~DEFAULT_BRANCH; required_status_checks with context kickoff/360 and integration_id 5804709; strict off and main only (the Planner's two resolutions under "Rulings received"). Leave bypass_actors empty and name it as Beni's choice: ruleset 21984730 lets the Admin role always bypass, and D9 left open whether an admin's fine-grained token keeps that bypass. Give the rollback (disable it).
- The canary plan, for a separate docs-only pull request after the ruleset is on: T6 (a push after authorization leaves the new head without kickoff/360 and GitHub blocks; check classifies it by D3) and T7 (kickoff/360 on a red head still waits for verify, and authorize refuses a red head; the seat token's POST of a status is refused; a status from a workflow the pull request adds does not count; and a PR-added workflow's fake verify, the plan's UNVERIFIED question). Each step names its command, who runs it and what passes. Then T10: the next two scheduled syncs merge on verify and the sync's own kickoff/360, and an ordinary pull request still cannot. Nothing in Part F runs in this pull request.

ORDER. Each commit passes npm run typecheck and npm test on its own: A, then B, then the scripts and tests of C and D, then the workflows, then E and F. Then push and open the draft.

ALSO.
- The deletion test: delete each check you add (the path check, the base and fork conditions, the moved-head refusal), alone in a copy, and each deletion must fail a test. Name any that does not.
- Every test pins at least one value taken from its own input, never only a comparison of two runs of the code under test.
- Lint both workflows with actionlint if it is installed, and say so if it is not. Show the YAML parses either way.
- Every figure carries the command that reproduces it, and dates are Brooklyn time.

THE PULL REQUEST. Open sprint-5-gate → main as a draft, titled "Sprint 5: the kickoff/360 gate on main". The body carries:
- your model, effort and Claude Code version;
- Tier 3, and the paths that set it;
- each part with its commits and tests;
- each of the Planner's resolutions in this brief, and any you made, named;
- the two GitHub documentation answers Part C needed, with their URLs;
- the version places you did not change;
- the ruleset JSON and the canary plan;
- the deletion test, the start checks run again at the end, and a "Not verified" list, which names at least: the App's installation on Kickoff, the seat token, and both posts, none of which this pull request can exercise before it merges.
You post no seat record: the build is not a pass. Keep the body well under 65,536 characters; receipts that do not fit go in your one comment.

THE REVIEW is Tier 3's six passes, as Kickoff's README routes a Claude build:
1. A pre-read: a fresh Claude Code session on claude-opus-5-5 at xhigh. Its findings reach only you; fix what you accept before Pass 0.
2. Pass 0, the brief: Codex, gpt-6.2-sol, high.
3. Pass 1, the cold review: a fresh Codex session, gpt-6.2-astra, xhigh, report-only.
4. Pass 1.5, the rebuttal brief: Codex, gpt-6.2-sol, high.
5. Pass 2: you, answering each finding and pushing fixes, on this model and effort.
6. Pass 2.5, the synthesis: a fresh Codex session, gpt-6.2-sol, high, read-only, re-reading each round.
7. Pass 3: Beni's ruling.
At most two fix rounds; then Beni rules. This pull request changes .elenchus.json, so every seat runs check both ways, as SKILL.md §10 says. Stop once the draft is open, and tell Beni it is ready for the pre-read.

STOP AND REPORT if any of these happens:
- the model or effort is not what Beni named;
- anything in the start check differs;
- a write would land outside the list above;
- a dependency outside tools/elenchus or the version would change;
- GitHub's documentation leaves Part C's job layout unsettled;
- a Keychain prompt appears;
- a usage limit stops you.

Your last message, in chat, gives:
- the pull request's URL and sprint-5-gate's head;
- each part's result;
- the Planner's resolutions and yours;
- check on PRs 438, 442 and 454 under the old and new configuration;
- the deletion test and the end-of-run checks;
- what you did not do, and what waits for Beni (the ruleset, its bypass choice, the version, the canary).
````

## The pre-read prompt (Thu 10 Dec 2026, about 9:50 PM EST)

The Planner seat (Claude Code 2.1.339, `claude-opus-5-5`, `high`) wrote this on Thu 10 Dec 2026, at
about 9:50 PM EST, after the builder reported draft #460 ready. It is for a fresh Claude Code session
on `claude-opus-5-5` at `xhigh`. The pre-read is part of the build and posts no record. Its findings
reached only the builder and are not copied here.

````text
Kickoff PR 460 — the pre-read (fresh Claude Code session, claude-opus-5-5, xhigh). Not a pass.

SEAT. You are the pre-read for BeniCheni/kickoff PR 460 (https://github.com/BeniCheni/kickoff/pull/460), "Sprint 5: the kickoff/360 gate on main". It is a Tier 3 pull request built by Claude Code on claude-fable-5-2 at high. Kickoff's README ("The pre-read", under "How it gets built") says what you are: a fresh Claude Code session on Opus 5.5 at xhigh, neither the builder's session nor the Planner's, that reads a Fable-built Tier 3 build before Pass 0 is written. You are part of the build, not a review pass. You post nothing on GitHub and write no seat record. Your findings reach only the builder, through Beni, never a brief or a reviewer, and you do not count as a cold review. Before anything else, state your model, effort and Claude Code version; if the model is not claude-opus-5-5 or the effort is not xhigh, stop.

WHERE. Make a fresh clone of your own: git clone https://github.com/BeniCheni/kickoff.git ~/code/review-seats/kickoff-pr460-preread, then git fetch origin pull/460/head and git checkout --detach FETCH_HEAD. Record the head (git rev-parse HEAD) at the start and at the end; if it moves, say so and read the new commits. Keep receipts under ~/code/kickoff-receipts/sprint-5/kickoff-pre-read/, never only under /tmp. Ignore the AGENTS.md, CLAUDE.md and skills of any folder your session starts in; the clone's own apply. Do not read or touch the builder's folder, ~/code/review-seats/kickoff-sprint-5-build, or ~/code/kickoff. Read BeniCheni/elenchus only with gh api GET calls or a fresh clone in a temporary directory.

WHAT TO READ.
- The pull request's body, and its diff against main (git diff origin/main...HEAD), commit by commit.
- Every file the diff touches, read whole: .github/workflows/sync.yml and tier.yml, scripts/gate-post.ts, scripts/classify-sync-failure.sh, scripts/tier.ts, scripts/finish-sync.sh, the tests, .elenchus.json, tools/elenchus/, AGENTS.md, .claude/rules/sync.md, .claude/skills/kickoff-pr-review/SKILL.md, README.md, SECURITY.md, CHANGELOG.md.
- elenchus at 7291b4d9ea4a8cedebd26704b9658e5b335a7ba6: README.md (Commands, Configuration, "App and seat credentials", Boundaries) and examples/kickoff.elenchus.json.
- The build brief the builder worked from: ~/code/kickoff-receipts/sprint-5/kickoff-build-brief.md, and the facts and Beni's card behind it: ~/code/kickoff-receipts/sprint-5/kickoff-half-planning.md and planning-rulings.md in the same folder.
- In docs/review-loop-proposal.md on main: Sprint 5 in "The sprint plan"; T6, T7 and T10; D1, D2, D3 and D9; and "The elenchus half of Sprint 5" under "Rulings received".
- GitHub's own documentation for each Actions behaviour the workflows rely on: environments and deployment branch policies, deployment: false, pull_request_target's ref, skipped jobs and needs, and actions/create-github-app-token v3.4.0's README.
Read the brief and the body as claims to check, not as truth: the repository, GitHub and GitHub's documentation are ground truth. Rulings are settled (rulings 1 to 4 of 7 Dec, D1 to D3 and D9 as recommended, Beni's card of 10 Dec); report where the code departs from one, not whether the ruling is wise.

WHAT TO CHECK. Whether each part does what its ruling asks, and whether anything opens a way to get kickoff/360 that the plan does not intend.
- The key. Can the App's key or an App token reach anything but the one minting step and the one status POST: another step, another job, a log, a PR-controlled input, a pull request's own workflow, a fork? Is the token narrowed to statuses on this repository, and is the action pinned to the commit its comment names?
- The sync's post (Tier 0). Does gate_status post only on the commit this run pushed, after a sound data-only check? Read gate-post.ts against GitHub's commit and compare APIs: renames, deletions, mode changes, the 300-file limits, a parent that is not on main, and a run where main moves. Can a seat with Beni's gh login, which can push branches and dispatch workflows, get kickoff/360 on a commit that changes anything outside the four data files? Does every path that does not publish skip the environment? Does land still merge, approve and deliver as before, and does a refused post leave a red, classified run and no merge?
- The tier post (Tiers 1 and 2). Is the status bound to the head whose files were classified, from main's own AGENTS.md list, for same-repo pull requests into main only? Consider a moved head, a retargeted base, a reopened pull request, a raised or lowered label, a Tier 3 change reached through an earlier commit, and two pull requests sharing a head. A status rests on a commit, not a pull request: say whether any Tier 3 change can arrive on a commit that carries a Tier 1 or 2 status.
- The configuration. Each .elenchus.json field against elenchus's README at 7291b4d and the example; gate against ruleset 21984730 and the App id the environment holds; allowed_changes against D3; the handoff templates against Kickoff's own release tags and squash commits (v0.6.0 to v0.6.2); green against ci.yml's verify job; installs against the lockfiles.
- The words. AGENTS.md's Tier 3 list, parsed by scripts/tier.ts, covers every new gate file. The skill's §7 and §10 match what elenchus at 7291b4d does, and no sentence tells a seat to touch the Keychain, run authorize or post kickoff/360. sync.md, SECURITY.md and README.md say what is true.
- Part F. The ruleset JSON against GitHub's ruleset API and the three rulesets on main (gh api GET only); the canary plan's T6, T7 and T10 steps, each runnable, each with a pass condition.
- Run it yourself: npm ci, npm run typecheck, npm test and npm run build at the head; tools/elenchus's status and check on Kickoff PRs 438, 442, 454 and 460 with the new configuration and the old one; a YAML parse of both workflows, and actionlint if it is installed (say if it is not). Where the body states a figure, re-run it.

LIMITS. Report-only.
- No edit, commit, push, comment, review, label or approval anywhere. Nothing written in BeniCheni/kickoff or BeniCheni/elenchus: no ruleset, environment, variable, secret, setting, workflow dispatch, re-run or cancel.
- Never run npm run sync, in any form. Never run /usr/bin/security, prep, or authorize except with --dry-run, and stop if a Keychain prompt appears.
- Never read a secret's value. The variable ELENCHUS_APP_ID may be read.
- No Workflow tool and no parallel fan-out.

REPORT. In chat only, for Beni to hand to the builder, and the same text saved as ~/code/kickoff-receipts/sprint-5/kickoff-pre-read/findings.md:
- each finding with a severity (high, medium or low), the file and line, the command or document that shows it, and the smallest change;
- what you could not verify;
- the head you read at the start and at the end.
Then stop.
````
