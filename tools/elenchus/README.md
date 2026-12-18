# tools/elenchus — the pinned review controller

This folder pins [elenchus](https://github.com/BeniCheni/elenchus), the CLI that reads seat
records back from a pull request, at one commit:
`d492bccc7c986a357252ed7908bb981432585d9b`. Kickoff's Tier 3 seats run its `status` and `check`
by hand, as [the review skill](../../.claude/skills/kickoff-pr-review/SKILL.md) says in §10.
[`.elenchus.json`](../../.elenchus.json) at the repository root describes Kickoff's review to
it.

The folder has its own manifest and lockfile, as `studio/` has (Beni's ruling, 5 Dec 2026). The
root `npm ci` never installs or builds elenchus, and the app, its tests, its builds and CI do
not use it.

## Why that commit

`d492bcc` was elenchus's `main` on 17 Dec 2026. It is the squash of elenchus PR 18, "authorize
refuses tree paths no root entry can have; check holds an optional pass to the first record
before it (issues 13 and 16)", and its one parent is `220257d`: in a clone of elenchus,
`git rev-parse d492bcc^` prints `220257dd1c3cca1ca44e3ed4dc2053b5927ef3db`. The commit this
folder pinned before it, `7291b4d`, is no longer that parent. It is four commits back:
`git rev-parse d492bcc~4` prints `7291b4d9ea4a8cedebd26704b9658e5b335a7ba6`. The four are the
squashes of elenchus PRs 14 (the Planner's model, docs only), 15 (optional passes), 17 (the
GPT-6.3 Astra pin in elenchus's own rules and example) and 18. The pin names a full commit,
never a tag or a branch. The README the review skill links is the one at `d492bcc`.

## The two commands seats run

From the repository root, with Node 24 or later, npm, and a `gh` login that can read the
repository:

```bash
npm ci --no-audit --no-fund --prefix tools/elenchus
```

```bash
tools/elenchus/node_modules/.bin/elenchus status 'BeniCheni/kickoff#<n>'
tools/elenchus/node_modules/.bin/elenchus check 'BeniCheni/kickoff#<n>'
```

Quote the target, so that no shell reads the `#`. Both commands only read: elenchus sends
GitHub nothing but GET requests for them. `check` exits 0 with no `FAIL`, 1 with one and 2 when
it cannot run. Both read `.elenchus.json` from the pull request's base: the base branch's head
for an open pull request, and the merge commit's first parent for a merged one.
`--config <file>` reads that file instead. The pull request that introduced `.elenchus.json`
needs it while it is open and after it merges, since its first parent has no configuration.

`npm ci` needs no SSH key and no git login. The lockfile records a `git+ssh` URL, and npm
fetches the commit over HTTPS. It then installs elenchus's build dependencies and runs its
`prepare` script, which compiles the CLI. Checked on 17 Dec 2026 with Node 24.15.0 and npm
11.12.1 on macOS, in an empty copy of this folder with an empty npm cache:

```bash
env -u SSH_AUTH_SOCK GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_NOSYSTEM=1 GIT_SSH_COMMAND=false npm ci --no-audit --no-fund
```

## Bumping the pin

A bump is its own reviewed commit, with nothing else in it. Change the commit in
`package.json`, run `npm install` in this folder, and commit the two files. Before proposing
one, read elenchus's diff between the two commits, then repeat the checks this pin passed:

- the clean install above;
- `status` and `check` on `BeniCheni/elenchus#1`, compared byte for byte with
  `test/fixtures/replay-p9/status.txt` and `check.txt` at the new commit;
- the review skill's validation command on the record in `pr-comment.md`, given `123`, `1` and
  that record's own `output_sha`, since that command
  imports `dist/records.js` and `dist/schema.js` from the installed package;
- `check` on a Kickoff pull request, which must print no `NOTICE config` line.

Update the commit in this file and in the review skill's link to elenchus's README in the same
commit.

## What the pin does not cover

- **An install with lifecycle scripts off leaves no CLI.** `npm ci --ignore-scripts`, or an
  npm configured with `ignore-scripts`, exits 0 and installs elenchus without `dist/`, so
  `node_modules/.bin/elenchus` does not exist. The validation command fails there too.
- **The commit is the only verification of elenchus itself.** npm checks neither the fetch URL
  nor the lockfile's integrity value for a git dependency, and says so as it installs. The
  packages elenchus runs on are in this folder's lockfile with their integrity values; the ones
  npm installs to build it are not.
- **An install made before a bump still runs the old CLI.** `node_modules` here is not
  tracked. After this folder's pin changes on `main`, run its `npm ci` again before the next
  elenchus command. The CLI at `7291b4d` does not know the `optional` key that
  `.elenchus.json` now carries. It prints `NOTICE config unknown key config.passes[0].optional`,
  takes the `plan` pass for a required one, names it as the next step and fails every recorded
  pass for skipping it. Its `prep`, the command Beni runs first on a Tier 3 PR, refuses Pass 0
  with `no valid record for pass plan`.
- **No CI job installs this folder.** No workflow runs elenchus, and `verify` does not need
  it. The two workflows that post `kickoff/360` run
  [`scripts/gate-post.ts`](../../scripts/gate-post.ts), which reads `gate.context` from
  `.elenchus.json` and uses nothing in this folder.
- **Seats run only `status` and `check`.** `.elenchus.json` also carries what `prep`,
  `authorize` and `handoff` read: `gate`, `forbidden`, `installs` and `handoff`. Those three
  are Beni's to run. `prep` and `authorize` each read a Keychain item that asks him on every
  use, and `handoff` prints the block that merges and tags a release. `authorize --dry-run`
  reads no key: it prints the decision and posts nothing.
- **Other platforms.** The checks ran on one Mac, with the Node and npm versions above.
