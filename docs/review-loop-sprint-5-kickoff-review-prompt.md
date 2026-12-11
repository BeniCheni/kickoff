# Kickoff PR #460 — Pass 1 opener and sealed appendix

Written by Pass 0 (Codex, `gpt-6.2-sol` at `high`) on Fri 11 Dec 2026 (America/New_York). Deliver paste two after the cold findings are saved and announced.

## Paste one

````text
You are the Pass 1 cold reviewer for Kickoff PR #460, "Sprint 5: the kickoff/360 gate on main", a fresh Codex session on GPT-6.2 Astra (`gpt-6.2-astra`) at `xhigh`, report-only, in the README's Tier 3 "When Claude builds" seat. If you are not that seat, or you built, pre-read, briefed or reviewed any part of Kickoff #460 or elenchus PR 12, stop and say so.

If the paste is clipped, Beni can recover paste one with `git -C ~/code/review-seats/kickoff-pr460-pass0 show codex/sprint-5-kickoff-review-archive:docs/review-loop-sprint-5-kickoff-review-prompt.md`. Read this paste only until your cold findings are saved and announced.

FIRST. Confirm model and effort from `turn_context` in your own session log, and report the version of your session's Codex CLI. Run `TZ=America/New_York date` before dating evidence. Use `/kickoff-pr-review 460 --pass 1` at Tier 3. If Codex cannot resolve the slash command, read and apply the shared skill below directly.

LIMITS. Your sole GitHub write is one Pass 1 report with its §10 seat record after paste two. Leave the draft, the PR branch and `sync/scheduled` alone. The builder owns fixes. Beni owns settings, adjudication, merge and tags. Use GET only for settings, review state and status probes. Never dispatch, re-run or cancel a workflow. Never run `npm run sync` in any form, `/usr/bin/security`, `prep`, or live `authorize`. The dry-run form of `authorize` is permitted. If a Keychain prompt appears, stop and tell Beni. Keep local paths, credentials and private material out of the public comment.

WHERE TO WORK. Make your own fresh clone at `~/code/review-seats/kickoff-pr460-pass1`. KEEP until #460 merges. Read no other folder under `~/code/review-seats` and nothing in `~/code/kickoff-receipts` except the optional build brief named below. Use detached checkouts for the reviewed trees and keep scratch outputs inside your own clone. Use the unsandboxed shell path for `gh`, clone and fetch under the harness where required.

GOVERNING SOURCES. After fetching `origin/main`, read that revision's `AGENTS.md`, `CLAUDE.md`, README tiers and seats, `.claude/rules/sync.md`, `docs/HONESTY.md`, `.claude/skills/kickoff-pr-review/SKILL.md` and `pr-comment.md`, and the current and previous ideas process notes. Main's skill, `AGENTS.md` and `.elenchus.json` govern this review because a PR cannot set its own review standard. Review the head's versions as proposed changes. Per §10, run elenchus check under both configurations, as detailed below. The tracked plan of record is `git show origin/main:docs/review-loop-proposal.md`. Read Sprint 5 in "The sprint plan", T6, T7 and T10 in "Acceptance tests", D1, D2, D3 and D9 in "Decision packet", and "The elenchus half of Sprint 5" in "Rulings received", including the 7 Dec rulings and the Planner's two ruleset resolutions. Use the tracked 5 Dec ruling there on `tools/elenchus/**` and `.elenchus.json`. Attribute Planner resolutions to the Planner. Record precedence choices where sources differ.

PIN AND COLD SEQUENCE. This is a draft into `main`, labelled `tier-3`, built by Claude Code on Fable 5.2 at high. Use `gh pr view 460 --repo BeniCheni/kickoff --json title,isDraft,headRefName,baseRefName,headRefOid,labels,files` and `git log --format=%H origin/main..<tip>`. Save your cold findings to a file and say they are written before opening paste two. Until then, leave the PR body, commit messages for #460 and builder receipts unopened. Release tags and their historical squash commits are evidence for templates. Start §10 with the pinned main tool's `status` and reconcile the previous record's output SHA with the fetched head. Stop for Beni if the PR head differs from `759b689309ceae2170b1b34337b53b6c9982e0a4` or the prior pass output.

PASS 0 BASELINE. `git rev-parse origin/main origin/pr/460` returned `c69bd6060a8f7ff0522e9eed8a50ffbac237a6a6` and `759b689309ceae2170b1b34337b53b6c9982e0a4` after fetching `refs/heads/main:refs/remotes/origin/main` and `refs/pull/460/head:refs/remotes/origin/pr/460`. `git merge-base origin/main origin/pr/460` returned `5342f2d140f4ea0825cbd7380b2b3e38cc290f78`. `git rev-list --count 5342f2d..origin/pr/460` gave 11 commits. `git diff --shortstat 5342f2d origin/pr/460` gave 18 files, +1453/−151. `git diff --name-status 5342f2d origin/pr/460` and its `--diff-filter=A` variant showed three additions and fifteen modifications. `gh api repos/BeniCheni/kickoff/compare/5342f2d...main --jq '.files | map(.filename)'` gave an empty list. `git merge-tree --write-tree origin/pr/460 origin/main` exited 0, with the tree returned by `git rev-parse 'origin/pr/460^{tree}'`. Recompute those comparisons and read `git diff origin/main...<tip>` hunk by hunk. Workflow and agent-instruction paths alone set Tier 3 under main's list. The path diff contains no file the apps render, so the browser matrix and smoke pass do not apply. This PR adds no release version or tag.

HOSTED CHECKS. Pass 0's `gh pr view 460 --repo BeniCheni/kickoff --json headRefOid,statusCheckRollup` and `gh api repos/BeniCheni/kickoff/commits/759b689309ceae2170b1b34337b53b6c9982e0a4/check-runs --jq '.check_runs[] | [.name,.head_sha,.app.id,.conclusion]'` showed successful `verify` and `tier` from GitHub Actions app 15368, and successful Vercel Preview Comments. The rollup also showed the Vercel status as successful. Read them again at the head. Read the tier job summary and identify the revision and list the job actually used. A hosted green check does not exercise a proposed job that has yet to run on main.

LIVE SETUP. Beni installed the App on Kickoff, created the deployment environment `kickoff-360` restricted to `main` with variable `ELENCHUS_APP_ID` and secret `ELENCHUS_APP_PRIVATE_KEY`, and created the fine-grained seat token held in his Keychain. The `kickoff/360` ruleset is Beni's act after the merge, before the canary. The proposed posts have yet to run: `pull_request_target` here uses main's existing tier workflow and the sync post is main-only. Confirm the currently visible configuration using `gh api --method GET` for the repository rulesets and effective main rules, ruleset 21984730, the environment and its deployment branch policies, and variable and secret names. Never request a secret value or access the seat token. Say which claims can only be verified by Beni or by the post-merge runs.

SPEC OF RECORD. The excerpts below are verbatim from the Planner's untracked Kickoff build brief, Thu 10 Dec 2026, about 8:45 PM EST. They carry the relevant implementation requirements and Planner resolutions into this paste. The optional original is `~/code/kickoff-receipts/sprint-5/kickoff-build-brief.md`. Use the tracked plan's rulings when the brief differs, subject to Beni's later rulings quoted here. The brief's rules for the builder's writes do not authorize Pass 1 to make them.

Other constraints

> - Do not change the version. D8 makes this a patch release whose number Beni picks when the pull request is ready; list the version places you would change, and change none.

> - Keep the root, web and studio dependencies and lockfiles as they are. Only tools/elenchus's package.json and lockfile move.

Part A — the pin

> - tools/elenchus/package.json pins github:BeniCheni/elenchus#7291b4d9ea4a8cedebd26704b9658e5b335a7ba6, and its lockfile moves with it, nothing else in it.

> - Every link to elenchus's README at 9daa76e in the skill and in tools/elenchus/README.md moves to 7291b4d, and the text around it matches what 7291b4d says.

> - Receipts: npm ci --prefix tools/elenchus from a clean tree; the installed package's commit; status and check on Kickoff PRs 438, 442 and 454, read-only, with --config set to the .elenchus.json each review read, beside the same commands on the 9daa76e pin. Explain each difference by the elenchus change that caused it.

Part B — the configuration

> - gate: context "kickoff/360"; app_id 5804709; required_checks [{ "name": "verify", "app_id": 15368 }], as ruleset 21984730 pins it; blocking_unverified ["model"] by Beni's card of 10 Dec on item 15 ("Model only (Recommended)"); allowed_changes as D3 ruled ("as recommended"), in the example's form (paths CHANGELOG.md, **/README.md, CLAUDE.md, docs/**; reread_pass "2.5"; version_only on package.json with the example's test globs). Say where the example's form departs from D3's three cases, if anywhere.

> - finding_flow.carry_every_id true, and coverage "required" on passes 1 and 2.5 (the Planner's resolution: F13 is the hole SKILL.md §10's by-hand comparison covers today, and a Pass 1 or 2.5 record without coverage should fail, not pass as UNVERIFIED). Report what check says on PRs 438, 442 and 454 with this file, and name each record that would now fail. If a past review fails, that is evidence, not a reason to drop the opt-in: say so and leave the choice to Beni.

> - Passes stay the six Kickoff runs, with their seats and seat kinds. No exec pass, no per-pass record_authors and no per-pass route (the Planner's resolution: each is opt-in and no ruling asks for it; the README names record_authors as the hook for D9's machine account).

> - handoff: start from the example and check every template against Kickoff's own releases. git cat-file -p v0.6.2, v0.6.1 and v0.6.0, and their squash commits' subjects and bodies, are the evidence. merge_args, never merge_command. green holds the checks CLAUDE.md and ci.yml's verify job run; name the lines you took them from.

> - forbidden and installs, for prep: from the example, checked against Kickoff's three lockfiles.

> - No unknown key: run status and check against a pull request with the new file and show no notice for one.

Part C — the sync's post

> - After the rolling branch is pushed and before the merge step, the run posts one success status, context kickoff/360, on the SHA it pushed (steps.commit.outputs.head_sha), as the App: an installation token from actions/create-github-app-token, pinned by a full commit SHA that you resolve from a release tag with gh api and name in a comment beside it, narrowed to this repository and to commit statuses write if the action takes those inputs.

> - Before it posts, its own data-only path check: every path that commit changes against its parent, and against main's tip at the time, is one the sync's own git add stages (src/data/fixtures.json, src/data/meta.json, src/data/standings.json, docs/sync-digest.md). Anything else, or a failed read, posts nothing and fails the run loudly. Say whether you chose that list or AGENTS.md's wider Tier 0 wording (src/data/**), and why.

> - The App's key and id come only from the kickoff-360 environment, read only by the step that mints the token. A dry_run dispatch from a feature branch must still run, with no environment and no post. A run on main that does not publish touches neither. Design the job layout for those three, and say how: GitHub documents what happens to a job whose environment expression is empty, so cite that page, and cite the page on whether an environment job must create a deployment. Do not guess either.

> - The status lands before finish-sync.sh's ten-minute wait starts, so auto-merge can see it once the ruleset requires it.

> - Logic that can live in a script lives in one, under scripts/, with tests beside the others; the workflow calls it. Any new script and test that decides the post joins the Tier 3 list.

Part D — the tier post

> - Ruling 1, quoted: "Tier 3 by records, rest by tier (Recommended)". The tier workflow, which runs on pull_request_target and never checks out pull-request code, posts kickoff/360 after computing the tier from main's list, ignoring labels. Tiers 1 and 2 stay as unproven as today.

> - Post only when the computed tier is 1 or 2 and the base is main. Tier 0 is the sync's own post, and Tier 3 is authorize's. A manual tier label neither raises nor lowers the post; the PR body says so.

> - The labelling job stays as it is, on every base. The post runs in its own job, conditioned on base main, because the kickoff-360 environment admits main alone and a job carrying it on gallery/integration would fail (the Planner's resolution).

> - Same-repo pull requests only; a fork pull request gets no post (the Planner's resolution, matching "Forks get a summary only"). Name it as a limit in the body.

> - The status lands only on the head SHA whose file list was classified. If the head moved during the run, post nothing; the synchronize event's run serves the new head. Test that path.

> - It reuses Part C's token step, by ruling 4.

Part E — the Tier 3 list and the words

> - AGENTS.md's Tier 3 list gains tools/elenchus/** and .elenchus.json (Beni, 5 Dec: "Yes, with Sprint 5 (Recommended)"), and any new script and test from Parts C and D. scripts/tier.ts parses that list: show tests/tier.test.ts passing at your head with each new entry matched.

> - SKILL.md §10: Pass 3 ends with Beni running authorize for kickoff/360 (never a seat), after a dry run whose record lines he reads; seats are prepared with prep --seat-keychain-service kickoff-seat-token once Beni starts using it; the "Tier 1 and Tier 2 reads post no record" paragraph says the tier workflow now posts their gate and they still post no record. §7's release steps use handoff's block if that is what Part B makes true; say which.

> - .claude/rules/sync.md's "no secret, no PAT", SECURITY.md where it speaks of secrets, and README.md's tier table: each says what is now true, the environment and its main-only policy included. Name every other place that says the repo holds no secret.

> - CHANGELOG.md: an [Unreleased] entry only.

> - Keep every sentence free of anything true only at this stage (Beni's rule: no "today", no "not yet").

Part F — the ruleset and canary

> - The ruleset, in the body as the JSON for POST /repos/BeniCheni/kickoff/rulesets, for Beni to apply after the merge: name "main — kickoff/360"; target ~DEFAULT_BRANCH; required_status_checks with context kickoff/360 and integration_id 5804709; strict off and main only (the Planner's two resolutions under "Rulings received"). Leave bypass_actors empty and name it as Beni's choice: ruleset 21984730 lets the Admin role always bypass, and D9 left open whether an admin's fine-grained token keeps that bypass. Give the rollback (disable it).

> - The canary plan, for a separate docs-only pull request after the ruleset is on: T6 (a push after authorization leaves the new head without kickoff/360 and GitHub blocks; check classifies it by D3) and T7 (kickoff/360 on a red head still waits for verify, and authorize refuses a red head; the seat token's POST of a status is refused; a status from a workflow the pull request adds does not count; and a PR-added workflow's fake verify, the plan's UNVERIFIED question). Each step names its command, who runs it and what passes. Then T10: the next two scheduled syncs merge on verify and the sync's own kickoff/360, and an ordinary pull request still cannot. Nothing in Part F runs in this pull request.

Test evidence

> - The deletion test: delete each check you add (the path check, the base and fork conditions, the moved-head refusal), alone in a copy, and each deletion must fail a test. Name any that does not.

> - Every test pins at least one value taken from its own input, never only a comparison of two runs of the code under test.

> - Lint both workflows with actionlint if it is installed, and say so if it is not. Show the YAML parses either way.

BENI'S UNTRACKED RULINGS. The PM seat recorded these as labels Beni chose on its cards. Quote and attribute the label, date and subject when using one in a finding. In particular, the later sync condition and T6 placement supersede their earlier brief or plan wording.

Thu 10 Dec 2026, about 3:32 PM EST. On Sprint 3's items 7 and 12, "Later elenchus sprint (Recommended)". On when the setup acts happen, "App, env, token first (Recommended)" (the App, the main-only environment with the App's key, and the seat token before the build; the kickoff/360 ruleset after the merge, before the canary). On the builder, "Fable, clear (Recommended)". On Kickoff's blocking_unverified, "Model only (Recommended)" (block on an unreported model, not on an unreported effort).

Thu 10 Dec 2026, about 10:12 PM EST. On whether the sync's post requires its commit to sit directly on main's tip, "Drop it (Recommended)". On how a Tier 1 or 2 status already standing on an open PR is handled when the Tier 3 list later grows to cover its change, "Words only (Recommended)" (AGENTS.md and the skill say so; no pending status is posted).

Thu 10 Dec 2026, about 11:05 PM EST. On the tier post's 300-file limit, "Accept the limit (Recommended)" (GitHub cuts a comparison's file list at 300, so such a PR gets no workflow post). On where T6 runs, "First real Tier 3 PR (Recommended)" (T7 and T10 run on the canary; T6 waits for the first real Tier 3 PR after the merge).

SETTLE IN THE COLD READ. Trace the private key to the one minting step and the installation token to the one status POST in each job. Check repo scope, token permissions, environment and ref selection, checkouts, pre-mint action pins and their upstream refs, credential persistence and any exposure through outputs, logs, cleanup or follow-on execution. Trace what the jobs do when GitHub reads fail. Identify the exact workflow revision used for each trigger.

For the sync, account for the SHA published, what the live GitHub objects prove about branch state and the commit's changes, and the relationship between the path check and the exact files staged. Determine whether the post can ever bless a commit touching another path. Trace dry runs on feature refs, no-change or blocked runs, failures and successful pushes through the environment gate and the merge wait. Apply Beni's tip ruling without dropping the remaining data-only requirement.

For the tier post, distinguish the event snapshot, the live pull request, its file list, the comparison against main, the main revision supplying the Tier 3 list and the head actually posted. Test the decision across read timing, ref drift, retargets, re-runs and same-repo versus fork. Decide whether a commit whose changes against main are Tier 3 could receive a Tier 1 or 2 status, and how the ruling on an already-standing status applies. Check renamed and deleted paths and incomplete API results. Prove with the parser at the reviewed head that every gate workflow, script, test, configuration and tool pin is covered by a Tier 3 path.

Compare the head's `.elenchus.json` with elenchus's `README.md` and `examples/kickoff.elenchus.json` at `7291b4d9ea4a8cedebd26704b9658e5b335a7ba6`, D3 and live ruleset 21984730. Use GitHub GETs or the pinned source. Account for allowed changes, installed directories and lockfiles, finding carry, coverage, record authors and route, config keys, and the required check's name and integration. For each of `v0.6.0`, `v0.6.1` and `v0.6.2`, run `git cat-file -p <tag>` and `git show -s --format='%s%n%b' '<tag>^{commit}'`. Compare the annotated tag and squash conventions to the handoff templates, and compare its green steps to the CI and repo instructions.

Read the skill, `AGENTS.md`, `.claude/rules/sync.md`, `SECURITY.md` and README together against the code and actual rollout sequence. Check that the instructions keep the Keychain, live authorization and `kickoff/360` posts out of the review seats' hands. Distinguish configuration, behavior after merge and enforcement after Beni applies the ruleset.

After the cold findings are frozen and paste two arrives, read the body and commit messages. Validate the ruleset JSON locally against the GitHub ruleset API and the existing ruleset. Check the documented rollback and whether the proposed canary's instructions, roles, commands, check sources and pass criteria actually cover T7 and T10 as recorded, with T6 reserved for the first real Tier 3 PR. Reconcile the wording of T10 with D2 and the expected evidence of both statuses on the scheduled syncs. Assess the documented controls and flag live behavior that the review cannot establish. Leave ruleset enforcement, bypass choices and all live probes to Beni.

GATES AND REVISIONS. In the detached pinned-head checkout, use Node 24 and run `npm ci`, `npm run typecheck`, `npm test` and `npm run build`. Parse both workflows with a YAML parser (for example `ruby -rpsych -e 'ARGV.each { |f| abort("empty YAML: #{f}") unless Psych.parse_file(f); puts "parsed #{f}" }' .github/workflows/sync.yml .github/workflows/tier.yml`). Run `actionlint .github/workflows/sync.yml .github/workflows/tier.yml` if installed and record availability. Compare today's fetched main, merge base and synthetic merge tree. The head is the minimum required gate run. If the synthetic merge tree differs, run the gates in an isolated checkout of that tree too or name the unverified merge evidence. State which tree each result covers.

ELENCHUS MATRIX. Starting from the repo root, save explicit copies of both configs with `git show origin/main:.elenchus.json` and `git show <tip>:.elenchus.json`. Install the pin with `npm ci --no-audit --no-fund --prefix tools/elenchus`. Use the main pin for the opening §10 check of the prior seat and for the governing record validation and readback. With the head pin installed, run `tools/elenchus/node_modules/.bin/elenchus status 'BeniCheni/kickoff#<N>' --config <file>` and the corresponding `check` for each of #460, #438, #442 and #454, with each saved config. Explicit config matters for the historical PRs because the default can resolve to a different, historical base. Label the tool pin and config on each output, record exit codes and explain notices, failures and differences. For Part A's pin comparison, also reproduce the old-pin results with the review-time configs in the appropriate revisions, and attribute changes to the tool or the config using like-for-like runs.

DELIVERY. Keep your saved cold findings intact. For each sealed lead record reproduced, not reproduced or not checked, with evidence, and append any new finding under the next unused number. Use `pr-comment.md` for one report, with spec findings first, standards findings second, smallest changes, verdict and evidence, precedence, retro and unverified coverage. Account for every path in `git diff --name-status --no-renames origin/main...<tip>` in the §10 Pass 1 record. Validate it using main's skill and pin. Re-fetch the head immediately before the one comment and stop for Beni if it moved. Read back `status` and `check` under both configs. Provide the command and revision for every measured claim.
````

## Paste two

````text
# verify independently

Second paste for Pass 1 of #460. Open it after your cold findings are saved and you have said they are written. Now read #460's body and commit messages. These are verification leads from the PM seat's reads at `aa00081` and `759b689`. Record each as reproduced, not reproduced or not checked with the command and evidence. Preserve your cold findings and append any new ones under the next unused number.

L1. Check the timing of the claims that main requires `kickoff/360` in `AGENTS.md` and `.claude/rules/sync.md`. Use `git diff origin/main...759b689 -- AGENTS.md .claude/rules/sync.md` and the live ruleset GET evidence. Judge what a reader of main would understand between merge and Beni applying the ruleset.

L2. The body says a job skipped by its `if`, whose environment branch policy would refuse the run's ref, raises no error. The builder treats that as an inference. Find what GitHub documents about the condition, ref and environment protection, and `deployment: false`. Identify what would still depend on Beni's canary. [Workflow syntax](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#jobsjob_idif), [environment protection](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments) and [deployments](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/control-deployments#using-environments-without-deployments).

L3. Check whether the token action's legacy `app-id` input introduces a risk at the pinned version, and what changing to the recommended `client-id` would require. Inspect the tagged action's README and inputs via `gh api 'repos/actions/create-github-app-token/contents/README.md?ref=v3.4.0' --jq .content | base64 -D` on macOS and the corresponding `action.yml`. Compare with the workflow pin and the current environment variable. [Tagged action README](https://github.com/actions/create-github-app-token/blob/v3.4.0/README.md).

L4. The proposed JSON's `bypass_actors` is empty. Compare the consequences for Beni with ruleset 21984730's Admin-role bypass using `gh api --method GET repos/BeniCheni/kickoff/rulesets/21984730`. Validate field names, types and enforcement semantics against the API. Beni owns the bypass choice. [Create a repository ruleset](https://docs.github.com/en/rest/repos/rules#create-a-repository-ruleset).

L5. The body's claims to reproduce are 141 test files, 1895 passed and 2 skipped (`npm test` at the head), 55 of 55 single-check deletions caught (the body's "The deletion test" inventory and `npx vitest run tests/gatePost.test.ts tests/tier.test.ts tests/syncPublication.test.ts` for each isolated mutation with a stubbed `gh`), and unchanged `check` for #438, #442 and #454 (the matrix in paste one). Reconstruct the deletion probes in a disposable copy inside your own clone since the reported runner is in the builder's folder. Restore each mutation before the next. Report the precise scope you reproduced and any cases you could not reconstruct. Use the body only as a claim source.

L6. The tier post uses GitHub's comparison of main with the head SHA and requires the PR list to name the same paths. Inspect `git diff origin/main...759b689 -- scripts/tier.ts scripts/gate-post.ts .github/workflows/tier.yml tests/tier.test.ts tests/gatePost.test.ts`. Use the relevant GET responses and local fixtures to check both limits (comparison 300, PR files 3000), pagination and treatment of renamed and deleted paths. Determine whether list agreement proves that the classification and posted SHA cover the same change. [Compare two commits](https://docs.github.com/en/rest/commits/commits#compare-two-commits) and [list pull request files](https://docs.github.com/en/rest/pulls/pulls#list-pull-requests-files).
````
