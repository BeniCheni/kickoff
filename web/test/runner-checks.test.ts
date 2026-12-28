import { expect, test, vi } from 'vitest'
import {
  ENTRY_BOOK, NotMeasured, UNOWNED, bannerFaults, clockEdge, entryAddress, entryBookChange, feedbackFaults, fullShelfWeek, fullStoryWeek, fullUefaWeek, heaviestWholeWeek, hiddenHeightWeek, hiddenWeekFaults, markerFaults, markerRowFaults,
  motionFaults, needMouse, openEnds, posterProofs, proveFallbackLockup, provePhotographFallback, rackWeek, rackWidth, readType, reducedChromeFaults, runProofs, serverMotionFaults, sevenHiddenDays, weekDayCounts,
} from '../scripts/evidence.mjs'
import { deflateSync } from 'node:zlib'
import { cropRgb, effectWindows, rackFrame } from '../scripts/decoration-evidence.mjs'
import { addDays, startOfWeek } from '../../scripts/evidence-weeks.mjs'
import { canonicalSearch } from '../../src/lib/urlCodecs'

test('reduced motion: a control with no running transition passes, one that keeps a duration is named', () => {
  const still = { 'theme disc': [], segment: [], display: [], 'disc hit area': [], tab: [], 'tab underline': [] }
  expect(reducedChromeFaults(still)).toEqual([])
  expect(reducedChromeFaults({ ...still, segment: ['background-color 0.18s', 'color 0.15s'], tab: ['color 0.15s'] })).toEqual([
    'segment still runs background-color 0.18s, color 0.15s',
    'tab still runs color 0.15s',
  ])
  expect(reducedChromeFaults({ ...still, 'theme disc': null })).toEqual(['theme disc is missing'])
  expect(reducedChromeFaults({ ...still, 'tab underline': ['box-shadow 0.15s'] })).toEqual(['tab underline still runs box-shadow 0.15s'])
})

test('feedback: ink moves through the band’s voices, and a control that never changes is named', () => {
  const voices = { ink: 'rgb(242, 235, 221)', muted: 'rgb(166, 158, 143)', pitch: 'rgb(86, 192, 131)' }
  const at = (ink: string, extra = {}) => ({ ink, ground: 'rgba(0, 0, 0, 0)', shadow: 'none', voices, ...extra })
  const disc = { name: 'motion', states: ['ink', 'pitch', 'muted'] }
  const tab = { name: 'inactive tab', states: ['muted', 'ink', 'pitch'] }
  expect(feedbackFaults(disc, { rest: at(voices.ink), hover: at(voices.pitch), held: at(voices.muted) })).toEqual([])
  expect(feedbackFaults(tab, { rest: at(voices.muted), hover: at(voices.ink), held: at(voices.pitch) })).toEqual([])
  // The reviewed head: the same ink at rest, under the pointer and while held.
  expect(feedbackFaults(tab, { rest: at(voices.muted), hover: at(voices.muted), held: at(voices.muted) })).toEqual([
    'inactive tab hover ink is muted, expected ink',
    'inactive tab held ink is muted, expected pitch',
  ])
  expect(feedbackFaults(disc, { rest: at(voices.ink), hover: at(voices.pitch, { ground: 'rgb(1, 2, 3)' }), held: at('rgb(9, 9, 9)', { shadow: '0 0 4px red' }) })).toEqual([
    'motion held ink is rgb(9, 9, 9), expected muted',
    'motion hover repaints its ground',
    'motion held changes its shadow',
  ])
})

test('banner: the plane, its words and its rendered pair are all held; amber on amber fails', () => {
  const amber = { hours: 25, plane: 'amber', lead: 'Data may have moved.', days: 'Last synced 1 day ago' }
  const pulp = 'rgb(235, 221, 190)'
  const seen = { plane: 'amber', lead: 'Data may have moved.', text: 'Data may have moved. Last synced 1 day ago (2026-11-17).', ground: pulp, expectedGround: pulp }
  const pair = { ink: 'rgba(110, 75, 0, 1)', ground: pulp, ratio: 5.85, floor: 4.5 }
  expect(bannerFaults(amber, seen, [pair])).toEqual([])
  expect(bannerFaults(amber, seen, [{ ...pair, ground: 'rgb(110, 75, 0)', ratio: 1 }])).toEqual(['rgba(110, 75, 0, 1) on rgb(110, 75, 0) is 1.00, under 4.5'])
  expect(bannerFaults(amber, { ...seen, ground: 'rgb(110, 75, 0)' }, [pair])).toEqual(['ground rgb(110, 75, 0), expected rgb(235, 221, 190)'])
  expect(bannerFaults(amber, { ...seen, plane: 'alarm', lead: 'Data is stale.', text: 'Data is stale. Last synced 3 days ago' }, [pair])).toEqual([
    'plane alarm, expected amber',
    'lead "Data is stale.", expected "Data may have moved."',
    'day wording missing: Last synced 1 day ago',
  ])
  expect(bannerFaults(amber, null, [])).toEqual(['no banner at 25 hours'])
  expect(bannerFaults(amber, seen, [])).toEqual(['no banner text was sampled'])
})

test('motion: the attribute, the glyph, the label and the accessible name all name one state', () => {
  const running = { attribute: 'on', glyph: 'pause', filled: false, text: 'Stop motion', name: 'Stop motion' }
  const stopped = { attribute: 'off', glyph: 'play', filled: true, text: 'Start motion', name: 'Start motion' }
  expect(motionFaults('load', 'on', running)).toEqual([])
  expect(motionFaults('load', 'off', stopped)).toEqual([])
  // The first control has no computed name yet; the rest still has to agree.
  expect(motionFaults('first', 'off', { attribute: 'off', glyph: 'play', filled: true, text: 'Start motion' })).toEqual([])
  expect(motionFaults('load', 'off', running)).toEqual([
    'load: data-motion is on, expected off',
    'load: the glyph drawn is pause, expected play',
    'load: the label shown is "Stop motion", expected "Start motion"',
    'load: the disc is outlined, expected filled',
    'load: the accessible name is "Stop motion", expected "Start motion"',
  ])
  // A decision that arrives late: no attribute, so the stylesheet falls back to the system.
  expect(motionFaults('held', 'off', { ...stopped, attribute: null })).toEqual(['held: data-motion is missing, expected off'])
  expect(motionFaults('held', 'on', null)).toEqual(['held: the motion control is missing'])
})

test('motion: the server renders both actions and decides nothing', () => {
  const html = '<html lang="en"><head><script>localStorage.getItem("kickoff-motion");document.documentElement.dataset.motion="on"</script></head><body><span>Stop motion</span><span>Start motion</span><span>Dark mode</span><span>Light mode</span></body></html>'
  expect(serverMotionFaults(html)).toEqual([])
  expect(serverMotionFaults(html.replace('<span>Start motion</span>', ''))).toEqual(['the server HTML has no "Start motion"'])
  expect(serverMotionFaults(html.replace('<html lang="en">', '<html lang="en" data-motion="on">'))).toEqual(['the server set data-motion itself'])
  expect(serverMotionFaults(html.replace(/<script>.*<\/script>/, ''))).toEqual(['the head has no pre-paint motion read'])
})

test('the hidden week: the heaviest week wholly inside the window, never a partial one', () => {
  const on = (day: string, count: number) => Array.from({ length: count }, () => ({ kickoffUtc: `${day}T17:00:00Z` }))
  const fixtures = [...on('2026-11-07', 9), ...on('2026-11-11', 2), ...on('2026-11-18', 5), ...on('2026-11-25', 5)]
  // The window opens on a Tuesday, so the week of Mon 2 Nov is partial however heavy it is.
  expect(heaviestWholeWeek(fixtures, { from: '2026-11-03', to: '2026-11-29' })).toBe('2026-11-16')
  // The same snapshot with the window opening on that Monday: now it is whole, and it wins.
  expect(heaviestWholeWeek(fixtures, { from: '2026-11-02', to: '2026-11-29' })).toBe('2026-11-02')
  expect(() => heaviestWholeWeek(fixtures, { from: '2026-11-03', to: '2026-11-08' }))
    .toThrow('No whole Monday-to-Sunday week inside the snapshot window 2026-11-03 to 2026-11-08')
})

test('the hidden week: the height proof runs on seven hidden dates, never on a sparse week', () => {
  const on = (day: string, count: number) => Array.from({ length: count }, () => ({ kickoffUtc: `${day}T17:00:00Z` }))
  const daily = (monday: string) => Array.from({ length: 7 }, (_, i) => on(`2026-11-${String(Number(monday.slice(8)) + i).padStart(2, '0')}`, 1)).flat()
  const window = { from: '2026-11-02', to: '2026-11-29' }
  // The heaviest whole week has all nine of its matches on one Wednesday. The chooser above
  // still names it, and the height proof used it: one hidden day and six empty ones.
  const sparse = [...daily('2026-11-09'), ...on('2026-11-18', 9), ...daily('2026-11-23')]
  expect(heaviestWholeWeek(sparse, window)).toBe('2026-11-16')
  expect(sevenHiddenDays(sparse, window, '2026-11-16')).toBe(false)
  // Two whole weeks have fixtures on all seven dates, seven each: the earlier one is used, and why is recorded.
  expect(hiddenHeightWeek(sparse, window)).toEqual({ monday: '2026-11-09',
    why: 'the heaviest whole week, 2026-11-16, has fixtures on 1 of its seven dates' })
  expect(weekDayCounts(sparse, '2026-11-09').map(day => day.count)).toEqual([1, 1, 1, 1, 1, 1, 1])
  // A heavier seven-date week wins over a lighter one, and the heaviest week is used when it has all seven.
  expect(hiddenHeightWeek([...sparse, ...on('2026-11-27', 1)], window).monday).toBe('2026-11-23')
  expect(hiddenHeightWeek([...sparse, ...daily('2026-11-16')], window)).toEqual({ monday: '2026-11-16', why: null })
  // A seven-date week the window cuts is no specimen.
  expect(sevenHiddenDays(sparse, { from: '2026-11-10', to: '2026-11-29' }, '2026-11-09')).toBe(false)
  expect(sevenHiddenDays(sparse, window, '2026-10-26')).toBe(false)
  // No whole week with seven dates: the proof stops and names the window.
  expect(() => hiddenHeightWeek(on('2026-11-18', 9), window))
    .toThrow('No whole week with fixtures on seven Brooklyn dates inside the snapshot window 2026-11-02 to 2026-11-29')
})

test('the Rack proofs: a whole week of three match days, then two, then one, or the lack is named', () => {
  const on = (...days: string[]) => days.map(day => ({ kickoffUtc: `2026-11-${day}T17:00:00Z` }))
  const window = { from: '2026-11-03', to: '2026-11-29' }
  // Monday 2 November is cut by the window. The 9th has four match days, which hang the wall on a phone.
  const wall = on('03', '04', '05', '09', '10', '11', '12')
  expect(rackWeek([...wall, ...on('21', '22', '27', '28', '28', '29')], window)).toEqual({ monday: '2026-11-23', days: 3 })
  expect(rackWeek([...wall, ...on('18', '21', '22', '27', '28', '29')], window)).toEqual({ monday: '2026-11-16', days: 3 })
  expect(rackWeek([...wall, ...on('18', '28', '29')], window)).toEqual({ monday: '2026-11-23', days: 2 })
  expect(rackWeek([...wall, ...on('18')], window)).toEqual({ monday: '2026-11-16', days: 1 })
  // A Friday book has no layer to exercise, so a proof about the layers passes it over.
  expect(rackWeek([...wall, ...on('18', '27', '28', '29')], window, { fridays: false })).toEqual({ monday: '2026-11-16', days: 1 })
  expect(() => rackWeek(wall, window)).toThrow('No whole week with one to 3 match days inside the snapshot window 2026-11-03 to 2026-11-29, so none hangs the Rack on a phone')
  expect(() => rackWeek([...wall, ...on('27')], window, { fridays: false })).toThrow('No whole week with one to 3 match days, none a Friday, inside')
})

test('the Rack’s metrics: a week with a book each side and a day long enough to fold, or the lack is named', () => {
  const on = (day: string, matches: number) => Array.from({ length: matches }, () => ({ competition: 'pl', kickoffUtc: `2026-11-${day}T17:00:00Z` }))
  const window = { from: '2026-11-02', to: '2026-11-29' }, asks = { least: 2, stories: true }
  // One long day, then three days of five, then two of which one is long.
  const alone = on('04', 9), short = [...on('13', 5), ...on('14', 5), ...on('15', 5)], pair = [...on('21', 6), ...on('22', 1)]
  expect(rackWeek([...alone, ...short, ...pair], window, asks)).toEqual({ monday: '2026-11-16', days: 2 })
  expect(rackWeek([...alone, ...short, ...pair], window)).toEqual({ monday: '2026-11-09', days: 3 })
  expect(() => rackWeek([...alone, ...short], window, asks)).toThrow('No whole week with 2 to 3 match days, one with 6 matches or more, inside the snapshot window 2026-11-02 to 2026-11-29')
  expect(() => rackWeek(alone, window, asks)).toThrow('No whole week with 2 to 3 match days')
  const full = (first: number, matches: number) => Array.from({ length: 7 }, (_, i) => on(String(first + i).padStart(2, '0'), i ? 1 : matches)).flat().map(f => ({ ...f, competition: 'ucl' }))
  expect(fullStoryWeek([...full(2, 5), ...full(9, 6)], window)).toBe('2026-11-09')
  expect(() => fullStoryWeek(full(2, 5), window)).toThrow('No whole UEFA week with seven books, one of 6 matches or more, inside the snapshot window')
})

test('the Rack’s markers: centred alone with a mouse, and on touch between Pause and the hint', () => {
  const box = (left: number, width: number) => ({ left, right: left + width, width })
  const markers = (left: number, count = 4) => Array.from({ length: count }, (_, i) => box(left + 44 * i, 44)), row = box(0, 360)
  // As measured at 360 px on 26 December 2026, with four markers and with three.
  const mouse = { fine: true, row, stop: box(58.03125, 108.828125), hint: box(166.859375, 135.09375), markers: markers(92) }
  const touch = { fine: false, row, stop: box(4, 108.828125), hint: box(288.828125, 67.171875), markers: markers(112.828125) }
  expect(markerRowFaults(mouse)).toEqual([])
  expect(markerRowFaults(touch)).toEqual([])
  expect(markerRowFaults({ ...touch, stop: box(4.703125, 108.828125), markers: markers(113.53125, 3), hint: box(245.53125, 109.765625) })).toEqual([])
  // Each layout is a fault under the other pointer.
  expect(markerRowFaults({ ...touch, fine: true })).toEqual(['the markers begin at 112.828125, and centred in 360 px they begin at 92'])
  expect(markerRowFaults({ ...mouse, fine: false })).toEqual(['Pause ends at 166.859375 and the markers begin at 92', 'the markers end at 268 and the hint begins at 166.859375'])
  expect(markerRowFaults({ ...touch, markers: markers(120) })).toEqual(['Pause ends at 112.828125 and the markers begin at 120', 'the markers end at 296 and the hint begins at 288.828125'])
  expect(markerRowFaults({ ...touch, hint: box(288.828125, 60) })).toEqual(['the row has 4 px before Pause and 11.171875 px after the hint'])
})

test('the Rack proofs: a week of four match days is opened above the phone’s wall', () => {
  const on = (...days: string[]) => days.map(day => ({ kickoffUtc: `2026-11-${day}T17:00:00Z` }))
  const fixtures = on('09', '10', '11', '12', '20', '21', '22')
  expect(rackWidth(fixtures, '2026-11-22')).toBe(390)
  expect(rackWidth(fixtures, '2026-11-22', 360)).toBe(360)
  expect(rackWidth(fixtures, '2026-11-12')).toBe(600)
})

test('the full-week proofs: the first whole week inside the window, not one the window cuts', () => {
  const week = (first: number, competition: string) => Array.from({ length: 7 }, (_, i) => ({ competition, kickoffUtc: `2026-11-${String(first + i).padStart(2, '0')}T17:00:00Z` }))
  // Seven books and a next volume in the week of 2 November, and the window begins on its Tuesday.
  const window = { from: '2026-11-03', to: '2026-11-22' }, fixtures = [...week(2, 'ucl'), ...week(16, 'ucl'), ...week(9, 'ucl')]
  expect(fullUefaWeek(fixtures, window)).toBe('2026-11-09')
  expect(fullShelfWeek(fixtures, window)).toBe('2026-11-09')
  expect(fullUefaWeek(fixtures, { ...window, from: '2026-11-02' })).toBe('2026-11-02')
  expect(() => fullUefaWeek([...week(2, 'ucl'), ...week(9, 'pl')], window)).toThrow('No whole UEFA week with seven books inside the snapshot window 2026-11-03 to 2026-11-22')
  expect(() => fullShelfWeek([...week(2, 'pl'), ...week(16, 'pl')], window)).toThrow('No whole week with seven spines and a next volume inside the snapshot window')
})

test('the full shelf: the next volume begins inside the window too', () => {
  const days = (first: number, count: number) => Array.from({ length: count }, (_, i) => ({ competition: 'pl', kickoffUtc: `2026-11-${String(first + i).padStart(2, '0')}T17:00:00Z` }))
  // Seven books in the week of 2 November, and one more on Monday the 9th.
  const fixtures = [...days(2, 7), ...days(9, 1)]
  expect(fullShelfWeek(fixtures, { from: '2026-11-02', to: '2026-11-09' })).toBe('2026-11-02')
  expect(() => fullShelfWeek(fixtures, { from: '2026-11-02', to: '2026-11-08' })).toThrow('No whole week with seven spines and a next volume inside the snapshot window 2026-11-02 to 2026-11-08')
})

test('motion: the clock edge is a lone kickoff with a later book in its week, on a phone’s Rack if one has it', () => {
  const at = (day: string, extra = {}) => ({ id: day, kickoffUtc: `2026-11-${day}T17:00:00Z`, status: 'scheduled', timeConfidence: 'exact', ...extra })
  const full = ['09', '10', '11', '12'].map(day => at(day))
  expect(clockEdge(full)).toMatchObject({ date: '2026-11-09', next: '2026-11-10', fixture: { id: '09' }, width: 600 })
  expect(clockEdge([...full, at('20'), at('21')])).toMatchObject({ date: '2026-11-20', next: '2026-11-21', width: 390 })
  // Not one whose time is unset, whose day has a second match, or that ends its week.
  expect(clockEdge([...full, at('20', { timeConfidence: 'date' }), at('21'), at('21'), at('22')])).toMatchObject({ date: '2026-11-09' })
  expect(() => clockEdge([at('20'), at('27')])).toThrow('No scheduled single-match day followed by another book this week')
})

// The seven matches as the counts were taken on them, written out here and not read from ENTRY_BOOK.
const entryMatches = ([
  ['pl:401878737', '12:30', 'Aston Villa', 'Leeds United'], ['pl:401878731', '15:00', 'Tottenham Hotspur', 'AFC Bournemouth'],
  ['pl:401878734', '15:00', 'Fulham', 'Brighton & Hove Albion'], ['pl:401879196', '15:00', 'Ipswich Town', 'Brentford'],
  ['pl:401879197', '15:00', 'Everton', 'Sunderland'], ['pl:401878733', '17:30', 'Hull City', 'Liverpool'],
  ['pl:401878732', '20:00', 'Newcastle United', 'Manchester City'],
] as const).map(([id, time, home, away]) => ({ id, kickoffUtc: `2026-12-26T${time}:00.000Z`, home: { name: home as string }, away: { name: away as string }, status: 'scheduled', timeConfidence: 'exact' }))

test('the entry counts are asked for on the book they were taken on, and not on another', () => {
  const [villa, ...rest] = entryMatches as [typeof entryMatches[number], ...typeof entryMatches]
  const other = { ...villa, id: 'pl:1', kickoffUtc: '2026-12-27T14:00:00.000Z' }
  const off = 'the matches of 2026-12-26 are not the 7 its counts were measured on: '
  const changed = 'the matches of 2026-12-26 are not as they were when its counts were measured: '
  expect(entryBookChange([other, ...entryMatches])).toBeNull()
  expect(entryBookChange([other])).toBe('the snapshot holds no book for 2026-12-26')
  expect(entryBookChange(rest)).toBe(`${off}pl:401878737 is gone`)
  expect(entryBookChange([...entryMatches, { ...other, kickoffUtc: '2026-12-26T21:00:00.000Z' }])).toBe(`${off}pl:1 is new`)
  // Moved within its day, and finished.
  expect(entryBookChange([{ ...villa, kickoffUtc: '2026-12-26T13:00:00.000Z' }, ...rest]))
    .toBe(`${changed}pl:401878737 is Aston Villa v Leeds United, scheduled, 2026-12-26T13:00:00.000Z, its time exact`)
  expect(entryBookChange([{ ...villa, status: 'finished' }, ...rest]))
    .toBe(`${changed}pl:401878737 is Aston Villa v Leeds United, finished, 2026-12-26T12:30:00.000Z, its time exact`)
})

test('the entry counts are asked for on each match once, between the two teams it was measured with', () => {
  const [villa, ...rest] = entryMatches as [typeof entryMatches[number], ...typeof entryMatches]
  const off = 'the matches of 2026-12-26 are not the 7 its counts were measured on: '
  expect(entryBookChange([...entryMatches, villa])).toBe(`${off}pl:401878737 is there 2 times`)
  expect(entryBookChange([...entryMatches, { ...villa, kickoffUtc: '2026-12-27T12:30:00.000Z' }])).toBe(`${off}pl:401878737 is there 2 times`)
  const swapped = { ...villa, home: villa.away, away: villa.home }, replaced = { ...villa, away: { name: 'Leicester City' } }
  for (const match of [swapped, replaced]) expect(entryBookChange([match, ...rest])).toContain(`pl:401878737 is ${match.home.name} v ${match.away.name}, scheduled`)
})

test('the entry book’s address keeps its week on the book’s own day, and on every day after it', () => {
  const search = new URL(entryAddress('http://127.0.0.1')).search
  // As the app reads it: a date that is today is dropped, and the week is then the clock's to choose.
  expect(canonicalSearch(`?date=${ENTRY_BOOK.date}`, ENTRY_BOOK.date)).toBe('')
  for (let day = 0; day < 14; day += 1) expect(canonicalSearch(search, addDays(ENTRY_BOOK.date, day))).toBe(search)
  expect(search).toBe(`?date=${startOfWeek(ENTRY_BOOK.date)}`)
})

// A stand-in browser: runProofs opens one, listens to it for crashed pages, hands it over, asks its version and closes it.
const hears = (listen = (_: (crash: object) => void) => {}) => () => ({ createCDPSession: async () => ({ send: async () => {}, on: (event: string, handler: (crash: object) => void) => { if (event === 'Target.targetCrashed') listen(handler) } }) })
const standIn = { version: async () => 'stand-in', close: async () => {}, target: hears() }
const later = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

test('every proof runs after one fails, and none that needs it is recorded as passed', async () => {
  const ran: string[] = [], said: string[] = [], opened: number[] = [], closed: number[] = []
  const open = (async () => { const id = opened.push(opened.length); return { ...standIn, id, close: async () => { closed.push(id) } } }) as never
  const proof = (name: string, needs?: string[], run = async () => {}) => ({ name, needs, run: async (browser: { id: number }) => { ran.push(`${name} ${browser.id}`); await run() } })
  const ends = await runProofs([
    proof('first'),
    proof('broken', [], async () => { throw new Error('the wall is upside down') }),
    proof('leans', ['first', 'broken']),
    proof('leans again', ['leans']),
    proof('moved on', [], async () => { throw new NotMeasured('the snapshot holds no book for 2026-12-26') }),
    // A rejection nobody awaited, as a page closed under a pending wait leaves behind.
    proof('stray', [], async () => { void Promise.reject(new Error('Target closed')) }),
    proof('last', ['first']),
  ], { open, say: (line: string) => said.push(line), settle: 0 })
  expect(Object.entries(ends).map(([name, end]) => [name, end.result])).toEqual([
    ['first', 'passed'], ['broken', 'failed'], ['leans', 'not run'], ['leans again', 'not run'], ['moved on', 'not measured'], ['stray', 'failed'], ['last', 'passed'],
  ])
  // Each that ran had a browser of its own, and each browser was closed.
  expect(ran).toEqual(['first 1', 'broken 2', 'moved on 3', 'stray 4', 'last 5'])
  expect(closed).toEqual([1, 2, 3, 4, 5])
  expect(said).toHaveLength(7)
  expect(openEnds(ends)).toEqual([
    'failed: broken: the wall is upside down', 'not run: leans: it needs broken', 'not run: leans again: it needs leans',
    'not measured: moved on: the snapshot holds no book for 2026-12-26', 'failed: stray: Target closed',
  ])
  await expect(runProofs([proof('a'), proof('a')], { open })).rejects.toThrow('two proofs are named a')
  await expect(runProofs([proof('a', ['b']), proof('b')], { open })).rejects.toThrow('a needs b, which does not come before it')
})

test('a rejection fails the proof that started the work, though a later proof is running when it comes', async () => {
  const said: string[] = [], open = (async () => standIn) as never
  const reject = (ms: number, why: string) => { void later(ms).then(() => { throw new Error(why) }) }
  reject(20, 'from before the run')
  const ends = await runProofs([
    { name: 'owner', run: async () => { reject(25, 'late one'); reject(35, 'late two') } },
    { name: 'leaned', needs: ['owner'], run: async () => {} },
    { name: 'leaned on that', needs: ['leaned'], run: async () => {} },
    { name: 'leaned and failed', needs: ['owner'], run: async () => { throw new Error('a fault of its own') } },
    { name: 'running', run: async () => { await later(80) } },
    { name: 'leans', needs: ['owner'], run: async () => {} },
    // Its rejection outranks the specimen it did not have, and comes after the last proof.
    { name: 'skipped', run: async () => { reject(30, 'behind the skip'); throw new NotMeasured('the snapshot holds no book') } },
    { name: 'last', run: async () => {} },
  ], { open, say: (line: string) => said.push(line), settle: 80 })
  expect(Object.entries(ends).map(([name, end]) => [name, end.result, end.why])).toEqual([
    ['owner', 'failed', 'late one'],
    ['leaned', 'not measured', 'it had run on what owner gave it, which did not pass after all'],
    ['leaned on that', 'not measured', 'it had run on what leaned gave it, which did not pass after all'],
    ['leaned and failed', 'failed', 'a fault of its own; it had run on what owner gave it, which did not pass after all'],
    ['running', 'passed', undefined], ['leans', 'not run', 'it needs owner'], ['skipped', 'failed', 'behind the skip'], ['last', 'passed', undefined],
    [UNOWNED, 'failed', 'from before the run'],
  ])
  expect(ends).toHaveProperty('owner.rejections', ['late one', 'late two'])
  expect(said).toContain('failed late: owner: late one')
  expect(openEnds(ends)).toContain('failed: owner: late one; and nobody awaited: late two')
  expect(openEnds(ends)).toContain('failed: outside every proof: from before the run')
})

test('an error that comes after the run has ended still fails its proof, and the ends are handed over again', async () => {
  const events = ['unhandledRejection', 'uncaughtException'] as const, before = events.map(event => process.listeners(event as 'uncaughtException'))
  const said: string[] = [], handed: Awaited<ReturnType<typeof runProofs>>[] = []
  let end = () => {}
  const ended = new Promise<void>(resolve => { end = resolve }), results = (ends: object) => Object.entries(ends).map(([name, { result, why }]) => [name, result, why])
  try {
    const ends = await runProofs([
      { name: 'owner', run: async () => { void ended.then(() => { throw new Error('rejected after the end') }) } },
      { name: 'leaned', needs: ['owner'], run: async () => {} },
      { name: 'leaned on that', needs: ['leaned'], run: async () => {} },
      { name: 'timer', run: async () => { void ended.then(() => { setTimeout(() => { throw new Error('thrown after the end') }, 20) }) } },
      { name: 'other', run: async () => {} },
    ], { open: (async () => standIn) as never, say: (line: string) => said.push(line), settle: 0, late: ((ends: (typeof handed)[number]) => handed.push(ends)) as never })
    expect(results(ends).map(([name, result]) => [name, result])).toEqual([['owner', 'passed'], ['leaned', 'passed'], ['leaned on that', 'passed'], ['timer', 'passed'], ['other', 'passed']])
    end()
    await later(100)
    const leaned = (on: string) => `it had run on what ${on} gave it, which did not pass after all`
    const first = [['owner', 'failed', 'rejected after the end'], ['leaned', 'not measured', leaned('owner')], ['leaned on that', 'not measured', leaned('leaned')]]
    expect(handed.map(results)).toEqual([
      [...first, ['timer', 'passed', undefined], ['other', 'passed', undefined]],
      [...first, ['timer', 'failed', 'thrown after the end'], ['other', 'passed', undefined]],
    ])
    expect(said.slice(-2)).toEqual(['failed late: owner: rejected after the end', 'failed late: timer: thrown after the end'])
  } finally {
    // With `late` the runner listens until its process ends, and this one has more tests to run.
    events.forEach((event, i) => { for (const listener of process.listeners(event as 'uncaughtException')) if (!before[i]!.includes(listener)) process.off(event, listener) })
  }
})

test('a request whose answer is refused fails its proof with that error, and was never left without a handler', async () => {
  // Three stand-in pages: a request comes while each loads, and Chrome refuses the proof's answer to it.
  const refused = async () => { throw new Error('Request is already handled!') }
  const requests = { page: { url: () => 'http://127.0.0.1/app.js', resourceType: () => 'script', continue: refused }, photograph: { url: () => 'http://127.0.0.1/photographs/sat.jpg', respond: refused } }
  const browser = (request: object) => {
    let asked = (_: object) => {}
    const step = () => later(0), page = { setViewport: step, setRequestInterception: step, evaluateOnNewDocument: step, waitForSelector: step, waitForNetworkIdle: step, $$eval: step,
      on: (_: string, handler: typeof asked) => { asked = handler }, goto: async () => { asked(request); await later(5) }, evaluate: async () => ({ oswald: false }) }
    return { ...standIn, createBrowserContext: async () => ({ newPage: async () => page, close: step }) }
  }
  const browsers = [requests.page, requests.photograph, requests.page].map(browser), late: unknown[] = [], handled = (promise: unknown) => late.push(promise)
  const origins = { vite: 'http://127.0.0.1' }
  process.on('rejectionHandled', handled)
  try {
    const ends = await runProofs([
      { name: 'photographs, a script', run: (b: never) => provePhotographFallback(b, origins, '2026-11-30', null) },
      { name: 'photographs, a photograph', run: (b: never) => provePhotographFallback(b, origins, '2026-11-30', null) },
      { name: 'lockup', run: (b: never) => proveFallbackLockup(b, origins) },
    ], { open: (async () => browsers.shift()) as never, say: () => {}, settle: 20 })
    for (const end of Object.values(ends)) {
      expect(end).toMatchObject({ result: 'failed', why: 'Request is already handled!' })
      expect(end).not.toHaveProperty('rejections')
    }
    expect(late).toEqual([])
  } finally { process.off('rejectionHandled', handled) }
})

test('a proof whose browser is gone before it is closed has failed, though the proof gave no error', async () => {
  const gone = { ...standIn, version: async () => { throw new Error('Connection closed.') } }
  const browsers = [gone, gone, gone, standIn], open = (async () => browsers.shift()) as never
  const ends = await runProofs([
    { name: 'crashed', run: async () => {} },
    { name: 'crashed and skipped', run: async () => { throw new NotMeasured('the snapshot holds no book') } },
    { name: 'crashed and failed', run: async () => { throw new Error('marker 8 is cut') } },
    { name: 'next', run: async () => {} },
  ], { open, say: () => {}, settle: 0 })
  const why = 'its browser was gone before the proof ended: Connection closed.'
  expect(Object.entries(ends).map(([name, end]) => [name, end.result, end.why])).toEqual([['crashed', 'failed', why], ['crashed and skipped', 'failed', why],
    ['crashed and failed', 'failed', `${why}; marker 8 is cut`], ['next', 'passed', undefined]])
})

test('a page that crashes fails its proof, though the proof asks nothing more of it', async () => {
  let crash = (_: object) => {}
  const open = (async () => ({ ...standIn, target: hears(handler => { crash = handler }) })) as never, crashed = { status: 'crashed', errorCode: 5 }
  const ends = await runProofs([
    { name: 'crashed', run: async () => { crash(crashed) } },
    { name: 'crashed and skipped', run: async () => { crash(crashed); throw new NotMeasured('the snapshot holds no book') } },
    { name: 'crashed and failed', run: async () => { crash(crashed); throw new Error('Runtime.evaluate timed out') } },
    { name: 'next', run: async () => {} },
  ], { open, say: () => {}, settle: 0 })
  const why = 'a page in its browser crashed (crashed, 5)'
  expect(Object.entries(ends).map(([name, end]) => [name, end.result, end.why])).toEqual([['crashed', 'failed', why], ['crashed and skipped', 'failed', why],
    ['crashed and failed', 'failed', `${why}; Runtime.evaluate timed out`], ['next', 'passed', undefined]])
})

test('a proof says how its browser is started, and posterScrollbar has its scrollbars from the browser the runner watches', async () => {
  const at = (day: number) => ({ competition: 'pl', kickoffUtc: `2026-11-${String(day).padStart(2, '0')}T17:00:00Z` })
  const listed = posterProofs({ origins: {}, fixtures: [2, 3, 4, 5, 6, 7, 8, 9].map(at), window: { from: '2026-11-02', to: '2026-11-15' }, out: '', results: [], contrasts: [] } as never)
  const scrollbar = listed.filter(({ name }) => name === 'posterScrollbar'), started: unknown[] = []
  const open = (async (options?: object) => { started.push(options); return { ...standIn, version: async () => { throw new Error('Connection closed.') } } }) as never
  const ends = await runProofs([...scrollbar, { name: 'other', run: async () => {} }], { open, say: () => {}, settle: 0 })
  expect(started).toEqual([{ ignoreDefaultArgs: ['--hide-scrollbars'] }, undefined])
  expect(ends).toMatchObject({ posterScrollbar: { result: 'failed', why: 'its browser was gone before the proof ended: Connection closed.' } })
})

test('a line of the app written another way fails the proofs that read it, by name, and the rest still run', async () => {
  const fs = await vi.importActual<typeof import('node:fs')>('node:fs')
  const reworded = async (file: string, was: string, now: string) => {
    const read = (at: string | URL, encoding: 'utf8') => {
      const text = fs.readFileSync(at, encoding)
      if (!String(at).endsWith(file)) return text
      expect(text).toContain(was)
      return text.replace(was, now)
    }
    vi.resetModules()
    vi.doMock('node:fs', () => ({ ...fs, default: fs, readFileSync: read }))
    return import('../scripts/evidence.mjs')
  }
  // Three match days in one week and seven in the next, each long enough for "More stories".
  const fixtures = [2, 3, 4, 9, 10, 11, 12, 13, 14, 15].flatMap(day => Array.from({ length: 6 }, () => ({ competition: 'ucl', kickoffUtc: `2026-11-${String(day).padStart(2, '0')}T17:00:00Z` })))
  const window = { from: '2026-11-02', to: '2026-11-15' }
  try {
    const part = await reworded('PosterPart.tsx', 'shown.length >= 6', '6 <= shown.length')
    const listed = part.posterProofs({ origins: {}, fixtures, window, out: '', results: [], contrasts: [] } as never)
    const ends = await part.runProofs(listed.filter(({ name }) => ['fewMarkers', 'rackMetrics', 'hiddenWeek'].includes(name)), { open: (async () => standIn) as never, say: () => {}, settle: 0 })
    expect(Object.entries(ends).map(([name, end]) => [name, end.result, end.why])).toEqual([
      ['fewMarkers', 'passed', undefined],
      ['rackMetrics', 'failed', 'src/components/PosterPart.tsx no longer gives the matches a day needs for "More stories"'],
      ['hiddenWeek', 'passed', undefined],
    ])
    expect(part.rackWeek(fixtures, window)).toEqual({ monday: '2026-11-02', days: 3 })
    const wall = await reworded('wallGeometry.ts', 'export const WALL_SLIDES = ', 'export const WALL_SLIDES: number = ')
    expect(() => wall.rackWeek(fixtures, window)).toThrow('src/lib/wallGeometry.ts no longer gives WALL_SLIDES')
    expect(wall.fullStoryWeek(fixtures, window)).toBe('2026-11-09')
  } finally { vi.doUnmock('node:fs'); vi.resetModules() }
})

test('beside a classic scrollbar every marker is whole, and the one it cuts is named', () => {
  const at = (width: number, left: number, count: number) => Array.from({ length: count }, (_, i) => ({ left: left + width * i, right: left + width * (i + 1), top: 700, bottom: 744, width, height: 44 }))
  expect(markerFaults(at(44, 84.5, 4), 345)).toEqual([])
  // Eight have less than 44 px each in 345, and an equal share is whole.
  expect(markerFaults(at(43.125, 0, 8), 345)).toEqual([])
  expect(markerFaults(at(40, 0, 8), 345)).toHaveLength(8)
  // The phone's wall in a 360 px window, 15 px of it the scrollbar's.
  expect(markerFaults(at(44, 4, 8), 345)).toEqual(['marker 8 is 44 × 44 from 312 to 356, and the page shows 0 to 345'])
})

test('markers that fit only by lying over one another are named, and markers in two rows are not', () => {
  // Eight whole markers inside 345 px, each 4 px or more over its neighbour.
  const box = (left: number, top = 700) => ({ left, right: left + 44, top, bottom: top + 44, width: 44, height: 44 })
  const squeezed = Array.from({ length: 8 }, (_, i) => box(40 * i))
  expect(markerFaults(squeezed, 345)).toHaveLength(7)
  expect(markerFaults(squeezed, 345)[0]).toBe('marker 1 overlaps marker 2, from 40 to 44')
  expect(markerFaults([box(0), box(44), box(0, 744), box(44, 744)], 345)).toEqual([])
})

test('in a row too narrow for 44 px each, a marker wider than its share is named', () => {
  const row = (...widths: number[]) => widths.map((width, i) => {
    const left = widths.slice(0, i).reduce((sum, w) => sum + w, 0)
    return { left, right: left + width, top: 700, bottom: 744, width, height: 44 }
  })
  // Eight that fill 345 px, whole and side by side, the first wider than its eighth.
  expect(markerFaults(row(43.234375, ...Array(7).fill(43.109375)), 345)).toEqual(['marker 1 is 43.234375 px wide, and an equal share of 345 is 43.125'])
  // As Chrome lays out eight equal shares, each to a 64th of a pixel.
  expect(markerFaults(row(...Array(8).fill(43.125)), 345)).toEqual([])
  expect(markerFaults(row(...Array(8).fill(43.109375)), 345)).toEqual([])
  // With room for 44 px each, a wider one takes nothing from the others.
  expect(markerFaults(row(60, 44, 44, 44), 345)).toEqual([])
  // One whole 44 px marker does not excuse the seven it takes the room from.
  expect(markerFaults(row(44, ...Array(7).fill(43.857)), 351)).toEqual(['marker 1 is 44 px wide, and an equal share of 351 is 43.875'])
})

test('where eight do not fit one row, two rows of four whole markers pass, and a cut, covered or narrow one is named', () => {
  // The phone's wall on a 345 px page (issue 523), as Chrome lays it out.
  const columns = [4, 101.65625, 199.3125, 296.96875]
  const rows = (width = 44) => [700, 744].flatMap(top => columns.map(left => ({ left, right: left + width, top, bottom: top + 44, width, height: 44 })))
  const moved = (index: number, left: number) => rows().map((box, i) => i === index ? { ...box, left, right: left + 44 } : box)
  expect(markerFaults(rows(), 345)).toEqual([])
  expect(markerFaults(moved(7, 312), 345)).toEqual(['marker 8 is 44 × 44 from 312 to 356, and the page shows 0 to 345'])
  expect(markerFaults(moved(5, 40), 345)).toEqual(['marker 5 overlaps marker 6, from 40 to 48'])
  // Two rows excuse only markers that are whole: under 44 px, each is still held to an equal share.
  expect(markerFaults(rows(43.96), 345)).toHaveLength(8)
  // One 64th of a pixel short, the least Chrome can draw, is short.
  expect(markerFaults(rows(43.984375), 345)).toHaveLength(8)
})

test('whole markers in any rows but two of four are held to an equal share', () => {
  const hung = (columns: number[], count: number) => Array.from({ length: count }, (_, i) => {
    const left = columns[i % columns.length], top = 700 + 44 * Math.floor(i / columns.length)
    return { left, right: left + 44, top, bottom: top + 44, width: 44, height: 44 }
  })
  // Eight in three columns, 3 + 3 + 2, on the 345 px page.
  const three = markerFaults(hung([4, 150.5, 297], 8), 345)
  expect(three).toHaveLength(8)
  expect(three[0]).toBe('marker 1 is 44 px wide, and an equal share of 345 is 43.125')
  // 5 + 3 is two rows, and so is 3 + 3 of six, but neither is the wall's.
  expect(markerFaults(hung([4, 77, 150, 223, 296], 8), 345)).toHaveLength(8)
  expect(markerFaults(hung([4, 108, 212], 6), 260)).toHaveLength(6)
})

test('the hidden week: seven hidden sections in each lens, or the fault is named', () => {
  const expected = Array.from({ length: 7 }, (_, i) => ({ date: `2026-11-${String(9 + i).padStart(2, '0')}`, count: i + 1 }))
  const days = expected.map(({ date, count }) => ({ date, hidden: count }))
  for (const lens of ['poster', 'ledger']) {
    expect(hiddenWeekFaults(lens, { days, rows: 0 }, expected)).toEqual([])
    // The sparse week the old check accepted: one hidden section, and six days drawn as gaps.
    expect(hiddenWeekFaults(lens, { days: days.slice(2, 3), rows: 0 }, expected)).toEqual(
      expected.filter((_, i) => i !== 2).map(({ date }) => `${lens}: no hidden section for ${date}`))
    expect(hiddenWeekFaults(lens, { days: days.slice(1), rows: 0 }, expected)).toEqual([`${lens}: no hidden section for 2026-11-09`])
    expect(hiddenWeekFaults(lens, { days: [days[1]!, ...days.slice(1)], rows: 0 }, expected)).toEqual([
      `${lens}: no hidden section for 2026-11-09`, `${lens}: 2 sections for 2026-11-10`])
    // An empty day standing in for a hidden one: its section is there and says nothing is hidden.
    expect(hiddenWeekFaults(lens, { days: days.map((day, i) => i === 4 ? { ...day, hidden: null } : day), rows: 0 }, expected))
      .toEqual([`${lens}: 2026-11-13 says nothing hidden, expected 5`])
    expect(hiddenWeekFaults(lens, { days: days.map((day, i) => i === 6 ? { ...day, hidden: 6 } : day), rows: 0 }, expected))
      .toEqual([`${lens}: 2026-11-15 says 6 hidden, expected 7`])
    expect(hiddenWeekFaults(lens, { days: [...days, { date: '2026-11-16', hidden: 2 }], rows: 0 }, expected))
      .toEqual([`${lens}: a section for 2026-11-16, outside the week`])
    expect(hiddenWeekFaults(lens, { days: [...days].reverse(), rows: 0 }, expected)).toEqual([`${lens}: the sections are out of order`])
    expect(hiddenWeekFaults(lens, { days, rows: 3 }, expected)).toEqual([`${lens}: 3 fixture rows shown`])
  }
})

test('a Rack frame is a plain viewport capture cropped to the Rack, never a clipped one', async () => {
  // A 4 × 3 capture whose pixel at (x, y) is [x, y, 9], opaque.
  const capture = { width: 4, height: 3, data: Uint8Array.from({ length: 48 }, (_, i) => [(i >> 2) % 4, (i >> 2) >> 2, 9, 255][i % 4]!) }
  const asked: unknown[] = []
  const page = { screenshot: async (options: unknown) => { asked.push(options); return 'png' } }
  const frame = await rackFrame(page, { x: 1, y: 1, width: 2, height: 2 }, (png: unknown) => { expect(png).toBe('png'); return capture })
  expect([...frame]).toEqual([1, 1, 9, 2, 1, 9, 1, 2, 9, 2, 2, 9])
  // A clip, or a capture beyond the viewport, makes Chrome resize the page on every frame,
  // and a resize can drop a crossing's stocks (docs/v0.2.6-ideas.md, row 156).
  expect(asked).toEqual([{ captureBeyondViewport: false }])
  expect(() => cropRgb(capture, { x: 3, y: 0, width: 2, height: 1 })).toThrow('box 3,0 2×1 is not inside the 4×3 capture')
  expect(() => cropRgb(capture, { x: 0, y: .5, width: 2, height: 1 })).toThrow('box 0,0.5 2×1 is not inside the 4×3 capture')
})

test('the effects are measured on an element that stands still: one that moves or changes size is named', async () => {
  // A black 8 × 8 capture, and a page whose measured element stands at 2, 2 until `moves` moves it.
  const chunk = (type: string, data: Buffer) => Buffer.concat([Buffer.from([0, 0, 0, data.length]), Buffer.from(type), data, Buffer.alloc(4)])
  const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', Buffer.from([0, 0, 0, 8, 0, 0, 0, 8, 8, 2, 0, 0, 0])), chunk('IDAT', deflateSync(Buffer.alloc(8 * 25))), chunk('IEND', Buffer.alloc(0))])
  const browser = (moves: (surface: string, frame: number) => object) => ({ newPage: async () => {
    let frame = 0, surface = ''
    const el = { scrollIntoView: () => {}, querySelector: () => ({}), hasAttribute: () => true, getBoundingClientRect: () => ({ x: 2, y: 2, width: 4, height: 4, ...moves(surface, frame) }) }
    const step = async () => {}
    return { setViewport: step, evaluateOnNewDocument: step, goto: step, close: step, mouse: { move: step }, evaluate: async (_: unknown, at?: number) => at === undefined ? 0 : undefined,
      $: async () => ({ boundingBox: async () => el.getBoundingClientRect() }), $eval: async (selector: string, read: (el: object) => unknown) => { surface = selector; return read(el) }, screenshot: async () => { frame += 1; return png } }
  } }) as never
  const dates = { quiet: '2027-03-22', rack: '2027-03-01' }, torch = '.fixture-poster'
  vi.stubGlobal('window', {})
  try {
    expect((await effectWindows(browser(() => ({})), 'http://127.0.0.1', dates)).map(({ surface, pass }) => [surface, pass])).toEqual([['rack', true], ['quiet', true], ['part', true], ['shelf', true], ['torch', true]])
    await expect(effectWindows(browser((surface, frame) => surface === torch && frame >= 1 ? { y: 102 } : {}), 'http://127.0.0.1', dates))
      .rejects.toThrow('torch: at frame 1 the measured element is 4 × 4 at 2, 102, and its crop was taken at 4 × 4 at 2, 2')
    await expect(effectWindows(browser((surface, frame) => surface === '.part-plate' && frame === 40 ? { width: 4.5 } : {}), 'http://127.0.0.1', dates))
      .rejects.toThrow('part: at frame 40 the measured element is 4.5 × 4 at 2, 2')
  } finally { vi.unstubAllGlobals() }
})

test('at 0 px only the written dot of a wall placard’s date is let through, and not the date', async () => {
  // A stand-in for the page: its text nodes, and the element each one stands in.
  const inside = (place: string, className: string, size: number) => ({ className, tagName: 'P', size, checkVisibility: () => true, closest: () => null, matches: (selector: string) => selector === place })
  const placard = inside('.wall-placard .book-date', 'book-date', 0), elsewhere = inside('', 'book-date', 0), drawn = inside('', '', 14)
  const texts = [[' · ', placard], ['SAT 5 DEC', placard], ['· 2 MATCHES', placard], ['25 MATCHES', drawn], [' · ', elsewhere]] as const
  const nodes = texts.map(([textContent, parentElement]) => ({ textContent, parentElement }))
  let at = -1
  vi.stubGlobal('document', { body: { querySelectorAll: () => [] }, createTreeWalker: () => ({ nextNode: () => nodes[++at] ?? null }) })
  vi.stubGlobal('NodeFilter', { SHOW_TEXT: 4 })
  vi.stubGlobal('innerWidth', 1440)
  vi.stubGlobal('getComputedStyle', (el: { size: number }) => ({ fontSize: `${el.size}px` }))
  try {
    const { under } = await readType({ evaluate: async (read: (tab: string) => unknown, tab: string) => read(tab) } as never)
    expect(under.map(({ size, text }: { size: number; text: string }) => [size, text])).toEqual([[0, 'SAT 5 DEC'], [0, '· 2 MATCHES'], [0, '·']])
  } finally { vi.unstubAllGlobals() }
})

test('a proof that hovers says that Chrome has no mouse, and does not blame the page', async () => {
  const page = (fine: boolean) => ({ evaluate: async () => fine }) as never
  await expect(needMouse(page(true))).resolves.toBeUndefined()
  await expect(needMouse(page(false))).rejects.toThrow('this proof needs a mouse or a trackpad, and this Chrome reports neither')
})
