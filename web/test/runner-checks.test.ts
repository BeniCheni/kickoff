import { expect, test } from 'vitest'
import {
  bannerFaults, feedbackFaults, heaviestWholeWeek, hiddenHeightWeek, hiddenWeekFaults, motionFaults, reducedChromeFaults,
  serverMotionFaults, sevenHiddenDays, weekDayCounts,
} from '../scripts/evidence.mjs'
import { cropRgb, rackFrame } from '../scripts/decoration-evidence.mjs'

test('reduced motion: a control with no running transition passes, one that keeps a duration is named', () => {
  const still = { 'theme disc': [], 'lens thumb': [], 'lens label': [], 'disc hit area': [], tab: [], 'tab underline': [] }
  expect(reducedChromeFaults(still)).toEqual([])
  expect(reducedChromeFaults({ ...still, 'lens thumb': ['background-color 0.18s', 'color 0.18s'], tab: ['color 0.15s'] })).toEqual([
    'lens thumb still runs background-color 0.18s, color 0.18s',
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
  // A seven-date week the window cuts is no specimen, and so the hard-coded week is skipped once it is cut.
  expect(sevenHiddenDays(sparse, { from: '2026-11-10', to: '2026-11-29' }, '2026-11-09')).toBe(false)
  expect(sevenHiddenDays(sparse, window, '2026-10-26')).toBe(false)
  // No whole week with seven dates: the proof stops and names the window.
  expect(() => hiddenHeightWeek(on('2026-11-18', 9), window))
    .toThrow('No whole week with fixtures on seven Brooklyn dates inside the snapshot window 2026-11-02 to 2026-11-29')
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
