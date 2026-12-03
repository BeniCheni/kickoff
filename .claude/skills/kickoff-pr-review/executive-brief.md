# The Executive Summary Brief — shape (Pass 2.5)

One brief per Tier 3 cycle, delivered in chat, written for the CEO — who has said he does not read
the generated `docs/` in detail and relies on the seats to have read them. Decision first;
everything else is what the decision rests on. Every number comes from a command run in the
same session; a number lifted from a PR body or a comment is labelled as that vendor's claim.
The PM seat archives the brief with the cycle's record.

```markdown
## Executive Summary Brief — PR #<N> · Pass 2.5 · <date, TZ=America/New_York>

**Decision: escalated.** Beni gives the word to merge and tags releases. Summarise what the gate
showed at `<full tip sha>`.

### Merge gate
Score every clause in `SKILL.md` under "Score the merge gate" as met, unmet or not verified.
Give the evidence at the tip and name the owner of each remaining question.

### What ships
Three to five bullets in the CHANGELOG's voice. Say what changes for the app reader or for the
people who use the tooling, as applicable.

### The change, drawn
The smallest picture that shows the change: a call tree, a file-tree diff, Mermaid or pseudocode.

### Merge danger
- **Door:** one-way (a revert cannot undo what the merge has already done) or two-way (a revert
  undoes it), and why. Kickoff's one-way doors, each with where it is set:
  - a release: its number and its annotated tag are public once pushed, and a wrong number
    renumbers the public roadmap (`.claude/rules/releases.md`, "Ground truth for 'what has
    shipped'" and "Escalate numbering forks"; `SKILL.md` §7 step 5; gate clauses 1 and 2);
  - the published snapshot: `src/data/*.json` on `main`, and the `sync.yml` gates that decide
    what merges itself there. A snapshot is public in Git once it merges, and shows in the
    public app only after a successful Pages delivery. A human push to `main` triggers Pages.
    After a bot merge the sync run requests a deploy if the latest successful Pages run is
    behind `main`, and the next real sync retries a missed one. A request is not a deployment
    (`.github/workflows/pages.yml`, its opening comment; `scripts/ensure-pages.sh`;
    `.claude/rules/sync.md`, "GitHub suppresses push workflows for bot-token merges"). Step 0
    or a reader may act on a kickoff time before a revert lands (`docs/HONESTY.md` §8;
    `.claude/rules/sync.md`, "The Step 0 contract with the betting pipeline"; gate clauses 7
    and 8);
  - Step 0's URL contract, `?only=` and `&date=`: the betting pipeline reads it from outside
    this repo, so a revert cannot reach a Step 0 that already read the wrong week
    (`src/lib/urlCodecs.ts` and `src/lib/useUrlState.ts`, as `AGENTS.md`, "Tier 3 paths", lists
    them; `CLAUDE.md`, opening paragraph; gate clause 6);
  - a disclosure: the repo is public (`.claude/rules/releases.md`, "`CHANGELOG.md` is a product
    surface"), so a revert cannot recall a secret or private content once it is pushed.
- **Blast radius:** what a wrong merge would break, and for whom.

This section states a risk for Beni. It scores nothing and adds no gate clause.

### Where it sits
Name the release or workstream and where it lands in the train. If the public roadmap moved,
say what moved and who moved it. When relevant, count the releases left to the next milestone
and cite each one's candidate scope by ideas file and row.

### What the 360 found
Keep the PR comments' numbers and their two groups as they stand at the tip (`pr-comment.md`),
the spec group first. One line per carried finding: Pass 1's finding → Pass 2's disposition →
Pass 2.5's corroboration. A finding that Pass 2.5 adds goes in the group its evidence supports,
on a line of its own: it has no disposition or corroboration yet, so give the finding, its
evidence and whom it awaits. Write "none" under an empty group.

**Against the spec**
- <#, kind: finding → disposition → corroboration>
- <#, kind, new at Pass 2.5: finding and evidence → awaiting the builder | awaiting Beni>

**Against the standards**
- <#: finding → disposition → corroboration>
- <#, new at Pass 2.5: finding and evidence → awaiting the builder | awaiting Beni>

**Contested**
Anything still contested between the vendors, from either group, stated as the two positions and
the evidence each has. Or "nothing".

### Verification as re-run
Typecheck, suite, builds, `verify`, `tier`, browser cells or smoke substitute, state families and
release version places as applicable. Use this pass's numbers. Say what could not be re-run and why.

### Risks and accepted costs
The costs the spec of record accepts, restated for a reader who will not open it. Include any
new exposure the PR creates for the betting track's Step 0.

### Handed to the designer / the next patch
Design debts and out-of-scope findings, each with its ideas-file row or candidate for the PM seat.

### Questions for the CEO
Each answerable in one word. A ruling the vendors recorded second-hand is confirmed here.

### Handoff block
Always include the fenced, paste-ready block from `SKILL.md` §7 step 8. Give the head-pinned
squash command, message with both trailers, tree check and post-merge checks. Include the tag
commands for a release and the human `/` menu checks for a skill addition, rename or
frontmatter change.
```
