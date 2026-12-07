import type { CueName, MessageStyle, PaletteName, Prefs, SoundSet } from '../types'

import { PALETTE_NAMES } from './palette'

// What the person picked in the /look pane. One source: the pane writes
// it, $.store keeps it across sessions on this computer, and the look is made
// from it alone.

export const STORE_KEY = 'prefs'

export const CUES: readonly CueName[] = ['send', 'tool', 'compact', 'done', 'ask', 'error']
export const MESSAGE_STYLES: readonly MessageStyle[] = ['pixel', 'tape', 'bookmark', 'app']
export const SOUND_SETS: readonly SoundSet[] = ['lofi', 'wood', 'rain', 'chip']

export const DEFAULT_PREFS: Prefs = {
  on: true,
  colors: 'baibai',
  messages: 'pixel',
  sounds: 'lofi',
  cues: { send: true, tool: true, compact: true, done: true, ask: true, error: true },
}

const isSoundSet = (v: unknown): v is SoundSet => typeof v === 'string' && (SOUND_SETS as readonly string[]).includes(v)
const isMessageStyle = (v: unknown): v is MessageStyle =>
  typeof v === 'string' && (MESSAGE_STYLES as readonly string[]).includes(v)
const isPalette = (v: unknown): v is PaletteName =>
  typeof v === 'string' && (PALETTE_NAMES as readonly string[]).includes(v)

/**
 * Reads what an earlier version stored, field by field: a field it doesn't
 * know, or a value out of range, falls back to the default, and the rest stay.
 * (Fields this version dropped, such as the framed sky's wall and glass or the
 * eyecare palette before 0.1.9, are read past: eyecare comes back as baibai.)
 */
export const parsePrefs = (raw: unknown): Prefs => {
  const o = typeof raw === 'object' && raw !== null && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {}
  const cues = typeof o.cues === 'object' && o.cues !== null ? (o.cues as Record<string, unknown>) : {}
  return {
    on: typeof o.on === 'boolean' ? o.on : DEFAULT_PREFS.on,
    colors: isPalette(o.colors) ? o.colors : DEFAULT_PREFS.colors,
    messages: isMessageStyle(o.messages)
      ? o.messages
      : o.style === false // an earlier build kept an on/off switch
        ? 'app'
        : DEFAULT_PREFS.messages,
    sounds: isSoundSet(o.sounds) ? o.sounds : DEFAULT_PREFS.sounds,
    cues: Object.fromEntries(
      CUES.map(c => [c, typeof cues[c] === 'boolean' ? (cues[c] as boolean) : DEFAULT_PREFS.cues[c]]),
    ) as Prefs['cues'],
  }
}

/**
 * The picks to store, with the fields of what was stored that this version
 * doesn't know kept as they were: a session still on an older version, picking
 * in its pane, doesn't wipe what a newer one added.
 */
export const keepUnknown = (raw: unknown, prefs: Prefs): Record<string, unknown> => {
  const o = typeof raw === 'object' && raw !== null && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {}
  const cues = typeof o.cues === 'object' && o.cues !== null && !Array.isArray(o.cues) ? (o.cues as Record<string, unknown>) : {}
  return { ...o, ...prefs, cues: { ...cues, ...prefs.cues } }
}
