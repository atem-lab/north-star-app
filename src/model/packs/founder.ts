// Test an idea's six (D-499, D-538 phase 4 step 4.1, founder-bundle.md §8): read from their file
// (src/bundles/founder.types.json) as every workspace type is read (ownTypeDef), so nothing about them is the app's
// alone; they look as any type made from data does (D-540), and their cards are kept as any card (D-538 phase 4 step
// 4.5). A workspace's own copy of them (step 4.3) is read first. Made when first asked, never on import (ownTypes.ts
// reaches the registry through counts.ts).
import type { CardTypeDef } from '../cardTypes'
import { ownTypeDef, type CardTypeDoc } from '../ownTypes'
import six from '../../bundles/founder.types.json'

// Which of them an id is: a workspace's `cardTypes/{customer…}` (step 4.3) is one of the six, read as the file's are.
const SIX_IDS: readonly string[] = six.types.map((t) => t.key)
export const isSixId = (id: unknown): boolean => typeof id === 'string' && SIX_IDS.includes(id)
// The six a bundle is, by its id: their file names it (`bundle`), so a bundle's file need not list them (D-538 phase 4
// step 4.5c). Test an idea's six; any other bundle none.
export const SIX_BUNDLE: string = six.bundle
export const sixOf = (bundle: string): readonly string[] => (bundle === SIX_BUNDLE ? SIX_IDS : [])
// A bundle's keys: its own types' and the six it is.
export const keysOfBundle = (b: { id: string; types: readonly { key: string }[] }): string[] => [...b.types.map((t) => t.key), ...sixOf(b.id)]
// A workspace's own types alone, without the six it writes (they are read as the six, never as its own).
export const ownOnly = <T extends { id: string }>(docs: readonly T[]): T[] => docs.filter((d) => !isSixId(d.id))

// One of the six as read from a doc (its file's, or the workspace's), as any type is.
export const sixDef = (d: CardTypeDoc): CardTypeDef => ownTypeDef(d)

// The six as their file has them, as docs (what installing Test an idea writes, step 4.3) and as types.
export const sixDocs = (): CardTypeDoc[] => (six.types as unknown as (CardTypeDoc & { key: string })[]).map(({ key, ...d }) => ({ ...d, id: key }) as CardTypeDoc)
let made: readonly CardTypeDef[] | null = null
export const founderPack = (): readonly CardTypeDef[] => (made ??= sixDocs().map(sixDef))
