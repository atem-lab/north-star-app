// The workspaces page's greeting (D-484, docs/specs/workspaces-page.md): by this computer's clock (`Good morning`,
// `afternoon`, `evening`), and every third time the page is opened in this browser a light one from LINES instead, at
// random, never the same one twice in a row. Counted in this browser only (state/local.ts), never in the database. A
// first visit says `Welcome` (the page's own word, not here).
import { KEY, keepLocal, readLocalJson } from '../../state/local'

// `{, name}` is `, <first name>` when there is one and nothing when not, so every line reads either way.
export const LINES: readonly string[] = [
  // Warm
  'Look who’s back{, name}',
  'There you are{, name}',
  'Hey you{, name}',
  'Oh hi{, name}',
  'Back at it{, name}?',
  'Long time no see{, name}',
  'Welcome back{, name}',
  // Light
  'Coffee first{, name}?',
  'Did you hydrate{, name}?',
  'Nice hair today{, name}',
  'Snacks ready{, name}?',
  'Stretch first{, name}',
  'Tabs or spaces{, name}?',
  'You look busy{, name}',
  'Feeling lucky{, name}?',
  'Plot twist{, name}',
  'Big day{, name}?',
  'Don’t panic{, name}',
  'Who let you in{, name}?',
  'Main character energy',
  // Ideas
  'Any big ideas{, name}?',
  'Pivot or persevere?',
  'Ship it{, name}',
  'What are we building{, name}?',
  'Talk to your users{, name}',
  'Keep it simple{, name}',
]

// One in this many openings gets a line from LINES.
export const EVERY = 3
// Opened again this soon (React drawing the page twice in development, a quick way back), the same greeting.
const AGAIN_MS = 2000 // tokens-ok: a time window, not a duration of motion

const MORNING_ENDS = 12
const AFTERNOON_ENDS = 18

export function withName(line: string, name?: string): string {
  return line.replace('{, name}', name ? `, ${name}` : '')
}

// Good morning, afternoon or evening, by the hour.
export function byClock(hour: number, name?: string): string {
  const word = hour < MORNING_ENDS ? 'Good morning' : hour < AFTERNOON_ENDS ? 'Good afternoon' : 'Good evening'
  return withName(`${word}{, name}`, name)
}

// What this browser keeps: how many times the page was opened, when last, the line shown then (-1: by the clock) and
// the last line shown at all (not to show it twice in a row).
type Kept = { n: number; at: number; shown: number; last: number }
const NONE: Kept = { n: 0, at: 0, shown: -1, last: -1 }

// The next opening's greeting, counted. `rnd` and `now` for tests.
export function nextGreeting(name?: string, now = Date.now(), hour = new Date(now).getHours(), rnd = Math.random): string {
  const kept = { ...NONE, ...readLocalJson<Partial<Kept>>(KEY.greeting, {}) }
  if (now - kept.at < AGAIN_MS) return LINES[kept.shown] ? withName(LINES[kept.shown], name) : byClock(hour, name)
  const n = kept.n + 1
  let shown = -1
  if (n % EVERY === 0) {
    // Any line but the last one shown.
    const i = Math.floor(rnd() * (LINES.length - 1))
    shown = kept.last >= 0 && i >= kept.last ? i + 1 : i
  }
  keepLocal(KEY.greeting, JSON.stringify({ n, at: now, shown, last: shown >= 0 ? shown : kept.last }))
  return shown >= 0 ? withName(LINES[shown], name) : byClock(hour, name)
}
