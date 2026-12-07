// The look's colors: the brand's, in a light and a dark mode.
//
// baibai: the brand's six page colors, exactly as baibai-brand gives them.
// The brand's orange rows (accent, accent-text, on-accent) are left out: this
// theme keeps the night sky's grey-blue accent (the user's pick, T206 12/5).
// app: no colors of the look at all; the app keeps its own and the puppy's
// messages and sounds still wear (the user's pick, 12/7, in place of the
// eye-care palette worked out from the brand's). When the brand colors change,
// baibai-brand changes first and baibai follows; nothing here changes a brand color.

import type { PaletteName } from '../types'

import { dark, light, night, type PageColors } from './brand-colors'

export const PALETTE_NAMES: readonly PaletteName[] = ['baibai', 'app']

export type Hex = `#${string}`
const SIX = ['wall', 'card', 'line', 'edge', 'text', 'muted'] as const
/** The six page colors of one mode: wall, card, line, edge, text, muted. */
export type Six = { readonly [K in (typeof SIX)[number]]: Hex }
export type Palette = { light: Six; dark: Six }

const six = (m: PageColors): Six => Object.fromEntries(SIX.map(k => [k, m[k]])) as Six
export const BRAND: Palette = { light: six(light), dark: six(dark) }

// Seeds: makeColors keeps each hue and sets the lightness itself. All come
// from the brand or the puppy family; none is orange (the brand orange,
// #f08a3c, is for the brand's pages; this theme keeps the grey-blue, 12/5).
// accent: the night sky's grey-blue nebula; success and warning: STYLE.md's
// --ok and --listen; danger: a brick red kept well away from the orange's hue;
// pro: a grey violet (not a brand color, worked out between the brand's
// charcoal and the night blue; it was the foot of the framed dusk sky, gone 12/7).
const GREY_VIOLET = '#7a7488'

export const ROLES = {
  accent: night.nebulaBlue,
  success: '#7f9a72',
  warning: '#c2a768',
  danger: '#b4483c',
  pro: GREY_VIOLET,
} as const

const rgb = (h: string): number[] => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
const lin = (v: number): number => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)
const lum = (h: string): number => {
  const [r = 0, g = 0, b = 0] = rgb(h).map(lin)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
/** WCAG contrast ratio of two six-digit hex colors. */
export const contrast = (a: string, b: string): number => {
  const x = lum(a)
  const y = lum(b)
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}
