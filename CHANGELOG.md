# Changelog

All notable changes to Kickoff. The format loosely follows
[Keep a Changelog](https://keepachangelog.com/); versions follow
[semver](https://semver.org/). The doc-cycle names in `docs/` and release versions can
diverge (the v0.1.0 release shipped from the v0.0.3 doc cycle) — this file tracks
releases.

## [Unreleased]

### Added

- **Browse to Apply, switched off** (Mon 28 Dec 2026). The open Sunday book, "The Tower Counts",
  can carry four editions of its picture: First Bell, which it starts with, and Mistfall, Blood Moon
  and Matchbill. A reader browses the three, sees one as a draft, and applies it, undoes it, goes back
  to First Bell, or uses it for one visit where the browser will not store it. The picture gives way
  to the panel and the matches never move. None of it is in the app yet: a build has it only when
  `VITE_EDITIONS=on` is set as it is made, and no build of ours sets it. Without it the wall, the
  closed covers and the open book are pixel for pixel what they were. What ships is the feature's
  rules in the stylesheet, which grows from 125.4 KB to 154.2 KB (29.9 KB to 34.3 KB gzipped), and a
  little shared code in the open book, which does nothing without the feature. The pictures are crops
  of artwork Beni chose, unretouched, and `src/editions/RECORD.md` says where each came from.
- **Tier 3 gains an optional planner record.** `.elenchus.json` lists one more pass, first:
  `plan`, marked optional. The PM seat that wrote a Tier 3 build brief may post one record
  on the fresh draft, before Pass 0, saying which runtime, model and effort planned the PR.
  No pass waits for it and a PR without one is complete: `check` reports a fault in one,
  and neither `authorize` nor `handoff` stops for it. The 360 stays six passes
  ([review skill](.claude/skills/kickoff-pr-review/SKILL.md), §10).

### Changed

- **The Next.js app is ready to be the public site** (Fri 1 Jan 2027). Readers see no change yet:
  GitHub Pages still serves the public site, and its pages are pixel for pixel what they were.
  This is the first of two steps. In production mode the Next app now shows the same pages, with
  the same title and icons, in every tab, layout, theme and width measured. Back and Forward keep
  the week, the filters, the layout and the league (issue #360). The gallery wall's place is held
  by its own dark stage while the page loads, where the Rack used to show for a second and then
  jump. If the app's scripts fail or take more than ten seconds, the Rack's books are shown in the
  stage's own room, and nothing above or under them moves, then or when the wall comes. The page is
  shown once its typefaces have come or the app has taken it over, so its words do not move as a
  typeface arrives. It waits for them ten seconds at most after its stylesheet; on a line so slow
  that they come later still, a few words can move once. A page printed in that time has its
  content. Browsers may keep the typefaces and pictures for a day. Moments stays closed there, as on
  the public site, until `KICKOFF_MOMENTS` is set to `open`.
- **Saturday's book has a new name** (Sat 2 Jan 2027). "The Valley Doors" is now "The Extra Ground",
  and its line is "Every ground was lit that Saturday. One of them was never built." The old line, about
  doors left open on a Saturday, could recall Hillsborough, and the old title Valley Parade. Beni asked
  for both to go. The picture, the matches and the times are unchanged.
- **The open book is made of paper, cloth and thread** (Sun 27 Dec 2026), as the design's B3 draws
  it. The leaves are fibred stock, cream on a light page and black on a dark one, where the book
  was the page's own black and its cover could not be seen. The spread is bound in dark red book
  cloth in both themes, with the edges of the pages under each leaf and a shaded fold at the spine,
  on the side of the matches. The ticket is punched and perforated card, its ribbon is woven and
  stitched, and the red line under a picture is a strip of the cover's cloth. Nothing changes size
  or place: every window measured shows the matches it showed before, and the book as one sheet,
  under 360 px wide and from 600 to 819, is as it was. The photographs are as they were too: over a
  picture the ticket casts only the shadow it always has. "Back to week" is printed in a darker red.
  All text in the book reads at least 4.5:1 on the paper or cloth behind it, at 100% and at 200%
  text in the windows measured. That includes the title of a book whose photograph did not load,
  which larger type used to push onto bare paper. The textures are three small PNG tiles in the
  stylesheet, which grows from 115.5 KB to 125.4 KB (22.6 KB to 29.6 KB gzipped).
  `scripts/bake-book-materials.ts` makes them.
- **The evidence runner finishes, and says how every proof ended.** `web/scripts/evidence.mjs`
  stopped at its first proof, because v0.7.0 hangs the gallery wall where it looked for the Rack.
  It now chooses its weeks and widths from the snapshot, and it goes on to the next proof after one
  fails. Only a proof that needs one that did not pass is not run. `receipt.json` holds each proof
  by name as passed, failed, not run or not measured, and the run lists the ones that did not pass
  at its end and exits 1 if any failed. It exits 1 too if it ends before that or cannot write the
  receipt, and then leaves none, except one that the system lets it neither remove nor empty: that
  one stays, and the run says so. The counts taken on 26 December 2026's book are asked for on that
  book alone, and are "not measured" once the snapshot no longer holds it as it was. One slow test,
  the opened book's plaque at fractions of a pixel, has 60 seconds in place of 20. The app does not
  change.
- **One header bar, in one row** (Beni approved the design, Tue 22 Dec 2026). The header is an
  opaque bar at the top of every tab, lens and theme, in the app, the Next.js shell and the
  offline file. It is 64 px tall, or 56 px on a phone, in a window 600 px high or less, and
  while a book is open; it was 104 to 154. It holds the name, the tabs, the sync line and Stop
  motion. From 1280 px Theme and Layout stand beside them, and under that they are in a Display
  menu. Under 820 px the sync line leaves the bar for the page, and it is in the Display menu
  too. Text too large for one row puts the tabs in a second.
- **The gallery wall starts under the bar, not behind it.** The covers keep their size and the
  page below them moves up by as much as 80 px. The next kickoff keeps its place in the bar over
  the wall, without the competition's name. The Drift hangs on the wall itself, at the top right,
  and leaves with it.
- **An open book takes the room the bar gave up:** 98 px more at 1440 × 900, 62 px at 820 × 1180
  and 48 px on phones. In 345 windows measured with fresh data and with day-old data, 320 to
  1440 px wide and 360 to 1000 high, none shows fewer whole matches than before. At 200% text the
  bar on a phone is 20 px taller than the old one, and the book's picture gives that back.
- **The old-data warning is a strip across the page, under the bar,** in amber after 24 hours and
  red after 72, with the same words. Moments shows it as well now. Inside an open book it keeps
  its place and its words. Where the book is one sheet, under 360 px wide and from 600 to 819, it
  opens with the warning in view if the matches it used to show still fit.
- **Two lines are 11 px, as drawn** (Beni, Tue 22 Dec 2026): "Brooklyn · ET" in the bar under
  375 px wide, and the sync line in the page under 820. The rest of the type keeps its 12 px floor.
- **No words on the photographs.** Every book cover, wall frame, Part plate, open book, quiet
  week and Table cover now shows its photograph alone (Beni, Sun 20 Dec 2026). The titles,
  taglines, dates, match counts, first fixtures, imprints and Part labels that were printed over
  them are gone from the picture, and so are the "ILLUSTRATIVE" captions and the dark panels
  behind the words. A cover keeps its title for a screen reader, as a heading and in its
  button's name. What sits beside or under a picture is unchanged: the date line under a Part's
  plate, the wall's placards, the Register's title and the quiet week's. The disclosure is in the
  page's foot, which says the photographs are generated and that book titles and taglines, where
  shown, are ILLUSTRATIVE. An open book covers the page's foot, so it prints the disclosure on a
  line of its own paper (Beni, "Add a line", Mon 21 Dec 2026): at the foot of its picture, or
  at the foot of the sheet where the book is drawn as one. It says "The photograph is
  generated." while the photograph is there, and "The title is ILLUSTRATIVE." or "The title and
  tagline are ILLUSTRATIVE." for whichever of them is printed. At 100% type the picture gives
  the line its room, so the matches keep theirs. Larger type makes the line taller, and the
  picture keeps at least 24 px of itself, or 84 px where the whole leaf scrolls, so the book
  never says the photograph is there over none of it. Where there is no photograph, as in the offline builds or when one
  fails to load, the cover's plain stock still prints its words.
- **The Poster week's rows have room at the sides.** Each row's strip of paper is 12 px wider on
  both sides, so names and clocks no longer touch its edge. The text keeps its width, so no row
  wraps further than it did. Rows under "More stories" no longer lose the edge of their first
  letters on a phone. The open book's rows and the Ledger's are unchanged.
- **The elenchus pin moves to `d492bcc`.** Four elenchus pull requests have landed since
  `7291b4d`: the Planner's model in its docs (14), optional passes (15), the GPT-6.3 Astra pin
  in its own rules and example (17), and `authorize` refusing a tree path that no root entry
  can have, with an order rule for an optional pass's record (18). `status` and `check` print
  the same for Kickoff's six Tier 3 pull requests with seat records at both pins.
- **The open book, as Living Editions draws it (slice 1, no editions).** At the widths the
  B3 boards draw, an open book is now a book. From 1120 px it is a two-page spread: the
  book's photograph on the left leaf, and the day's register on the right. From 820 to
  1119 px it is one page, the photograph as a header over the register. From 360 to 599 px
  it is a phone leaf: the photograph stays put under the band and only the list
  scrolls. The register is the day's name, its date line and the day's rows, with a
  counterfoil that counts the matches in view. The leaf follows the theme, cream paper on a
  light page and the black stock on a dark one (Beni, "Theme", Thu 17 Dec 2026); the rows
  are the week's own, in the same order, words, clocks and dots, and only their ink follows
  the leaf. Under 360 px and from 600 to 819, where the boards draw no book, the sheet ships
  as before.
- **A dated ticket closes the book.** "Back to week" with the book's week on it, a ribbon on
  the desktop and a seal on the phone, closes the book as Back does, in one press. It sits
  outside the part that scrolls, so it is always in view. Its paper grows with the reader's
  type, and the leaf keeps clear of it. In a book with no photograph, where larger type leaves
  the title no room beside the ticket on a page or a spread, the title prints smaller, and
  where that is not enough the tagline is left out. Tab goes from the day's name to the list
  and then to the ticket.
- **One box scrolls, still, and it rests on a whole match.** Where the window has room for
  the heading and two rows, the list scrolls and the heading holds; where it does not, the
  register scrolls, heading and all. The photograph
  and the ticket stay put either way, but for the one case below. Whichever box
  scrolls comes to rest only at a row's foot, so at 100% type it never stops between two
  tall rows, or on the heading alone, down to a window 400 px tall. A wheel, a finger or a
  scrolling key moves the matches from anywhere on the book, the photograph and the ticket
  included. In a window 640 px tall or less the photograph over a phone leaf or a page is a
  strip, and the ticket is cut short, so neither covers a match or a warning. On a
  spread too short for its register, the ticket hangs on the picture leaf beside the spine. A
  stale snapshot's warning sits under the heading's rule, as the boards print it, in the ink
  of the paper it is printed on.
- **On a short phone with large type, the whole leaf scrolls.** Where the register has no room
  for a single match, as at 200% type on a phone up to 661 px tall, the photograph
  scrolls with the matches, and only the ticket stays, on one line (Beni,
  "Scroll", Fri 18 Dec 2026). The book opens on its first match, with the photograph, the
  day's name and the warning above it, and each of them is a place the leaf can rest. The
  shortest matches show whole there; one taller than the window has room for is read by
  scrolling through it. Where a week's dates are too long for the ticket's line, the whole
  line prints smaller, and never smaller than at 100% type. A swipe sideways to the end of a
  long stadium's name leaves the photograph where it is. At
  100% type this starts only in a window under about 300 px tall.
- **The Claude seats move from Opus 5.5 and Sonnet 5.5 to Opus 5.6 and Sonnet 5.6,** by Beni's
  ruling of 21 December 2026; the efforts stay as they were. The README's seats table sets the
  pins, and the review skill names them. `.elenchus.json` adds the Opus 5.6 model ID and keeps
  the 5.5 line, so elenchus still recognises a matching 5.5 ID; a model line meets none of the
  gate's other requirements. The PM chores in `scripts/pm/` now call `claude-sonnet-5-6`.

### Fixed

- **An open book keeps your match when the window's height changes** (Sat 26 Dec 2026, issues
  #498 and #522). A new height, such as Safari's toolbar can make, can move the scroll between
  the list, the register around it and the whole leaf, most often on a phone with large type.
  The book then often came to rest a match further on or a match back, and a wheel, a drag or a
  lift that was under way lost its place. Now the first whole match you were on stays whole, with
  a hand on the book or not, until you scroll. A match too tall for its new space shows from its
  top (Beni, "At its top", Sat 26 Dec 2026). A wheel or a drag carries on from there. A drag that
  lifts within 24 px of where the finger was at the change leaves the book there, and a longer
  one rests on the match nearest where it ends. An up or down drag that starts on the photograph
  or the day's heading keeps moving the matches too, and a swipe sideways and a pinch there work
  as before. A quick flick there can go further than it did.
- **The phone wall keeps all eight day markers on the page beside a scrollbar** (Sun 27 Dec 2026,
  issue #523). Eight markers hang in one row, or in two rows of four under 360 px. That went by
  the window's width, which counts a scrollbar's room, so beside a 15 px scrollbar a window 360
  to 370 px wide cut up to 11 px off the last marker. It goes by the wall's own width now: with
  that scrollbar, windows 360 to 374 px wide have two rows, and every marker is a whole
  44 × 44 px target. Phones, whose scrollbars take no room, are unchanged. The evidence runner
  accepts two rows of whole markers, and still names a marker that is cut off, covered or narrow.

## [0.7.0] — 2026-12-16

The gallery wall: on a desktop and on a phone the Poster's week now hangs as books on a wall over the resting book's photograph, a book opens as a lightbox that Back closes, and a new control, The Drift, sets how fast the smoke moves.

### Added

- **The gallery wall.** In a window 1280 px wide or wider, the Poster's week is hung on a
  wall. The resting book's photograph fills the window as a landscape and fades into the void
  at its edges, and five books hang on it: the resting book in the centre and two smaller
  ones on each side, each with a placard under its frame. The sizes follow the boards' growth
  table (`src/lib/wallGeometry.ts`): the centre book is the wall less 192 px tall and never
  over 720 × 900, the near books are 52% of it, the far ones are about 39% and never under
  164 px wide, and a window 780 px tall is the floor. Beni's 1280 rule caps the centre book so
  five books and six 12 px gaps always fit. From 600 to 1279 px the Rack stays, and a phone
  under 600 px has a wall of its own (below). The wall hangs five, so a week with one to three books, filtered or not, also
  keeps that Rack and its band at every width until a short wall is designed. A week with no
  matches still shows A Quiet Week. Eleven
  landscape photographs were made for the wall, all ILLUSTRATIVE; their fal requests are the round-4 rows of
  `docs/design/5-handoff/fal-provenance.jsonl`. Monday's book on the wall hangs the boards'
  own frame of its landscape, the street of houses right of centre, and so does the phone's
  wall; the Rack keeps the cover it shipped with.
- **The next kickoff, in the band.** Over the wall the band prints the first coming match,
  and only when the league has set its kickoff exactly: the two names, the Brooklyn clock
  with "ET" and, where there is room, the stadium's own clock marked "local" and the
  competition. A kickoff on another Brooklyn day carries its weekday. When the first coming
  match has no exact kickoff, or nothing is coming, the line prints nothing; it never skips
  to a later match.
- **Motion you notice on the wall.** With motion on, smoke drifts across the wall's
  lower half, a rift flickers above the centre book, cold fire runs along the wall's foot
  and up both sides of the centre book, the photograph pushes in slowly and the centre
  title's glow throbs. The title itself is set under the foil, still, in every state of
  motion. Across each 1.8-second crossing the wall's photograph dissolves to the next book's.
  The layer is drawn under the books, so nothing moves over a title, a date
  or a kickoff time. Motion off leaves the photograph and its scrim, as it does on the Rack,
  and the wall does not turn by itself. A device set to reduce motion starts with motion off
  when no choice is saved. If its reader presses Start motion, the wall turns for that visit,
  as the Rack does, and the smoke, the rift, the fire, the push-in and the throb stay off. A browser that refuses WebGL
  and a slow first second leave out the smoke, the rift, the fire, the push-in and the
  throb; with motion on, the books still cross and the photograph still dissolves. Friday's
  photograph holds lightning, so nothing moves over it.
- **The Drift.** A new control in the band over the wall sets how fast the smoke moves:
  Creep, Roll or Rush. Roll crosses one smoke-layer height in 10.5 seconds at every width,
  about 39 px a second on a 1440 px wall, 48 at 1920 and 66 at 2560; Creep and
  Rush are 4/7 and 12/7 of that. The chosen setting is filled and carries a tick. The choice
  is saved under its own key and read before the page paints; with nothing saved it is Roll.
  Stop motion and reduced motion always win: the settings turn dashed and unfilled and say
  "Still: motion is stopped" or "Still: reduced motion is on", and a saved pace never
  restarts stilled smoke. Where the smoke cannot move on this screen (WebGL refused or lost,
  or the layer stilled because frames run slow), they say "Still: the smoke is off on this
  screen". Until the page knows which, they show the saved pace and take no choice. On a
  phone it sits beside Pause (below). Narrowing the window under 1280 px with focus on one
  of its settings hands focus to Pause on the Rack, or to the resting marker when Pause
  cannot be pressed.
- **The wall on a phone.** Under 600 px a week with four books or more hangs as a wall
  too: the resting book 304 × 380 in the centre and its neighbours as slivers at the window's
  edges, on a wall 498 px tall (486 under 375 px, or on a screen too short for it). The band's
  plates lie over the sky in two 44 px rows under the device's safe area: the wordmark and the
  tools, then the tabs and the lens switch. Under 360 px the tools and the lens switch trade
  rows, so no two plates meet, and eight markers hang in two rows of four. The next kickoff
  line is not shown on a phone, and the line naming the version and the sync moves under the
  markers, clear of the device's bottom safe area. Once the wall has gone under the band, the
  band settles to cover black. Where a cover's title, tagline and kickoffs would crowd each
  other, the tagline gives way; a pair of names too long for the cover keeps its one line and
  ends in an ellipsis, and the clocks stay whole. The photograph's caption is drawn over the
  fade behind the title, not under it. The wall keeps the smoke, the rift and the
  crossing's dissolve, and leaves out the rim fire, the push-in and the title's throb.
  From 600 to 1279 px, a phone turned sideways included, the Rack stays; there is no tablet
  layout.
- **The Drift on a phone.** Beside Pause under the phone's wall, compact: its title and
  Creep, Roll and Rush, each a 44 × 44 target. When the smoke is still, the title leads the
  reason line under the row instead: "The Drift · still: motion is stopped". An arrow key
  there changes the setting, or does nothing while the smoke is still; it never turns the
  book. Widening the window to 600 px with focus on one of its settings hands focus to
  Pause, or to the resting marker when Pause cannot be pressed.
- **The gallery's design record.** `docs/design/6-gallery/` holds the 29 boards as WebP
  previews with the rulings they were drawn under, and `docs/design/shaders/gallery/` holds
  the five pen.dev shaders the wall's motion was ported from, unchanged, each with its file
  time and a note of what the port changed.
- **A flash check for the wall.** `web/scripts/wall-flash.mjs` steps the wall at 60 frames a
  second through its first hold and every crossing of a week, the last book back to the
  first included, and puts each frame through the WCAG 2.3.1 gate in
  `web/scripts/flash-gate.mjs`. It sets the page's clock to an hour after the snapshot's
  sync, so no staleness notice pushes the wall down, and it fails unless every frame it
  checks is the whole wall. Each crossing is judged with the whole second of frames before
  it and the whole second after it, so a change late in a hold and one early in the crossing
  count together.
- **A flash check for a reader's one step.** `web/scripts/wall-swap-flash.mjs` checks the
  swap across 1280 px: a keyboard reader on the centre face widens or narrows the window, at
  the top, from a face partly in view and from one already hidden, in the light and the dark
  theme, with a fresh and a stale clock, and the check also says where the page must end up.
  `web/scripts/book-open-flash.mjs` checks a book opening and closing, with motion off and
  on, on a phone, the Rack and the wall. Each is one step that a reader causes. WCAG 2.3.1
  defines a flash as a pair of opposing changes, and one step is one change with no change
  back, so by Beni's ruling of 12 December 2026 such a step is held to WCAG 2.3.1's area
  test and not to the 50% cap, which motion that runs by itself keeps. Both checks watch a
  full second on each side of the step, and fail a pair over the cap that lies wholly before
  it or wholly after its own change has ended. The page reports that end: a resize's new
  layout; a book open, its cover's growth over and its photograph decoded; a book closed, the
  Back arrived and the page's scroll put back. It never counts later than 400 ms after the
  step. Their captures are samples, not every frame, and each is timed at the midpoint of its
  request and its answer, which is an estimate: a run whose midpoints are more than a seventh
  of a second apart decides nothing, is run again, and fails if it is still that sparse. A
  pass speaks for the frames that were sampled. Both print each case's worst pair, its widest
  gap and when its step ended.
- **A second required check on `main`: `kickoff/360`.** `.elenchus.json` names the gate: the
  status's context, the GitHub App that must post it, `verify` as the check it waits for, and
  the changes a reviewed head may take without a re-read. GitHub enforces it through a
  ruleset that Beni applies and can disable. For a Tier 3 pull request Beni posts
  it with `elenchus authorize`, which reads the six passes' records first. The scheduled sync
  posts its own, after `scripts/gate-post.ts` has read the commit back and found only the four
  generated files the workflow stages; any other path posts nothing and fails the run as
  MERGE UNCONFIRMED. The `tier` workflow posts it for a same-repo Tier 1 or Tier 2 pull
  request into `main`, on the head it classified, and posts nothing once `main` has moved
  past the Tier 3 list it read by any path but the sync's own. The App's key for the two
  workflows is in the `kickoff-360` environment, which only runs on `main` can read
  ([SECURITY.md](SECURITY.md)).

### Changed

- **Below the wall at desktop, one column.** From 1280 px the Poster's contents are one
  column of 960 px, under the wall and under a short week's Rack alike. A Part's plate is
  200 px tall with a 56 px day word, and 48 px stand between Parts. Each match is one line,
  48 px tall: the names, with the NEXT pill beside them on the next match, and their leader,
  then the result, the competition and the venue, then the Brooklyn clock and the stadium's
  own, right-aligned. Only a long venue is cut short, with an ellipsis; names and clocks never
  are. A match whose kickoff the league has not set keeps its line under it. The shelf is one
  row of eight spines across the column. Under 1280 px, and on the Ledger, the Table and
  Moments, nothing changes.
- **The Second Night and The Night Between have their own covers under 1280 px.** On the Rack
  they borrowed The First Night's and Friday's, which the same week shows beside them. They
  now use their own photographs, the ones they hang on the wall, at every width. Neither is
  certified for the Rack's moving smoke yet, so their covers on the Rack are still.
- **An open book is a lightbox, and Back closes it.** Opening a book used to replace the
  page's contents in place. From 840 px it now opens as a plaque, 560 px wide, over the
  book's own landscape; under 840 px it is a sheet that rises from the foot of the window.
  One box scrolls in it. Where the plaque has room for its heading and two rows of the day's
  list, the heading is held and the list scrolls. Where it has not, a phone turned sideways
  included, the list is laid out whole and the plaque scrolls, so a wheel, a finger or the
  keyboard reaches its matches, its foot and its back line from wherever it starts. The page
  measures that room, which the band, a staleness notice and the day's own length all change.
  When a resize hands the scroll from one to the other, the first match in view keeps its
  place. A resize across 840 px, where the sheet takes over, still starts at the day's top.
  Near the end of a book, the match kept can sit lower, with earlier matches above it.
  The page behind does not scroll and cannot be reached by keyboard while a book is open.
  The browser's Back closes the book and returns focus to the cover that opened it, and so
  do the back line and Escape, from the moment the book starts to open. Forward, or a
  reload, opens it again. A book opened that way has no cover that opened it, so closing it
  puts focus on that book's cover in the centre of the wall or the Rack, or on its spine in
  the shelf, whichever is in the window; if neither is, the page moves just far enough to
  show the one that has focus. The address is unchanged by opening and closing, so a shared
  `?only=` and `&date=` link is the same link. Choosing the tab or the lens that is already
  showing adds no history entry, so Back still closes the book.
- **The foot of Fixtures says every photograph on the page is generated.** It read "The
  cover and plates are generated photographs", which left out the wall's own photograph, the
  largest on the page and one that carries no caption. It now reads "Every photograph on
  this page is generated." The quiet week's sentence and the Table's are unchanged.
- **The band lies over the wall.** From 1280 px, while the wall is on screen, the band is
  a set of plates over the photograph instead of a solid strip. Once the page scrolls past the
  wall it settles onto its own ground.
- **A crossing no longer shakes.** The 70 ms hit-stop and the sideways shake are gone
  from the Rack's art crossing at every width. The Rack's timing is unchanged: 4 seconds,
  then 5 seconds a book, looping.
- **The frame bench measures the wall.** In a window 1280 px or wider the bench's frame is
  the whole window, so its Automatic run measures the wall's layer as it measures the Rack's
  under that width.
- **The elenchus pin moves to `7291b4d`,** the commit that carries the gate.
  `.elenchus.json` requires coverage on Passes 1 and 2.5 and every finding id in every
  later record, and gains what `prep` and `handoff` read. A release's merge and tag come from
  the block `elenchus handoff` prints.
- **`sync.yml` is three jobs:** `sync`, then `gate_status` and `land` for a run that publishes.
  A dry run and a quiet check end after the first. `scripts/classify-sync-failure.sh` names a
  red run's half for all three, and a job whose checkout failed says NOT CLASSIFIED.
- **The Tier 3 list gains the review gate:** `.elenchus.json`, `tools/elenchus/**`,
  `scripts/gate-post.ts` and its test.
- **`SECURITY.md` names the two secrets GitHub Actions holds** and the three workflows that
  read them, and the two credentials Beni's Keychain holds. It said there were none; the
  Vercel preview smoke's bypass secret predates this entry.
- **Pass 1 on a Tier 3 PR that Claude builds moves from GPT-6.2 Astra to GPT-6.3 Astra,** by
  Beni's ruling of 11 December 2026; the effort stays `xhigh`. The README's seats table sets
  the pin, and the review skill's example record names it. `.elenchus.json` adds the 6.3 model
  ID and keeps the 6.2 line, so elenchus still recognises a matching 6.2 ID; a model line
  meets none of the gate's other requirements.

### Fixed

- **The open book's back line names the book you go back to.** It named the week's resting
  book, or the first other one when the resting book was open, even when Back returned the
  page to another book on the Rack. It now names the book in the centre of the Rack, or of
  the wall, when the book was opened, and says only "Back to the week" when that cannot be
  known: with the Register in the centre, or on a page loaded on the open book.
- **The line under the resting book's marker shows in the light theme.** The Rack's
  controls sit on cover black in both themes, and in the light theme that 2 px line took the
  light page's green, 2.30 to 1 against the black. The controls under the Rack and under the
  wall now take the black stock's colours at every width (Beni's ruling of 12 December
  2026), and the line is 8.73 to 1.

### Deliberately not done

- **A short wall.** The wall hangs five, and no board has been drawn for a wall of fewer, so
  a week with one to three books keeps the Rack at every width (Beni's ruling of 10
  December 2026; row 165 of [`docs/v0.2.6-ideas.md`](docs/v0.2.6-ideas.md)). A week with no
  matches is A Quiet Week, with neither.
- **A tablet layout.** From 600 to 1279 px, a phone turned sideways included, the Rack
  stays. The boards draw a wall for a desktop and for a phone and none between (row 166).
- **A photograph for each Part's plate.** Below the wall every Part's plate still carries
  the one shared photograph. Beni ruled Yes to a plate for each day on 12 December 2026;
  they come in a later photograph pass (row 167).
- **The wall before the page hydrates, on the Next.js reader.** The Next.js reader, which
  is not the public site yet, paints the Rack first and hangs the wall once the page
  hydrates. Beni accepted that on 10 December 2026 until the cutover.
- **Smoke on two of the Rack's covers.** The Second Night's and The Night Between's
  photographs have no certified safe fraction for moving smoke, so on the Rack those two
  covers are still.
- **Four small findings from the gallery's reviews, filed and not fixed** (Beni's ruling of
  12 December 2026, "File"; rows 161 to 164):
  - When a book's landscape fails to load, the wall keeps the photograph it shows, and the
    crossing after that one changes photographs without a dissolve.
  - With keyboard focus on the wall's centre book, widening the window across 1280 px can
    scroll the page to bring that book out from under the band when it already showed
    between the band's plates.
  - A scroll by wheel made in the instant after such a resize can be undone when the page
    then moves to show the focused book.
  - On a phone, after a scroll by touch that began outside The Drift while one of its
    settings held focus, widening the window to 600 px moves focus to Pause.
- **Two faults in the full evidence run, filed and not fixed** (Beni's ruling of 13 December
  2026, "File it"; rows 168 and 169). `web/scripts/evidence.mjs`, which is not one of the
  release's required checks, stops at the Rack's gesture proof, which opens a full week on a
  phone where the wall now hangs, and its quiet-week checks open a fixed week that the
  snapshot no longer covers.

## [0.6.2] — 2026-12-09

The second edition's fix pack: the Rack loops, turns sooner, has its own Pause and answers a mouse and a keyboard, and no text on Fixtures or the Table is set under 12 px.

### Added

- **The Rack answers a mouse and a keyboard.** Where the pointer is a mouse or trackpad, a
  previous and a next button flank the markers, each named for the book it will show, and the
  cursor shows the Rack can be dragged. On a narrow window the arrows stay beside the markers
  whenever both fit on one row; a full week's markers take the row to themselves, and the
  arrows move up beside Pause. The left and right arrow keys step it while focus is
  inside it; from the cover, focus moves with the book, so Enter opens the book now shown. A
  sideways trackpad swipe steps one book per gesture, even one that drifts up or down on the
  way, and a vertical scroll still scrolls the page. The hint reads "Click to open · drag or ← →" with a mouse and "Tap to open
  · swipe" on a touch screen. A phone's swipe and tap are unchanged, except that the book a
  swipe chooses now turns after its own 5-second hold, not after a second wait for the finger.
- **The bench reports every governor's first second.** The frame bench now reports each
  decorative governor's first-second samples, its p95 and any long animation frames that
  overlapped it, whether or not the governor stilled the layer. A first second is complete
  when its frame intervals add to a second, as the governor counts them. A governor whose
  region went away before a full second is reported as partial, with the span it covered
  and no p95, even one that left a single frame.

### Changed

- **The band's motion control says what it does.** From 600 px wide it prints its name
  beside the disc, "Stop motion" or "Start motion", and that printed name is also the name a
  screen reader announces. It is still the one saved preference for the whole site. The
  calibration plan proposed "Motion on" / "Motion off"; the control says what pressing it
  will do instead, because a button's visible words should be the name it is spoken by.
- **The Rack has its own Pause.** The Rack's button now reads "Pause" with a pause glyph and
  stops the Rack for this visit only, through a change of week and a trip to the Table and
  back; "Play" turns it again with a fresh hold, and a reload turns it too. Nothing is saved.
  With motion off for the site it reads "Start motion" and does what the band's
  control does. This amends the 13 Nov 2026 ruling that the app has one motion control: the
  band keeps the saved preference, the Rack gains a pause for the visit, and the preference
  overrides the pause: any change to it, made anywhere, lets the Rack turn again. A pointer resting on the Rack, a finger on it or keyboard focus inside
  it still make it wait.
- **The Rack loops and moves sooner.** It waits 4 seconds before its first turn (was 9) and
  holds each book 5 seconds (was 7), then turns from the last book back to the first for as
  long as it is on screen and the tab is visible. Choosing a book gives that book a fresh
  5-second hold.
- **The +5 sits in the wordmark.** The mark moved from the band's tools to beside the name,
  and it is drawn unframed. Both follow Beni's ruling of 7 Dec 2026, "Move it into the
  wordmark, without the framed-button box."; the boards set it, framed, at the end of the
  controls. It is a picture, not a control. While the band's fonts load, or
  where they are refused, the name and its strap keep to their one row beside it.
- **The Rack's markers name the day.** Each marker prints its Brooklyn weekday, MON to SUN,
  or REG for the Register, at 12 px with no squeeze, on the handoff's 34 × 22 face inside a
  44 × 44 target. The full name of the book is still what
  a screen reader announces.
- **Larger type.** No text is set under 12 px on Fixtures or the Table at any width. On a
  phone the fixture meta line and its score, the stadium clocks, the cover band, the book's
  date line and the Register's cells, its move arrows and form letters included, are 13 px
  or more. From 1024 px wide, reading and data text steps up about 2 px; labels stay as they
  are. At 360 px the band is 136 px tall, as its lines now wrap, and the pinned rows and the
  Table follow it. On a phone's shelf, the two words wider than a spine, READING and
  "matches", are narrowed only as far as each needs; a spine's title loses its end padding
  so that it stays inside the spine.
- **The evidence matrix covers wide desktops.** The two-app browser matrix runs at 1440 and
  1920 px as well, 144 cells in all.

### Fixed

- **Motion was easy to miss.** A Rack that made one slow pass and stopped, behind a control
  whose state had no visible words, read as a site with no motion at all. The changes above
  are the fix.
- **Small type on the phone and desktop alike.** Before, more than half the characters on
  Fixtures, in the Poster and in the Ledger, were set under 12 px, at 390 px and at 1440 px
  wide: 56–57% by the builder's run of the calibration plan's character-weighted scan, on
  `cabfd7d` for the week of Mon 16 Nov 2026. The Table had less small type, but still some.

### Deliberately not done

- **The frame governor is unchanged.** In the builder's bench runs, in headless Chrome on an
  Apple M4 Mac, the decorative layer stayed live in every run, with a first-second p95 of
  16.7–16.8 ms against the 17.5 ms budget, even with the CPU slowed six times. The startup
  stalls seen on a phone did not reproduce, so there was no cause to fix; the phone needs its
  own run.
- **Moments' own type.** Moments' pages keep their own stylesheets, and some of their text is
  still under 12 px. Only the band it shares with Fixtures and the Table changed there.

## [0.6.1] — 2026-12-06

Every pass of a Tier 3 review now ends its comment with a seat record, and a pinned elenchus reads the records back.

### Added

- **Seat records on Tier 3 reviews.** Each pass of the six-pass review now ends its pull-request
  comment with a seat record: a small JSON block saying which model and effort the seat was
  asked to run and which it observed, which commits it read and wrote, and what it found. The
  review skill says who posts which record, gives the command that validates one before it is
  posted, and says what each seat checks by hand because the tool does not. Tier 1 and Tier 2
  reads post none yet.
- **A pinned elenchus.** `tools/elenchus/` pins
  [elenchus](https://github.com/BeniCheni/elenchus), the controller that reads the records
  back, at one commit in a folder with its own manifest and lockfile, and `.elenchus.json`
  describes Kickoff's passes, vendors, models and efforts to it. Seats run its `status` and
  `check` by hand. The app, its tests, its build and CI do not install it.

### Changed

- **The sealed appendix arrives after the findings.** A cold reviewer writes its findings
  first and receives the builder's sealed claims as a second paste. On a Tier 3 pull request
  it reads the pull request's body and commit messages only after that. The review comment has
  a section for what each claim did when re-run.
- **The review skill says what starts it.** A headless `claude -p "/kickoff-pr-review <N>"`
  loads the skill as a typed command does. A prompt that asks a session to invoke it does not:
  the Skill tool refuses it.

### Deliberately not done

- No elenchus workflow and no elenchus gate on `main`. Nothing blocks a merge on a record;
  seats run `status` and `check` by hand and report what they print.
- Seat records on Tier 1 and Tier 2 reads. They wait for the design of that gate.
- `tools/elenchus/**` and `.elenchus.json` on the Tier 3 path list. They join it in the review
  loop's next pull request.
- Changes to elenchus itself. Where its `check` passes a record the skill does not, the skill
  says so and gives the seat a check to make by hand.
- The body-last lookup for any read but Pass 1 of the six-pass review.
- Anything in the app. Its only visible changes are the version in the header and in the
  Fixtures and Table footers, on both apps, and the version the Next app's `GET /api/snapshot`
  reports.

## [0.6.0] — 2026-12-05

Fergie Time's second edition: Fixtures and Table are rebuilt as a horror paperback imprint in which every matchday is a book, with both clocks on every row and one control that stops their motion.

### Added

- **The Poster's books.** In the Poster lens each day with fixtures is a book from Fergie Time
  Books, an imprint that never existed. Its cover carries a title and a tagline, which are
  fiction and marked ILLUSTRATIVE, over a date line that is not: the day, the match count and
  the first kickoff, or FULL TIME once every match that day has finished. Kickoffs the league
  has not set are counted in amber and never given a time.
- **The Rack.** The week's covers and the league table's cover stand on a carousel at the top
  of the Poster. It makes one pass by itself. It holds the cover it rests on for nine seconds,
  crosses to each next cover in 1.8 seconds and holds it for seven, then crosses back to its
  resting cover and stops. It waits while a pointer, a finger or keyboard focus is on it, and
  a Rack that holds only the Register stays still. A reader can swipe it, choose a book from
  its markers, or open the centre cover to read every fixture of that day. "Stop rotation"
  stops it.
- **Parts and the shelf.** Under the Rack each day is a numbered part. A day with six or more
  fixtures shows its first four and a "More stories" bar that counts the rest and shows them.
  The week ends on a shelf with one spine for each book and a link to the next week. A week
  with no fixtures gets a short cover that says when the next fixture is and links to its
  week.
- **The Register.** The Table has a cover, The Register, that names the league and "As of
  matchday N of M".
- **A motion control.** One button in the band reads "Stop motion" or "Start motion". It
  stops the Rack's rotation and every decorative effect on Fixtures and Table. The choice is
  kept in the browser under the key `kickoff-motion`. A device set to reduce motion starts
  with motion off when no choice is saved, and a saved choice is kept as it is. On such a
  device "Start motion" lasts for that visit and is not saved.
- **Photographs.** Generated photographs sit behind the covers, the part openers, the quiet
  week and the Register. Each is decorative, captioned ILLUSTRATIVE and named as generated in
  the page's foot, and no date, score or clock is part of a picture. A photograph that fails
  to load leaves flat black stock. The photographs carry their own licence notice, outside
  the MIT licence.
- **A decorative layer.** With motion on, the Rack's centre cover gets fog and a rift of light
  in its sky, a slow push-in on its photograph and one foil sweep across its title. In the
  dark theme a pool of torchlight rests on the Poster's next fixture and follows a pointer
  across its rows. Every effect is drawn around live text. The layer stops with the motion
  control, never starts on a device set to reduce motion, and turns itself off for the visit
  when the device cannot keep its frame rate. A browser that refuses WebGL shows the same
  page without the canvas effects.
- **The Ledger counts its week.** The Ledger closes on "END OF WEEK", the number of fixtures
  it lists and the count for each day, and each day says how many fixtures the filters hide,
  so a reader can tell whether the list is whole.
- For those who build Kickoff: a Claude Code session in this repository now starts with the
  result of the latest data sync, up to six working copies and, on a branch, the state of
  that branch's pull request.

### Changed

- **One band replaces the header, the tab row and the lens switch.** It holds the wordmark,
  the motion control, the theme button, the Poster and Ledger switch, the three tabs and a
  provenance line with the version, the fixture count and the sync time, on every page.
- **Every fixture row shows both clocks without being opened.** Brooklyn's time stands beside
  the stadium's on a 24-hour clock marked "local", for example "2:30 PM" and "20:30 local",
  with the competition and the venue. Rows no longer open. A kickoff the league has not set
  shows a dash and "kickoff time not yet set by the league", and a stadium whose zone is not
  known reads "local time not known". A postponed, cancelled, suspended or abandoned match
  keeps its place in the day and shows no clock. A match the snapshot still lists as
  scheduled reads KICKED OFF from its kickoff time, in both lenses, with its clocks and no
  score. A match left in play after its LIVE reading expires already read KICKED OFF, and
  keeps the score the snapshot recorded. On the Poster the next fixture to kick off, if the
  league has set its time, carries a NEXT pill.
- **The Poster no longer marks today.** No part carries a TODAY pill or a larger title for
  today. The Ledger keeps its TODAY mark, and the week row's Today control is in both lenses.
- **The Poster shows each day's opening rows, and the Ledger lists every fixture.** The Rack
  takes the place of the Poster's "Tonight's slate". A reader who wants the whole week in one
  list uses the Ledger, at `?lens=ledger`. The `?only=` filter and the `&date=` week anchor
  work in both lenses as before. Kickoff's own instructions now name the Ledger address for
  Step 0.
- **Filters and the week share one row.** "Filters" opens one panel of the fourteen
  competitions in three groups, each with "Hide all". A day whose fixtures are all hidden
  keeps its date line with "0 MATCHES" and the number hidden.
- **The footer says where the page came from.** Fixtures and Table each end on a short foot
  in place of the first edition's longer note. Each repeats the band's provenance line: the
  version, the fixture count and the sync time. Under it the Poster names its snapshot, reads
  "Times are Brooklyn unless marked local. Always verify in the book before staking." and
  says that its titles and taglines are ILLUSTRATIVE and, where it carries photographs, that
  they are generated. The Ledger keeps only "Always verify in the book before staking." The
  Table names ESPN's standings feed as its source and says how to read the form guide. When
  its cover shows a photograph it also says that the photograph is generated and that the
  cover's title and tagline are ILLUSTRATIVE.
- **Next up, on the Ledger,** shows the stadium's clock beside Brooklyn's on each card, and
  the four cards sit in two columns on a phone. With nothing to list it says which is true:
  the filters hide every upcoming fixture, or the snapshot has no more fixtures.
- **The Table.** The league picker is six tabs. The zone legend is a "Zones & key" bar that
  opens to explain the zone bands, the columns and how ties are broken. The next fixture
  shows both clocks, or in amber that the kickoff is not set. Form is drawn as pips, with a
  dot for an empty slot. A play-off place has a broken band in its destination's colour and
  a sure place a solid one. The chip beside a club with games in hand, such as "+1" or "+2",
  is larger and square-cornered. On a phone a row carries goals for and against under its
  goal difference, and opens to its wins, draws, losses and points per game on one line. The
  card it used to open to is gone, with its full club name, its sentence about the zone and
  "Played N of M". The Table no longer prints "synced Nh ago", because the band prints the
  sync time on every page.
- **The fonts come from the site itself.** The app asks no font host for anything. A page
  fetches a typeface's extended-Latin half only when it shows a character that needs it. The
  offline and single files carry their text faces inside them.
- **The staleness banner** is a flat plane under the band, amber from 24 hours and red from
  72. Its words are unchanged.
- **Moments** takes the band and the second edition's colours. Its layout, its player and its
  own motion setting are unchanged.
- The check run on each preview of the unreleased full-stack app now finds the Fixtures page
  by the week row's Previous button.
- The README's football pictures are from the v0.6.0 build.

### Fixed

- A saved Fixtures link to a week the data no longer covers says "outside the snapshot" in
  both lenses, instead of "no fixtures" for matches that were played, and the quiet week's
  cover makes no claim about days the snapshot never fetched.
- The form guide's loss marker meets the contrast floor. The first edition's white L on
  orange measured 3.87:1 against a floor of 4.5:1.
- Sync verification accepts a valid snapshot after the Champions League table becomes
  unavailable.
- Writing about the app outside its source no longer changes its stylesheet.
- The root tests clear the repository settings they inherit from Git, so what they write
  stays in their temporary repositories.

### Deliberately not done

- The Next.js cutover. v0.6.0 is still the Vite app on GitHub Pages. The full-stack app stays
  unreleased, and the cutover takes the minor after this one.
- Moments beyond the band and the colours. Its layout, type and player are as they were, and
  the band's motion control governs nothing on Moments in this release.
- Photographs and motion in the offline file and the single file. Both keep flat black stock,
  with no photograph, no canvas and no decorative motion, so that each stays one small file
  that opens from disk with no network. Their motion controls are shown and disabled. Nor
  do they carry the two display faces: a cover's title falls back to Georgia there, and the
  neon labels to the system's sans-serif.
- The rest of the drawn motion. The part openers' burst, the shelf's spine glitch and blood
  pool, and the richer crossing between covers are built and stay still in this release,
  after the phone sittings. Depth in the photographs waits for depth maps. Friday's lightning
  is a still by design.
- Holding two of the Rack's motions to the half-a-face flash mark: a swipe's release at
  desktop width in the light theme, and a cover crossing while the decorative layer is off
  (`docs/v0.2.6-ideas.md`, row 146).
- A smooth first frame on every phone. A cover crossing can still drop one frame as it starts
  (row 151), and on a slow start the decorative layer can turn itself off for the whole visit
  (row 152).
- A privacy page. The app now keeps one more value in the browser, `kickoff-motion`, beside
  the theme. The page that will say so waits with the rest of the parked Moments work.
- The glossary's entries for the second edition's words, such as "crossing" (row 150).
- Sorting the Table by wins, draws or losses. Those three headers are plain text, and the
  other six still sort.

## [0.5.5] — 2026-11-14

The clearing: the Broadcast lens, Where to Watch and the Monthly view are retired, and the fixtures start higher on the page.

### Changed

- The preview smoke's Fixtures landmark is now "Jump to today".
- The README's football pictures are from the v0.5.5 build.

### Removed

- The Broadcast lens and ticker. The lens switch now reads Poster, then Ledger, with one
  shared theme preference. Old Broadcast links open Poster and lose the retired parameter.
- Where to Watch, the expanded-row TV pill, and hand-maintained competition TV data.
- The Monthly calendar and Weekly / Monthly control. Fixtures use the weekly view;
  old `view` parameters are removed while competition filters and date pins keep working.

### Deliberately not done

- The Next.js cutover and the design overhaul. The clearing ships on its own, before both.
- Where the lens switch sits at 360 and 375 waits for the overhaul (ideas row 125).
- The second edition's look, tokens, type, photographs, motion, Rack, covers and NEXT pill.
  The next-fixture selection and row data markers remain for that later work.
- Step 0's move to Ledger, the Next.js cutover, and changes to Moments beyond retired lens
  references. Generated snapshots, sync scripts and historical design/proof records stay as-is.

## [0.5.4] — 2026-11-14

A match decided in extra time or on penalties is stored as its own final, so one such
result can no longer refuse the snapshot for every league.

### Changed

- A finished match shows an `AET` or `PENS` pill. The score is the one ESPN reports, which
  includes extra time and not the shootout. A penalty final follows that score with the
  shootout in brackets, for example 3–3 (2–4). The Broadcast ticker prints those same-day
  results under `AET` or `PENS`. It does not print them as `FT`. The form guide still
  counts only a full-time result.
- A correction of the shootout alone is an urgent result change. The sync log and the
  change digest show the old and new shootout beside the score. The sync PR summary still
  gives kinds and counts only.
- A change from one final status to another is urgent at any horizon, even when the score
  holds: a full-time 2–1 that ESPN corrects to 2–1 after extra time was not the 90-minute
  score. A first final is urgent only inside −6 h..+72 h of the sync, and quiet once
  kickoff is more than six hours past.
- Pass 1 in the README's seats is Claude Code on Fable 5.2, by Beni's ruling of 11 Nov 2026.

### Fixed

- `STATUS_FINAL_AET` and `STATUS_FINAL_PEN` no longer abort the fetch. They were left
  unmapped on purpose, and one of them inside the 30-day lookback refused every league,
  tables included. A final whose score or shootout is missing or malformed is still
  refused, and that still refuses the whole snapshot.
- A penalty final whose shootout is level is refused. The error names the event and
  both scores, and that refusal refuses the whole snapshot, as a malformed score does.

### Deliberately not done

- A 90-minute score derived from ESPN's scoring plays. That is ideas row 118. v0.5.4
  stores the score ESPN sends, which is the score when play ended.
- Containing an unknown status to its own competition. That is ideas row 119. One unmapped
  name still refuses the whole snapshot.
- `STATUS_SHOOTOUT`, which the 11 Nov 2026 receipts did not contain, and the names ESPN
  uses while a match is in extra time or a shootout, which were not captured.
- `STATUS_DELAYED`, `STATUS_FORFEIT` and `STATUS_RAIN_DELAY`.
- Inferring that a tie was level at 90 minutes, and any aggregate or advance field.
- The full-stack half stays unreleased until the cutover, planned as v0.6.0. The GitHub
  demo is the public app.

## [0.5.3] — 2026-10-27

The football app's last patch before the cutover: one suspended or abandoned match can no
longer freeze every league's table, and the sync is scheduled to check for changes hourly
through most of the day. Everything else in this build is groundwork readers don't see yet.

### Changed

- The scheduled sync keeps a four-times-a-day backbone and adds an hourly check across the
  rest of the day, every day (11:00–23:00 UTC, skipping the two backbone hours inside it).
  A quiet check is published only once the snapshot on `main` is 20 hours old; under that it
  fetches and stops. A real change still publishes through the same self-merging PR.
  GitHub's scheduler can still deliver those slots late.

- The README leads with the full-stack work that has landed since v0.5.2 (the Studio, the
  Next.js reader on a login-protected Vercel preview, CLIP similarity through pgvector, and
  the deployment pipeline), says plainly that the public site and the latest release are
  unchanged, and refreshes its numbers. `CONTRIBUTING.md` is gone: this is a one-owner repo
  built in public with agents, and its run commands and the generated-data merge-conflict
  recipe now live in `docs/ARCHITECTURE.md`. `web/README.md` corrects where Vercel's
  "include source files outside the Root Directory" setting lives, records the
  `repository_dispatch` switch the smoke test needs, and names migration `0005`. No code or
  interface readers see changed.

- Cinema now puts the playing frame above its cover; readers cannot reach Cinema until a
  Moments edition is published.

- A manual Moments observation runner records guarded stub evidence for the separately
  authorized provider visit. It does not publish an edition or change the deployed app.

- When a permission lapse removes the focused Moments control, focus moves to Enter Cinema
  on the stage, or Exit Cinema when a cover-only Cinema stays open. A control the lapse
  leaves connected keeps focus. Playback button labels stay on one line on phones. The
  production edition remains empty and the interface readers see is unchanged.

- The inactive Moments player now offers Play only with a current recorded embed permission;
  missing or lapsed permission keeps the selection link-only. A separate acceptance build
  exercises fictional selections without entering either production build. The production
  edition stays empty, requests nothing, and leaves the interface readers see unchanged.

- The Moments player, its Cinema surface and the YouTube adapter are in the code and
  inactive. With the empty production edition the player renders nothing and requests
  nothing, so the interface readers see is unchanged. Fixtures and Table carry one wrapper
  element and two data attributes more in their markup; their text, layout and URL state
  are what they were. The review of that landing made the inactive player keep navigation
  working before the provider reports ready, show its frame only on the selection the
  frame holds, return focus to a control that survives when Cinema closes, and end the
  recovery sentence after a title that has no mark of its own.

### Fixed

- A suspended or abandoned match is stored as its own status, with its own label, and it
  is urgent at any horizon. Its score is not stored as a full-time result, and its kickoff
  is not treated as a promise. One La Liga abandonment was aborting the whole snapshot, so
  every other league's table — including Arsenal's — stayed on the last green sync.

- The inactive Moments player carries a returning selection’s last-known position with its
  load (including a repeated Play before it settles), shows resume feedback only after a
  sample greater than zero, and explicitly sets its embed permissions and referrer policy. A
  player failure preserves the visit but clears active playback and returns Cinema to the
  stage. The first persisted reference write after an unreadable read explains replacement
  on every surface; stage keyboard return reaches Enter Cinema. The empty production edition
  still exposes none of these player controls.

- The authored Moments contract validates source identity, content, dated evidence,
  permissions, collection order and editorial cover choices, and rejects unknown authored
  fields while preserving the archived fixture projection. Production curation remains
  empty; the interface readers see is unchanged.

- Confined the inactive Moments visit owner's failure fallback to the Moments route,
  preserving shared navigation and other tabs if that owner fails. This records latent
  error isolation for future curation; the empty production edition gains no visible feature.

### Deliberately not done

- The full-stack half is in the tree and not released: the Studio, the Supabase catalog,
  Cloudflare R2 video, CLIP similarity through pgvector, and the Next.js reader on a
  sign-in-protected Vercel preview. It ships with the public cutover, planned as v0.6.0;
  until then the GitHub demo is the only public app.
- The Vercel preview's header also reads v0.5.3, because both apps render the same
  `package.json` version. None of the preview's Moments features is part of this release.
- The inactive Moments player in this build is the YouTube-linking one. Moments went
  generated-only on 12 Oct 2026 (`docs/moments-pivot-record.md`), so this player is never
  switched on; it is retired after the cutover rather than shipped.

## [0.5.2] — 2026-09-17

Hotfix to the hotfix: v0.5.1 kept sync alive after ESPN's date-range API broke, but its
efficiency trade-off ("lookback reduced from 30 days to today") deleted every past fixture and
result on the very next scheduled sync (PR #67) — the live site lost 30 days of history it used
to carry. This release restores the 30-day historical lookback while keeping v0.5.1's day-by-day
fetching, which is what the broken ESPN API actually requires; the two changes were never in
tension. The four ESPN codes removed in v0.5.1 (UEFA Super Cup, Community Shield, Trophée des
Champions, DFL-Supercup) are left removed — that part of v0.5.1 was a genuine 400-response
finding, not the source of the data loss.

### Fixed

- Default sync lookback window restored to 30 days back (was reduced to today-only in v0.5.1,
  which was never necessary for the day-by-day fetch fix and cost the app its recent fixture
  and result history on the next sync).

### Deliberately not done

- Re-adding the four ESPN codes removed in v0.5.1 (supercup/shield/tdc/dflsupercup). Those
  return 400 from ESPN's scoreboard API independent of the date-range/day-by-day question this
  release addresses; re-verifying them is separate work.
- Cross-provider validation. ESPN is the sole source; a second provider belongs in a later
  release.

## [0.5.1] — 2026-09-17

Hotfix: ESPN's scoreboard API broke on 2026-09-15, returning 400 for all date-range requests. This hotfix restores the sync workflow by switching from chunked 28-day date ranges to single-day fetching. Data is honest: four ESPN codes that return 400 (supercup/shield/tdc/dflsupercup) remove their espnCode field; two that still work (supercoppa/supercopa) keep theirs.

### Changed

- ESPN provider now fetches day-by-day instead of 28-day chunks (API change on 2026-09-15).
- Default sync lookback window reduced from 30 days to today (trade-off for daily API efficiency).
- Four non-working ESPN codes removed from competitions roster: UEFA Super Cup, Community Shield, Trophée des Champions, German Super Cup.

### Deliberately not done

- Historical lookback. The 30-day default is now today; re-running a full monthly backfill is a separate operation if needed.
- Cross-provider validation. ESPN is the sole source; a second provider belongs in a later release.

## [0.5.0] — 2026-09-12

The Champions League joins the schedule: 144 league-phase fixtures beside domestic rows, every European day carrying computed matchday provenance, stadium clocks that follow the venue with an honest unknown state, the 36-club league-phase table with contained sticky headers, and Moments as a curated, empty-first third tab outside the sync boundary. Built by Codex, reviewed cold by Claude, rebutted by Codex, synthesised by Claude, adjudicated by Beni.

### Added

- Moments becomes the third tab: an empty-first, hand-curated set of links to rights
  holders, validated against fixture facts and preserved outside the sync boundary.

- Each European matchday carries computed, absent or rescheduled provenance in all three
  fixture lenses; mixed days can show more than one matchday.

- The league-phase table groups its three outcome bands, with region headers that stick
  beneath the columns and release at their own band boundary on phones and desktop.

- Champions League fixtures and the 36-club league-phase table join ESPN sync, with eight
  matches per club and first-seen matchday baselines from UEFA's calendar. Reschedules keep
  their original baseline; a first sighting outside the windows stays unnumbered.

### Changed

- Fixture phase and season evidence is retained only for league-phase events; unused
  domestic season slugs no longer inflate the snapshot (PR #39, Pass 2).
- The sync can read an exported pre-merge baseline with `--baseline-dir` while regenerating
  conflicted snapshot files; round identity and validation survive the recovery.

- Fixture competition names use readable muted ink. Shared competition chips keep their
  hues, choose a readable foreground on filled states, and retain legible unselected text.

- A structurally ended league-phase table is omitted with an explicit report and metadata
  reason. Fetch failures and invalid entries still prevent every snapshot write.

### Fixed

- The publication gate's UCL layout tests use recorded standings when a live phase table
  has ended. Venue audits allow honest unknown clocks while retaining recorded mapping
  and domestic-clock checks, so these supported snapshots can pass verification.

- An extra child in ESPN's league-phase standings response no longer aborts the whole
  snapshot while the phase child is intact: the sync reads the child that carries the phase's
  name and logs the child count and selected name. During the phase, a missing or short
  phase child still aborts; malformed entries always abort (cold review of #39).

- Stadium clocks use the venue country and venue-id overrides, with an explicit unknown state
  instead of the viewer's clock. Zone changes are recorded in the sync report; unknown zones
  are counted. The workflow grammar is tested against the report printer.

### Deliberately not done

- Europa and Conference League screens, domestic matchday markers, opponents or strength-of-
  schedule lanes, a Results tab, new competition hues and in-app playback were not designed
  for this milestone.
- The broader competition-colour contrast inventory and a design-review skill stay open.
  The separate sync theme keeps its cadence, approval and merge policy; only the report
  grammar changes here.
- The competition chips were kept; the designer will re-mirror that treatment in Fergie Time.

## [0.4.1] — 2026-09-12

The small print tells the truth too: the deferred sync-review follow-ups now make urgent changes,
inverted results, hostile provider text and red delivery outcomes explicit.

### Changed

- A failed Pages dispatch now reports its delivery state and an earlier-merge recovery warns
  visibly rather than exiting silently.

### Fixed

- The write-path warning names an urgent change without falsely calling every correction an
  inside-72-hour move; inverted finished scores compare each team's goals, not its role.
- The sync PR body strips C0 controls except tab and newline, plus DEL, and separates its
  digest sentence from the last checklist item; CI pins the committed digest preamble.
- Red real runs classify exactly one outcome: `DATA FAILED`, `MERGE UNCONFIRMED`, or
  `DELIVERY FAILED`.

### Deliberately not done

- The schema-level R45 control-character refusal in `normalizeEvent` remains deferred to PR #39.

## [0.4.0] — 2026-09-11

The sync tells the whole truth: corrected scores and team identities are reported, quiet
checks publish verified freshness, and merged snapshots carry a change digest and request
Pages delivery. Built and rebutted by Codex, reviewed cold by Grok, synthesised by Claude,
ruled by Beni. Paper trail: `docs/v0.4.0-proposal.md`, `docs/v0.4.0-round-3-executive-brief.md`.

### Added

- Result corrections and provider team identity changes enter the report as urgent at any
  horizon inside the sync window; stable club renames are deduplicated per competition/team
  and never urgent.
- A generated digest retains the latest 30 change-bearing snapshot reports, with bounded
  excerpts and full-log links. An entry reaches main with its snapshot, without implying
  anyone read it.
- The UCL league-phase design cycle's record under `docs/` (#34): the brief archive and the
  canvas transcription, the Round 1 cold review, the Round 2 rebuttal, the Round 3 decision
  packet, technical resolution and rulings, and the two prompts the cycle produced, the VIP
  correction pass and the implementation brief for "Kickoff learns the European week". Docs
  only; the app is unchanged. Reviewed cold by Claude, rebutted by Codex, resolved by Claude,
  ruled by Beni.

### Changed

- Successful quiet checks publish the validated fixture/meta/standings snapshot through
  the same required PR check as change-bearing runs. Quiet commits say `sync: verified
  unchanged`; all snapshot commits carry the full report line.
- Real workflow publication runs only on main; feature-branch dispatches use dry-run mode.

### Fixed

- Automatic sync merges explicitly request a Pages deployment after the expected PR head
  is observed merged. The next real sync retries missed main delivery. A timeout or rejected
  dispatch fails visibly; a deployment request is never reported as a completed deploy.
- Legacy failed-standings reports cannot publish a fresh stamp. Provider text is indented
  as code in reports and the digest, so embedded Markdown fences cannot escape it; the
  digest also strips control characters, the PR body does not yet (`docs/v0.2.6-ideas.md`
  row 45).

### Deliberately not done

- No cron change, restored manual hold, dependency, secret or extra token permission.
- The European week remains v0.5.0 / PR #39 and ships second, by Beni's ruling. Its chips
  stay, with the designer's re-mirror after release.
- Missing-score/time-confidence provider policies and an in-app failure reader remain
  deferred. Real quiet-run publication and Pages delivery still require post-merge proof.
- The review's four small follow-ups — the write path's "inside 72h" line on any-horizon
  corrections, a result compared across inverted roles, control characters in the PR body,
  and the digest line joining the last checklist item — go to a patch, not this release
  (`docs/v0.2.6-ideas.md` rows 43–46).

## [0.3.2] — 2026-09-09

The sync's verify step survives a live match. Paper trail: `docs/v0.3.2-fast-track-brief.md`; Beni's rulings, 8–9 Sep 2026: v0.3.2, fast-track, fix the handles now.

### Changed

- `/kickoff-pr-review` §4 and `browser-matrix.md` no longer claim the snapshot holds zero
  in-play fixtures: a test that mutates a real-snapshot row must scope every query to that row
  and must not pick its rows by `status` or `result`; fabricated-fixture unit tests remain the
  durable coverage (#33).
- The pipeline skill is named by its live handle, `/anthropic-skills:football-soccer-deity`, in
  `/kickoff-pr-review`'s Pass 0 row (was `…football-soccer-god`) and in `CLAUDE.md` (was
  `/beni-betting-pipeline`, the skill's name until 7 Sep 2026). Archived `docs/` keep the names
  they were written under (#33).

### Fixed

- **The sync's own verify step no longer fails during a live match** (#33).
  `tests/dom/designCycle.test.tsx` mutated one snapshot fixture to `in_play` and then asked the
  whole document for `LIVE`; a snapshot that already carried a genuine live match rendered two
  pills and the query threw "Found multiple elements". The 20:00Z scheduled sync on 7 Sep (run
  34157750491) fetched cleanly and failed exactly that way — six tests red, no commit, no PR —
  leaving `main`'s snapshot at 00:02Z through all of Monday's matches. Every LIVE / KICKED OFF
  assertion is now scoped to the mutated fixture's own row, resolved by its accessible name, and
  a new case renders two in-play rows on one kickoff: the document-wide query still throws, the
  scoped one picks each row. `docs/v0.2.6-ideas.md` row 28; the "zero in-play fixtures"
  assumption is struck from `browser-matrix.md` and `/kickoff-pr-review` §4.

### Deliberately not done

- **A `FIXTURES` mock for the designCycle file.** The scoped queries and a date-fixed input close row 28 without one; a mock in that file would take the six real-snapshot tests and the ticker tests with it.
- **The browser matrix.** No `src/` or `index.css` change; the smoke pass at 390 and 1000 px is what the method owes a test-and-docs diff.
- **Auto-merged sync PRs still do not reach Pages.** Row 29; a workflow change, its own PR.

## [0.3.1] — 2026-09-08

The Table tells the time like every other lens, and the scheduled sync stopped asking
permission. Paper trail: `docs/pr30-pass-2.5-executive-brief.md` and
`docs/pr30-pass-3-adjudication-prompt.md`; Beni's rulings, 8 Sep 2026: keep / now /
released / accept.

### Changed

- **Every successful change-bearing sync PR merges itself once `verify` is green** (#28) —
  urgent lines included. `mergeVerdict` still prints `merge=auto|hold`, but the verdict is a
  reader-facing signal in the report, not a gate: the rulesets' required `verify` check is now
  the only thing between a generated snapshot and `main`.
- `hold: human` is a dead label. The workflow neither writes nor reads it, and PR #27 merged
  carrying it. Six places had still described a PR that waits for a human — the sync PR body,
  the dry-run summary, the sync report's own wording, `docs/HONESTY.md`, `docs/ARCHITECTURE.md`
  and `/kickoff-pr-review` — and all six now say what actually happens (#29).
- The Step 0 contract with the betting track is narrower and stated louder: a merged sync PR is
  not evidence that anyone read it. Re-read the app and verify every moved line at its source.

### Fixed

- **The Table's NEXT lane tells the time the way every other lens does** (#30). It gated on the
  Brooklyn calendar date and never received an instant, so on 7 Sep it advertised
  `NEXT · Mon · CEL (H) · 1:00 PM EDT` for Getafe through the whole of Getafe–Celta while the
  heroes had already dropped the match. `tableFor` now takes the app's instant — and never reads
  the clock itself — and splits the lane in two: `next`, still to kick off on the shared gate, and
  `underway`, a fixture whose league-set kickoff has passed while the snapshot still says
  `scheduled`, rendered **KICKED OFF** — the word v0.3.0 gave to "kicked off, outcome unknown to
  this snapshot" — in all three table layouts and in the row's accessible name. The match
  underway outranks the club's following fixture in every layout, so opponent and state never
  come from two different matches; it is the club's *most recent* such match, not the oldest a
  sync outage left unresolved; and it stays until a sync resolves it. A placeholder still retires
  by its Brooklyn date, never its UTC one.

### Removed

- `issues: write` from `sync.yml`'s token, and the label read-and-clear it existed for (#29).
  Two failure paths that could stall a sync run went with it.

### Deliberately not done

- **A replacement pause.** Closing a sync PR stops that PR and nothing else: the next run
  rebuilds the same diff and opens a new one, so a close buys one cron interval. The only
  durable stops are repo-level — "Allow auto-merge" off, or the workflow disabled — and they
  stop every PR, not the one in question. A per-PR pause that survives the next run is
  `docs/v0.2.6-ideas.md` row 24. Nothing here pretends to be one.
- **"Both" in the NEXT lane.** While a club's match is underway the lane shows that match,
  and the club's genuine next fixture is not in the column until a sync resolves it. Both
  vendors of the 360 prefer "Both, next first" as the end state; it needs a design pass
  against the desktop grid's 773 px minimum in a 740 px container, implementation,
  regression coverage and a fresh review — `docs/v0.2.6-ideas.md` row 26. Beni's ruling:
  ship now, design after.
- **The card heading.** The expanded mobile card still says "Current league match" above
  KICKED OFF; Beni kept it. The accessible name already says `Kicked off`; if the heading
  ever changes, the label follows for parity.
- **An expiry for `underway`.** KICKED OFF is the state LIVE expires *into* and does not
  itself expire, on the Table as in the Fixtures rows. Decision A, accepted.
- **The Fixtures lens's own third state.** A `scheduled` row past its kickoff still shows a
  bare kickoff time with no pill while the Table beside it says KICKED OFF. Designer's row —
  `docs/v0.2.6-ideas.md` row 25.
- **A formatter.** `verify` runs typecheck, tests and build; nothing checks whitespace.
  Row 27.
- **The sync's own verify step during a live match.** `tests/dom/designCycle.test.tsx`
  queries LIVE unscoped and throws when the snapshot carries a genuine `in_play` row; the
  20:00Z sync on 7 Sep was the first red `sync.yml` run in 39. One-file hotfix, its own PR —
  row 28.
- **Auto-merged sync PRs do not redeploy Pages.** PR #31, the first sync PR the bot merged
  itself, landed on `main` at 00:31Z on 8 Sep and no Pages run followed: a push made with the
  workflow's own token does not trigger `pages.yml`, so the public demo stays at the last
  human merge until someone redeploys by hand. A workflow change, its own PR — row 29.

## [0.3.0] — 2026-09-06

Snapshot states say what is known. Paper trail: `docs/design-cycle-proposal.md`.

### Added

- A hollow **KICKED OFF** pill after the existing four-hour LIVE window, using the shared
  clock and selector in all three lenses and both calendar views. Snapshot scores stay pitch.
- Approximate NEXT: the earliest Brooklyn date can be TBC; multiple placeholders are counted,
  mixed dates name the TBC remainder. An empty marquee keeps its strip and snapshot-window
  provenance, without animation or a pause control.

### Changed

- `/kickoff-pr-review` orchestrates the six-pass 360 cycle (Pass 0 brief, 1 cold review,
  1.5 rebuttal brief, 2 rebuttal, 2.5 synthesis and Executive Summary Brief, 3 adjudication)
  with a `--pass` selector and a Pass 2.5 merge gate: a release, a numbering fork, a contested
  finding or a touched sync gate escalates to Beni; everything else may merge itself once
  `verify` is green. Beni's design, first run end-to-end on this PR.

### Fixed

- Text-safe floodlight and accent variants, muted text in both themes, the LIVE fill's
  white-text pairing, FT text, and hollow POSTPONED/CANCELLED pills. Includes Table's
  negative values on its hover ground and the actual 72h banner tint.
- Retired standings-failure hold descriptions and the adjudicated failed-sync-reader candidate.
  The wanted generated-prompt formatting paragraph is carried into the project instructions.
- NEXT provenance survives beside LIVE/FT at the window tail; the marquee and glow share
  the earliest eligible date and the heroes' still-to-kick-off gate. Contrast assertions read
  token/component alphas and guard the dark-tint text inventory.
- The empty marquee's static line is a named region (`role="region"`, "Ticker"): Chrome's
  accessibility tree had exposed the Tab stop as a nameless generic. Found by the PR #26 Pass 1
  review; the DOM test asserts the name.

### Deliberately not done

- No competition-color repaint, FixtureRow em-dash migration, ticker filter change, speed
  redesign or nonempty reduced-motion pause-control change. No provider/sync/auto-merge behavior changes.
- The app still ticks in minutes; stale status appears on the first tick past four hours.
  Empty marquee copy stays one line and can require horizontal panning on narrow screens.
- No new row-age line or final-score inference. The in-product failure reader remains deferred
  under `docs/v0.2.6-ideas.md` row 15. The hollow status grammar returns to the designer.
- **The train slides again.** This release takes v0.3.0, so the sync theme becomes v0.4.0 —
  Beni's call, 6 Sep 2026. Prior sections' sentences naming v0.3.0 stay as written, superseded
  here, the way **`[0.2.3]`** superseded **`[0.2.2]`**. Merge and annotated tag remain Beni's acts.

## [0.2.5] — 2026-09-05

The resilience patch: a sync publishes only a complete authoritative snapshot, and a failed
view has a way back. Paper trail: `docs/v0.2.5-proposal.md`.

### Added

- A render-error boundary below the persistent header and navigation, with **Reload** and
  **Reset view**. Changing tab or lens starts a fresh view. Errors during snapshot module
  import, before React mounts, remain outside this boundary.
- DOM coverage for recovery, URL normalization and OS theme changes, plus provider and sync
  integration tests that verify rejection before snapshot writes.

### Changed

- **Fixtures + standings form one authoritative snapshot boundary.** Both must fetch and
  validate successfully before publication; either failing aborts with exit 2. A standings
  outage intentionally delays otherwise valid fixture updates. Future ancillary datasets
  do not join this boundary automatically.
- Theme boot is a classic inline head script generated from the shared theme decision.
  Unset preferences follow OS changes during the session; explicit choices retain priority,
  including when storage is blocked. Broadcast retains its separate memory and dark default.

### Fixed

- Malformed provider events and standings entries now fail loudly with competition, available
  identity and a reason. A missing event ID cannot become the string `"undefined"` or disappear
  during deduplication; enough other valid rows no longer excuse a malformed standings row.
- Sync window edges use Brooklyn dates, matching the provider's Eastern date range.
- URL codecs and setters retain stable references; Back reads fresh date defaults. Owned
  parameters normalize on load, unknown parameters and hashes survive, and `?date=<today>`
  becomes unpinned as specified.
- Poster day headers name the `N TBC` fixtures their first-kickoff time cannot describe.
  NEXT gains a day/date qualifier for a later Brooklyn day. Hero clocks consume structured
  formatter parts, and the shared Poster day title lives in the time library.

### Deliberately not done

- No data refresh, dependency addition, Playwright, palette repaint, stale-LIVE design,
  marquee-speed change or reduced-motion-control redesign. The hero's TBC segment already
  shipped in v0.2.2 and remains covered by its original assertions.
- Missing `timeValid` still implies an exact time; null scores still coerce to zero in the
  provider mapper. These reproduced audit findings are explicit follow-up candidates in
  `docs/v0.2.6-ideas.md`, not silently folded into this patch.
- No result/name diff expansion, stamp-only sync, hold-history or auto-merge sequencing work;
  the v0.3.0 scope remains separate. Beni alone merges, tags and changes repository rulesets.

## [0.2.4] — 2026-09-05

Tests reach the wiring: a jsdom project beside the node suite, so the component seam every
browser-found bug in this repo has lived in — the re-anchor effect, the clock's React glue,
StrictMode's double subscribe, `useUrlState`'s popstate — is unit-tested for the first time.
Nothing in the app changes. Paper trail: `docs/v0.2.4-proposal.md`.

### Added
- **Two vitest projects under one `npm test`.** `node` is the pure layer, exactly what ran
  before, with `tests/dom` excluded outright; `dom` runs everything under `tests/dom/`
  (`.test.ts` or `.test.tsx`) under jsdom + Testing Library, inheriting the root config so the
  header's version string and the React plugin reach the components. A guard test in that
  directory fails loudly under node if the routing ever regresses.
  `tsconfig.test-dom.json` types the DOM tests; `tsconfig.node.json` excludes them and stays
  green on its own, which was the train table's acceptance line.
- **The rig** (`tests/dom/rig.ts`): five affordances with a test each, built so the resilience
  patch extends them instead of inventing them — drive the app's own clock store with fake
  timers and a focus catch-up; URL state through `replaceState` and a synthetic `PopStateEvent`;
  StrictMode's double effect and double subscribe, with the clock's subscriber count returning
  to what it was; a stubbed `matchMedia` and a `localStorage` that throws; a deliberate throw
  under a boundary with React's error report contained to the one test.
- **The two bugs that motivated the rig, as tests that fail against their pre-fix logic.** The
  `?date=` crash (v0.1.0 review) reproduces as `RangeError: Invalid time value` with the
  shape-only decoder re-applied; the pinned-date rollover (v0.2.0 review) reproduces as a
  `?date=2026-09-12` pin dropped at midnight with the old "anchor equals the day that ended"
  condition re-introduced. Both runs are quoted in the proposal, red then green, beside the
  deliberate red (three tests in two files saw one missing line in App's theme effect).
- Dev dependencies, each with its reason in the proposal: `jsdom` 30.0.1,
  `@testing-library/react` 16.3.3, `@testing-library/dom` 10.4.1 (RTL's explicit peer). Not
  `jest-dom`: every assertion here reads a string or a boolean the DOM already exposes.
- **A Node floor, written down.** jsdom 30 needs Node `^22.22.2 || ^24.15.0 || >=26.0.0`, and
  `package.json` `engines` now says so. npm warns on an older Node and installs anyway — a
  signpost, not a gate. CI runs Node 24; `CONTRIBUTING.md` names the floor.

### Changed
- **`/beni-pr-review` is now `/kickoff-pr-review`** (`.claude/skills/kickoff-pr-review/`).
  Beni's call, 5 Sep 2026: drop the personal nickname, and let the command name map back to the
  repo. Moved with `git mv` before any content edit, so `git log --follow` keeps the file's
  history. The archived `docs/` files and the released sections below keep the old name on
  purpose — they record what was decided when; two dated notes point forward.
- **The review skill's gate announces itself first and hands over last.** From a retro on why
  PRs #18 and #19 needed Beni's hand (both correctly: a release, and the bot's held sync PR):
  §0 now detects a release in the first read and says what a held `sync/scheduled` PR *is* — a
  Step 0 re-verification trigger, cleared by Beni alone; §7 names Beni as the one who merges
  and tags every release; and a new final step ends every release review with a paste-ready
  handoff block — squash message, tag line, push, pull, the three green commands.
- **The front door gets its voice back.** `README.md`, `CONTRIBUTING.md` and `docs/README.md`
  say what they already said, louder: a text banner under the README's badges, the 23 Aug 2026
  audit re-set as a betting slip in place of its four bullets (the same four facts, the same
  about-twenty count — the receipt line says `ABOUT 20`), one emoji per H2 as an icon system
  that means the same thing in every file, a mood icon per lens row, and connective prose with
  more football in it. No fact, command, path, threshold or version string moves; nothing
  under `src/` moves; `docs/HONESTY.md` and `docs/ARCHITECTURE.md` keep their quieter register
  on purpose — the front door shouts, the workshop does not. Rode this release, as its own
  text said it would.
- `vite.config.ts` imports `package.json` with `with { type: 'json' }`, retiring a Vite
  config-loader warning that the second test project had tripled.

### Deliberately not done
- **No app behaviour.** The rig found no new bug; the three observations it made are in the
  proposal, each already on `docs/v0.3.0-ideas.md` (row 7) or by design in `clock.ts`.
- **The browser matrix is not retired.** jsdom covers wiring — effects, subscriptions, URL,
  storage — not layout, not contrast, not `scrollWidth === innerWidth`, not what a real engine
  does with the marquee. `CLAUDE.md`'s verification discipline and the review skill's §4 stand.
- **No Playwright** — settled in `docs/v0.2.1-proposal.md`; the matrix lives as snippets in the
  review skill's `browser-matrix.md`.
- **The archives keep `/beni-pr-review`.** Six `docs/` files and three released sections; a
  find-and-replace would retcon the paper trail.
- **`jest-dom`, `user-event`, a `main.tsx` boot test** — reasons in the proposal. The
  `LensSwitcher` arrow-key contract is the first test that will want `user-event`; row 12
  replaces the boot before it is worth testing.
- **Rows 6, 7, 8, 12, 13a–d and one third of 11** — v0.2.5, the resilience patch, which the
  proposal reports splits cleanly along the sync/app seam should Beni want v0.2.5 + v0.2.6.
  **Rows 3, 4, 10** and the rest of 11 — the design cycle. **Rows 1, 2** — v0.3.0. The rest
  unscheduled.

## [0.2.3] — 2026-09-04

A hotfix: the workflows run on Node 24 actions, so no run warns any more that Node 20 is
deprecated. Nothing in the app changes.

### Changed
- **Every first-party action moved to its Node 24 major:** `actions/checkout@v7`,
  `actions/setup-node@v7`, `actions/configure-pages@v6`, `actions/upload-pages-artifact@v5`,
  `actions/deploy-pages@v5`. The Node 20 majors still ran, but the runner forced them onto
  Node 24 and said so on every job ("Node 20 is being deprecated … forced to run on Node.js
  24"). Across the majors crossed, the release notes carry two behavioural changes and neither
  reaches this repo: setup-node's caching became npm-only with auto-detection (`cache: npm` is
  named explicitly here), and upload-pages-artifact stopped including dotfiles in the artifact
  (`dist/` has none). checkout v7 blocks fork checkouts under `pull_request_target` and
  `workflow_run`, neither of which any workflow here uses.

### Fixed
- `pages.yml`'s header said the deploy step fails until the Pages source is flipped. The first
  run on `main` showed what actually happens: the `build` job fails at `configure-pages` ("Get
  Pages site failed … Not Found") and `deploy` is skipped. The comment now says so, and records
  that the source was flipped on 4 Sep 2026 — the demo at `https://benicheni.github.io/kickoff/`
  has been live since the re-run of that first deploy (nine seconds, "Reported success!").

### Deliberately not done
- **The numbering, again.** This hotfix took v0.2.3, so the train slides a second time: the
  jsdom rig is **v0.2.4**, the resilience patch **v0.2.5** (still free to split into v0.2.5 +
  v0.2.6), v0.3.0 unchanged — Beni's call, 4 Sep 2026. `[0.2.2]`'s sentences naming v0.2.3 and
  v0.2.4 stay as written, superseded here, the way `[0.2.2]` superseded `[0.2.1]`.
- **Pinning actions by commit SHA** instead of major tag. Majors, as before: a supply-chain
  policy is a decision for a proposal, not a hotfix.
- **`deploy-pages`'s own `punycode` DeprecationWarning** under Node 24 — the action's bundled
  dependency, not ours; whether v5 still prints it is known only after this lands and the
  first deploy runs.

## [0.2.2] — 2026-09-04

The front door: everything a first-time visitor meets — the lens the app opens on, a hero that
tells the time, an address to reach it at, a README that talks you into cloning it — plus a
sync that finally stops knocking with news nobody needs to read. Paper trail:
`docs/v0.2.2-proposal.md`.

### Added
- **The app has an address.** `.github/workflows/pages.yml` deploys `dist/` to GitHub Pages
  on every push to `main`, so the demo at `https://benicheni.github.io/kickoff/` is a
  point-in-time build redeployed within minutes of a merge — a sync that merges itself is live
  before Beni has read the notification. No code change: the build was already relative. Needs
  the repo's Pages source set to GitHub Actions.
- **The sync merges its own boring news.** `mergeVerdict` in `scripts/diff.ts` decides, in
  one pure function with a test per branch, whether the PR a run opens may merge itself: held
  for a human when anything is urgent (inside −6 h..+72 h, or a postponement/cancellation at
  any horizon), when any `DISAPPEARED` or `HOME_AWAY_INVERTED` line appears at any horizon, or
  when the standings fetch failed; auto otherwise. The verdict rides the report line as
  `merge=auto|hold` — pinned verbatim in the test, matched by `sync.yml`'s regex — and the
  workflow only obeys it: `gh pr merge --squash --auto` behind the required `verify` check, or
  a sticky `hold: human` label plus a disarmed auto-merge that no later, quieter run may
  re-arm. A held PR stays held until a human merges it or removes the label. Needs the repo's
  "Allow auto-merge" setting on; until then the run warns and leaves the PR open.
- **The docs.** `CONTRIBUTING.md` (how to run it, the honesty rules as contribution rules, what
  a good PR looks like, why the commits are authored by Claude), `SECURITY.md`,
  `docs/HONESTY.md` (the house rules as a first-class page), `docs/ARCHITECTURE.md` (the data
  flow ESPN → app, where the pure layer ends), `docs/README.md` (an index of the paper trail),
  a pull-request template and three issue templates — including one for wrong fixture data,
  this repo's signature issue type. The six-combo screenshot matrix recaptured at v0.2.2 into
  `docs/screenshots/v0.2.2/`.
- A `kickoff-dev-worktree` launch configuration on port 5174, so a worktree session's dev
  server does not collide with the main checkout's.

### Changed
- **Poster is the default lens.** A URL without `?lens=` opens Poster; `?lens=ledger` is now
  the value that gets written down, with a round-trip test for exactly that. The pill order
  keeps its loudness gradient (Ledger, Poster, Broadcast) — Poster simply starts filled — and
  theme defaults do not move: Poster shares the non-Broadcast theme key with Ledger, as it
  always has. **Accepted cost:** every previously shared link without `?lens=` now means
  Poster.
- **The sync runs every three hours as scheduled** — `23 1,4,7,10,13,16,19,22 * * *`, up from
  twice a day, keeping midnight and noon ET in the set. *As scheduled* is the honest phrase:
  GitHub's cron ran three to four and a half hours late on every real run so far, so eight
  runs a day is what is asked for, not what is promised. The minute moved off the top of the
  hour on GitHub's own advice.
- **The Step 0 contract with the betting pipeline** (`CLAUDE.md`, "Scheduled sync"): every
  sync PR *left open for you* is a re-verification trigger; the ones that merged themselves
  moved no known fixture inside 72 hours and carried nothing that vanished and nothing
  inverted. What can still ride an auto-merge unread is named there — a `NEW` fixture inside
  the window, a result correction or a rename, a move further than 72 hours out — so Step 0
  keeps re-reading the app for every open position. Before this release every sync PR was a
  trigger.
- `README.md` rewritten around three moments — the hook, the try, the contribute — with the
  long honesty section, the map and the ESPN traps moved to their own pages, the emoji budget
  cut to one, and a "where to start" list that names only unclaimed work.
- `docs/v0.3.0-ideas.md`: row 3 struck through (shipped here); row 2 annotated (its urgency
  half shipped here, its `changed=false` half stays v0.3.0); row 5 carries its new number;
  row 15 added — a docsite, decided and deferred with its trigger.

### Fixed
- **Poster's hero contradicted Ledger's, live, once a minute.** `TonightSlate` never read a
  clock: it filtered by status, so a scheduled fixture sat in "N REMAINING" after its kickoff
  and a snapshot `in_play` counted as remaining from the start, while the Next-up strip
  dropped both at the kickoff minute. Now one pure gate, `stillToKickOff`, decides "not yet
  kicked off" for both heroes, and one pure planner, `planSlate`, decides what Poster shows.
  A fixture leaves the slate at its kickoff minute in the same tick Next-up drops it; the
  "nothing left today" flip fires at the last kickoff, not at the next snapshot; a placeholder
  time is still trusted only to the day. Browser-proved with the clock driven through all
  three instants.
- **Poster's hero could show "No upcoming fixtures" with a matchday waiting behind it**
  (found in review, on fabricated fixtures). The next matchday was the next date with a
  fixture of *any* status, so a date holding only a postponed or cancelled fixture produced
  an empty slate. `nextMatchday` now counts scheduled fixtures only, and a non-null date
  always comes with a non-empty slate. Pre-existing; latent until the snapshot holds a
  postponement.
- **The hero's count could outrun its FIRST/LAST range** (review). A slate with a
  placeholder read `3 REMAINING · FIRST … · LAST …` over a range that covered two; the
  sub-line now names the gap — `3 REMAINING · 1 TBC · FIRST … · LAST …`, and an all-TBC
  slate `1 REMAINING · 1 TBC`.
- **Two fail-open seams in the sync workflow's merge-verdict step** (review). A swallowed
  `--disable-auto` error could announce a hold while an earlier run's auto-merge stayed
  armed; a failed label read counted as "no label" and armed auto-merge on a held PR. The
  disarm is now its own step, run *before* the held `verify` run is approved, and reads the
  state back — a PR still armed fails the job with verify unapproved, so GitHub cannot merge
  it; a failed label read fails the step before anything is armed. Proved by running the
  step text under a fake `gh` (16 checks) and `gh pr merge --auto` against a blocked probe
  PR with the setting off ("Auto merge is not allowed for this repository", nothing merged).
- **`pages.yml` no longer cancels a deploy in flight** (review): GitHub's own Pages starter
  sets `cancel-in-progress: false` so a production deployment completes; ordering holds
  without cancelling.
- **The report-line regex is read from `sync.yml` by the test**, not mirrored, so the pin
  and the workflow cannot drift apart (review).
- **Doc claims a review could falsify, corrected** (review): the Step 0 contract's "carried
  nothing inside 72 hours" (see Changed); `date_only` is not a `timeConfidence` value (the
  enum is `tbd`); two of Rayo Vallecano's twelve home fixtures carry Leganés's ground, not
  all; Dependabot alerts are off, and `SECURITY.md` now says so.

### Deliberately not done
- **The numbering.** This release was inserted ahead of the jsdom rig, so the train slides one
  number: the rig is v0.2.3, the resilience patch v0.2.4, v0.3.0 unchanged. `[0.2.1]`'s
  sentence "wait for v0.2.3, behind the jsdom rig (v0.2.2)" stays as written — true for what
  0.2.1 planned, superseded here — and `docs/v0.2.1-proposal.md`'s train table carries a
  dated note rather than a rewrite.
- **The jsdom component rig** — v0.2.3. Consequence, named: the lens default and the hero's
  clock ship browser-verified, not unit-tested at the component seam, which is the exact class
  the rig exists for.
- **Row 4's stale-LIVE pill**, row 10's palette AA debts, row 11's marquee speed and
  reduced-motion control — the design cycle, not a build guess.
- **Row 1** (`RESULT_CHANGED` / `TEAM_RENAMED`) and **row 2's `changed=false` stamp-only
  auto-merge** — v0.3.0. Row 1 is not a prerequisite for the urgency gate shipped here (a
  result correction or a rename is invisible to the diff engine whether or not the PR merges
  itself, so this release widens no hole); it is a prerequisite for row 2. And so the
  staleness banner still goes amber through an international break — more frequent syncing
  does not change what it measures, and its thresholds were not tightened to compensate.
- **Normalize-on-load** (stripping a redundant `?lens=poster` from the address bar) — row 7's
  `canonicalSearch()`, v0.2.4 with the rest of `useUrlState`. Not half-built here.
- **A docsite** — deferred with a trigger (`docs/v0.3.0-ideas.md` row 15): VitePress, under a
  path of the Pages workflow, once the reader-facing set passes roughly six pages.
- **Aged-out urgency** is presented to a human as a non-urgent line inside a held PR, never
  merged by the bot — the label says the PR was flagged, not which line did the flagging.
  Accepted; the run history is the recourse.
- **Row 14's portable `/beni-pr-review`** — a separate deliverable. **Row 13(e)**, the inert
  `Default` ruleset — still Beni's click, still not a PR.

## [0.2.1] — 2026-09-03

The review becomes a command: the adversarial pass that hardened v0.1.0 and v0.2.0 is now a
repo skill, the sync PR's held check approves itself, and how a release gets scoped is written
down. Paper trail: `docs/v0.2.1-proposal.md`, which also plans the rest of the v0.2.x train
and the v0.3.0 minor.

### Added
- **`/beni-pr-review`** (`.claude/skills/beni-pr-review/`): prompt-ladder step 4 as a command
  instead of a prompt retyped per release. Read order and precedence, a real-numbers baseline,
  hunt classes chosen by what the diff touches, a browser pass scoped to the diff (the full
  360/375/390/~1000 matrix when `src/` or `index.css` moved, a smoke pass for docs and
  tooling), the fix policy, the one-comment shape, the sealed appendix. It forbids
  `npm run sync` during a review — a data refresh is not a release. This release's own review
  was its first live run — on the branch, before a PR existed, which is why it now takes a
  branch name too — with one deviation on the record: three of six cold reviewers died on a
  usage limit and their classes (data honesty, theme, absolute words) were covered by the
  author, then read cold in the PR #13 review. What this is, and is not: a Claude Code
  *project* skill — it runs only with this repo checked out, a human types it
  (`disable-model-invocation`), and its hunt classes are Kickoff's. A portable, account-level
  `/beni-pr-review` for generic PR work across Claude Code, Claude Design, Cowork and Chat is
  a separate deliverable, not a later version of this file.
- `CLAUDE.md`'s "Release management" section: the four sources that together say what has
  shipped, patch vs minor as this repo has actually used them, the CHANGELOG as a product
  surface, and the rule that numbering forks go to Beni. Written by the PM session; the claims
  the audit and the review found false or unbounded were corrected in the same release
  (Changed, below).
- The release plan for the whole train — three patches, then v0.3.0 — with every open ideas
  row either in a named release or deferred with a reason, in the proposal.
- The two `docs/v0.2.x-*` prompt archives that scoped this train.

### Changed
- `CLAUDE.md`: the version string lives in seven places, not four; ideas rows are renumbered
  across files, so name the file when citing one; "Deliberately not done" is the convention
  from v0.2.0 on, not "every section so far"; `[Unreleased]` is dated to PR #11 rather than
  described as long-standing; the browser matrix is 360/375/390/~1000 and is scoped to
  whether `src/` changed; `&date=` is a week anchor, not a filter; "user-visible" in the patch
  rule means the deployed app's users, so a new command is still a patch; `git tag` as a
  ground-truth source starts at v0.2.0. README's roadmap pointer now names
  `docs/v0.3.0-ideas.md`, the current list — it had gone stale in the squash that created it —
  and its "How this repo is actually built" paragraph no longer claims every cycle archived
  all four ladder documents (v0.1.0's has no proposal, v0.2.0's no design brief or build spec).
- `docs/v0.3.0-ideas.md` row 2 no longer cites the dispatched `verify` check PR #11 removed;
  row 9 records the active-tab duplicate history entry (`TabNav.tsx:38`) this release's
  review found.

### Fixed
- The scheduled sync's PR could not be merged unattended: its `verify` check was held for
  approval (github-actions[bot] is not a collaborator), and the `workflow_dispatch` check the
  workflow requested never counted in the merge box. `sync.yml` now approves the held run
  itself through the Actions API after opening or updating the PR — proved hands-off on PR #9,
  and again on PR #12 from the first real scheduled run. The dispatch step is gone; `ci.yml`
  keeps `workflow_dispatch` for manual runs. This answers the v0.2.0 proposal's residual
  unknown; PR #10's ordering theory was wrong and is retracted.
- `sync.yml`'s permissions comment still explained `actions: write` by that deleted dispatch
  step; it now names the approve call the permission actually serves.

### Deliberately not done
- The inert `Default` ruleset (`docs/v0.3.0-ideas.md` row 13) is a repository setting, not a
  file, and it must be *deleted* rather than aimed at `main` — it would forbid every merge.
  Beni's click, not a PR.
- `[0.2.0]`'s "ci.yml gains `workflow_dispatch` so the bot's PR receives its required check"
  stays as written: true for what 0.2.0 shipped, superseded above.
- No app behaviour. Rows 6, 7, 8, 12, the four code items of 13 and one third of 11 wait for
  v0.2.3, behind the jsdom rig (v0.2.2); rows 3, 4, 10 and the rest of 11 wait for a design
  cycle; row 9 for a v0.3.x patch; row 13's fifth item is the ruleset above. Each reason is in
  the proposal.

## [0.2.0] — 2026-09-02

The app's relationship to time: a clock that ticks, a source that refuses to guess, and a
refresh that runs itself but never merges itself. Paper trail: `docs/v0.2.0-proposal.md`.

### Added
- **A clock that ticks.** `useNow()` over a minute-aligned clock store (`src/lib/clock.ts`,
  `useSyncExternalStore`, no prop threading). Every "now" and "today" in the app moves on its
  own — the Today pill, the Next-up labels, the ticker's NEXT, the Broadcast glow, the
  staleness banner's 24h → 72h escalation, the Table's "next" column and freshness line — and
  a suspended tab catches up in one tick when it wakes. An unpinned fixtures view follows
  midnight into the new day (and the new week); a `?date=` pin stays where it was put.
- **A scheduled sync.** `.github/workflows/sync.yml` runs `npm run sync` twice a day (midnight
  and noon Brooklyn time),
  verifies the written snapshot, and opens or updates one rolling pull request
  (`sync/scheduled` → `main`) carrying the diff report and a reviewer checklist. It never
  pushes to `main` and never merges its own PR. `workflow_dispatch` with a `dry_run` input
  tests it without waiting for the cron; `ci.yml` gains `workflow_dispatch` so the bot's PR
  receives its required `verify` check. No secrets, no PAT.
- **A sync that fails loudly.** An ESPN status the mapper doesn't know (or a missing one), a
  chunk at ESPN's 100-event cap, and a league that comes back under half its previous
  in-window count each abort with exit 2 before anything is written — an unattended job must
  not invent scheduledness or quietly disappear a league. Extra-time and penalty finals stay
  unmapped on purpose: ESPN's score after extra time is not the 90-minute result the books
  settle on.

### Changed
- `tableFor` takes `today` as a parameter — the one pure-layer function that had been reading
  the clock itself. The ESPN cap warning is now a hard failure rather than a `console.warn`,
  and so is a fetched row the schema rejects (the review's find).
- From the review: the workflow commits only when `npm run sync`'s closing `report:` line says
  a fixture or a standings row changed — per-row `fetchedAt` stamps are not changes — so a
  quiet run leaves no commit and no PR, and the staleness banner measures time since the last
  change-bearing sync a human merged. The clock's snapshot is minute-floored, so a focus
  inside the same minute is literally a no-op.

### Deliberately not done
- Roadmap row 4 (the stale LIVE pill) needs a design brief this release didn't have; row 5
  (a jsdom component rig) is deferred, so the clock's component wiring is browser-verified,
  not unit-tested. Auto-merging sync PRs: no — argued in the proposal.

## [0.1.1] — 2026-09-01

The public-repo milestone: a security sweep of the full tree and git history
(verdict: no secrets, no PII, no PCI scope), then the housekeeping it prescribed.

### Added
- MIT `LICENSE`, this `CHANGELOG`, `AGENTS.md`, and a CI workflow (typecheck, tests,
  build) — the repo went public, so it dresses like it.
- `.gitignore` entries for `dist-single/` and `_to_delete/`, closing the sync-day
  `git add` sweep that let stray artifacts into history.

### Changed
- `README.md` rewritten for the drive-by reader: the origin story, the honesty rules,
  and the partner in crime, up front.
- `Kickoff Standings.html` (the standings design reference) moved from the repo root to
  `docs/`.
- `docs/v0.1.1-ideas.md` restaged to `docs/v0.2.0-ideas.md`: the list is feature-sized
  work, minor-bump material, and this release consumed the v0.1.1 number.

### Removed
- `_to_delete/pr2-review-fixes.bundle` — a tracked git bundle that was the only channel
  distributing two unpublished commits to every clone.
- `_to_delete/maintenance.lock.stale` (empty) and the committed v0.0.1
  `dist-single/index.html` build fossil.

## [0.1.0] — 2026-08-31

The lens system, hardened by an adversarial review (PR #2; the design cycle's paper
trail is `docs/v0.0.3-*.md`).

### Added
- Three lenses over one fixture skeleton: **Ledger** (date-spine calendar), **Poster**
  (tonight's-slate hero), **Broadcast** (dark-first, marquee ticker, glow on hot rows) —
  lens, tab, view, date and filters all live in the URL.
- Month grid with per-day counts and competition bars as navigation; favicons; version
  string sourced from `package.json`.

### Fixed
- Honesty guards: postponed/cancelled fixtures can no longer pose as upcoming; a frozen
  `in_play` stops claiming LIVE hours after kickoff; date-shaped junk in `?date=` no
  longer crashes the app; a filtered-away day no longer impersonates an empty one.
- AA contrast on amber fills in Broadcast light; truthful month-grid semantics and
  keyboard navigation on the lens switcher; theme storage that throws no longer blanks
  the app.

## [0.0.2] — 2026-08-26

- The Table: full standings synced from ESPN's standings feed (never recomputed from
  results — tie-breakers are per-competition), Fixtures ↔ Table navigation, and review
  fixes for sync resilience and date correctness.

## [0.0.1] — 2026-08-23

- The rewrite: generated-and-diffed fixture data replaces a hand-typed dashboard whose
  audit found ~20 wrong rows. Zod validation at the provider boundary, UTC-instant
  storage, snapshot diffing with urgency exit codes.
