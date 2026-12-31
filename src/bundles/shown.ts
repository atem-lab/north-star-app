// What Bundles' place shows (D-538 phase 2 step 3, founder-bundle.md §4): the bundles installed here with their types
// as this workspace has them, `Made here` (its own types in no bundle installed), and North Star's others, which could
// be added, their types as the files write them. Whether a bundle's type was changed here, against its file. Pure.
import { NORTH_STAR_BUNDLES } from '.'
import { typeDocsOf, type BundleData, type BundleWord } from './format'
import { cleanCardType } from '../model/clean'
import type { CardTypeDef } from '../model/cardTypes'
import type { InstalledBundle } from '../model/installed'
import { ownTypeDef, type CardTypeDoc } from '../model/ownTypes'
import { founderPack, sixOf } from '../model/packs/founder'
import type { SetupKind } from './setups'

// `Made here`'s id in the list and the address.
export const MADE_HERE = 'made-here'

export type ShownBundle = {
  id: string
  name: string
  line: string
  version: string
  // Who made it, in words: North Star, or this workspace.
  by: string
  types: readonly CardTypeDef[]
  words: readonly BundleWord[]
  // Its ready-made matrices, tables and decks (step 6): offered where those are made while it is installed.
  setups: readonly { kind: SetupKind; key: string; name: string; hint: string }[]
  installed: boolean
  // Those it builds on (Sell on Test an idea's customer), by name.
  needs: readonly string[]
}

const nameOf = (id: string) => NORTH_STAR_BUNDLES.find((b) => b.id === id)?.name ?? id
const shownOf = (b: BundleData, types: readonly CardTypeDef[], installed: boolean): ShownBundle => ({
  id: b.id,
  name: b.name,
  line: b.line,
  version: b.version,
  by: 'North Star',
  types,
  words: b.words ?? [],
  setups: (b.setups ?? []).map(({ kind, key, name, hint }) => ({ kind, key, name, hint })),
  installed,
  needs: (b.needs ?? []).map(nameOf),
})
// A bundle's types as its file writes them: the six for Test an idea.
const fileTypes = (b: BundleData): CardTypeDef[] => (sixOf(b.id).length ? founderPack().filter((t) => sixOf(b.id).includes(t.id)) : typeDocsOf(b).map(ownTypeDef))

export function bundlesShown(o: { installed: ReadonlySet<string>; own: readonly CardTypeDoc[]; six: readonly CardTypeDef[] }): { here: ShownBundle[]; made: ShownBundle; could: ShownBundle[] } {
  const isHere = (id: string) => o.installed.has(id)
  const here = NORTH_STAR_BUNDLES.filter((b) => isHere(b.id)).map((b) => shownOf(b, sixOf(b.id).length ? o.six : o.own.filter((t) => t.bundle === b.id).map(ownTypeDef), true))
  const could = NORTH_STAR_BUNDLES.filter((b) => !isHere(b.id)).map((b) => shownOf(b, fileTypes(b), false))
  // A type of a bundle taken out stays while it has cards: it is this workspace's now.
  const mine = o.own.filter((t) => !t.bundle || !isHere(t.bundle)).map(ownTypeDef)
  const made: ShownBundle = { id: MADE_HERE, name: 'Made here', line: 'Card types made in this workspace, in no bundle.', version: '', by: 'this workspace', types: mine, words: [], setups: [], installed: true, needs: [] }
  return { here, made, could }
}

// The bundle's file's type that a stored one came from, its links named by the ids its keys got here (the record's, or
// the ids a key gets when nothing was recorded).
export function fileDocOf(doc: CardTypeDoc, record?: InstalledBundle): CardTypeDoc | undefined {
  const b = NORTH_STAR_BUNDLES.find((x) => x.id === doc.bundle)
  if (!b) return undefined
  const files = typeDocsOf(b)
  const key = record ? Object.entries(record.ids).find(([, id]) => id === doc.id)?.[0] : undefined
  const file = files.find((f) => f.id === (key ? `ct-${key}` : doc.id))
  if (!file) return undefined
  const here = (id: string) => (record ? (record.ids[id.replace(/^ct-/, '')] ?? id) : id)
  return {
    ...file,
    id: doc.id,
    ...(file.links ? { links: file.links.map((l) => ({ ...l, to: here(l.to) })) } : {}),
    ...(file.counts ? { counts: file.counts.map((c) => (c.of ? { ...c, of: here(c.of) } : c)) } : {}),
  }
}

// Whether a type a bundle brought was changed here since: what the cleaner keeps of each, side by side (it writes them
// in one order).
export function changedHere(doc: CardTypeDoc, record?: InstalledBundle): boolean {
  const file = fileDocOf(doc, record)
  if (!file) return false
  const kept = (d: CardTypeDoc) => {
    const { createdAt: _a, ...rest } = cleanCardType(d, 0) ?? {}
    return JSON.stringify(rest)
  }
  return kept(doc) !== kept(file)
}
