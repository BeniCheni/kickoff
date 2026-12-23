# ⚽ Kickoff

[![CI](https://github.com/BeniCheni/kickoff/actions/workflows/ci.yml/badge.svg)](https://github.com/BeniCheni/kickoff/actions/workflows/ci.yml)
[![version](https://img.shields.io/badge/version-0.7.0-1d4ed8)](CHANGELOG.md)
[![license](https://img.shields.io/badge/license-MIT-16a34a)](LICENSE)
[![stack](https://img.shields.io/badge/stack-Next.js%20%C2%B7%20Supabase%20%C2%B7%20pgvector%20%C2%B7%20R2-0f172a)](#-how-it-is-wired)
[![built with](https://img.shields.io/badge/built%20with-Claude%20Code-D97757)](CLAUDE.md)
[![built with](https://img.shields.io/badge/built%20with-Codex-000000)](https://openai.com/codex/)
[![built with](https://img.shields.io/badge/built%20with-Cursor-7c3aed)](docs/moments-player-plan-review.md)

```
╔════════════════════════════╗
║ ╦╔═ ╦ ╔═╗ ╦╔═ ╔═╗ ╔═╗ ╔═╗  ║
║ ║║  ║ ║   ║║  ║ ║ ║   ║    ║
║ ╠╩╗ ║ ║   ╠╩╗ ║ ║ ╠╣  ╠╣   ║
║ ║ ║ ║ ║   ║ ║ ║ ║ ║   ║    ║
║ ╩ ╩ ╩ ╚═╝ ╩ ╩ ╚═╝ ╩   ╩    ║
╠════════════════════════════╣
║ NEVER A CONFIDENT LIE      ║
╚════════════════════════════╝
```

**A football fixtures tracker that would rather admit what it doesn't know than tell you a
confident lie.** It dresses as a horror paperback, it grew a studio that publishes AI-generated
cat footballers under the same rule, and it is built by AI coding agents from two vendors that
review each other's work. You don't need the football: a *fixture* is a scheduled match, and
*kickoff* is when it starts.

<p align="center">
  <img src="docs/screenshots/2026-12-12/wall-1440x900-dark.jpg" width="840" alt="The gallery wall at 1440 px, dark theme, from the snapshot synced 11 December 2026 at 11:23 PM Brooklyn time: Saturday's book, The Valley Doors, hangs in the centre between four smaller books. The band prints the next kickoff, Levante v Alavés at 8:00 AM ET, 14:00 local.">
</p>

| If you want | Go here |
|---|---|
| The live demo | **[benicheni.github.io/kickoff](https://benicheni.github.io/kickoff/)** |
| The full-stack app on Vercel *(sign-in required)* | **[kickoff-git-main-beni-von-chenis-projects.vercel.app](https://kickoff-git-main-beni-von-chenis-projects.vercel.app/?tab=moments)** |
| How two AI vendors build one repo | [How it gets built](#-how-it-gets-built) |
| Why a fixtures app has a motto | [Why this exists](#-why-this-exists) |
| The look, and how it was designed | [The look](#%EF%B8%8F-the-look-a-horror-paperback-that-never-existed) |
| The map and the data flow | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) |

> **The straight answer on what's live.** The demo is the Vite app on GitHub Pages, redeployed
> on every merge. If an amber banner is up when you get there, that's not a bug; that's the whole
> pitch. The full-stack version is a Next.js app on Vercel, still behind Vercel's sign-in.
> `v0.7.0` is the latest release.

## ⏱️ What it does today (v0.7.0)

### ⚽ The football app (public)

Fourteen competitions: the five big domestic leagues of Spain, England, Italy, France and
Germany, the three European club cups, and six one-off super cups. 1,318 fixtures and six league
tables as of the sync of 11 December 2026, from ESPN's public scoreboard and standings feeds,
through two *lenses*: **Poster**, big and loud, and **Ledger**, dense and fast.

In the Poster each day's matches are a book. Since v0.7.0 the week hangs as books on a wall, on
desktop screens and on phones (a tablet and a short week keep the older Rack). A book opens as a
lightbox, and Back closes it. The Drift sets how fast the smoke moves, and one control stops the
moving art.

<p align="center">
  <img src="docs/screenshots/2026-12-12/phone-wall-390x844-dark.jpg" width="230" alt="The wall on a 390 px phone, dark theme, from the snapshot synced 11 December 2026, Brooklyn time: The Valley Doors for Saturday 12 December, 21 matches, the first at 8:00 AM ET, with Pause, The Drift and the week's markers under it.">
  &nbsp;
  <img src="docs/screenshots/2026-12-12/phone-book-open-390x844-dark.jpg" width="230" alt="The same book open on the phone as a sheet over its photograph, from the snapshot synced 11 December 2026, Brooklyn time: Saturday's matches, each with the Brooklyn clock and the stadium's own, and Levante v Alavés marked NEXT.">
  &nbsp;
  <img src="docs/screenshots/2026-12-12/ledger-390x844-light.jpg" width="230" alt="The Ledger lens on the phone, light theme, from the snapshot synced 11 December 2026, Brooklyn time: a Next up strip of four fixtures on both clocks, then the week of 7 to 13 December with Monday's three results.">
</p>

What the app refuses to do is the feature:

- **Two clocks from one instant.** Every kickoff is stored once, as a UTC instant. The stadium
  clock and the Brooklyn clock are both derived from it, so they cannot disagree.
- **Unknowns stay unknown.** A kickoff the league hasn't set reads "not yet set". A stadium
  whose time zone isn't known reads "local time not known". Nothing is guessed to look tidy.
- **Every sync is diffed.** A moved date, a changed kickoff, a swapped home side, a vanished
  fixture, a corrected score: each is named in the pull request the sync opens.
- **Staleness is a state.** The header says when the data was synced; a banner turns amber at a
  day old and red at three.
- **The table says what it can't compare.** "2 clubs have a game in hand — sort by PPG."

<p align="center">
  <img src="docs/screenshots/2026-12-12/table-1000x800-light.jpg" width="720" alt="La Liga's table at 1000 px, light theme, from the snapshot synced 11 December 2026, Brooklyn time: The Register's cover, as of matchday 16 of 38, a note that 14 clubs have a game in hand, and each club's next fixture on both clocks.">
</p>

The full argument is in **[docs/HONESTY.md](docs/HONESTY.md)**.

### 🎬 Moments: the generated-video gallery (full-stack, unreleased)

Moments is the third tab: a gallery of AI-generated clips built around two cats, Fenway and
Frankenstein. Every card carries a `Generated` badge that no filter can hide. It has no release
yet.

https://github.com/user-attachments/assets/20449d7e-d1e4-451c-be29-e6a2b15baf38

<p align="center">
  <sub><i>Superhero Kitties</i> · 15 s · made in Grok Imagine, published through the Studio, served from Cloudflare R2.<br>A 720p copy with sound; the published clip is 1920 × 1088.</sub>
</p>

<details>
<summary>Video not playing? Here is a GIF of it.</summary>
<p align="center">
  <img src="docs/media/superhero-kitties.gif" width="320" alt="Superhero Kitties: fifteen seconds of generated video. Four cats in capes and bodysuits line up in a floodlit stadium, then play football, and end in a group hug around the ball.">
  <br>
  <sub>6 fps and 320 px, to keep the repo light.</sub>
</p>
</details>

**Nothing publishes itself.** Every clip comes through the Studio, a local admin on one Mac,
whose Publish button stays disabled until a person has written an answer under Article 50 of
the EU AI Act, the transparency duty for AI-generated content. The database enforces the same
gate a second time.

**The crowd is cardboard, on purpose.** Reactions, view counts and comments come from fictional
viewers, every row is flagged `synthetic`, and the page says so wherever they show.

<p align="center">
  <img src="docs/screenshots/2026-10-21/reader-gallery-390-dark.jpg" width="230" alt="The Moments gallery on a phone, dark, on 21 October 2026: a card for Superhero Kitties with the Generated badge, 0:15, made by Grok Imagine.">
  &nbsp;
  <img src="docs/screenshots/2026-10-21/studio-publish-gate-1280-dark.jpg" width="480" alt="The Studio's Publish screen, dark, in its stub-mode proof run of 21 October 2026: the Article 50 answer is empty and the Publish button is disabled until it is recorded.">
  <br>
  <sub>The Studio picture is a stub-mode run with a fictional clip, not the live catalog.</sub>
</p>

## 🤖 How it gets built

This is the part I'd read first if I weren't a football person.
The words it uses, from *fixture* to *synthesis*, are in the [glossary](docs/GLOSSARY.md).

**Nobody types the code.** Coding agents write it. One vendor builds a change and the other
reviews it cold, the depth of that review follows the risk, and I, Beni, rule and merge. As of
12 December 2026 the repo has merged 452 pull requests: 279 from the scheduled data sync and
173 features, fixes and docs. The root suite has 2,084 passing tests, the sync's and the
tooling's included.

**Four tiers, by risk.**

| Tier | Changes | Review and merge |
|---|---|---|
| 0 · Generated | Scheduled sync PRs, as described in the fine print below | The workflow posts the gate on its own commit and merges after `verify` passes. |
| 1 · Docs | Prose in `docs/` or this README, outside Tier 3 | One cold read by the other vendor, then Beni merges. The `tier` workflow posts the gate. A planned automated read will run only on branches in this repo. |
| 2 · Code | App or tooling code, and anything no other tier covers | One report-only cold read by the other vendor. The builder fixes findings. The `tier` workflow posts the gate. |
| 3 · Sensitive | Data honesty, sync, workflows, schema, clocks, the review gate, standing agent instructions, releases and numbering | The six-pass 360, with the merge on Beni's word. Beni posts the gate. |

**One sensitive change, start to finish.** When Codex builds, the two vendors trade places.

```
┌────────────────────────────┐
│ ONE SENSITIVE PR           │
│ WHEN CLAUDE BUILDS         │
├────────────────────────────┤
│     BUILD ........ CLAUDE  │
│ 0   BRIEF ......... CODEX  │
│ 1   COLD REVIEW ... CODEX  │
│ 1.5 REBUTTAL BRIEF. CODEX  │
│ 2   REBUTTAL ..... CLAUDE  │
│ 2.5 SYNTHESIS ..... CODEX  │
│ 3   RULING ......... BENI  │
├────────────────────────────┤
│ RECORDS READ .... ELENCHUS │
│ GATE SIGNED ......... BENI │
└────────────────────────────┘
```

Why bother with a rebuttal? Because on the first full run the builder overturned the reviewer on
a live technical claim: the reviewer said a malformed team id "can only miss the join"; the
builder reproduced the opposite, one team borrowing another's league position, and fixed it. One
reviewer would have merged that.

**Which model sits where.**

| Seat | When Claude builds (default) | When Codex builds |
|---|---|---|
| Product manager / scoping / build brief | As below | As below |
| Build, Pass 2 and fix rounds | Claude Code: Sonnet 5.6 `high` on Tier 1, Opus 5.6 `xhigh` on Tier 2, Fable 5.2 `high` on Tier 3 | Codex (GPT-6.2 Sol, `high`) |
| Pre-read, Fable-built Tier 3 only, not a pass | Fresh Claude Code session (Opus 5.6, `xhigh`) | None |
| Passes 0 and 1.5 | Codex (GPT-6.2 Sol, `high`) | The PM seat |
| Pass 1 · Cold review | Fresh Codex session, report-only: GPT-6.3 Astra `xhigh` on Tier 3, GPT-6.2 Sol `high` on Tiers 1 and 2 | Fresh Claude Code session, report-only: Fable 5.2 `xhigh` on Tier 3, Opus 5.6 `high` on Tiers 1 and 2 |
| Pass 2.5 · Synthesis | Fresh Codex session (GPT-6.2 Sol, `high`), read-only | Fresh Claude Code session (Opus 5.6, `xhigh`), writes nothing |
| Designer | Claude Design against *Fergie Time*, using pen.dev | Claude Design against *Fergie Time*, using pen.dev |
| CEO / Pass 3 | Beni adjudicates and gives the word to merge | Beni adjudicates and gives the word to merge |

**Product manager, both columns:** Claude (Cowork, then Claude Code): Sonnet 5.6 `high` for docs, routine records and logistics (pure logistics may run on Sonnet 5.6 `medium`), Opus 5.6 `high` on Tier 2 code, and on Tier 3 and hard design, as Beni rules each time, either Opus 5.6 `xhigh` or Fable 5.2 at the effort Beni rules each time. For the PM's seat records on a Tier 3 PR, see [section 10 of the review skill](.claude/skills/kickoff-pr-review/SKILL.md#10-seat-records--tier-3-only).

**[elenchus](https://github.com/BeniCheni/elenchus) is the controller for a review that several
agents share.** On a sensitive change each pass ends its comment with a small record: which
model ran, at what effort, which commit it read and what it found. elenchus reads them back
from the pull request and says whether they hold together and what comes next. `main` requires
two checks, `verify` (the tests) and `kickoff/360` (the review); on a sensitive change Beni
posts the second with elenchus once the records pass. It checks records, not code. No workflow
runs it, and agents run only its `status` and `check`.

<details>
<summary>The fine print every seat follows</summary>

**Every version climbs a ladder of up to four documents**, all archived in
[`docs/`](docs/README.md): a *proposal* (an audit of the repo plus directions), a *design brief*,
a *build spec* and a *review prompt*, each generated from a fresh read of the repo, never from
anyone's memory of it.

Since 22 November 2026, a pull request takes the highest tier its changes reach. A PR the
scheduled sync workflow opens from `sync/scheduled`, containing only `src/data/**` and
`docs/sync-digest.md`, takes Tier 0. On eligible PR events, the `tier` workflow computes the
tier from the default branch's [Tier 3 list](AGENTS.md#tier-3-paths). Forks get a summary only.
The workflow applies existing repository labels to same-repo PRs, never lowers the tier, and
preserves manual tier-label changes. The builder still names the tier and the file that sets it
in the PR body. Any reviewer can raise the tier. Only Beni can lower it.

The Tier 2 reviewer runs `/kickoff-pr-review`, re-reads each round (at most two, as below), and
merges only on “Mergeable now” with `verify` green at the tip.

[AGENTS.md](AGENTS.md#review-tiers) lists the Tier 3 paths. Beni merges and tags every release.

**The gate on `main`.** While the gate's ruleset is active, nothing merges into `main` on
`verify` alone. That ruleset requires the status `kickoff/360` on the PR's head, and counts
it only from one GitHub App, so no agent's token can post one that counts. Beni applies the
ruleset and can disable it; `gh api repos/BeniCheni/kickoff/rules/branches/main` lists what
`main` requires now. For a Tier 3 PR, Beni posts the status with
[elenchus](tools/elenchus/README.md)'s `authorize`, which first checks that every pass of the
360 left a valid record, that `verify` is green and that the head has not moved past what the
review read. The scheduled sync posts its own, after reading its commit back and finding
nothing in it but the four generated files it stages. For Tiers 1 and 2 the `tier` workflow
posts it from the computed tier, on the head it classified, for PRs from branches in this
repo; a fork's PR gets none. The App's key lives in two places: Beni's Keychain, and a GitHub
Actions environment, `kickoff-360`, that only runs on `main` can read
([SECURITY.md](SECURITY.md)).

**Tier 3 gets the six-pass 360.**

| Pass | Who | What they leave behind |
|---|---|---|
| 0 · Brief | The seat that briefs the review | The review prompt, with the builder's claims sealed in an appendix marked "verify independently" |
| 1 · Cold review | The vendor that did **not** build it | Findings it reproduced, one PR comment |
| 1.5 · Rebuttal brief | The seat that briefs the review | Each finding packaged for the builder to accept, contest, or accept-but-contest-the-characterisation |
| 2 · Rebuttal | The builder | Its answers, in code |
| 2.5 · Synthesis | A seat that wrote neither the build nor the fixes | Every number re-run at the tip, and a merge gate |
| 3 · Adjudication | A human | Rules on whatever is still contested, and gives the word to merge |

**Claude is the default builder as of 29 November 2026.** Codex builds when Beni routes a PR to
it. In both columns above, Pass 1 reports findings and the builder commits the fixes.

By Beni's ruling of 11 December 2026, the PM, who never plans on Haiku, stops at Tier 3 or
sensitive-path work, a release or version number, or a seat-routing ruling and asks Beni, in one
word, to switch model. The PM does not judge for itself whether its model is enough, even at the
first prompt. The PM changes model only on Beni's word at one of those triggers, never silently
mid-pass. A switch Beni gives at a trigger is the one change the PM may make within a pass.

`xhigh` is the cap: no seat runs deeper. Codex's quota is the scarcer, so Codex spends it on the
cold reads and briefs that independence needs, and GPT-6.3 Astra only on a Tier 3 cold review,
the pin Beni set by his ruling of 11 December 2026. By Beni's ruling of 21 December 2026, Opus 5.6
and Sonnet 5.6 replace the 5.5 pins, at the same efforts.

**The pre-read.** On a Fable-built Tier 3 PR only, a fresh Claude Code session on Opus 5.6 reads
the build before Pass 0 is written, and the builder fixes what it accepts. It is part of the
build: it posts nothing on the PR, its findings reach only the builder, never a brief or a
reviewer, and it does not count as a cold review. A Tier 3 PR that Beni starts on Opus goes
straight to Pass 0.

**Rounds.** A Tier 2 or Tier 3 PR gets at most two fix rounds. The Tier 2 reviewer, or Pass 2.5
on Tier 3, re-reads each one. After the second, whatever is still open goes to Beni's ruling, and
he may order another round. Tier 1 keeps its one cold read with no re-read.

**Usage limits.** No seat has a fallback model. When a usage limit stops a seat, a seat
authorized to push green work pushes it, and any other seat pauses and reports through the
channel its pass permits. After the reset, the seat resumes on the same model and effort. No seat
switches models partway through a pass: only Beni's explicit direction re-routes a PR, and if a
pinned model is unavailable, the seat stops and asks him.

**The Fable share.** Fable 5.2 draws on a share of Claude's quota that Fable cold reviews in this
repo, keel and elenchus also use, and a Fable cold review outranks a Fable build. Before a Fable
build starts, the PM seat preparing it checks the share in Claude Code's `/status` and asks Beni
whether a Fable cold review is waiting in any of the three repos. A waiting review holds the
build. If the share is short, Beni may start the PR on Opus 5.6 at `xhigh` instead. The PR keeps
that model, and on Tier 3 it has no pre-read.

**Verification is measured, never admired.** A review is not "it looks fine". The full browser
matrix checks 144 cells across two apps, three tabs, two lenses, two themes and six widths, each
for sideways overflow; a fix is reproduced red against the commit before it and green after. Screenshots are set
to a viewport before capture, because one clipped screenshot once cost a whole review pass
proving a bug that didn't exist. The repo skills that encode all this:
[`/kickoff-pr-review`](.claude/skills/kickoff-pr-review/) for cold review and the Tier 3 cycle, and
[`kickoff-design-studio`](.agents/skills/kickoff-design-studio/) and
[`kickoff-design-review`](.agents/skills/kickoff-design-review/) for design.

</details>

## 🎲 Why this exists

### Act I · the bets

This repo exists because **Claude and I bet on European football.** (Small stakes, a coin flip
of a sample size, the variance undefeated. Let's not ruin a good story with statistics.)

A bet is only as good as the fixture list under it. Ours ran on a hand-typed HTML dashboard,
lovingly maintained and quietly wrong. When we audited it on 23 August 2026, about twenty rows
were false:

```
┌────────────────────────────┐
│ AUDIT SLIP · 23 AUG 2026   │
│ DASHBOARD v. THE LEAGUES   │
├────────────────────────────┤
│ Ligue 1's opening matchday │
│ ............ ONE DAY EARLY │
│ Bundesliga, the opener     │
│ ............ SIX HOURS OFF │
│ A fixture nobody scheduled │
│ ............ DID NOT EXIST │
│ PSG–Rennes, relocated      │
│ ....... WRONG TEAM AT HOME │
├────────────────────────────┤
│ FALSIFIED ROWS .. ABOUT 20 │
│ SLIP ................ VOID │
└────────────────────────────┘
```

The PSG–Rennes line is the one to sit with. The league moved the match to the other team's
stadium, the dashboard kept the old home side, and anyone backing the home team was now backing
the wrong team. These were *provenance* bugs, not rendering bugs, and no model, however
charming, can out-reason a fixture list that lies to it.

So the fix got carved over the door: **fixture data is generated and diffed, never typed.** A
script fetches, validates, snapshots and diffs; every change is written down.

### Act II · the second confident lie

Then the repo got a second job, and the lie got better. A wrong kickoff time is a clumsy lie:
anyone can check it against the league. Generated video is a fluent one. A cat in a cape, scoring
under floodlights in a stadium that does not exist, looks like footage until something says
otherwise. So the rule crossed the border into video:

```
┌────────────────────────────┐
│ THE HOUSE RULES            │
├────────────────────────────┤
│ DATA IS GENERATED, DIFFED, │
│ NEVER TYPED.               │
│                            │
│ VIDEO IS GENERATED,        │
│ LABELLED, SIGNED FOR BY A  │
│ HUMAN, AND NEVER PASSED    │
│ OFF AS REAL.               │
└────────────────────────────┘
```

## 🕯️ The look: a horror paperback that never existed

In November 2026 I asked for fixtures and tables with a cosmic horror atmosphere, photoreal
rather than drawn. Within a day the app had a publisher that never existed. The look shipped in
v0.6.0, as the design system's second edition.

```
┌────────────────────────────┐
│ FERGIE TIME BOOKS · FT-1120│
├────────────────────────────┤
│ THE FIFTH MINUTE           │
│                            │
│ The lights came back on in │
│ the ninety-fifth minute.   │
│ So did something else.     │
├────────────────────────────┤
│ FRI 20 NOV · 3 MATCHES     │
│ FIRST 2:30 PM ET           │
└────────────────────────────┘
```

**Fergie Time Books** is a 1980s horror paperback imprint. Every matchday is one of its books, and
the horror is *added time*: the minutes a referee tacks on after the ninetieth, when anything can
still happen. (*Fergie Time* is football slang for added time that seemed to last exactly as long
as Sir Alex Ferguson's Manchester United needed to score. It's also the name of this repo's design
system, so the joke was waiting.) The Poster is the published paperback, the Ledger is the
author's typescript, and the league table is *The Register*. The titles and taglines are fiction. The date line under them never is.

<p align="center">
  <img src="docs/design/1-night-fixture/a1-poster.webp" width="200" alt="Wednesday's first board, Night Fixture: the Poster under a fogged floodlit ground">
  &nbsp;
  <img src="docs/design/2-the-paperback/b1-the-fifth-minute.webp" width="200" alt="Thursday's paperback: The Fifth Minute, a lightning-struck floodlight on Friday's cover, with a cover-price sticker that was later retired">
  &nbsp;
  <img src="docs/design/5-handoff/03-B1t-friday-poster-390.webp" width="200" alt="Friday's board after the trim: the cover, the week row, then Part One, Friday, with every fixture on both clocks">
  <br>
  <sub>Wednesday's sketch, Thursday's paperback, Friday's trimmed board. Design boards, not the live app.</sub>
</p>

**The horror is allowed to touch everything except the facts.** Every date, score and clock is
live text that nothing burns, drips or glitches on. Amber still means "check this number". No
words are printed on the photographs. The foot of Fixtures says every photograph there is
generated and that book titles and taglines are ILLUSTRATIVE, and the foot of the Table says the
same of its cover and its title. An open book, which hides the page's foot, says what in it is
made up on a line of its own paper. The design week is in
**[docs/design/](docs/design/README.md)**, and the gallery wall's boards and rulings are in
[docs/design/6-gallery/](docs/design/6-gallery/README.md).

## 🧱 How it is wired

| Piece | What it is |
|---|---|
| `src/` | The public app: Vite + React 19, static, on GitHub Pages |
| `web/` | The reader: Next.js 16, on Vercel, behind Vercel Authentication |
| `studio/` | The admin and CLI: Node, Drizzle, `@huggingface/transformers`, PGlite for tests |
| `packages/` | `@kickoff/catalog` (the public row contract) and `@kickoff/demo` (the sample layer) |
| Supabase · R2 | Postgres with pgvector for the catalog and its CLIP vectors · Cloudflare R2 for video and thumbnails |

The delivery pipeline is boring on purpose: `main` requires two checks, `verify` and
`kickoff/360`, and every Vercel deployment is smoke-tested against its own commit and snapshot.

## 📍 Where we are

**Shipped, and public** (`v0.7.0`): fixtures, standings, the two lenses, the gallery wall, the
Champions League, and the scheduled sync with its change digest.

**Built, not yet released,** and without a version until the cutover: the Studio and its
publish gate, the Next.js reader with Fixtures, Table and Moments, CLIP similarity through
pgvector, and a Vercel preview that smoke-tests itself.

**Parked.** The rest of the Moments and Studio work, a privacy page among it, while I rethink
the viewer's journey.

**Next.** The cutover that makes the Next.js app the public one. It follows this release and
has no number yet; the steps are in [docs/nextjs-migration-plan.md](docs/nextjs-migration-plan.md).

## 🥅 Try it

The [demo](https://benicheni.github.io/kickoff/) needs nothing. To run it yourself you want Node
24 (24.15 or later):

```bash
npm install
npm run dev
npm test
npm run typecheck
npm run build
npm run sync -- --check
```

The dev server hot-reloads at `localhost:5173`. The sync check fetches ESPN and diffs against
the snapshot without writing it.

The fixture snapshot is committed, so the app works offline from a clone. `npm run sync`
refreshes it from ESPN's public scoreboard (no key, no account) and writes to the repo, so read
[the commands](docs/ARCHITECTURE.md#commands) first. The full-stack half needs accounts and keys,
so it is a runbook rather than a quick start: [`web/README.md`](web/README.md) and
[`studio/README.md`](studio/README.md).

Lens, tab, week and filters all live in the URL (`?lens=ledger&tab=table` means what it says), so
each survives a reload and can be sent to someone. Found a fixture the app gets wrong? That's
this repo's signature issue; there's a
[template](.github/ISSUE_TEMPLATE/wrong-fixture-data.md).

## 🏆 Lineage

One subject line per release. The honours board:

- **v0.7.0** *(Wed 16 Dec 2026)* — the gallery wall: the Poster's week hangs as books on a wall, on desktop screens and on phones, and a book opens as a lightbox that Back closes.
- **v0.6.2** *(Wed 9 Dec 2026)* — the second edition's fix pack: the Rack loops, has its own Pause and answers a mouse and a keyboard, and no text on Fixtures or the Table is set under 12 px.
- **v0.6.1** *(Sun 6 Dec 2026)* — every pass of a Tier 3 review ends its comment with a seat record, and a pinned elenchus reads the records back.

<details>
<summary>Every release before that, back to v0.0.1</summary>

- **v0.6.0** *(Sat 5 Dec 2026)* — Fergie Time's second edition: Fixtures and Table are rebuilt as a horror paperback imprint in which every matchday is a book.
- **v0.5.5** *(Sat 14 Nov 2026)* — the clearing: the Broadcast lens, Where to Watch and the Monthly view are retired, and the fixtures start higher on the page.
- **v0.5.4** *(Sat 14 Nov 2026)* — a match decided in extra time or on penalties is stored as its own final, so one such result can no longer refuse the snapshot for every league.
- **v0.5.3** *(27 Oct 2026)* — one suspended or abandoned match can no longer freeze every league's table.
- **v0.5.2** *(17 Sep 2026)* — hotfix to the hotfix: the 30-day lookback restored so the app keeps its recent results.
- **v0.5.1** *(17 Sep 2026)* — hotfix: ESPN's date-range API broke; the sync switched to day-by-day fetching.
- **v0.5.0** *(12 Sep 2026)* — the Champions League joins the schedule: 144 league-phase fixtures, matchday provenance, venue clocks with honest unknowns, a 36-club table, and Moments as an empty-first third tab.
- **v0.4.1** *(12 Sep 2026)* — the small print tells the truth too: every sync warning and red-run outcome says what actually happened.
- **v0.4.0** *(11 Sep 2026)* — the sync tells the whole truth: corrected scores and team identities reported, quiet checks publish verified freshness.
- **v0.3.2** *(9 Sep 2026)* — the sync's verify step survives a live match.
- **v0.3.1** *(8 Sep 2026)* — the Table tells the time like every other lens; the sync merges itself once `verify` is green.
- **v0.3.0** *(6 Sep 2026)* — snapshot states say what is known; the six-pass review cycle is born.
- **v0.2.5** *(5 Sep 2026)* — the resilience patch: fixtures and standings publish together, failed views recover.
- **v0.2.4** *(5 Sep 2026)* — tests reach the wiring: a jsdom project beside the node suite.
- **v0.2.3** *(4 Sep 2026)* — a hotfix: workflows on Node 24.
- **v0.2.2** *(4 Sep 2026)* — the front door: Poster by default, a hero that tells the time, these docs.
- **v0.2.1** *(3 Sep 2026)* — the review becomes a command.
- **v0.2.0** *(2 Sep 2026)* — the app learns to tell time: a clock that ticks, a sync that fails loudly, a scheduled refresh that opens its own PR.
- **v0.1.1** *(1 Sep 2026)* — the public-repo milestone: security sweep, license, CI.
- **v0.1.0** *(31 Aug 2026)* — the lens system: Ledger, Poster, Broadcast over one skeleton.
- **v0.0.2** *(26 Aug 2026)* — the Table: full standings synced from ESPN.
- **v0.0.1** *(23 Aug 2026)* — the rewrite: generated-and-diffed data replaces the hand-typed dashboard.

</details>

Every archived proposal, design brief, build spec and review prompt behind those lines is
indexed in [docs/README.md](docs/README.md). *Fergie Time*, the design system they're built
against (yes, really), keeps its own files in the tunnel.

## ⚖️ License and the small print

[MIT](LICENSE). Three sets of images are outside it, and each carries its own notice: the design
boards and photographs under `docs/design/` ([notice](docs/design/LICENCE.md)), the generated
app photographs in `public/photographs/` ([notice](public/photographs/LICENCE.md)) and the
captures under `docs/screenshots/` that show them ([notice](docs/screenshots/LICENCE.md)). No
notice grants a licence to copy,
modify or redistribute those images. Not betting advice: the only edge this repo guarantees is a
correct kickoff time. If you do bet, be of legal age, in a legal market, with money you can
afford to lose. The variance is undefeated.

The generated video is AI-made and labelled as such; so are the reactions and comments beside
it. The stack choices (Next.js, Drizzle, Supabase, pgvector, CLIP, Cloudflare, Vercel) follow the
shape of ByteByteGo's *Rebuild YouTube with AI* course. Its reference repo declares no licence, so
patterns were studied and no code was copied.
