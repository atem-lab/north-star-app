// A card's stage (D-536, docs/specs/card-abilities.md step 1): one choice field of its type is where the card is, and
// each of that field's values means one of four things whatever a bundle calls it (`won`, `shipped`, `graduated`), so
// counts, decks and the agent read every bundle alike. The card keeps when it last moved (`stageAt`), so its face says
// how long it has stood there. Pure: no Firebase.
import { DAY } from './values'

// What a stage's value means: not started, under way, done well, or stopped (lost, dropped, invalidated).
export const MEANINGS = ['todo', 'going', 'done', 'stopped'] as const
export type Meaning = (typeof MEANINGS)[number]
export const isMeaning = (v: unknown): v is Meaning => (MEANINGS as readonly unknown[]).includes(v)
// How each is said in the window and to the agent.
export const MEANING_WORDS: Record<Meaning, string> = { todo: 'not started', going: 'under way', done: 'done', stopped: 'stopped' }

// As stored on a type (`cardTypes/{id}.stage`): the choice field's key and the meaning of each value said; a value with
// none said means what its place does (`meaningAt`).
export type StoredStage = { key: string; means?: Record<string, string> }

// As the app reads it: the field and every one of its values with its meaning, in the field's order.
export type Stage = { key: string; values: readonly { value: string; means: Meaning }[] }

// A value's meaning when none is said: the first not started, the last done, the ones between under way.
export const meaningAt = (i: number, n: number): Meaning => (i === 0 && n > 1 ? 'todo' : i === n - 1 ? 'done' : 'going')

// A type's stage read from what is stored, against its fields: only a choice field it has, each value's meaning one of
// the four (a crafted one read by its place).
export function stageOf(stored: unknown, fields: readonly { key: string; kind: string; options?: readonly string[] }[]): Stage | undefined {
  if (!stored || typeof stored !== 'object') return undefined
  const s = stored as StoredStage
  const field = fields.find((f) => f.key === s.key && f.kind === 'choice' && f.options?.length)
  if (!field) return undefined
  const means = s.means && typeof s.means === 'object' ? s.means : {}
  const opts = field.options!
  return { key: field.key, values: opts.map((value, i) => ({ value, means: isMeaning(means[value]) ? means[value] : meaningAt(i, opts.length) })) }
}

// A stage as it is stored: only the meanings that differ from their place's, none when none do.
export function storedStage(key: string, values: readonly { value: string; means: Meaning }[]): StoredStage {
  const means = Object.fromEntries(values.flatMap((v, i) => (v.means === meaningAt(i, values.length) ? [] : [[v.value, v.means]])))
  return { key, ...(Object.keys(means).length ? { means } : {}) }
}

// What a value of the stage means; undefined for a value it hasn't (none set).
export const meaningOf = (stage: Stage | undefined, value: unknown): Meaning | undefined => stage?.values.find((v) => v.value === value)?.means

// How long a card has stood where it is, in whole days, from when it last moved (`stageAt`); none before it ever moved.
export const daysSince = (at: number | undefined, now: number) => (typeof at === 'number' && at > 0 && now >= at ? Math.floor((now - at) / DAY) : undefined)
// Said short on a face: `12d`, `3w`, `5mo`.
export function ageWord(days: number): string {
  if (days < 14) return `${days}d`
  if (days < 60) return `${Math.floor(days / 7)}w`
  return `${Math.floor(days / 30)}mo`
}
