// A bundle as data (D-538, docs/specs/founder-bundle.md §5): a set of card types that belong together, with what its
// words mean, written as one plain object. North Star's four are the JSON files beside this; later a person's or an
// organisation's come the same way, so nothing trusts what it is given: `checkBundle` (check.ts) takes anything and
// says what is wrong with it, as the card types' cleaner does (model/clean.ts).
//
// Inside a bundle a type is named by its key, never by a workspace's id: a link's `to`, a count's `of` and a list's
// `compares` name a key of this bundle, of a bundle it `needs`, or one of the app's six (until phase 4 makes them data).
// Installed, a key becomes the type id `ct-<key>`, which bringing types (ops/bringTypes.ts) gives an id of its own there.
// Setups (step 6, setups.ts): ready-made matrices, tables and decks, naming types by key too. Skills (phase 3) are in a
// file of their own beside it, `<id>.skills.json` (skills.ts' `BundleSkills`), read only when they are used.
import { typesInOrder } from '../model/cardTypes'
import type { CardTypeDoc } from '../model/ownTypes'
import type { BundleSetup } from './setups'

// Who made it: only North Star now; a person or an organisation in phase 5.
export const BUNDLE_OWNERS = ['northstar'] as const
// The app's own types (the Founder bundle's six and its holder) a bundle may name until phase 4.
export const appTypes = (): readonly string[] => typesInOrder().map((t) => t.id)

// A type as a bundle writes it: a card type with a key where a workspace's type has its id.
export type BundleType = Omit<CardTypeDoc, 'id' | 'bundle' | 'createdAt' | 'createdBy' | 'updatedAt'> & { key: string }
// A term the bundle uses, its other forms (`must-haves`), and what it means here: the lessons' cyan words while it is
// installed, the agent's map, its page (step 7, words.ts).
export type BundleWord = { term: string; forms?: string[]; means: string }
export type BundleData = {
  id: string
  version: string
  owner: (typeof BUNDLE_OWNERS)[number]
  name: string
  line: string
  needs?: string[]
  // The app's own types this bundle is, until phase 4 writes them here as types.
  app?: string[]
  types: BundleType[]
  words?: BundleWord[]
  // Ready-made matrices, tables and decks (step 6), offered where those are made while it is installed.
  setups?: BundleSetup[]
}

// The id a key gets as a type: one of the app's six stays itself.
const typeIdOf = (key: string) => (appTypes().includes(key) ? key : `ct-${key}`)

// A bundle's types as a workspace stores them, before installing gives them ids there: keys made type ids, the bundle
// said on each.
export function typeDocsOf(b: Pick<BundleData, 'id' | 'types'>): CardTypeDoc[] {
  return b.types.map(({ key, ...t }) => ({
    ...t,
    id: typeIdOf(key),
    bundle: b.id,
    ...(t.links ? { links: t.links.map((l) => ({ ...l, to: typeIdOf(l.to) })) } : {}),
    ...(t.counts ? { counts: t.counts.map((c) => (c.of ? { ...c, of: typeIdOf(c.of) } : c)) } : {}),
    ...(t.list?.compares ? { list: { ...t.list, compares: typeIdOf(t.list.compares) } } : {}),
  }))
}

