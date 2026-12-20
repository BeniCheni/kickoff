# kickoff glossary

The words kickoff uses for its football data, its two apps, its design and the way it is built.
Each entry says what a word means in this repository and adds no rule of its own.
[`CLAUDE.md`](../CLAUDE.md), [`AGENTS.md`](../AGENTS.md), the files in
[`.claude/rules/`](../.claude/rules/), the [house rules](HONESTY.md) and the
[review skill](../.claude/skills/kickoff-pr-review/SKILL.md) own the rules, so where this file
disagrees with any of them, they win and this file is wrong.

## Fixtures and competitions

**Fixture**:
A scheduled match. The **snapshot** stores one row for each, identified by the provider's event id
under its **competition**, with a status that records whether it is still scheduled, in play,
finished or off ([`schema.ts`](../src/lib/schema.ts)).
_Avoid_: game

**Kickoff time**:
The time a **fixture** starts, stored as one UTC instant, `kickoffUtc`, from which the Brooklyn
clock is derived, and the stadium clock where the venue has a mapped time zone; it is not the
app's name, Kickoff. When the time is unsettled it is "not yet set" and the app never prints the
filler instant: `round_placeholder` confirms only the day, and `tbd` confirms neither day nor time
([house rules](HONESTY.md), sections 2 and 3; [`schema.ts`](../src/lib/schema.ts)).

**Competition**:
Any of the fourteen the app covers, each with its own key in
[`competitions.ts`](../src/lib/competitions.ts): five **leagues**, three **cups** and six
**super cups** ([README](../README.md)).

**League**:
One of the five big domestic leagues: La Liga, the Premier League, Serie A, Ligue 1 and the
Bundesliga.

**Cup**:
One of the three European club cups: the Champions League, the Europa League and the Conference
League. The code's `europe` group also holds the UEFA Super Cup, which is a **super cup**.

**Super cup**:
One of the six one-off trophies: the UEFA Super Cup, FA Community Shield, Trophée des Champions,
DFL-Supercup, Supercoppa Italiana and Supercopa de España. In code, the first has the group
`europe` and the other five have `supercup`.

**Matchday**:
A day with **fixtures**, as in the "next matchday", or a numbered round of a **competition**, as in
"matchday 12 of 38". For the Champions League's league phase in the season that
`MATCHDAY_WINDOWS_SEASON` names, where no provider round exists, the **sync** derives a number from
UEFA's published windows when it first sees a fixture and keeps it, labelled computed, or
rescheduled once the date leaves that window; a fixture first seen outside every window gets none
([house rules](HONESTY.md), section 3; [`matchdays.ts`](../src/lib/matchdays.ts)).

**League table**:
A **competition**'s standings, which the app shows on its Table tab for the five **leagues** and the
Champions League's league phase. Position, points and the win, draw and loss record come from the
provider's official table, never recomputed; form, next **fixture**, **points per game** and each
**game in hand** are derived ([`standings.ts`](../src/lib/standings.ts)).

**Points per game**:
A club's points divided by the games it has played, to two decimals (PPG). The **league table**
offers it to compare clubs while some have a **game in hand**.

**Game in hand**:
A game a club has played fewer than the most-played club in its **league table**.

## Lenses and the URL

**Lens**:
One of two presentations of the same **fixture** facts, **Poster** or **Ledger**, chosen by
`?lens=`. A lens may change the atmosphere, day-header scale, row density and the top of the
Fixtures tab, and nothing else ([architecture](ARCHITECTURE.md#one-skeleton-two-lenses)).
_Avoid_: view, for a lens

**Poster**:
The default **lens**, big and loud. Each **matchday** of the week is a **book**. Its Fixtures hero
is the **gallery wall** in a window 1280 px wide or more, or under 600 px, when the week has four
books or more, and **The Rack** when the week has one to three books or the window is from 600 to
1279 px. A week with no matches has no books: it shows A Quiet Week, with neither.

**Ledger**:
The dense, fast **lens**. Its Fixtures hero is the Next-up strip. Since v0.6.0 it lists every
fixture of the filtered week and closes on "END OF WEEK" with the count, or on "END OF WEEK ·
OUTSIDE THE SNAPSHOT" for a week the **snapshot** does not cover, and `?lens=ledger` opens it
([`LedgerWeek.tsx`](../src/components/LedgerWeek.tsx); [CHANGELOG](../CHANGELOG.md) `[0.6.0]`).

**URL contract**:
The meaning and behaviour of `?only=`, a comma-separated list of **competition** keys that filters
the app, and `&date=`, the date that anchors the week shown; both decoders are total, so junk falls
back to a default. Changing either one's meaning or behaviour breaks the contract, and
[`AGENTS.md`](../AGENTS.md#tier-3-paths) lists the files that hold it as **Tier** 3 paths
([`urlCodecs.ts`](../src/lib/urlCodecs.ts)).

## Sync and the snapshot

**Sync**:
`npm run sync`, which fetches **fixtures** and standings from ESPN's public endpoints, validates
them, diffs them against the committed **snapshot** and writes the new one or refuses. The
scheduled sync, the workflow that runs it, opens or updates one rolling pull request only when the
diff reports a change or the snapshot committed on `main` is at least 20 hours old, and that
request merges once `verify` is green; a quiet run inside that window stays green and opens none
([sync rules](../.claude/rules/sync.md)).

**Snapshot**:
The committed `src/data/*.json`: **fixtures**, standings and their metadata, generated by the
**sync** and never typed. Fixtures and standings publish together or not at all, and the curated
Moments file is outside it ([house rules](HONESTY.md), sections 1 and 5).

**Sync digest**:
[`sync-digest.md`](sync-digest.md), a generated record of the latest 30 **sync** reports that
carried a change. It is something to read, never evidence that anyone read a change.

**Staleness**:
The age of the **snapshot**, which the app treats as a state: the header shows the **sync** time,
and a banner says "Data may have moved." from 24 hours and "Data is stale." from 72. It does not
say whether a later check failed ([sync rules](../.claude/rules/sync.md);
[`StalenessBanner.tsx`](../src/components/StalenessBanner.tsx)).

## Moments and the Studio

**Moments**:
The third tab, and its gallery of Kickoff's own generated videos in the **reader**, built but not
released ([README](../README.md)). The public app on `main` also has a Moments tab, which still
reads the pre-pivot curated file that the **Moment** entry describes.

**Moment**:
One generated video in the **catalog**: a row of `catalog.video` (`CatalogDetailRow`), listed in
`catalog.videos` (`CatalogListRow`), both typed in
[`@kickoff/catalog`](../packages/kickoff-catalog/src/index.ts). The code's name does not match:
`Moment` in [`moments.ts`](../src/lib/moments.ts) is the pre-pivot curated-link record about a real
**fixture**, whose file, [`moments.json`](../src/curated/moments.json), was empty at the
[12 Oct pivot](moments-pivot-record.md) ("YouTube: Drop") and still is.
_Avoid_: clip

**Catalog**:
The published videos that the **reader** reads through the database views `catalog.videos` and
`catalog.video`, with two similarity functions over them.
[`@kickoff/catalog`](../packages/kickoff-catalog/) is the strict public contract for its rows.

**Studio**:
The local admin and command line in [`studio/`](../studio/README.md), which runs on one Mac and
through which every video reaches the **catalog**. It imports or generates a video and holds
it behind the **publish gate**.

**Reader**:
The Next.js app in [`web/`](../web/README.md), with Fixtures, Table and **Moments**, which reads
the **catalog** through a read-only database role. It is unreleased and runs as a login-protected
preview; "reader" can also mean a person using an app.

**Generated badge**:
The `Generated` label that every **Moments** card carries and no filter can hide
([README](../README.md)).

**Synthetic**:
Said of the sample data beside a **Moment**: view and reaction counts generated per video, and
comments attributed to fictional viewers, flagged `synthetic` on each database row
([migration](../studio/db/migrations/0004_demo_social.sql)) and once on the whole
[committed sample file](../web/fixtures/demo/social.json). Where it shows, the page says "Sample
reactions and comments · made-up viewers, not real ones"
([`@kickoff/demo`](../packages/kickoff-demo/src/index.ts);
[`region.tsx`](../web/app/moments/region.tsx)).

**Publish gate**:
What the **Studio** requires before it publishes a video, including five review answers that all
come back Clear and a recorded **Article 50 answer**; the database enforces those two as well
([Studio commands](../studio/README.md#commands)). It is not `scripts/publish-gate.ts`, which
decides whether a **sync** run publishes.

**Article 50 answer**:
The written answer under Article 50 of the EU AI Act, the transparency duty for AI-generated
content, that must be on record before a video publishes. A blank answer is refused
([Studio commands](../studio/README.md#commands)).

## Design

The **second edition** shipped in v0.6.0
([README](../README.md#%EF%B8%8F-the-look-a-horror-paperback-that-never-existed)). Where an entry
here describes a part of the second edition, it describes the design in the
[plan](design-overhaul-plan.md) and the [handoff](design/5-handoff/second-edition-handoff.md).
`CHANGELOG.md` `[0.6.0]` says what of it shipped and what was deliberately not done.

**Fergie Time**:
Kickoff's design system, named after football slang for added time. For the app, its **tokens**
live in [`index.css`](../src/index.css), with what it imports, and
[`competitions.ts`](../src/lib/competitions.ts), and the design system mirrors them, not the
reverse ([design rules](../.claude/rules/design-system.md)).

**Second edition**:
The version of **Fergie Time** the app wears since v0.6.0, which Claude Design wrote from the design
**boards**. It gives the app the look of Fergie Time Books, a 1980s horror paperback imprint that
never existed ([design record](design/README.md);
[handoff](design/5-handoff/second-edition-handoff.md), section 1; [CHANGELOG](../CHANGELOG.md)
`[0.6.0]`).

**Token**:
A named design value, such as a colour, a typeface or a measure. Today's palette is in
[`shell.css`](../src/shell.css), which `index.css` imports
([plan](design-overhaul-plan.md), "Seven things to know", item 1); the **second edition** adds
`fb-` tokens beside the first edition's.

**Board**:
One drawn frame of a design, made before the build; the [design record](design/README.md) keeps
WebP previews of many. A board is a design, never the live app.

**Handoff**:
Claude Design's written account of the **second edition**,
[`second-edition-handoff.md`](design/5-handoff/second-edition-handoff.md), with the later addenda
the [design record](design/README.md) names. It is the input for a **build spec**, not the spec
itself; it is not the review's **handoff block**.

**Book**:
One **matchday** as the **second edition** presents it, with a cover and contents. Its title and
tagline are fiction; the date line under them never is
([README](../README.md#%EF%B8%8F-the-look-a-horror-paperback-that-never-existed);
[plan](design-overhaul-plan.md), section 1.2).

**The Rack**:
The carousel of covers holding the anchored week's **matchday** **books** in date order, then
**The Register** ([plan](design-overhaul-plan.md), section 1.2;
[handoff](design/5-handoff/second-edition-handoff.md), section 5).

**Gallery wall**:
The same week hung as framed covers over one photograph, the centre book's, which fills the wall.
From 1280 px the wall hangs five covers across; under 600 px it shows one cover and a sliver of
each neighbour. From 600 to 1279 px, and in a week with one to three books, **The Rack** stays. A
week with no matches shows A Quiet Week, with neither.
A book opens from either as a lightbox ([`wallGeometry.ts`](../src/lib/wallGeometry.ts);
[`useWallWindow.ts`](../src/lib/useWallWindow.ts); [design record](design/6-gallery/README.md);
[CHANGELOG](../CHANGELOG.md) `[0.7.0]`).

**The Drift**:
The **gallery wall**'s control for how fast its smoke moves: Creep, Roll or Rush, with Roll the
default and the choice kept in the browser. When the smoke cannot move (motion is
stopped, the device asks for reduced motion, or the layer is off on this screen) the control is
still and says why ([`TheDrift.tsx`](../src/components/TheDrift.tsx);
[`drift.ts`](../src/lib/drift.ts); [CHANGELOG](../CHANGELOG.md) `[0.7.0]`).

**Spine**:
A **book**'s upright strip on the shelf below the contents: a control, with the title running up
it ([plan](design-overhaul-plan.md), section 1.2;
[handoff](design/5-handoff/second-edition-handoff.md), section 5).

**Cover face**:
A **book**'s cover: a photograph under live text, including a title block and a date line. It
replaces **Poster**'s hero ([plan](design-overhaul-plan.md), section 1.2).

**Part opener**:
The photographic plate and date line that open one day's contents rows on **Poster**; it
replaces that **lens**'s day headers ([plan](design-overhaul-plan.md), section 1.2;
[handoff](design/5-handoff/second-edition-handoff.md), section 5).

**The Register**:
The **second edition**'s name for the **league table**, under a short cover. The Table's
structure, sort and data do not change ([plan](design-overhaul-plan.md), section 1.5).

**Imprint band**:
The **second edition**'s page header: a control row, a tab row and the **provenance line** in one
band ([plan](design-overhaul-plan.md), section 1.1).

**Provenance line**:
The header line that gives the app's version, the **snapshot**'s **fixture** count and the **sync**
time. Since v0.6.0 it sits inside the **imprint band**. The phone's **gallery wall** is the one
exception, since v0.7.0: under 600 px, where the week hangs as that wall, the band does not draw
the line, and it is printed in the wall's controls, under the markers
([`ProvenanceLine.tsx`](../src/components/ProvenanceLine.tsx); [plan](design-overhaul-plan.md),
section 1.1; [design record](design/6-gallery/README.md), G5).

**Motion control**:
The **imprint band**'s motion button, which reads "Stop motion" or "Start motion" and stops or
starts the Rack's rotation and the decorative effects eligible to run on Fixtures and Table. Its
name is the action a press takes, with no pressed state. The choice is kept in the browser under
`kickoff-motion`. With no saved choice, a device set to reduce motion starts with motion off. On
such a device "Start motion" lasts for the visit and is not saved, and it starts the Rack's
rotation while the decorative effects stay off
([`MotionControl.tsx`](../src/components/MotionControl.tsx);
[`useMotionController.ts`](../src/lib/useMotionController.ts);
[`posterScene.ts`](../src/lib/posterScene.ts); [CHANGELOG](../CHANGELOG.md) `[0.6.0]`).

**Hold**:
In the automatic pass of **The Rack** or the **gallery wall**, the time it rests on a cover: four
seconds before its first **crossing** and five on each cover after that. Choosing another cover
starts a fresh hold on it, and the pass waits while a pointer, a finger or keyboard focus is on
it, while its own Pause is on and while a book is open
([`rackRotation.ts`](../src/lib/rackRotation.ts); [CHANGELOG](../CHANGELOG.md) `[0.6.2]`).

**Crossing**:
The move from one cover to the next, on **The Rack** or the **gallery wall**. In the automatic
pass each crossing takes 1.8 seconds; the pass crosses to each cover in turn, and after the last
it crosses to the first and keeps going. On the wall the photograph dissolves to the new centre
book's. On the Rack a horizontal drag follows the reader's finger; on lift it selects the
neighbouring cover in that direction if the drag went far or fast enough, or springs back. The
wall does not follow the finger: it stays where it is during the drag and steps to the
neighbouring cover on lift, by the same test
([`rackRotation.ts`](../src/lib/rackRotation.ts);
[`PosterRack.tsx`](../src/components/PosterRack.tsx)).

**Still**:
A surface as it stands without the **decorative layer**: before the layer starts, while motion is
off, or after the layer stops. A photographic cover's still is its photograph, the static foil and
live text; the offline and single files, and a photograph that fails to load, show flat black stock
instead. Every failure of the decorative layer ends on the still ([plan](design-overhaul-plan.md),
section 5.1; [CHANGELOG](../CHANGELOG.md) `[0.6.0]`).

**Decorative layer**:
The effects drawn over the **still** on the surfaces that allow them while motion is on: for example
fog and a rift of light in a cover's sky, a slow push-in on a photograph whose crop allows it, a
foil sweep across a title and, in the dark theme, torchlight on the Poster's next fixture. It starts
only when motion is on and its region is in view on a visible tab; a canvas that misses its frame
budget in its first second stops (the **governor**). Every effect is drawn around live text
([plan](design-overhaul-plan.md), section 5; [`posterScene.ts`](../src/lib/posterScene.ts);
[CHANGELOG](../CHANGELOG.md) `[0.6.0]`).

**Governor**:
The check each canvas of the **decorative layer** makes of its own first second. If its frames are
over budget, it stops and leaves the **still** for the rest of the visit, and nothing is stored
([plan](design-overhaul-plan.md), section 5.3, gap 20;
[`posterScene.ts`](../src/lib/posterScene.ts)).

**Flash gate**:
Kickoff's measurement of whether recorded motion on the page flashes, including a swipe from the
moment the finger lifts. [`flash-gate.mjs`](../web/scripts/flash-gate.mjs) reads the **evidence
runner**'s captures against WCAG 2.3.1's frequency and area thresholds and against Kickoff's own
marks: a change of 10% across more than half a face takes a third of a second or more, and the
saturated-red area mark is a quarter of the 341 × 256 px field. Two older motions sit outside the
half-face mark, and ideas row 146 tracks them. One step that a reader causes (a resize across
1280 px, a book opening or closing) is held to WCAG 2.3.1's area test and not to the half-face
mark, by Beni's ruling of 12 December 2026: one step is one change with no change back
([plan](design-overhaul-plan.md), section 5.2; [PR 8 record](design-overhaul-pr8-review-prompt.md),
Beni's calls "Quarter" and "Later"; [design record](design/6-gallery/README.md), "The flash rule";
[CHANGELOG](../CHANGELOG.md) `[0.6.0]` and `[0.7.0]`).

**Phone bench**:
A page outside the shipped app, `tests/harness/bench.html`, that runs fixed Poster scenarios on a
phone (a hold on the Rack, automatic and swiped crossings, a scroll and the shelf) and reports their
frame times against the sitting sheet's marks. Beni's iPhone sittings use it ([sitting
sheet](design-overhaul-pr8-phone-sitting.md); [plan](design-overhaul-plan.md), section 5.3, gap 20).

## Building kickoff

kickoff runs a pinned elenchus by hand on **Tier** 3 pull requests: each pass of **the 360**
posts a **seat record**, and the seat reads it back with `status` and `check`. No workflow
runs elenchus, but #460 (11 Dec 2026) put a gate on `main`: while the gate's ruleset is active, it
requires `verify` and the status `kickoff/360`, which Beni posts with elenchus's `authorize` on a
**Tier** 3 pull request ([README](../README.md), "The gate on `main`"). This section only
translates words: each entry gives a word's meaning in kickoff, then the term the
[elenchus glossary][elenchus] uses for it, or says that none fits.
[`CLAUDE.md`](../CLAUDE.md), [`AGENTS.md`](../AGENTS.md#review-tiers) and the
[review skill](../.claude/skills/kickoff-pr-review/SKILL.md) own what each step does, and the
[README seats table](../README.md#-how-it-gets-built) says who holds each **seat**.

**Prompt ladder**:
The up to four documents a version moves through, archived in `docs/`: **proposal**, **design
brief**, **build spec** and **review prompt**, each generated from a fresh read of the repo. A
document's version name need not match the release number
([`CLAUDE.md`](../CLAUDE.md)). Elenchus has no equivalent term.

**Proposal**:
The first rung of the **prompt ladder**: an audit of the repo and possible directions,
`docs/vX.Y.Z-proposal.md`. Elenchus has no equivalent term.

**Design brief**:
The **prompt ladder**'s brief for the design work, built on real **tokens** and data,
`docs/vX.Y.Z-design-prompt.md`. Elenchus has no equivalent term: its [**Brief**][elenchus] is a
review pass.

**Build spec**:
The **prompt ladder**'s instructions to the **builder**: `docs/vX.Y.Z-implementation-prompt.md`,
for example, or the same rung under a workstream's name, or build instructions that a prompt
quotes word for word where no file holds them
([comment shape](../.claude/skills/kickoff-pr-review/pr-comment.md)). Where sources disagree,
the design template outranks the **design brief**, which outranks the build spec. Elenchus has
no equivalent term.

**Review prompt**:
The **prompt ladder**'s adversarial review brief, `docs/vX.Y.Z-review-prompt.md`. The method
lives in the `/kickoff-pr-review` skill and the prompt is the part for one pull request; in **the
360**, **Pass 0** writes it. Elenchus: [**Brief**][elenchus].

**Integration branch**:
`overhaul/second-edition`, where the **second edition** was built one pull request at a time before
it reached `main` once, as the v0.6.0 release ([plan](design-overhaul-plan.md), sections 2 and 3;
[the release's record](design-overhaul-pr9-review-prompt.md)). Elenchus has no equivalent term.

**The clearing**:
v0.5.5, which retired the Broadcast lens, Where to Watch and the Monthly view before the **second
edition** was built ([CHANGELOG](../CHANGELOG.md) `[0.5.5]`). Its two-app matrix of 96 cells is what
[`clearing.mjs`](../web/scripts/clearing.mjs) still reproduces. Elenchus has no equivalent term.

**Evidence runner**:
[`evidence.mjs`](../web/scripts/evidence.mjs), the script the overhaul's pull requests extended to
capture both apps in Chrome and measure what the tests cannot, such as contrast and the **flash
gate**. By default its captures and receipt go outside the repository, and `--enforce` makes a
missed mark fail the run. Elenchus has no equivalent term.

**Tier**:
A pull request's review depth: 0 Generated, 1 Docs, 2 Code or 3 Sensitive.
[`AGENTS.md`](../AGENTS.md#review-tiers) defines each, how a change sets it and who may change
it. Elenchus has no equivalent term.

**Seat**:
A role in building or reviewing a change, such as **builder**, **reviewer** or **CEO**. Elenchus:
[**Seat**][elenchus].

**PM**:
The product manager's **seat**, which scopes work and writes build briefs, files review
candidates into the ideas list and archives the **executive brief** with the record of
**the 360**; the seats table says when it also writes **Pass 0** and **Pass 1.5**. Elenchus: no
exact term. The nearest is [**Lead**][elenchus], but a lead also writes the synthesis, and kickoff
gives **Pass 2.5** to a fresh **seat**.

**CEO**:
The human **seat** that decides numbering forks, rules at **Pass 3** and gives the word to merge
a **Tier** 3 pull request, and merges and tags every release. Elenchus:
[**Maintainer**][elenchus].

**Builder**:
The **seat** that builds a change and commits the fixes that review sends back, including the
**Pass 2** rebuttal. Elenchus: [**Builder**][elenchus].

**Reviewer**:
The **seat** that gives a **cold read**: it reports **findings** and commits no fix to the change
it reviews. Elenchus: [**Reviewer**][elenchus].

**Cold read**:
A review of a pull request by the vendor that did not build it, which reports and leaves the fixes
to the **builder**. **Tier** 1 gets one with no re-read round, **Tier** 2's **reviewer** re-reads
each fix round, and in **the 360** it is the cold review of **Pass 1**. Elenchus:
[**Cold review**][elenchus], which sees none of the earlier conclusions, while a kickoff re-read
follows them.

**The 360**:
The six-pass cycle a **Tier** 3 pull request takes across two vendors and one human: **Pass 0**,
**Pass 1**, **Pass 1.5**, **Pass 2**, **Pass 2.5** and **Pass 3**. Elenchus: the nearest is
[**Review**][elenchus], the ordered list of passes a repository configures; kickoff's list is in
[`.elenchus.json`](../.elenchus.json) as well as in prose.

**Pass 0 (brief)**:
The **review prompt** for **Pass 1**, written from a fresh read of the pull request and the repo,
with the **builder**'s claims sealed in an appendix marked "verify independently". Elenchus:
[**Brief**][elenchus]; elenchus's brief for a cold review leaves out earlier conclusions.

**Pass 1 (cold review)**:
The other vendor's report-only **cold read** of the build, posted as one pull-request comment of
reproduced **findings**, each with its smallest change. Elenchus: [**Cold review**][elenchus],
and its findings make it the [**Opener**][elenchus].

**Pass 1.5 (rebuttal brief)**:
The prompt for **Pass 2**, which packages each **Pass 1** **finding** and its reproduction for the
**builder** to accept, contest, or accept but contest the characterisation. Elenchus:
[**Brief**][elenchus].

**Pass 2 (rebuttal)**:
The **builder**'s answer: a disposition for each **finding** in one pull-request comment, and the
fixes in code. Elenchus: [**Rebuttal**][elenchus], with a [**Disposition**][elenchus] for each
finding.

**Pass 2.5 (synthesis)**:
A fresh **seat**, which wrote neither the build nor a fix, re-runs the evidence at the tip, scores
the **merge gate**, delivers the **executive brief** and one pull-request comment, and escalates.
Elenchus: [**Synthesis**][elenchus], which elenchus's [**Lead**][elenchus] gives.

**Pass 3 (adjudication)**:
The **CEO** rules on what is still contested and gives the word to merge. Elenchus:
[**Ruling**][elenchus]. kickoff has no pass for elenchus's [**Execution**][elenchus] and no
[**Executor**][elenchus] seat.

**Seat record**:
The JSON block that ends the pull-request comment each pass of **the 360** posts, saying what
the **seat** was asked to run, what it ran, which commits it read and wrote and what it found
([review skill](../.claude/skills/kickoff-pr-review/SKILL.md), §10). Only **Tier** 3 pull
requests carry them. Elenchus: [**Seat record**][elenchus].

**Executive brief**:
The Executive Summary Brief that **Pass 2.5** writes for the **CEO**, decision first, with every
number from a command run in that session; one lifted from a pull-request body or comment is
labelled as that vendor's claim
([shape](../.claude/skills/kickoff-pr-review/executive-brief.md)). Elenchus has no equivalent
term.

**Door**:
What a merge opens, as the **executive brief**'s "Merge danger" calls it: one-way when a revert
cannot undo what the merge has already done, two-way when a revert undoes it. The brief's
[shape](../.claude/skills/kickoff-pr-review/executive-brief.md) lists kickoff's one-way doors,
among them a release, the published **snapshot** and the **URL contract**. Elenchus has no
equivalent term.

**Blast radius**:
What a wrong merge would break, and for whom; the **executive brief** states it beside the
**door**. Elenchus has no equivalent term.

**Handoff block**:
The paste-ready block that ends each **Tier** 3 **Pass 2.5** brief: the squash command pinned to
the head, its message, the tree check and the checks to run after, with tag commands for a
release. Elenchus: [**Release block**][elenchus], which lists "handoff block" as a name to avoid;
kickoff keeps it.

**Merge gate**:
The checklist in the review skill's
[merge gate](../.claude/skills/kickoff-pr-review/SKILL.md#score-the-merge-gate), which
**Pass 2.5** scores as met, unmet or not verified; **Tier** 2 requires every clause, and
**Tier** 3 always escalates. Elenchus: [**Gate**][elenchus], whose conditions the repository
configures.

**Verdict**:
A review's conclusion in its pull-request comment: **Mergeable now**, "Mergeable after fixes",
with the required fixes named, or "Not mergeable", with the blocker. Elenchus:
[**Verdict**][elenchus].

**Mergeable now**:
The **verdict** that **Tier** 2's **reviewer** needs before it merges, with `verify` green at the
reviewed tip; the [review skill](../.claude/skills/kickoff-pr-review/SKILL.md) adds its other
conditions. Elenchus: a [**Verdict**][elenchus]; it has no term for this wording.

**Finding**:
One problem a review reports, with its **severity**, how it was verified and the smallest change
that addresses it ([comment shape](../.claude/skills/kickoff-pr-review/pr-comment.md)). Each is a
**spec finding** or a **standards finding**, and one numbering runs through both. Elenchus:
[**Finding**][elenchus].

**Spec finding**:
A **finding** that rests on a line of the spec, listed under "Against the spec" with its kind
(missing or partial, scope creep, or built wrong) and that line quoted
([comment shape](../.claude/skills/kickoff-pr-review/pr-comment.md)). The spec is the
**proposal** or plan, the **design brief** and the **build spec** of the pull request's release
or workstream, the design template, and the **CEO**'s rulings on the pull request. Elenchus has
no equivalent term.

**Standards finding**:
Any other **finding**, listed under "Against the standards", which are the repo's standing rules
and the review skill's checks
([comment shape](../.claude/skills/kickoff-pr-review/pr-comment.md)). A pull request with no
spec line to quote, such as one that only files a review cycle's record, has only these.
Elenchus has no equivalent term.

**Severity**:
How much a **finding** matters: **High**, **Medium** or **Low**, as the
[comment shape](../.claude/skills/kickoff-pr-review/pr-comment.md) defines them. Elenchus:
[**Severity**][elenchus].

**High**:
The top **severity**, for failures such as a confident lie to the reader, a red build or
`verify`, a crash, or an AA accessibility failure on a new surface; an unfixed one blocks a
merge. Elenchus: blocking, a value of [**Severity**][elenchus].

**Medium**:
The middle **severity**: a wrong or stale claim, a missed edge or a layout defect. Elenchus:
should-fix, a value of [**Severity**][elenchus].

**Low**:
The lowest **severity**: tidiness, wording or a comment that overclaims. Elenchus: note, a value
of [**Severity**][elenchus].

[elenchus]: https://github.com/BeniCheni/elenchus/blob/fcf7e74/GLOSSARY.md
