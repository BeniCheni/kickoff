# The one PR comment — shape

One comment per review pass. Verdict first; everything else is evidence for it. Written for
a reader who did not watch the session. On a Tier 3 PR the comment ends with the pass's seat
record.

````markdown
## Review — <Mergeable now / Mergeable after fixes / Not mergeable, and why>

Reviewed `<full tip sha>` on <date, `TZ=America/New_York`>. Tier <N> (<rule and source>).
Baseline at the tip: `npm run typecheck` <clean|N errors>; `npm test` <N> tests in <M> files.
Diff against `<remote base>`: <F> files, +<A> / −<B>.
Hosted checks: `verify` <result>, `tier` <summary link and computed tier>, preview <result or reason absent>.

### Findings

#### Against the spec

| # | Severity | Kind | Finding | Spec line | How verified | Smallest change |
|---|---|---|---|---|---|---|
| 1 | high / medium / low | missing or partial / scope creep / built wrong | one sentence, file:line | the line, quoted, with its source | command or probe, expected and observed | smallest change that addresses it |

#### Against the standards

| # | Severity | Finding | How verified | Smallest change |
|---|---|---|---|---|
| 2 | high / medium / low | one sentence, file:line | command or probe, expected and observed | smallest change that addresses it |

### Sealed appendix

Written after the findings above, which the appendix did not change. "None received" where the pass had no appendix.

| Sealed claim | Result | Command or probe |
|---|---|---|
| A1, as the appendix words it | reproduced / not reproduced / not checked | the command and what it showed, or why it was not checked |

Findings the appendix led to: <their numbers, each added below the findings already written, or "none">.

### Killed as unreproducible
- <lead> — <what was tried, what was observed instead>. A rejected finding is information.

### Precedence resolutions
- <source A> said X, <source B> said Y — resolved to <A|B> because <rule>.

### Human-review resolutions
- <Beni's item> — <answer, evidence and any change for the builder>. <One-line answer to any "correct me if I'm wrong".>

### Deliberately not done
- <thing> — <reason>. For an ideas candidate, give its rank, one-line rationale and rough size for the PM seat.

### Matrix as run
- Environment: port 5173 served by `<checkout path>` (`lsof`, then the process's cwd); own browser tab; `kickoff-theme` cleared before any theme claim.
- Unit: <numbers>. Browser: <cells, widths, overflow and scenario results, or build comparison if listen was refused>. Workflow: <run ID and log result, or why no run applies>.
- Captures: the four 390 px captures (lens × theme, Fixtures tab) when anything visual changed, or "none — nothing visual changed".
- Not verified: <what, and why>.

### Retro
- <What the method got right or wrong, with evidence.> (*check* | *standard*)

### Seat record

```json
{
  "seat_record": 1,
  "schema_version": "1.2",
  "pr": 123,
  "pass": "1",
  "runtime": "Codex",
  "runtime_version": "0.171.0",
  "model": { "requested": "gpt-6.3-astra", "observed": "gpt-6.3-astra", "source": "session log, turn_context.model" },
  "effort": { "requested": "xhigh", "observed": null, "source": "not reported" },
  "route": { "recommended_by": "README seats table", "confirmed_by": "Beni", "by_hand": true },
  "posted_by": "BeniCheni",
  "input_sha": "4f1c2e9a7b3d5c8e0f6a1b2c3d4e5f60718293a4",
  "output_sha": "4f1c2e9a7b3d5c8e0f6a1b2c3d4e5f60718293a4",
  "commits": [],
  "findings": [
    { "id": "1", "severity": "blocking", "status": "open", "path": "src/lib/time.ts", "start_line": 10, "end_line": 12 },
    { "id": "2", "severity": "note", "status": "open" }
  ],
  "coverage": {
    "total": 3,
    "reviewed": 2,
    "skipped": [{ "path": "package-lock.json", "reason": "generated; read through package.json" }]
  },
  "not_verified": ["the browser matrix at 360 px: the sandbox refused listen"],
  "verdict": "Mergeable after fixes"
}
```
````

**Findings come in two groups, the spec group first.** Neither group outranks the other:
severity stays per finding. One numbering runs through both groups, and every later comment on
the PR keeps it. A pass that adds findings, such as Pass 2.5 or a Tier 2 re-read, numbers them
from the next unused number, each in the group its evidence supports. A later pass that shows
a carried finding belongs in the other group moves it under its number and says so. Write
"none" under a group with no findings.

"The spec" means the requirement lines a seat can quote. They come from the documents written
for the PR's release or workstream and from Beni's rulings on the PR. The documents are the
rungs `SKILL.md` §1 step 2 reads, under the design template: the proposal, or a workstream's
plan; the design brief; and the build spec. In `docs/` a rung carries its document cycle's or
its workstream's name, as in `docs/<version>-implementation-prompt.md` and
`docs/<workstream>-implementation-prompt.md`, and a release can ship from a cycle with another
number. Start from `docs/README.md`; where it has no entry, search the tracked files under
that name. The spec of record is one part of the spec. It is the record the build spec
designates, or else the proposal of the PR's release or workstream, such as
`docs/<version>-proposal.md`. A build spec that no tracked file holds still counts, as the
invoking prompt quotes it.

Quote a line from its source: the spec file itself, a tracked record, or the invoking prompt
where it quotes the line word for word. In the 360 the Pass 0 and Pass 1.5 briefs are
examples of such a prompt, and so is any later seat's dated opener or fix-round brief. A
ruling quoted second-hand is still confirmed with Beni before the merge (`SKILL.md`, "A ruling
recorded second-hand"). A summary of scope in a prompt, a brief or a PR body is not a spec
line. On a PR that writes or amends a spec, the draft under review is not one either; the
approved text still in force is. Where two spec lines disagree, quote the one that §1 step 2's
precedence picks and record it under "Precedence resolutions"; a disagreement that neither
that precedence nor a ruling of Beni's settles goes to Beni.

A finding that rests on a spec line goes under "Against the spec". Name its kind (missing or
partial, scope creep, or built wrong) and quote the line; for scope creep, that is the scope
line or non-goal the change goes beyond. Every other finding goes under "Against the
standards", which are the repo's standing rules: `CLAUDE.md`, `AGENTS.md`, the README's tier
and seat rules, the files in `.claude/rules/`, the house rules (`docs/HONESTY.md`) and
`SKILL.md`'s checks. On a PR with no spec line to quote, as on one that only files a review
cycle's record under `docs/` (#426 is one), that is every finding.

The builder's rebuttal comment records one disposition per finding, under the finding's number:
accept, contest, or accept but contest the characterisation. Give the reproduction or
counter-evidence, any fix SHA, and verification at the new tip. Pass 2.5's comment records the
corroboration, any findings it adds under the next unused numbers, and the escalation.

**The sealed appendix has its own section, after the findings.** In the 360, Pass 1 writes and
keeps its findings first and receives the appendix as a second paste (`SKILL.md` §8). It then
records each sealed claim as reproduced, not reproduced or not checked, with the command. A
finding the appendix leads to goes below the findings already written, under the next unused
number, and the section names it. A pass that received no appendix writes "None received".

**On a Tier 3 PR the comment ends with the seat record** (`SKILL.md` §10): one fenced `json`
block, the comment's last, with nothing after it and no other `json` fence in the comment. The
block above is a Pass 1 record with illustrative values, valid under schema v1.2. Its findings
are the comment's findings, under the same numbers, and its verdict is the comment's verdict.
Passes 2, 2.5 and 3 end their comments the same way, and the short comments that carry Pass 0's
and Pass 1.5's records hold nothing else. A Tier 1 or Tier 2 read leaves the section out.

Mark each Retro lesson *check* or *standard*. A lesson a machine can enforce is a check: it
becomes a test, a lint rule or a workflow step. A lesson that takes judgement is a standard: it
becomes written text. When in doubt, it is a check. The mark says what the lesson becomes when
it is taken up; it does not take it up (`SKILL.md` §9).

Severity means: **high** — a confident lie to the reader, a write of data the sync does not
understand, a red build or `verify`, a crash or an emptied `#root`, an AA failure on a new
surface, or a change to the `?only=` / `&date=` contract the betting pipeline's Step 0 reads;
**medium** — a wrong or stale claim, a missed edge, a layout defect; **low** — tidiness,
wording, a comment that overclaims. An unfixed high finding blocks a merge. The report-only
verdict describes the remedy or the blocker at the reviewed SHA (`SKILL.md` §7 steps 2 and 4).

The comment is the review's record on GitHub. The builder writes accepted resolutions and costs
into the spec of record: the record the build spec designates, or else the proposal, such as
`docs/<version>-proposal.md`. Where the PR has no such record, they stay in the rebuttal
comment.
