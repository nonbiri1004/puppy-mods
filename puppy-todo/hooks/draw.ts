// Bare puppy frames come from baibai-brand (puppy.ts, generated).
import { sit, sitBlink, sleep0, sleep1 } from './puppy'
import { onDark, onLight } from './puppy-blocks'
import type { BlockFrames, BlockRun } from './puppy-blocks'

export type Mood = 'sitting' | 'sleeping'
const MOODS: Record<Mood, { frames: string[]; seconds: number }> = {
  sitting: { frames: [sit, sit, sit, sit, sit, sit, sit, sit, sit, sitBlink], seconds: 4 },
  sleeping: { frames: [sleep0, sleep1], seconds: 3 },
}
const SCALE = 2

// one frame shown at a time, swapped by SMIL; each frame is visible for its share of the loop
export function mascot(mood: Mood): string {
  const { frames, seconds } = MOODS[mood]
  const w = 34 * SCALE
  const h = 26 * SCALE
  const n = frames.length
  const keyTimes = frames.map((_, i) => (i / n).toFixed(4)).join(';')
  const body = frames.map((rects, i) => {
    const values = frames.map((_, j) => (j === i ? 'visible' : 'hidden')).join(';')

    return (
      `<g visibility="${i === 0 ? 'visible' : 'hidden'}">${rects}` +
      `<animate attributeName="visibility" values="${values}" keyTimes="${keyTimes}" dur="${seconds}s" repeatCount="indefinite" calcMode="discrete"/></g>`
    )
  }).join('')

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 34 26" shape-rendering="crispEdges">` +
    `${body}</svg>`
  )
}

// One unscaled still frame on surfaces without Svg: the terminal puppy, baibai-brand's front puppy
// for terminals (16 columns × 7 rows).
// The terminal puppy is drawn two ways (baibai-brand's terminal puppy): as it is on a dark
// terminal, and with its fur edged inside the outline on a light one, where the cream fur would
// melt into the background. Which one, from the Claude Code theme's name: a name that starts with
// "light" is light; any other draws the puppy as it is: dark ones, a custom theme, none, and
// "auto" too (it follows the terminal, and a mod can't see which way: on a light terminal the
// puppy is then drawn as it is, as before).
export type Ground = 'dark' | 'light'
export const groundOf = (theme: unknown): Ground => (typeof theme === 'string' && theme.startsWith('light') ? 'light' : 'dark')
const STILLS: Record<Mood, keyof BlockFrames> = { sitting: 'sit', sleeping: 'sleep0' }
export const stillBlocks = (mood: Mood, ground: Ground): BlockRun[][] => (ground === 'light' ? onLight : onDark)[STILLS[mood]]
