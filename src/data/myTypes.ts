// A person's own library of card types (D-522, card-types.md §9 phase 9), `users/{uid}/cardTypes/{ct-…}`: types kept to
// use in any workspace of theirs, read and written by them alone (firestore.rules). A copy as it was when kept: it never
// follows the workspace it came from, nor the ones it goes to. Not workspace content: not `tracked()`, never exported.
// With them, bringing types into a workspace from here, from a pack or from another workspace (ops/bringTypes.ts).
import { collection, doc } from './backend/firestore'
import { db } from './store'
import { fetchDocs } from './reads'
import { useQuery } from './hooks'
import { dropDoc, newBatch, putDoc } from './writes'
import { runUiWith, settledWrite } from '../ops/firestore'
import { bringTypes } from '../ops/bringTypes'
import { cleanCardType } from '../model/clean'
import type { CardTypeDoc } from '../model/ownTypes'
import { PACK_TYPES } from '../model/packs/more'
import type { PackId } from '../model/packs'

const mine = (uid: string) => collection(db(), 'users', uid, 'cardTypes')

export const useMyTypes = (uid: string | undefined) => useQuery<Omit<CardTypeDoc, 'id'>>(uid ? mine(uid) : null, `my card types:${uid ?? ''}`)

// Kept under its own id: the same type kept again takes the older copy's place.
export function keepType(uid: string, d: CardTypeDoc): Promise<void> {
  const clean = cleanCardType(d, Date.now())
  if (!clean) return Promise.reject(new Error('That card type can’t be read.'))
  return putDoc(doc(mine(uid), d.id), { ...clean, createdAt: Date.now() })
}
export const forgetType = (uid: string, id: string) => dropDoc(doc(mine(uid), id))

// Another workspace's own types, read once (the rules let its members only), in the order they were made.
export async function typesOf(wid: string): Promise<CardTypeDoc[]> {
  const snap = await fetchDocs(collection(db(), 'workspaces', wid, 'cardTypes'))
  return snap.docs.map((d) => ({ ...(d.data() as Omit<CardTypeDoc, 'id'>), id: d.id })).sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0))
}

// Into the workspace shown, one undo step; the first one's id, or null when it was refused (said in the toast).
export function bringTypesIn(wid: string, types: readonly CardTypeDoc[], there: readonly CardTypeDoc[]): Promise<string | null> {
  return settledWrite(
    runUiWith<string | null>(wid, 'bring in card types', (ctx) => {
      const plan = bringTypes(ctx, types, there)
      return { plans: [plan], value: plan.writes[0].id as string }
    }, null),
    null,
  )
}

// The bundles a workspace just made starts with (the workspaces page, D-530), beside its use cases: nothing is there
// yet, so nothing to undo or to meet; each bundle's links kept to the others brought with it.
export async function startWith(wid: string, uid: string, name: string, bundles: readonly PackId[]): Promise<void> {
  const types = bundles.flatMap((b) => PACK_TYPES[b])
  if (!types.length) return
  const plan = bringTypes({ ws: { cardTypes: [] }, now: Date.now(), actor: { uid, name } as Parameters<typeof bringTypes>[0]['actor'] }, types)
  const batch = newBatch()
  for (const w of plan.writes) batch.set(doc(db(), 'workspaces', wid, 'cardTypes', w.id), w.set!)
  await batch.commit()
}
