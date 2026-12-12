# ⚽ Kickoff

[![CI](https://github.com/BeniCheni/kickoff/actions/workflows/ci.yml/badge.svg)](https://github.com/BeniCheni/kickoff/actions/workflows/ci.yml)
[![version](https://img.shields.io/badge/version-0.6.2-1d4ed8)](CHANGELOG.md)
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
confident lie. It grew a video studio that publishes AI-generated cat footballers under the same
rule, and it has put on a horror paperback's clothes. It's also an open notebook on how
one person ships software with two AI vendors building and reviewing each other's work.**

You don't need to follow football to read this repo. The football is the excuse. A *fixture* is
a scheduled match, *kickoff* is when it starts, and a *sportsbook* is a betting site that prices
those matches; that is all the jargon you need. The interesting part is the workflow: every line
of the app was written by an AI coding agent. Review depth follows the risk of the change. Every
change but the sync bot's gets a cold read from a different vendor. For sensitive changes, the
builder answers in writing and Beni rules on whatever is still contested.

| If you want | Go here |
|---|---|
| The live demo | **[benicheni.github.io/kickoff](https://benicheni.github.io/kickoff/)** |
| The full-stack app on Vercel *(sign-in required for now)* | **[kickoff-git-main-beni-von-chenis-projects.vercel.app](https://kickoff-git-main-beni-von-chenis-projects.vercel.app/?tab=moments)** |
| The new look, and how it was designed | [The look](#%EF%B8%8F-the-look-a-horror-paperback-that-never-existed) and the [design record](docs/design/README.md) |
| How two AI vendors build one repo | [How it gets built](#-how-it-gets-built) |
| Why a fixtures app has a motto | [Why this exists](#-why-this-exists) |
| The map and the data flow | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) |

> **The straight answer on what's live.** The demo is the Vite app on GitHub Pages, redeployed
> on every merge. If an amber banner is up when you get there, that's not a bug; that's the whole
> pitch. The full-stack version is a Next.js app on Vercel, still behind Vercel's own sign-in.
> `v0.6.2` is the latest release.

## 🕯️ The look: a horror paperback that never existed

> [!NOTE]
> 📖 **Shipped in v0.6.0.** This section is how the look was designed and planned. Its pictures
> are design boards. The live app's own pictures are under "What it does today", below.

In November I asked for something bigger than a reskin: fixtures and tables with a cosmic horror
atmosphere, photoreal rather than drawn, carrying the pathos and the joy of a bet that comes in.
Within a day the app had a publisher that never existed. By the end of the week it had a design
system for it, and a plan to build it.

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
system, so the joke was waiting.) The Poster is the published paperback and the fixtures are its
contents page; the Ledger is the author's typescript; the dark theme is reading under the covers
with a flashlight; the league table is *The Register*. The titles and taglines are fiction. The
date line under them never is.

<p align="center">
  <img src="docs/design/1-night-fixture/a1-poster.webp" width="200" alt="Wednesday's first board, Night Fixture: the Poster under a fogged floodlit ground">
  &nbsp;
  <img src="docs/design/2-the-paperback/b1-the-fifth-minute.webp" width="200" alt="Thursday's paperback: The Fifth Minute, a lightning-struck floodlight on Friday's cover, with a cover-price sticker that was later retired">
  &nbsp;
  <img src="docs/design/5-handoff/03-B1t-friday-poster-390.webp" width="200" alt="Friday's board after the trim: the cover, the week row, then Part One, Friday, with every fixture on both clocks">
  <br>
  <sub>Wednesday's sketch, Thursday's paperback, Friday's trimmed board. Design boards, not the live app.</sub>
</p>

**How it was made, one tool per seat:**

- 🖊️ **pen.dev was the sketchpad.** Its own AI chat built the boards from paste-ready prompts,
  then I took the wheel, and it came back with five WebGL shaders nobody had asked for: a title
  that bleeds, a day word that bursts, a pool of blood under a torn sky, neon spine titles and a
  faster fog. All five made it into the motion spec.
- 📸 **fal was the darkroom.** Nine of the ten photographs came through three rounds of
  regenerating, regrading and upscaling there, and the tenth came straight from pen.dev. Each
  was looked at by eye, and every fal request was logged.
- 🎨 **Claude Design wrote the second edition** of the *Fergie Time* design system from those
  boards: black cover stock, blood as the alarm voice, three new typefaces, and a layer of
  decorative motion with a single off switch.
- 🔍 **Claude Code reviewed the boards cold** and turned the result into a build plan.
- ✍️ **I edited.** "Develop B." "Trim it": the first match had drifted 1,241 px down the page.
  Then nineteen one-word answers to the plan's questions.

**The horror is allowed to touch everything except the facts:**

- **Live type, never pixels.** Every date, score and clock is real text above the effects;
  nothing burns, drips or glitches on a digit.
- **Amber still means "check this number".** It has exactly eight jobs and none of them is
  decoration, and no photograph is graded warm to borrow its glow.
- **Money is a motif, never a figure.** The pay-out board was cut and fenced.
- **One switch stops the motion on Fixtures and Table,** and a device set to reduce motion
  starts with it off unless a choice is already saved.
- **Evoke, never borrow.** Nothing is lifted from the genre's famous novels, not a character,
  town, title or object, and every photograph is captioned ILLUSTRATIVE.

**The plan.** The second edition shipped as **v0.6.0**, before the Next.js cutover. The plan was
ten pull requests. The first landed on `main` and changed nothing you could see: it pinned the
honesty tests the repaint was not allowed to break. The next eight were to be reviewed into one
integration branch, and that branch took seventeen in the end, three of them refreshes from
`main`. The last was the release, so the public site changed once instead of wearing ten
half-painted coats. The plan and its rulings are in
[docs/design-overhaul-plan.md](docs/design-overhaul-plan.md); the whole
design week, from the first sketch to Claude Design's handoff, is in
**[docs/design/](docs/design/README.md)**.

---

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

## 🎲 Why this exists

### Act I · the bets

This repo exists because **Claude and I bet on European football.** (Small stakes, a coin flip
of a sample size, the variance undefeated. Let's not ruin a good story with statistics.)

A bet is a promise about a specific match at a specific time, so it is only as good as the
fixture list under it. Ours ran on a hand-typed HTML dashboard, lovingly maintained and quietly
wrong. When we audited it on 23 August 2026, about twenty rows were false:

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
the wrong team. None of those were rendering bugs. They were *provenance* bugs, and no model,
however charming, can out-reason a fixture list that lies to it.

So the fix got carved over the door: **fixture data is generated and diffed, never typed.** A
script fetches, validates, snapshots and diffs; a human reads the diff.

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

## ⏱️ What it does today (v0.6.2)

### ⚽ The football app (public)

Fourteen competitions: the five big domestic leagues of Spain, England, Italy, France and
Germany, the three European club cups, and six one-off super cups. 1,363 fixtures and six league
tables as of 4 December 2026, synced from ESPN's public scoreboard and shown through two
*lenses* over one fixture list: **Poster**, big and loud, and **Ledger**, dense and fast. The
pictures are the v0.6.0 build at a phone's 390 px width, and a league table at desktop width.
They were taken with motion off and without the photographs, so each cover shows the flat black
stock the app falls back to.

<p align="center">
  <img src="docs/screenshots/2026-12-05/football-poster-light.jpg" width="230" alt="The Poster lens on a phone, light theme, from the snapshot synced 4 December 2026 at 9:34 PM Brooklyn time, which the band prints as 2026-12-05 02:34 UTC: under the band, the Rack's centre cover is The Valley Doors for Saturday 5 December, 25 matches, the first at 7:30 AM ET, with Chelsea v Liverpool and Racing Santander v Deportivo La Coruña marked KICKED OFF and Monza v Como at 9:00 AM ET, 15:00 local, on flat black stock with no photograph. Below it are the week row for 30 November to 6 December and the opener of Part One, Monday.">
  &nbsp;
  <img src="docs/screenshots/2026-12-05/football-ledger-light.jpg" width="230" alt="The Ledger lens on a phone, light theme, from the same snapshot: a Next up strip of four fixtures, all for 5 December, each with the Brooklyn time and the local time, and a line counting 19 more that day, above the week of 30 November to 6 December, where Monday 30 November lists three finished matches with their scores.">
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
  <img src="docs/screenshots/2026-12-05/football-table-1000.jpg" width="720" alt="La Liga's table at desktop width, light theme, from the same snapshot: The Register's cover on flat black stock with no photograph, reading as of matchday 15 of 38, then six league tabs, a note that 14 clubs have a game in hand, the Zones and key bar, and rows with European qualification bands, points per game, form and each club's next fixture in both clocks, or KICKED OFF where it has started.">
</p>

The full argument is in **[docs/HONESTY.md](docs/HONESTY.md)**.

### 🎬 Moments: the generated-video gallery (full-stack, unreleased)

Moments is the third tab, and it is where the video lives: a gallery of AI-generated clips built
around two cats, Fenway and Frankenstein, with a watch page, a "Similar moments" rail and a
saved list that stays in your browser. Every card carries a `Generated` badge that no filter can
hide.

```
╔════════════════════════════╗
║ TEAM SHEET · MOMENTS       ║
╠════════════════════════════╣
║ AS A VIEWER I CAN          ║
║  1 open a gallery where    ║
║    every clip says it was  ║
║    generated               ║
║  2 watch one, muted first, ║
║    and unmute when I like  ║
║  3 find similar moments    ║
║  4 poke the reactions and  ║
║    read the comments       ║
║    (made up, and it says)  ║
╠════════════════════════════╣
║ AS THE CURATOR I CAN       ║
║  1 import a Grok Imagine   ║
║    clip                    ║
║  2 walk the five-point     ║
║    check, line by line     ║
║  3 sign the Article 50     ║
║    answer in my own words  ║
║  4 press Publish           ║
╚════════════════════════════╝
```

<p align="center">
  <img src="docs/screenshots/2026-10-21/reader-gallery-390-dark.jpg" width="230" alt="The Moments gallery on a phone, dark: a card for Superhero Kitties with a stadium thumbnail of four cats in capes, the Generated badge, 0:15, made by Grok Imagine, and a Save reference button">
  &nbsp;
  <img src="docs/screenshots/2026-10-21/reader-watch-390-dark.jpg" width="230" alt="The watch page, dark: a cat in a red cape dribbling a football, 'Playing muted. Unmute beside the player.', and the five reaction buttons">
  &nbsp;
  <img src="docs/screenshots/2026-10-21/reader-comments-390-dark.jpg" width="230" alt="The comment thread on the watch page, dark: made-up viewers such as stripedscarf and yarnball with short comments like 'A tiny celebration after a tiny goal', each with a Like button">
</p>

**The crowd is cardboard, on purpose.** The reactions, view counts and comments are written by
the database from fictional viewers, every row is flagged `synthetic`, and the page says so
wherever they show. They exist to design social features against, not to suggest an audience.

**Nothing publishes itself.** Every clip comes through the Studio, a local admin that runs on one
Mac: it reads the file's own facts, strips its metadata, asks five questions that all have to come
back Clear, and keeps the Publish button disabled until a written answer under Article 50 of the
EU AI Act (the transparency duty for AI-generated content) is on file. The database enforces the
same gate a second time, so a bug in one cannot publish what the other would refuse. At the
whistle it prints where the clip went, so a fallback can't pass for the real thing:

```
┌────────────────────────────┐
│ FULL TIME                  │
│ published live=true        │
│ database=postgres          │
│ storage=r2                 │
│ embedding=written          │
└────────────────────────────┘
```

<p align="center">
  <img src="docs/screenshots/2026-10-21/studio-publish-gate-1280-dark.jpg" width="720" alt="The Studio's Publish screen, dark: the Publication gate for Article 50 with an empty answer, disclosure, recorded-by and source form, and a disabled Publish button that says it is unavailable until the Article 50 answer is recorded">
  <br>
  <sub>The Studio's own stub-mode proof run: a fictional clip and a local database, so this is the interface and not the live catalog.</sub>
</p>

## 🧱 How it is wired

| Piece | What it is |
|---|---|
| `src/` | The public app: Vite + React 19, static, on GitHub Pages |
| `web/` | The reader: Next.js 16, on Vercel, behind Vercel Authentication |
| `studio/` | The admin and CLI: Node, Drizzle, `@huggingface/transformers`, PGlite for tests |
| `packages/` | `@kickoff/catalog` (the public row contract) and `@kickoff/demo` (the sample layer) |
| Supabase · R2 | Postgres with pgvector for the catalog and its CLIP vectors · Cloudflare R2 for video and thumbnails |

The delivery pipeline is boring on purpose: `verify` is the one CI check `main` requires, and every
Vercel deployment is smoke-tested against its own commit and snapshot. The step-by-step setup is
in [`web/README.md`](web/README.md) and [`studio/README.md`](studio/README.md).

## 🤖 How it gets built

This is the part I'd read first if I weren't a football person.
The words it uses, from *fixture* to *synthesis*, are in the [glossary](docs/GLOSSARY.md).

**Nobody types the code.** As of 14 November 2026 the repo has merged 316 pull requests: 226
opened by the scheduled data sync, which merges its own once CI is green, and 90 features, fixes
and docs, every one written by a coding agent under a written spec. The public app carries 981
passing tests.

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

| Tier | Changes | Review and merge |
|---|---|---|
| 0 · Generated | Scheduled sync PRs as described above | The workflow posts the gate on its own commit and merges after `verify` passes. |
| 1 · Docs | Prose in `docs/` or this README, outside Tier 3 | One cold read by the other vendor, then Beni merges. The `tier` workflow posts the gate. A planned automated read will run only on branches in this repo. |
| 2 · Code | App or tooling code, and anything no other tier covers | One report-only cold read by the other vendor. The builder fixes findings. The `tier` workflow posts the gate. |
| 3 · Sensitive | Data honesty, sync, workflows, schema, clocks, the review gate, standing agent instructions, releases and numbering | The six-pass 360, with the merge on Beni's word. Beni posts the gate. |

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

Why bother with a rebuttal? Because on the first full run the builder overturned the reviewer on
a live technical claim: the reviewer said a malformed team id "can only miss the join"; the
builder reproduced the opposite, one team borrowing another's league position, and fixed it. One
reviewer would have merged that.

**Claude is the default builder as of 29 November 2026.** Codex builds when Beni routes a PR to
it. In both columns below, Pass 1 reports findings and the builder commits the fixes. The design
overhaul's PRs 8 and 9 keep the seats in [its plan](docs/design-overhaul-plan.md), not this
table, by Beni's word of 29 November. Codex built PR 8 on GPT-6.2 Astra at `xhigh`, as he ruled on
28 November, so its reviews took the plan's "When Codex builds" column: a fresh Fable 5.2 `xhigh`
Pass 1 and a fresh Opus 5.5 Pass 2.5 at `high`, as its opener set it. Claude builds PR 9, the
release, as he ruled on 30 November, so it takes the plan's "When Claude builds" column, which has
no pre-read.

| Seat | When Claude builds (default) | When Codex builds |
|---|---|---|
| Product manager / scoping / build brief | Claude (Cowork, then Claude Code): Sonnet 5.5 `high` for docs, records and logistics (pure logistics may run on Sonnet 5.5 `medium`), Opus 5.5 `high` on Tier 2 code, and on Tier 3 and hard design, as Beni rules each time, either Opus 5.5 `xhigh` or Fable 5.2 at the effort Beni rules each time | Claude (Cowork, then Claude Code): Sonnet 5.5 `high` for docs, records and logistics (pure logistics may run on Sonnet 5.5 `medium`), Opus 5.5 `high` on Tier 2 code, and on Tier 3 and hard design, as Beni rules each time, either Opus 5.5 `xhigh` or Fable 5.2 at the effort Beni rules each time |
| Build, Pass 2 and fix rounds | Claude Code: Sonnet 5.5 `high` on Tier 1, Opus 5.5 `xhigh` on Tier 2, Fable 5.2 `high` on Tier 3 | Codex (GPT-6.2 Sol, `high`) |
| Pre-read, Fable-built Tier 3 only, not a pass | Fresh Claude Code session (Opus 5.5, `xhigh`) | None |
| Passes 0 and 1.5 | Codex (GPT-6.2 Sol, `high`) | The PM seat |
| Pass 1 · Cold review | Fresh Codex session, report-only: GPT-6.3 Astra `xhigh` on Tier 3, GPT-6.2 Sol `high` on Tiers 1 and 2 | Fresh Claude Code session, report-only: Fable 5.2 `xhigh` on Tier 3, Opus 5.5 `high` on Tiers 1 and 2 |
| Pass 2.5 · Synthesis | Fresh Codex session (GPT-6.2 Sol, `high`), read-only | Fresh Claude Code session (Opus 5.5, `xhigh`), writes nothing |
| Designer | Claude Design against *Fergie Time*, using pen.dev | Claude Design against *Fergie Time*, using pen.dev |
| CEO / Pass 3 | Beni adjudicates and gives the word to merge | Beni adjudicates and gives the word to merge |

By Beni's ruling of 11 December 2026, the PM, who never plans on Haiku, stops at Tier 3 or
sensitive-path work, a release or version number, or a seat-routing ruling and asks Beni, in one
word, to switch model. The PM does not judge for itself whether its model is enough, even at the
first prompt. The PM changes model only on Beni's word at one of those triggers, never silently
mid-pass. A switch Beni gives at a trigger is the one change the PM may make within a pass.

`xhigh` is the cap: no seat runs deeper. Codex's quota is the scarcer, so Codex spends it on the
cold reads and briefs that independence needs, and GPT-6.3 Astra only on a Tier 3 cold review,
the pin Beni set by his ruling of 11 December 2026. The overhaul's plan, above, is the
exception: Astra built PR 8 and writes PR 9's briefs.

**The pre-read.** On a Fable-built Tier 3 PR only, a fresh Claude Code session on Opus 5.5 reads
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
build. If the share is short, Beni may start the PR on Opus 5.5 at `xhigh` instead. The PR keeps
that model, and on Tier 3 it has no pre-read.

**Verification is measured, never admired.** A review is not "it looks fine". The full browser
matrix checks 144 cells across two apps, three tabs, two lenses, two themes and six widths, each
for sideways overflow; a fix is reproduced red against the commit before it and green after. Screenshots are set
to a viewport before capture, because one clipped screenshot once cost a whole review pass
proving a bug that didn't exist. The repo skills that encode all this:
[`/kickoff-pr-review`](.claude/skills/kickoff-pr-review/) for cold review and the Tier 3 cycle, and
[`kickoff-design-studio`](.agents/skills/kickoff-design-studio/) and
[`kickoff-design-review`](.agents/skills/kickoff-design-review/) for design.

## 📍 Where we are

**Shipped, and public** (`v0.6.2`): fixtures, standings, the two lenses in the second edition's
look, the scheduled sync with its self-merging pull requests and change digest, and the Champions
League with computed matchday provenance and venue clocks.

**Built, not yet released.** The full-stack work lands without a version until the cutover: the
Studio and its Supabase schema, Grok Imagine import, R2 storage and the publish gate; the Next.js
reader with Fixtures, Table and the Moments gallery, compared pixel by pixel against the public
app; CLIP similarity through pgvector; and a Vercel preview that smoke-tests itself.

**Parked.** The rest of the Moments and Studio work, a privacy page among it, waits while I
rethink the viewer's journey. The cutover that makes the Next.js app the public one follows the
second edition. The steps are in [docs/nextjs-migration-plan.md](docs/nextjs-migration-plan.md).

## 🥅 Try it

The [demo](https://benicheni.github.io/kickoff/) needs nothing. To run it yourself you want Node
24 (24.15 or later; 22.22.2 or later 22.x, or any 26+, also clears jsdom 30's floor):

```bash
npm install
npm run dev
npm test
npm run typecheck
npm run build
npm run sync -- --check
```

The dev server hot-reloads at `localhost:5173`. Vitest checks the pure layer under Node and
component wiring under jsdom. The build writes to `dist/`. The sync check fetches ESPN and diffs
against the snapshot without writing it.

The fixture snapshot is committed, so the app works offline from a clone. `npm run sync`
refreshes it from ESPN's public scoreboard (no key, no account) and writes to the repo, so read
[the commands](docs/ARCHITECTURE.md#commands) first. The full-stack half needs accounts and keys,
so it is a runbook rather than a quick start: [`web/README.md`](web/README.md) and
[`studio/README.md`](studio/README.md).

Lens, tab, week and filters all live in the URL (`?lens=ledger&tab=table` means what it says), so
any view survives a reload and can be sent to someone. Found a fixture the app gets wrong? That's
this repo's signature issue; there's a
[template](.github/ISSUE_TEMPLATE/wrong-fixture-data.md).

## 🏆 Lineage

One subject line per release. The honours board:

- **v0.6.2** *(Wed 9 Dec 2026)* — the second edition's fix pack: the Rack loops, has its own Pause and answers a mouse and a keyboard, and no text on Fixtures or the Table is set under 12 px.
- **v0.6.1** *(Sun 6 Dec 2026)* — every pass of a Tier 3 review ends its comment with a seat record, and a pinned elenchus reads the records back.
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

Every proposal, design brief, build spec and review prompt behind those lines is indexed in
[docs/README.md](docs/README.md). The design system they're built against, *Fergie Time* (yes,
really), put its second edition on the pitch in v0.6.0, and that edition's record is in
[docs/design/](docs/design/README.md). The design system's own files are still in the tunnel.

## ⚖️ License and the small print

[MIT](LICENSE). The images in two directories are outside it, and each directory carries its own
notice: the design boards and photographs under `docs/design/`, which are generated or contain
generated images ([notice](docs/design/LICENCE.md)), and the generated app photographs in
`public/photographs/` ([notice](public/photographs/LICENCE.md)). Neither notice grants a licence
to copy, modify or redistribute those images. Not betting advice: the only edge this repo
guarantees is a correct kickoff time. If you do bet, be of legal age, in a legal market, with money
you can afford to lose. The variance is undefeated.

The generated video is AI-made and labelled as such; so are the reactions and comments beside
it. The stack choices (Next.js, Drizzle, Supabase, pgvector, CLIP, Cloudflare, Vercel) follow the
shape of ByteByteGo's *Rebuild YouTube with AI* course. Its reference repo declares no licence, so
patterns were studied and no code was copied.
