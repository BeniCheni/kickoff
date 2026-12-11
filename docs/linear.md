# Linear: a mirror, not the record

Kickoff's work is tracked in GitHub issues and PRs, and its decisions live in `docs/`. Linear
(team `KIK`) is a read-mostly mirror of that work so it can be seen on a board. It is never
the source of truth. If Linear and GitHub or `docs/` disagree, GitHub and `docs/` win.

## What lives where

| Thing | Home |
|---|---|
| Roadmap and what the next release is | `docs/roadmap-pointers.md` |
| Ranked candidates | `docs/vX.Y.Z-ideas.md` (never a release scope) |
| Proposals, briefs, review records, rulings | `docs/` and the PR |
| Release scope, numbering, merge and tag | Beni, `CHANGELOG.md`, the git tag |
| Tier and review state | the `tier-*` labels and the review comments |
| Generated data (`src/data/`, the sync digest) | generated and diffed, never typed into Linear |

A GitHub issue is mirrored into Linear. A row in an ideas list is not: it stays a row.
Never close an issue in Linear only; close the GitHub issue (a merged PR with a closing
word does it).

## Linking a PR to a Linear issue

Put the issue ID in the **PR description**, with a magic word:

- `Part of KIK-12` for a slice of the work. It links the PR and leaves the issue open.
- `Fixes KIK-12` only when merging this PR finishes the work.

Rules that follow from how Linear reads IDs (Linear's [GitHub docs](https://linear.app/docs/github)):

- **Release PRs and Tier 3 PRs use `Part of`, never `Fixes`.** The merge and tag are Beni's,
  and a squash merge must not move an issue to Done on its own.
- **Keep the ID out of the PR title and out of the branch name** unless the PR is meant to
  close the issue: an ID there can link the PR as a closing one. Existing prose titles and
  branch names (`claude/<topic>`) stay as they are.
- The ID is optional. A PR with no ID is fine and is simply not linked.
- IDs in PR comments do not link.

## Setup, once (Beni's, in Linear)

1. Connect Linear's GitHub integration to `BeniCheni/kickoff` only.
2. Add GitHub Issues sync for `kickoff` to `KIK`, one-way (GitHub to Linear). Only issues
   created after it is on are copied; earlier ones are created by hand with the GitHub URL on
   the first line.
3. Team settings, Issues, Rules: draft PR open and PR open move to In Progress, review
   activity to In Review, merge to Done, closed without merging no action. Leave auto-close of
   stale issues off.

## Limits

The free plan caps a workspace at 250 issues. Archive finished issues monthly. Linear is an
outside service: put no private or account data in Linear text. Disconnecting the integration
leaves this repo unchanged.
