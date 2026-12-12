# Security

Short, because there is little to secure — and that is by design.

## What this repo holds

- **Two secrets in GitHub Actions, read by three workflows, and no token of any person's.**
  The data source is ESPN's public scoreboard and standings API: no key, no account, no
  token. The GitHub workflows run on the default `GITHUB_TOKEN` with the permissions each one
  declares, and three of them also read a stored secret. If you ever find a third secret in
  Actions, or a fourth workflow that reads one, that is a bug — report it.
  - `preview-smoke.yml` reads the repository secret `VERCEL_AUTOMATION_BYPASS_SECRET` to reach
    a protected Vercel preview ([`web/README.md`](web/README.md)).
  - `sync.yml` and `tier.yml` read the environment secret `ELENCHUS_APP_PRIVATE_KEY`. The
    `kickoff-360` environment holds it: a copy of the private key of the GitHub App that
    posts the `kickoff/360` status, with the App's id beside it as a variable. Its branch
    policy admits `main` only, so a run whose ref is any other branch reads neither. Two jobs
    name the environment: `gate_status` in `sync.yml`, for the scheduled sync's own commit,
    and `gate` in `tier.yml`, for a same-repo pull request the workflow computes as Tier 1 or
    Tier 2. `tier.yml` runs on `pull_request_target`, so its ref is `main` and it runs
    `main`'s code, never the pull request's; a fork's pull request gets no status. In each
    job one step reads the key and mints a token that can write commit statuses on this
    repository and nothing else, and neither job records a deployment.
- **Two credentials outside GitHub, in Beni's macOS Keychain.** Neither is in this repo or in
  Actions.
  - The other copy of the App's private key. A Tier 3 pull request gets `kickoff/360` from
    Beni, not from a workflow: `elenchus authorize` signs with the key from the Keychain of
    the person who runs it. So the App's key lives in two places, the Keychain and the
    `kickoff-360` environment, and replacing it means replacing both.
  - The token the review seats work on: a fine-grained personal access token of Beni's for
    this repository only. It can read and write contents and pull requests and cannot write
    a commit status.
- **No auth, no users, no PII.** The app is a static bundle. It stores two theme preferences
  in `localStorage` and nothing else; nothing is sent anywhere.
- **No payment, no PCI scope.** The betting that started this project happens elsewhere, on
  the books' own sites. This repo renders kickoff times.
- **Generated data, committed.** `src/data/*.json` is written only by `npm run sync` and
  validated by a Zod schema at the boundary, so a malformed upstream payload fails the sync
  rather than reaching the app.

## The v0.1.1 sweep

Before the repo went public (1 Sep 2026) the full tree and its git history were reviewed for
secrets, personal data and payment scope. Verdict: none of the three. The housekeeping it
prescribed shipped as v0.1.1: a tracked git bundle that was distributing two unpublished
commits to every clone was removed, and stray build artifacts were ignored and deleted. The
entry is in [CHANGELOG.md](CHANGELOG.md) under `[0.1.1]`.

## Reporting something anyway

If you find a vulnerability — a workflow that could be made to write somewhere it shouldn't,
a dependency advisory that applies here, a way the rendered ESPN text could inject markup —
please open a [GitHub security advisory](https://github.com/BeniCheni/kickoff/security/advisories/new)
rather than a public issue, so there is time to fix it before it is described. You'll get a
reply, and credit in the changelog if you want it.

Dependabot alerts are not switched on for this repo today; a dependency advisory you know
applies here can go straight in as an issue.
