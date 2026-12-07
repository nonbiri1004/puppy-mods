import { expect, test } from 'claude-code/testing'

import { checkColors } from '../hooks/make-colors.js'
import { lookColors, lookFor } from '../hooks/look'
import { makeColors } from '../hooks/make-colors.js'
import { BRAND, contrast as ratio, ROLES } from '../hooks/palette'
import { DEFAULT_PREFS, keepUnknown, parsePrefs } from '../hooks/prefs'
import { BOOKMARK, STYLES, TAPE } from '../hooks/style'

// WCAG contrast of two colors; an 8-digit hex is laid over `under` first
const rgb = (hex: string, under = '#000000'): number[] => {
  const ch = (h: string, i: number) => parseInt(h.slice(1 + 2 * i, 3 + 2 * i), 16)
  const a = hex.length === 9 ? ch(hex, 3) / 255 : 1
  return [0, 1, 2].map(i => ch(hex, i) * a + ch(under, i) * (1 - a))
}
const lum = (c: number[]) =>
  c.map(v => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i]!, 0)
const contrast = (a: number[], b: number[]) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p)
  return (x! + 0.05) / (y! + 0.05)
}

const backdrop = (scene: string) =>
  ({ plugin: 'puppy-theme', component: 'Backdrop', props: { plugin: 'puppy-theme', scene, glass: { blur: 16, opacity: 0.6 } } }) as const

test('the baibai colors use only names the app knows, and Desktop paints them', () => {
  const { colors, problems } = lookColors()
  expect(problems.filter(line => line.startsWith("Desktop won't paint"))).toEqual([])
  // checkColors also lists the soft contrast lines; keep only the ones that
  // would paint nothing or stop the theme
  const hard = checkColors(colors).filter(line => !/ is [\d.]+:1 in (light|dark) mode/.test(line))
  expect(hard).toEqual([])
})

// Which gray stop each surface and text takes, as make-colors.js lays them out
// (the anchors come back at these stops, which the test checks too).
const surfaces = (mode: 'light' | 'dark') => {
  const p = BRAND
  const anchors = { 'surface-0': p[mode].wall, 'surface-1': p[mode].card, ...(mode === 'light' ? { 'surface-2': p[mode].card } : {}), 'text-primary': p[mode].text, 'text-muted': p[mode].muted }
  const { theme } = makeColors({ label: 'baibai', roles: ROLES, [mode]: { gray: { anchors } } })
  const g = (theme.inputs as Record<string, Record<string, string>>)[mode]!
  const d = mode === 'dark'
  const at = (k: string) => g[k]!
  return {
    s: [at(d ? 'gray-900' : 'gray-20'), at(d ? 'gray-850' : 'gray-10'), at(d ? 'gray-830' : 'gray-0'), at(d ? 'gray-800' : 'gray-0')],
    text: d ? at('gray-50') : at('gray-900'),
    muted: at('gray-400'),
    secondary: at(d ? 'gray-200' : 'gray-600'),
    wall: p[mode].wall,
  }
}

test('tool rows are quiet code-font lines with no box, their words 4.5:1 on the wall', () => {
  for (const s of Object.values(STYLES)) {
    expect(s.ToolUse).toEqual({ color: 'text-secondary', fontFamily: ['code'] })
  }
  for (const mode of ['light', 'dark'] as const) {
    const t = surfaces(mode)
    expect(ratio(t.secondary, t.s[0]!)).toBeGreaterThanOrEqual(4.5)
  }
})

for (const mode of ['light', 'dark'] as const) {
  test(`baibai ${mode}: text-primary is 7:1 on every surface and text-muted 4.5:1 on surface-0 and surface-2`, () => {
    const t = surfaces(mode)
    expect(t.s[0]).toBe(t.wall)
    for (const s of t.s) expect(ratio(t.text, s)).toBeGreaterThanOrEqual(7)
    expect(ratio(t.muted, t.s[0]!)).toBeGreaterThanOrEqual(4.5)
    expect(ratio(t.muted, t.s[2]!)).toBeGreaterThanOrEqual(4.5)
  })
}

test("baibai wears the brand's colors, and the app's own wears none but keeps the messages and sounds", () => {
  const brand = lookFor(DEFAULT_PREFS)
  expect(brand.colors).toBe(lookColors().colors)
  const own = lookFor({ ...DEFAULT_PREFS, colors: 'app' })
  expect(own).not.toHaveProperty('colors')
  expect(own.style).toBe(brand.style)
  expect(own.sound).toEqual(brand.sound)
  // the pixel card names its colors, so with none of the look's they are the app's
  expect(JSON.stringify(own.style)).toContain('bg-user-message')
  expect(lookFor({ ...DEFAULT_PREFS, colors: 'app', messages: 'app' })).toEqual({ sound: own.sound })
})

test('the git status colors come from the look: no orange, and 4.5:1 on the cards', () => {
  const hsl = (h: string) => {
    const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255) as [number, number, number]
    const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min
    if (d === 0) return { h: 0, s: 0 }
    const s = d / (1 - Math.abs(2 * l - 1))
    const hue = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4
    return { h: (hue * 60 + 360) % 360, s }
  }
  {
    const { colors } = lookColors()
    for (const mode of ['light', 'dark'] as const) {
      const inputs = colors.inputs?.[mode] as Record<string, string>
      const card = BRAND[mode].card
      for (const [k, v] of Object.entries(inputs).filter(([k]) => k.startsWith('text-git-'))) {
        const { h, s } = hsl(v)
        expect(`${k} ${h >= 15 && h <= 40 && s >= 0.5 ? 'orange' : 'ok'}`).toBe(`${k} ok`)
        expect(ratio(v, card)).toBeGreaterThanOrEqual(4.5)
      }
      // each comes from its own role scale: one that fell back to the muted grey would pass the rest
      expect(inputs['text-git-added']).not.toBe(inputs['text-git-draft'])
      expect(inputs['text-git-removed']).not.toBe(inputs['text-git-draft'])
      expect(inputs['text-git-merged']).not.toBe(inputs['text-git-draft'])
    }
  }
})

test('the colors carry no orange: the brand orange is for its pages, this theme keeps the grey-blue', () => {
  const all = JSON.stringify([BRAND, ROLES]).toLowerCase()
  expect(all).not.toMatch(/#f08a3c|#a45306|#332219|#e07b35|#d65d0e|#fe8019|#af3a03/)
})

test('each message style keeps its words at 3:1 on every color it draws', () => {
  // the tape over the note's own background, as the app is given it; the pixel
  // card's outline is border-strong, which the app works out itself (makeColors
  // names it as neutral-900 at 20%, not a color of the look), so the brand's
  // edge stands in for it
  for (const mode of ['light', 'dark'] as const) {
    const inputs = lookColors().colors.inputs?.[mode] as Record<string, string>
    const words = rgb(inputs['text-user-message']!)
    expect(contrast(words, rgb(TAPE, inputs['bg-user-message']))).toBeGreaterThanOrEqual(3)
    expect(contrast(words, rgb(BRAND[mode].edge))).toBeGreaterThanOrEqual(3)
  }
  // the bookmark strip is one slate blue for both modes. Since the brand's
  // softer text (12/5) the words of both modes fall under 3:1 against it, so
  // the app lays the message's backgroundColor (the card, same as the drawing's
  // middle) under the words alone: that background must hold 4.5:1 with them.
  expect(STYLES.bookmark.UserMessage).toMatchObject({ backgroundColor: 'bg-user-message' })
  for (const mode of ['light', 'dark'] as const) {
    const inputs = lookColors().colors.inputs?.[mode] as Record<string, string>
    const words = rgb(inputs['text-user-message']!)
    expect(contrast(words, rgb(BOOKMARK))).toBeLessThan(3) // why the background is needed (style.ts)
    expect(contrast(words, rgb(inputs['bg-user-message']!))).toBeGreaterThanOrEqual(4.5)
  }
  // every raw color a drawing uses is one of the checked ones
  const raw = JSON.stringify(STYLES).match(/#[0-9a-f]{6,8}/gi) ?? []
  expect([...new Set(raw)].sort()).toEqual(['#00000024', BOOKMARK, TAPE].sort())
  expect(JSON.stringify(STYLES).toLowerCase()).not.toMatch(/#f08a3c/)
})

test('in dark mode your note is one grey step above the chat panel, so it shows as a note', () => {
  const dark = lookColors().colors.inputs?.dark as Record<string, string>
  const panel = BRAND.dark.card
  expect(dark['bg-user-message']).not.toBe(panel)
  expect(dark['bg-user-message']).toBe(dark['gray-800'])
  expect(ratio(dark['bg-user-message']!, panel)).toBeGreaterThan(1.1)
  expect(ratio(dark['text-user-message']!, dark['bg-user-message']!)).toBeGreaterThanOrEqual(7)
})

test('the body text keeps the app size, so the page does not jump when the look goes on', () => {
  for (const style of Object.values(STYLES)) expect(style.Text).toBeUndefined()
})

test('the look follows each pick', () => {
  const full = lookFor(DEFAULT_PREFS)
  // the framed sky is gone (12/7): no pick draws a backdrop
  expect(full.backdrop).toBeUndefined()
  expect(full.style).toBeDefined()
  expect(Object.keys(full.sound?.cues ?? {})).toHaveLength(6)

  expect(lookFor({ ...DEFAULT_PREFS, messages: 'tape' }).style?.UserMessage).toHaveLength(2)
  expect(lookFor({ ...DEFAULT_PREFS, messages: 'bookmark' }).style).toBe(STYLES.bookmark)

  const quiet = lookFor({
    ...DEFAULT_PREFS,
    messages: 'app',
    cues: { ...DEFAULT_PREFS.cues, tool: false },
  })
  expect(quiet.backdrop).toBeUndefined()
  expect(quiet.style).toBeUndefined()
  expect(Object.keys(quiet.sound?.cues ?? {}).sort()).toEqual(['ask', 'compact', 'done', 'error', 'send'])
  expect(quiet.sound?.ambience).toBeDefined()
})

test('what an earlier version stored is read field by field', () => {
  expect(parsePrefs(undefined)).toEqual(DEFAULT_PREFS)
  expect(parsePrefs('junk')).toEqual(DEFAULT_PREFS)
  // 'palette' is a field an earlier build kept: it is dropped, like any unknown one
  const old = parsePrefs({ palette: 'gruvbox', wall: 'sky', glass: true, cards: false, cues: { tool: false, beep: true, click: false } })
  expect(old).not.toHaveProperty('palette')
  // the framed sky's wall and glass, and its click cue, were dropped in 0.1.9
  expect(old).not.toHaveProperty('wall')
  expect(old).not.toHaveProperty('glass')
  expect(old.cues).not.toHaveProperty('click')
  expect(old.messages).toBe('pixel')
  // eye care was dropped in 0.1.9: it comes back as the brand's colors
  expect(parsePrefs({ colors: 'eyecare' }).colors).toBe('baibai')
  expect(parsePrefs({ colors: 'app' }).colors).toBe('app')
  // the on/off switch an earlier build kept turns into a pick
  expect(parsePrefs({ style: false }).messages).toBe('app')
  expect(parsePrefs({ style: true }).messages).toBe('pixel')
  expect(parsePrefs({ messages: 'tape', style: false }).messages).toBe('tape')
  expect(old.cues.tool).toBe(false)
  expect(old.cues.send).toBe(true)
  expect(old.cues).not.toHaveProperty('beep')
  // wrong types, arrays and null fall back too
  expect(parsePrefs({ on: 'no', glass: 1 })).toEqual(DEFAULT_PREFS)
  expect(parsePrefs([])).toEqual(DEFAULT_PREFS)
  expect(parsePrefs(null)).toEqual(DEFAULT_PREFS)
})

test('storing picks keeps the fields a newer version added', () => {
  const now = { ...DEFAULT_PREFS, colors: 'app' as const }
  // an older session may still read wall and glass, so they stay as stored
  const kept = keepUnknown({ font: 'mono', colors: 'baibai', wall: 'sky', glass: true, cues: { hum: false } }, now)
  expect(kept).toMatchObject({ font: 'mono', colors: 'app', wall: 'sky', glass: true, cues: { hum: false, send: true } })
  expect(parsePrefs(kept)).toEqual(now)
  expect(keepUnknown(undefined, now)).toEqual(now)
})

test('the look draws no backdrop: a sky an older session named goes to the app', async ($, on) => {
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)
    return <Text>engine</Text>
  })
  const ui = await $.ui.mount({ ...backdrop('puppy-sky-baibai-day-rain'), surface: 'desktop' })
  expect(await ui.find({ type: 'Svg' })).toBeFalsy()
  expect((await ui.find({ type: 'Text' }))?.text).toBe('engine')
  await ui.unmount()
})
