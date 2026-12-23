import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { LIST_FLOOR, plaqueScroller, restNear, SCROLLER } from '../src/lib/plaqueScroller'

const css = readFileSync(new URL('../src/shell.css', import.meta.url), 'utf8')

/** The body of the first rule in `scope` whose selector is exactly `selector`. */
function rule(scope: string, selector: string): string {
  const at = scope.indexOf('\n' + selector + ' {')
  expect(at, selector).toBeGreaterThan(-1)
  return scope.slice(at, scope.indexOf('}', at))
}

// B3's open book (Living Editions slice 1): the rules for the phone leaf, the page and the spread.
const drawn = css.slice(css.indexOf("/*\n * B3's open book (Living Editions slice 1)"), css.indexOf("/* Over the gallery wall, which starts at the band's foot"))
// Its rules for a window 640 px tall or less, the only media query in it.
const short = drawn.slice(drawn.indexOf('@media'), drawn.indexOf('\n}\n', drawn.indexOf('@media')))

// The phone's leaf, where it is what scrolls.
const leafScrolls = `.opened-book[data-layout='phone'] .book-leaf[${SCROLLER}='leaf']`

// jsdom lays nothing out, so these hold the rules the browser check measured (#474 review,
// findings 11 and 12, and the slice 1 receipts): a window 844 × 390 left the list 0 px tall.
it('a box too short for its heading and its list scrolls as a whole, and keeps two rows', () => {
  // The box is the register in every layout, the last scroller before the locked page.
  for (const box of [".opened-book[data-layout='spread'] .book-plaque", ".opened-book:is([data-layout='phone'], [data-layout='page']) .book-plaque"]) {
    expect(rule(drawn, box)).toContain('overflow-y: auto')
    expect(rule(drawn, box)).toContain('overscroll-behavior: contain')
  }

  const list = rule(drawn, '.opened-book[data-layout] .plaque-scroll')
  expect(list).toContain('overflow-y: auto')
  // A short day is never cut: by default the list does not shrink at all.
  expect(list).toContain('flex: 0 0 auto')
  // The list hands its leftover scrolling to the box, so it does not contain it.
  expect(list).not.toContain('overscroll-behavior')

  // Three rows or more may give way, and never past 160 px: two rows of 68 to 73 px.
  const long = rule(drawn, `.opened-book[data-layout]:not(:has([${SCROLLER}='plaque'])) .plaque-scroll:has([data-fixture-id] ~ [data-fixture-id] ~ [data-fixture-id])`)
  expect(long).toContain('flex-shrink: 1')
  expect(Number(long.match(/min-height: (\d+)px/)![1])).toBeGreaterThanOrEqual(2 * 73)
  // The page's measure and the stylesheet's floor are one figure.
  expect(Number(long.match(/min-height: (\d+)px/)![1])).toBe(LIST_FLOOR)
})

// #474 review, finding 27. At 1440 x 500 the list was a 56 px strip in a plaque that scrolled
// as well, and eight turns of a wheel on the strip showed no whole row. The browser check
// measures it; these hold the rule the page and the stylesheet share.
it('the box and the list never both scroll: a box too short for two rows lays the list out whole', () => {
  // The list shrinks, and so scrolls, only where the page has not named the box.
  const giving = [...drawn.matchAll(/\n([^\n{}]*\.plaque-scroll[^\n{}]*) \{([^}]*)\}/g)]
    .filter(([, , body]) => /flex-shrink: 1|min-height: [1-9]/.test(body!))
  expect(giving.map(([, selector]) => selector)).toEqual([
    `.opened-book[data-layout]:not(:has([${SCROLLER}='plaque'])) .plaque-scroll:has([data-fixture-id] ~ [data-fixture-id] ~ [data-fixture-id])`,
  ])
  // Where it has, the list clips nothing, so it has nowhere to scroll and the box takes the gesture.
  const whole = rule(drawn, `.opened-book[data-layout] [${SCROLLER}='plaque'] .plaque-scroll`)
  expect(whole).toContain('overflow-y: visible')
  expect(whole).not.toMatch(/height|flex/)
  // No window height decides it: the band and the heading change the room. A short window's own
  // rules size the picture, the ticket and the type, and touch neither the list nor a scroller.
  expect(drawn.slice(0, drawn.indexOf('@media'))).not.toMatch(/max-height: \d+px|min-height: \d+px\)/)
  expect(short).not.toMatch(/overflow|\.plaque-scroll|data-scroller|\.book-leaf|\.book-plaque \{/)
})

// #484 review, finding 3: on a short phone the picture scrolled away with the rows, and opened above
// the leaf.
it('the picture is outside the box that scrolls, but for the one case the page names', () => {
  // One rule gives the leaf that holds them a scroll, on the phone alone and only where the page has
  // found no room for a match (Beni, "Scroll", 18 Dec 2026). None lays the register out of its own box.
  const scrolls = [...drawn.matchAll(/\n *([^\n{}]*\.book-leaf[^\n{}]*) \{([^}]*)\}/g)].filter(([, , body]) => body!.includes('overflow'))
  expect(scrolls.map(([, selector]) => selector)).toEqual([leafScrolls])
  expect(drawn).not.toMatch(/\.book-plaque \{ display: contents/)
  // The picture gives way to the heading and two rows before either of them has to scroll.
  expect(rule(drawn, ".opened-book[data-layout='phone'] .book-front")).toContain('height: clamp(84px, 100% - 346px, clamp(130px, 60vw - 86px, 160px))')
  expect(rule(drawn, '.opened-book[data-layout], .book-landing[data-layout]')).toContain('--page-picture: clamp(156px, min(27vh, 100vh - var(--book-top) - 474px), 320px)')
  // In a short window it is a strip.
  expect(rule(short, "  .opened-book:is([data-layout='phone'], [data-layout='page']) .book-front")).toContain('flex-flow: row wrap')
  // However large the reader's type, it leaves the register the larger part of a short leaf.
  expect(rule(short, "  .opened-book:is([data-layout='phone'], [data-layout='page']) .book-front")).toContain('max-height: 45%')
})

it('whichever box scrolls comes to rest with a whole match in view', () => {
  // The list, or the box when the list is laid out whole: each row's foot is a resting place,
  // and the counterfoil's, so the box can still reach its end.
  expect(rule(drawn, `.opened-book[data-layout] :is(.plaque-scroll, [${SCROLLER}='plaque'])`)).toContain('scroll-snap-type: y mandatory')
  // Anchoring moves the box again when the fonts arrive late, and leaves it between two matches.
  expect(rule(drawn, `.opened-book[data-layout] :is(.plaque-scroll, [${SCROLLER}='plaque'])`)).toContain('overflow-anchor: none')
  expect(rule(drawn, `.opened-book[data-layout] .plaque-scroll [data-fixture-id], .opened-book[data-layout] [${SCROLLER}='plaque'] .book-counterfoil`)).toContain('scroll-snap-align: end')
  // Only the drawn book snaps: the sheet scrolls as it shipped.
  expect(css.replace(drawn, '')).not.toContain('scroll-snap')
})

// #484 re-read, finding 11: at 200% text a phone 400 px tall had 24 px for matches 230 px tall.
it('where the leaf scrolls, the ticket is all that holds, and the reader can stop on all the rest', () => {
  const leaf = rule(drawn, leafScrolls)
  for (const held of ['overflow-y: auto', 'overscroll-behavior: contain', 'scroll-snap-type: y mandatory', 'overflow-anchor: none']) expect(leaf).toContain(held)
  const inside = ".opened-book[data-layout='phone'] [data-scroller='leaf']", around = ".opened-book[data-layout='phone']:has([data-scroller='leaf'])"
  // The register is laid out whole inside it, so there is still one box that scrolls.
  expect(rule(drawn, inside + ' .book-plaque')).toMatch(/flex: none; overflow: visible/)
  // Without their own resting places a reader could never stop on the picture or the warning.
  expect(rule(drawn, inside + ' :is(.book-front, .plaque-head, .staleness)')).toContain('scroll-snap-align: end')
  // #484 third read, finding 16: a swipe sideways along an overlong stadium took the picture with it.
  // Held at the left alone, the picture still scrolls up and away with the matches.
  expect(rule(drawn, inside + ' .book-front')).toMatch(/position: sticky; left: 0;/)
  expect(rule(drawn, inside + ' .book-front')).not.toMatch(/[ ;](top|bottom|inset):/)
  // A finger on the picture is the browser's there, and the ticket is one line, still 44 px to press.
  expect(rule(drawn, inside + ' .book-front')).toContain('touch-action: auto')
  expect(rule(drawn, around + ' .book-ticket')).toContain('min-height: 44px')
  expect(rule(drawn, around + ' :is(.pass-stub, .ticket-close)')).toContain('display: none')
  // Its words never wrap: the page measures how wide they are, and prints the line at the size that fits.
  expect(rule(drawn, around + ' .ticket-stock')).toMatch(/flex-direction: row;.*white-space: nowrap; zoom: var\(--line-cut, 1\)/)
})

it('the ticket stands outside the box that scrolls', () => {
  // On the phone the pass-out check is the column's foot, after the leaf; elsewhere the ticket
  // is placed on the window, over the book, never inside the box.
  expect(rule(drawn, ".opened-book[data-layout='phone']")).toContain('flex-direction: column')
  expect(rule(drawn, '.book-pass')).toContain('flex: none')
  expect(rule(drawn, ".opened-book:is([data-layout='page'], [data-layout='spread']) .book-ticket")).toContain('position: absolute')
  // On the spread, where the register itself scrolls, the ticket hangs on the picture leaf.
  expect(rule(drawn, `.opened-book[data-layout='spread']:has([${SCROLLER}='plaque']) .book-ticket`)).toContain('right: calc(50% + 16px)')
  // The picture above the register neither grows nor gives way to it.
  expect(rule(drawn, ".opened-book[data-layout='phone'] .book-front")).toContain('flex: none')
  expect(rule(drawn, ".opened-book[data-layout='page'] .book-front")).toContain('flex: none')
})

// #484 review, finding 1: at 200% text the week's dates ran off a paper of one fixed size, onto
// the photograph, at 2.25:1.
it('the ticket\'s paper grows with its text, and the leaf keeps clear of the size it takes', () => {
  const drawnTicket = ".opened-book:is([data-layout='page'], [data-layout='spread'])"
  // In the ticket's own flow, with a floor and no height.
  expect(rule(drawn, drawnTicket + ' .ticket-stock')).toContain('min-height: 66px')
  for (const part of [' .book-ticket', ' .ticket-stock', ' .ticket-close']) {
    expect(rule(drawn, drawnTicket + part)).not.toMatch(/[ ;]height:|inset:|[ ;]width:/)
  }
  // The heading and the page's picture read the measured size, never the figures at 100%.
  expect(rule(drawn, ".opened-book[data-layout='spread'] .plaque-head::before")).toMatch(/width: calc\(var\(--ticket-width\).*height: calc\(var\(--ticket-height\)/)
  expect(rule(drawn, ".opened-book[data-layout='spread'] .this-volume::after")).toContain('width: calc(var(--ticket-width) - 117px)')
  expect(rule(drawn, ".opened-book[data-layout='page'] .book-front")).toContain('var(--ticket-height) + 4px')
})

// #484 review, finding 4: at 1000 x 400 the page's ticket painted over the staleness warning.
it('the page\'s ticket hangs inside the picture, so nothing that scrolls passes under it', () => {
  const px = (scope: string, name: string) => Number(scope.match(new RegExp(name + ': (\\d+)px'))![1])
  // In a short window both are set: the ticket, then the picture's 4 px rule, then the register.
  const ticket = px(rule(short, "  .opened-book[data-layout='page']"), '--ticket-height')
  expect(px(rule(short, '  .opened-book[data-layout], .book-landing[data-layout]'), '--page-picture')).toBeGreaterThanOrEqual(ticket + 4)
  // In any other, the picture is never shorter than the ticket is measured to be.
  expect(rule(drawn, ".opened-book[data-layout='page'] .book-front")).toContain('min-height: max(var(--page-picture), var(--ticket-height) + 4px)')
  expect(rule(drawn, ".opened-book[data-layout='page'] .book-ticket")).toContain('top: var(--book-top)')
})

// #484 review, finding 5: at 1440 x 400 the ticket covered the end of the picture's title.
it('on a short spread the title gives up its slack and stands below the ticket', () => {
  const title = "  .opened-book[data-layout='spread'] .front-title"
  expect(rule(short, title)).toContain('padding-bottom: 10px')
  // A tenth of the window, so a shorter window has a smaller title; the full size is unchanged.
  expect(rule(short, title + ' .book-title')).toContain('font-size: clamp(36px, min(4.15vw, 10vh), 80px)')
  expect(rule(drawn, ".opened-book[data-layout='spread'] .front-title .book-title")).toContain('font-size: clamp(44px, 4.15vw, 80px)')
  expect(rule(short, "  .opened-book[data-layout='spread'] .book-front .book-imprint")).toContain('min-height: 36px')
})

it('the page names the plaque exactly when the heading and two rows do not fit', () => {
  // Saturday 12 December at 1440 wide, as measured: 289 px of back line, heading and imprint,
  // a 1,562 px list. The plaque has 476 px at 660 tall, 436 at 620.
  expect(plaqueScroller(476, 289, 1562)).toBe('list')
  expect(plaqueScroller(289 + LIST_FLOOR, 289, 1562)).toBe('list')
  expect(plaqueScroller(289 + LIST_FLOOR - 1, 289, 1562)).toBe('plaque')
  expect(plaqueScroller(436, 289, 1562)).toBe('plaque')
  // The staleness notice adds 91 px to the heading, and the limit moves with it.
  expect(plaqueScroller(476, 380, 1587)).toBe('plaque')
  expect(plaqueScroller(380 + LIST_FLOOR, 380, 1587)).toBe('list')
  // A Champions League night's rows are 98 px at 1280 and wider, so two of them need 197, not 160:
  // Thursday 10 December at 1440 x 660 showed one whole row in a list 186 px tall.
  expect(plaqueScroller(476, 289, 3004, 197)).toBe('plaque')
  expect(plaqueScroller(289 + 197, 289, 3004, 197)).toBe('list')
  // Two short rows do not lower the floor, and a whole day of two is never asked for more than itself.
  expect(plaqueScroller(289 + LIST_FLOOR - 1, 289, 1562, 147)).toBe('plaque')
  expect(plaqueScroller(289 + 196, 289, 196, 197)).toBe('list')
  // A day of one or two matches is never cut, so it needs only its own height.
  expect(plaqueScroller(289 + 147, 289, 147)).toBe('list')
  expect(plaqueScroller(289 + 146, 289, 147)).toBe('plaque')
  expect(plaqueScroller(289 + 74, 289, 74)).toBe('list')
})

// #484 review, finding 2. The figures are the first resting places at 390 x 844 on 20 December.
it('a gesture ends at the nearest match, and always past the one it left', () => {
  const rests = [0, 0, 0, 8, 97, 187, 276, 365, 433]
  expect(restNear(rests, 0, 400)).toBe(433)
  expect(restNear(rests, 0, 270)).toBe(276)
  // A push shorter than half a row would fall back to where it began, so it goes on to the next.
  expect(restNear(rests, 97, 127)).toBe(187)
  expect(restNear(rests, 97, 67)).toBe(8)
  // No push at all stays, the ends hold, and a box with no matches goes where it was sent.
  expect(restNear(rests, 97, 97)).toBe(97)
  expect(restNear(rests, 433, 900)).toBe(433)
  expect(restNear(rests, 0, -40)).toBe(0)
  expect(restNear([], 0, 40)).toBe(40)
})

it('the parts that do not scroll leave a finger\'s up and down to the book, and keep a pinch', () => {
  const parts = drawn.match(/\n\.opened-book\[data-layout\], \.opened-book\[data-layout\] :is\(\.book-front, \.book-ticket, \.book-pass\),\n([^{]*)\{ touch-action: pan-x pinch-zoom; \}/)
  // The heading, the warning and the counterfoil only while they hold: in a register that scrolls they scroll with it.
  expect(parts?.[1]).toBe(`.opened-book[data-layout]:not(:has([${SCROLLER}='plaque'])) :is(.plaque-head, .staleness, .book-counterfoil) `)
  expect(css.match(/\.(?:plaque-scroll|book-plaque)[^{}]*\{[^}]*touch-action/)).toBeNull()
})

it('the sheet, where B3 draws no book, still scrolls as one column', () => {
  const sheet = css.slice(css.indexOf('\n.opened-book {'), css.indexOf("/*\n * B3's open book (Living Editions slice 1)"))
  expect(rule(sheet, '.opened-book')).toContain('overflow-y: auto')
  expect(rule(sheet, '.plaque-scroll')).toContain('flex: 1 0 auto')
  expect(rule(sheet, '.plaque-scroll')).not.toContain('overflow')
  // No width in the stylesheet chooses the layout: the page names it (src/lib/bookLayout.ts).
  expect(sheet).not.toContain('@media')
  expect(drawn.match(/@media[^{]*/g)).toEqual(['@media (max-height: 640px) '])
})

// PR 505, fix round 2, finding 9: at 200% type the disclosure under the picture took the whole of
// the picture's box, so the book said "The photograph is generated." over 0 px of photograph.
// `web/scripts/no-words-evidence.mjs` and the round's picture probe measure it in a browser.
it('larger type never takes the whole of the picture for the line under it', () => {
  const front = '.opened-book[data-layout] .book-leaf .book-front:has(.photograph-picture)'
  expect(rule(css, front)).toContain('grid-template: minmax(24px, 1fr) auto / minmax(0, 1fr)')
  // The phone's box grows by what the line asks for, from the height it has without one.
  const grows = rule(css, ".opened-book[data-layout='phone'] .book-leaf:not([data-scroller]) .book-front:has(.photograph-picture)")
  expect(grows).toContain('height: auto')
  expect(grows).toContain('min-height: var(--phone-front, clamp(84px, 100% - 346px, clamp(130px, 60vw - 86px, 160px)))')
  expect(rule(short, "  .opened-book[data-layout='phone']")).toContain('--phone-front: 60px')
  // Where the whole leaf scrolls, the picture keeps the 84 px the leaf gives it.
  expect(rule(css, `${leafScrolls} .book-front:has(.photograph-picture)`)).toContain('grid-template-rows: minmax(84px, 1fr) auto')
})

it('the sheet opens with its heading clear of Back and the first two matches asked for under it', () => {
  // A warning in the book takes a match's room, and with it the sheet opened on one where it had shown two.
  expect(css).toContain('.opened-book:not([data-layout]) .this-volume h2 { scroll-margin-block: 52px min(clamp(160px, 585px - 100vw, 225px), 100vh - var(--band-height) - 84px); }')
})
