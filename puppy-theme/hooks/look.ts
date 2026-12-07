import type { ThemeColorInputs, ThemeColors, ThemeSetArgs, ThemeSound } from 'claude-code'

import type { Prefs } from '../types'

import { makeColors } from './make-colors.js'
import { BRAND, type Hex, ROLES, type Six } from './palette'
import { CUES } from './prefs'
import { SOUNDS } from './sound'
import { messageColors, styleFor } from './style'

// The brand gives six colors a mode; four go to makeColors as anchors, and it works
// out the rest (text-secondary, the darker surfaces, border and border-strong).
// line and edge go to no token. Light mode's surface-2 is the card: left out,
// makeColors gives pure white, and the brand has no third paper.
const anchors = (m: Six, mode: 'light' | 'dark') => ({
  'surface-0': m.wall,
  'surface-1': m.card,
  ...(mode === 'light' ? { 'surface-2': m.card } : {}),
  'text-primary': m.text,
  'text-muted': m.muted,
})

// The git status colors from the look's own roles, not makeColors' bright system
// defaults (one of them, conflicting, is orange). A dark shade in light mode and a
// light one in dark mode, so each reads at 4.5:1 or more on the cards.
const gitColors = (inputs: ThemeColorInputs | undefined, muted: Hex, mode: 'light' | 'dark'): ThemeColorInputs => {
  const shade = (role: string, light: number, dark: number): Hex => inputs?.[`role-${role}-${mode === 'light' ? light : dark}`] ?? muted
  const added = shade('success', 600, 250)
  const modified = shade('warning', 600, 200)
  const removed = shade('danger', 600, 250)
  return {
    'text-git-added': added,
    'fill-git-added': added,
    'text-git-modified': modified,
    'fill-git-modified': modified,
    'text-git-removed': removed,
    'text-git-closed': removed,
    'text-git-conflicting': removed,
    'text-git-merged': shade('pro', 600, 250),
    'text-git-draft': muted,
  }
}

// lookColors is pure and every wear asks for it, so it is worked out once.
let made: { colors: ThemeColors; problems: string[] } | undefined

/** The design-system colors made from the brand's palette, and their contrast notes. */
export const lookColors = (): { colors: ThemeColors; problems: string[] } => {
  if (made !== undefined) return made
  const p = BRAND
  const { theme, problems } = makeColors({
    label: 'lofi puppy · baibai',
    roles: ROLES,
    light: { gray: { anchors: anchors(p.light, 'light') } },
    dark: { gray: { anchors: anchors(p.dark, 'dark') } },
  })
  // The two message colors a mode go in after makeColors, which doesn't take them.
  const extra = messageColors(p, theme.inputs?.dark?.['gray-800'] ?? p.dark.card)
  const colors: ThemeColors = {
    ...theme,
    inputs: {
      ...theme.inputs,
      light: { ...theme.inputs?.light, ...gitColors(theme.inputs?.light, p.light.muted, 'light'), ...extra.light },
      dark: { ...theme.inputs?.dark, ...gitColors(theme.inputs?.dark, p.dark.muted, 'dark'), ...extra.dark },
    },
  }
  made = { colors, problems }
  return made
}

/** The line that would stop Desktop painting the colors, if any. */
export const unpainted = (problems: readonly string[]): string | undefined =>
  problems.find(line => line.startsWith("Desktop won't paint"))

/**
 * The part every build takes: the brand's colors. With the app's own colors
 * there is none (the app refuses an empty theme), so a build that refuses
 * style or sound wears none of the look.
 */
export const baseLook = (prefs: Prefs): ThemeSetArgs | undefined =>
  prefs.colors === 'baibai' ? { colors: lookColors().colors } : undefined

/** The sound with only the cues the person kept; the ambience stays (the app's speaker turns it off). */
export const soundFor = (prefs: Prefs): ThemeSound => {
  const set = SOUNDS[prefs.sounds]
  return { ...set, cues: Object.fromEntries(CUES.filter(c => prefs.cues[c]).map(c => [c, set.cues?.[c]])) }
}

/** The whole look the person picked. */
export const lookFor = (prefs: Prefs): ThemeSetArgs => ({
  ...(baseLook(prefs) ?? {}),
  ...(prefs.messages === 'app' ? {} : { style: styleFor(prefs.messages) }),
  sound: soundFor(prefs),
})
