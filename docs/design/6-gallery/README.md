# 🖼️ The gallery: the week's books, hung on a wall

On Monday 7 and Tuesday 8 December 2026, the second edition's Rack was redrawn for a wide
window. As first drawn, under 1280 px the Rack stayed the paperback rack that v0.6.0 shipped;
the phone's wall under 600 px came later, with G5 below, so the Rack now stays from 600 to
1279 px. From 1280 px the week is a gallery wall: the resting book's photograph fills the
window as a landscape and fades into the void at its edges, five books hang on it, and the
page's band lies over it as plates. Opening a book no longer leaves the wall. It lifts the book
into a lightbox.

These are the 29 boards as pen.dev drew them, exported as WebP previews. A board wider than
1600 px is scaled to 1600. They are under the same notice as every image in this record,
[`../LICENCE.md`](../LICENCE.md), not MIT. **What is not here:** the `.pen` file, Pen's export
folder, the full-size photographs and every rejected generation. The eleven landscape
photographs the wall hangs are in the app's own photograph folder, cropped and resized from
masters that stay local; their fal requests are the round-4 rows of
[`../5-handoff/fal-provenance.jsonl`](../5-handoff/fal-provenance.jsonl), without costs or
download links.

The boards outrank the brief, and Beni's rulings outrank both where they disagree. Five rulings
of Tue 8 Dec 2026 settled the boards against the code that pull request 449 had just shipped:

1. The cover title is 64 px at 1440 and 1920 and 96 px at 2560, as the boards draw it.
2. The controls are drawn as pull request 449 builds them, not in the boards' larger framed style.
3. The Drift's focus ring is the shipped focus ring, not rift green.
4. List-row clocks print no "ET", like the shipped fixture row.
5. With motion off the Rack hint is hidden.

## G1 and G2 · The wall and how it grows

The wall is the window less the 108 px controls row. The centre book is the wall less 192 px
tall, capped at 720 × 900; the near neighbours are 52% of it and the far ones 39%. The books
stay five and every cover is 4:5. G2b's growth table is the layout of record, and
[`src/lib/wallGeometry.ts`](../../../src/lib/wallGeometry.ts) is that table as code. A window
780 px tall is the floor: under it the books hold their size and the page scrolls to the
controls. Beni's 1280 rule caps the centre book so that five books and six 12 px gaps always
fit the window.

<p>
  <img src="01-g1-gallery-wall-1440.webp" width="380" alt="G1: the gallery wall at 1440 by 900. Monday's book, The Empty Hallways, hangs in the centre over a street of dark houses, with two smaller books on each side and the band's plates across the top">
  <img src="05-g2b-growth-table.webp" width="180" alt="G2b's growth table: the wall, the three book sizes, the hang gap and margin, the band's insets and the smoke's pace at 1440, 1920 and 2560">
</p>
<p>
  <img src="03-g2a-gallery-wall-1920.webp" width="280" alt="G2a: the wall at 1920 by 1080, the same five books with wider gaps">
  <img src="04-g2b-gallery-wall-2560.webp" width="280" alt="G2b: the wall at 2560 by 1440, the centre book at its 720 by 900 cap under more sky">
  <img src="06-g2c-short-window-1440x780.webp" width="280" alt="G2c: the wall in a 1440 by 780 window, the floor, where the books are at their smallest">
</p>

G1b is the band once the page has scrolled past the wall: it settles onto its own ground.

<p>
  <img src="02-g1b-band-scrolled-1440.webp" width="560" alt="G1b: the band at 1440 after scrolling, a solid strip 154 px tall with the wordmark, the tabs, the next kickoff and the tools">
</p>

## G4 · The open book

From 840 px an open book is a plaque, 560 px wide, over its own landscape. Under 840 px it is
a sheet that rises from the foot of the window. Either way the wall stays where it was, and the
browser's Back closes the book.

<p>
  <img src="12-g4a-open-book-1440-monday.webp" width="280" alt="G4a: Monday's book open at 1440, a plaque on the right with the day's three matches over the photograph of the street">
  <img src="13-g4b-open-book-1440-sunday.webp" width="280" alt="G4b: Sunday's book open at 1440, a longer day whose plaque scrolls">
  <img src="14-g4c-open-book-390-sheet.webp" width="110" alt="G4c: the same book on a 390 px phone, as a sheet with a grab bar">
  <img src="15-g4d-open-book-402-sunday.webp" width="110" alt="G4d: Sunday's sheet on a 402 px phone">
</p>

## G5 and G6 · The phone, and below the wall

Gallery pull request 3 built both: the phone's wall and band (G5) under 600 px, in a week of
four books or more, and the one-column layout under the wall at desktop widths (G6a; G6-1 and
G6-2 set the two-column sketch aside) from 1280 px in every week. From 600 to 1279 px the Rack
stays; there is no tablet layout.

<p>
  <img src="07-g5a-phone-390-on-load.webp" width="110" alt="G5a: the wall on a 390 px phone on load">
  <img src="08-g5b-phone-390-toolbars-collapsed.webp" width="110" alt="G5b: the same phone with the browser's toolbars collapsed">
  <img src="09-g5c-phone-390-scrolled.webp" width="110" alt="G5c: the phone scrolled into the day's matches">
  <img src="10-g5d-phone-360.webp" width="110" alt="G5d: the wall at 360 px">
  <img src="11-g5e-phone-402.webp" width="110" alt="G5e: the wall at 402 px">
  <img src="16-g6a-below-the-wall-1440-one-column.webp" width="180" alt="G6a: the page under the wall at 1440, one centred column of 960 px with the week's Parts and the shelf">
</p>

## G7 · Motion you notice

The Rack holds its first book 4 seconds, crosses in 1.8 seconds and then holds each book 5
seconds, looping while it is in view (ruling 3 of 7 Dec, built in pull request 449). The
gallery adds what moves on the wall: smoke, a rift above the centre book, cold fire round it, a
slow push-in and a throb in the title. Three rulings shape a crossing:

- **G7-1.** No shake and no hit-stop.
- **G7-2.** Across the whole 1.8 seconds the wall's photograph dissolves to the next book's.
- **G7-3.** What a phone leaves out: the rim fire, the push-in and the title's throb. The
  smoke, the rift and the crossing stay.

G7b is the first crossing in seven stills, at 0, 1, 2, 4, 4.7, 5.45 and 5.8 seconds. A crossing
is a shader and cannot be drawn as a template, so these stills are the record. G7c and G7d are
the wall with motion off: the photograph, the scrim and nothing else. The Pen shaders the build
ported are kept, unchanged, in [`../shaders/gallery/`](../shaders/gallery/), with a note of
what each port changed.

<p>
  <img src="17-g7b-still-t0.webp" width="180" alt="G7b at 0 seconds: first paint, the still wall with no smoke moving">
  <img src="18-g7b-still-t1.webp" width="180" alt="G7b at 1 second: smoke drifting, the hold line filling">
  <img src="19-g7b-still-t2.webp" width="180" alt="G7b at 2 seconds: the first hold, green fire along the foot of the centre book and up its sides, the rift lit above it">
  <img src="20-g7b-still-t4.webp" width="180" alt="G7b at 4 seconds: the first hold ends and the crossing begins">
</p>
<p>
  <img src="21-g7b-still-t4_7.webp" width="180" alt="G7b at 4.7 seconds: 0.7 seconds into the crossing, the wall's photograph part way to Tuesday's">
  <img src="22-g7b-still-t5_45.webp" width="180" alt="G7b at 5.45 seconds: the title block swaps, whole">
  <img src="23-g7b-still-t5_8.webp" width="180" alt="G7b at 5.8 seconds: the crossing has ended and Tuesday's book rests on Tuesday's photograph">
  <img src="24-g7c-motion-off-1440.webp" width="180" alt="G7c: the wall at 1440 with motion off, the band's control reading Start motion">
  <img src="25-g7d-motion-off-390.webp" width="90" alt="G7d: the 390 px phone with motion off">
</p>

**The flash rule.** Motion that runs by itself, a crossing included, keeps the project's cap:
no two frames under a third of a second apart may differ over more than half of a face
(`web/scripts/wall-flash.mjs`). One step that a reader causes is held to a different test, by
Beni's ruling of Sat 12 Dec 2026 ("Exempt"): a resize across 1280 px, opening or closing a
book, an arrow key's step with motion off. WCAG 2.3.1 defines a flash as a pair of opposing
changes, and one step is one change with no change back, so such a step is held to WCAG
2.3.1's area test, which still applies, and not to the 50% cap.
`web/scripts/wall-swap-flash.mjs` checks the resize and `web/scripts/book-open-flash.mjs` the
book. Both watch a full second on each side of the step, since the area test counts flashes
in any one second, hold a pair that lies wholly before the step or wholly after its own change
has ended to the cap, and print each case's worst pair. The page reports that end, and it never
counts later than 400 ms after the step. The captures are samples, each timed at the midpoint
of its request and its answer, so a pass speaks for the frames that were sampled. The automatic
runner judges each crossing with the second of frames before it and the second after it.

## G8 · The Drift

One new control: how fast the smoke moves. Creep, Roll and Rush are 4, 7 and 12 on the
shader's scale, and Roll crosses one smoke-layer height in 10.5 seconds at every width (G8-4):
about 39 px a second on the 1440 wall, 48 at 1920 and 66 at 2560. The chosen setting is filled
and carries a tick, so it is marked by shape as well as colour. Stop motion and reduced motion
always win: the settings go dashed and unfilled and say why. The pace is saved under its own
key, and a saved pace never restarts stilled smoke. The tablet screens of G8 were sketches and
are not here (G8-5). Gallery pull request 3 built the phone placements below.

<p>
  <img src="26-g8-the-drift-1440.webp" width="380" alt="G8 at 1440: The Drift on its own plate under the band's tools, Roll chosen with a tick">
  <img src="29-g8-the-drift-control-states.webp" width="280" alt="G8's states: each setting chosen, keyboard focus, hover, motion stopped, reduced motion, the phone's stopped row, hit areas and the pace table">
  <img src="27-g8-the-drift-390.webp" width="90" alt="G8 at 390: The Drift beside Pause on a phone">
  <img src="28-g8-the-drift-360.webp" width="90" alt="G8 at 360: the same row at the narrowest phone">
</p>
