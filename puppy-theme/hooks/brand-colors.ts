// Generated from nonbiri1004/baibai-brand docs/品牌風格.md (the brand color tables) by `npm run export`. Do not edit; change baibai-brand and sync.
// Names in TypeScript are camelCase (night-text → nightText); in CSS they are --night-text (brand-colors.css).

/** Page colors in light mode. */
export const light = {
  wall: "#ede9e3",
  card: "#f5f2ed",
  line: "#d9d5ce",
  edge: "#cac5bd",
  text: "#36322e",
  muted: "#6d6761",
  accent: "#f08a3c",
  accentText: "#a45306",
  onAccent: "#332219",
} as const

/** Page colors in dark mode. */
export const dark = {
  wall: "#201e1b",
  card: "#292623",
  line: "#36322e",
  edge: "#44403c",
  text: "#d5d2cc",
  muted: "#9d9992",
  accent: "#f08a3c",
  accentText: "#f08a3c",
  onAccent: "#332219",
} as const

/** The little night screen on the wall: the same in light and dark mode. */
export const night = {
  night: "#151412",
  nightText: "#e9e4da",
  nightMuted: "#a7a196",
  skyBottom: "#23211e",
  nebulaWarm: "#443c35",
  nebulaBlue: "#313840",
} as const

export type PageColors = { readonly [K in keyof typeof light]: string }
