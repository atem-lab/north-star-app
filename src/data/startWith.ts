// What a workspace just made starts with (the workspaces page, D-530; D-538 phase 2 step 5): the bundles its tile
// picked, their types put in before anyone is there. A person's own library of types (D-522, `users/{uid}/cardTypes`)
// and bringing types from another workspace left the screen with the card types window (D-538): what people kept stays
// stored, read by nothing, until phase 5 says what it becomes (founder-bundle.md §2).
import { doc } from './backend/firestore'
import { db } from './store'
import { newBatch } from './writes'
import { brought } from '../ops/bringTypes'
import { appTypeWrites } from '../ops/appTypes'
import { sixOf } from '../model/packs/founder'
import { NORTH_STAR_BUNDLES } from '../bundles'
import { typeDocsOf } from '../bundles/format'

// The bundles a workspace just made starts with (the workspaces page, D-530, D-538): their types, each bundle's links
// kept to the others brought with it, and a record of each in `bundles/{id}` (the version, the id each key got here),
// as installing one in Bundles writes it. Nothing is there yet, so nothing to undo or to meet.
export async function startWith(wid: string, uid: string, name: string, ids: readonly string[]): Promise<void> {
  const bundles = NORTH_STAR_BUNDLES.filter((b) => ids.includes(b.id))
  if (!bundles.length) return
  const now = Date.now()
  const offered = bundles.flatMap(typeDocsOf)
  const { plan, ids: went } = brought({ ws: { cardTypes: [] }, now, actor: { uid, name } as Parameters<typeof brought>[0]['actor'] }, offered, offered)
  const batch = newBatch()
  for (const w of [...plan.writes, ...appTypeWrites([], bundles, now, uid)]) batch.set(doc(db(), 'workspaces', wid, 'cardTypes', w.id), w.set!)
  for (const b of bundles)
    batch.set(doc(db(), 'workspaces', wid, 'bundles', b.id), {
      version: b.version,
      owner: b.owner,
      ids: Object.fromEntries([...b.types.map((t) => [t.key, went.get(`ct-${t.key}`) ?? `ct-${t.key}`]), ...sixOf(b.id).map((k) => [k, k])]),
      at: now,
      by: uid,
    })
  await batch.commit()
}
