import { expect, it } from 'vitest'
import { phoneWallGeometry, wallGeometry, WALL_POSITIONS } from '../src/lib/wallGeometry'

// Board G2b's growth table, retyped from section 15.3 of the handoff, and the positions
// the G-Wall templates draw. [left, top, width, height] for each hang.
const table = {
  '1440x900': { wall: 792, gap: 14, margin: 16, title: 64, taglines: true, hangs: [
    [16, 296, 188, 235], [218, 232, 248, 310], [480, 148, 480, 600], [974, 232, 248, 310], [1236, 296, 188, 235]] },
  '1920x1080': { wall: 972, gap: 26, margin: 28, title: 64, taglines: true, hangs: [
    [28, 341, 244, 305], [298, 257, 324, 405], [648, 148, 624, 780], [1298, 257, 324, 405], [1648, 341, 244, 305]] },
  '2560x1440': { wall: 1332, gap: 88, margin: 88, title: 96, taglines: true, hangs: [
    [88, 610, 280, 350], [456, 514, 376, 470], [920, 388, 720, 900], [1728, 514, 376, 470], [2192, 610, 280, 350]] },
  // The short-window floor (G5-3).
  '1440x780': { wall: 672, gap: 54, margin: 56, title: 64, taglines: false, hangs: [
    [56, 267, 164, 205], [274, 215, 200, 250], [528, 148, 384, 480], [966, 215, 200, 250], [1220, 267, 164, 205]] },
} as const

it.each(Object.entries(table))('reproduces the growth table at %s', (window, expected) => {
  const [width, height] = window.split('x').map(Number) as [number, number]
  const g = wallGeometry(width, height)
  expect({ wall: g.wall, gap: g.gap, margin: g.margin, title: g.title, taglines: g.taglines }).toEqual({
    wall: expected.wall, gap: expected.gap, margin: expected.margin, title: expected.title, taglines: expected.taglines,
  })
  expect(WALL_POSITIONS.map(p => [g.hangs[p].left, g.hangs[p].top, g.hangs[p].width, g.hangs[p].height])).toEqual(expected.hangs)
})

it('caps the centre book at 1280 so five books and six minimum gaps fit', () => {
  // 1280 × 800: the height alone already gives a centre that fits.
  const short = wallGeometry(1280, 800)
  expect(short.wall).toBe(692)
  expect(short.hangs.center).toEqual({ left: 440, top: 148, width: 400, height: 500 })
  expect(short.hangs.left).toMatchObject({ width: 208, height: 260 })
  expect(short.hangs['far-left']).toMatchObject({ left: 24, width: 164, height: 205 })
  expect([short.gap, short.margin]).toEqual([22, 24])
  // 1280 × 900: the height would give 480 × 600, the 1440 column, which is 1424 px with
  // its minimum gaps. The width rule holds the centre at the widest that fits.
  const tall = wallGeometry(1280, 900)
  expect(tall.hangs.center.width).toBeLessThan(480)
  expect(tall.hangs.center.top + tall.hangs.center.height).toBe(tall.wall - 44)
})

it('insets the band by the hang margin from 1512 px and by 24 px under it', () => {
  // G2b's row "Band groups, inset": 24, 28 and 88, "minimum 24; under 1512 px it stays 24".
  expect([wallGeometry(1440, 900).inset, wallGeometry(1920, 1080).inset, wallGeometry(2560, 1440).inset]).toEqual([24, 28, 88])
  // G2c draws the groups 24 px in at 1440 × 780, where the smaller books leave a margin of 56.
  expect([wallGeometry(1440, 780).margin, wallGeometry(1440, 780).inset]).toEqual([56, 24])
  expect(wallGeometry(1511, 900).inset).toBe(24)
  const at1512 = wallGeometry(1512, 900)
  expect(at1512.inset).toBe(Math.floor(at1512.margin))
  for (let width = 1512; width <= 3840; width += 7) expect(wallGeometry(width, 1080).inset, String(width)).toBeGreaterThanOrEqual(24)
})

it('keeps every cover 4:5, inside the wall and clear of its neighbours at every window', () => {
  for (let width = 1265; width <= 3840; width += 5) {
    for (const height of [600, 780, 800, 899, 900, 1000, 1080, 1200, 1440, 2160]) {
      const g = wallGeometry(width, height)
      const hangs = WALL_POSITIONS.map(p => g.hangs[p])
      expect(g.gap, width + 'x' + height).toBeGreaterThanOrEqual(12)
      expect(g.margin, width + 'x' + height).toBeGreaterThanOrEqual(12)
      for (const [i, hang] of hangs.entries()) {
        expect(hang.height * 4, width + 'x' + height).toBe(hang.width * 5)
        expect(Number.isInteger(hang.left) && Number.isInteger(hang.top) && Number.isInteger(hang.height)).toBe(true)
        expect(hang.top).toBeGreaterThanOrEqual(148)
        expect(hang.top + hang.height).toBeLessThanOrEqual(g.wall - 44)
        const next = hangs[i + 1]
        if (next) expect(next.left - hang.left - hang.width).toBe(g.gap)
      }
      expect(hangs[4]!.left + hangs[4]!.width).toBeLessThanOrEqual(width - Math.floor(g.margin))
      expect(hangs[0]!.width).toBeGreaterThanOrEqual(164)
    }
  }
})

it('holds the wall at the 780 floor in a shorter window', () => {
  expect(wallGeometry(1440, 600)).toEqual({ ...wallGeometry(1440, 780), taglines: false })
})

// The phone templates (G-Phone-390, G-Phone-360, G-Phone-402): the cover 304 x 380, 106 px down,
// and a 274 x 342 sliver each side, 10 px off it and 20 px lower. The far hangs are never shown.
const phones = {
  390: { wall: 498, hangs: [[43, 106, 304, 380], [-241, 126, 274, 342], [357, 126, 274, 342]] },
  360: { wall: 486, hangs: [[28, 106, 304, 380], [-256, 126, 274, 342], [342, 126, 274, 342]] },
  402: { wall: 498, hangs: [[49, 106, 304, 380], [-235, 126, 274, 342], [363, 126, 274, 342]] },
} as const

it.each(Object.entries(phones))('hangs the phone wall as the template draws it at %s px', (width, expected) => {
  const g = phoneWallGeometry(Number(width))
  expect({ size: g.size, width: g.width, wall: g.wall, title: g.title, taglines: g.taglines }).toEqual({
    size: 'phone', width: Number(width), wall: expected.wall, title: 36, taglines: false,
  })
  expect((['center', 'left', 'right'] as const).map(p => [g.hangs[p].left, g.hangs[p].top, g.hangs[p].width, g.hangs[p].height])).toEqual(expected.hangs)
  // The far hangs stand off the window, so nothing of them could show.
  expect(g.hangs['far-left'].left + g.hangs['far-left'].width).toBeLessThan(0)
  expect(g.hangs['far-right'].left).toBeGreaterThan(Number(width))
})

it('names the desktop wall as the desk size', () => {
  expect(wallGeometry(1440, 900).size).toBe('desk')
})
