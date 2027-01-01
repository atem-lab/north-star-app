// A made-up world (D-494, docs/specs/demo-seam.md §2): everything a page with no Firebase starts from, said as what it
// is, and `plant` writing it into Firebase in memory as the app's own documents. The one way made-up data comes in: the
// situations' stage builds its world from the address (src/situations/firebase/seed.ts); the gallery's examples, the
// lessons' scenes and the flows' stages will too. A workspace is a fixture (src/demo/fixtures/), turned into its
// documents by ops/docs.ts' `toDocs` (held to the round trip by tests/unit/ops.test.ts). Every workspace is planted as
// every live one is since D-499's move (checked live 2026-12-18, card-types.md step 2.8): the six's cards in `cards`, a
// competitor's features in `items`, through the move's own converters (model/cardMove.ts), its doc saying so.
import { toDocs } from '../ops/docs'
import { COMPETITOR_FEATURES, ITEMS, toItemDoc } from '../model/cardMove'
import { appTypeWrites } from '../ops/appTypes'
import { SIX_BUNDLE, sixOf } from '../model/packs/founder'
import { usesOf } from '../model/uses'
import founderFile from '../bundles/founder.json'
import type { BundleData } from '../bundles/format'
import type { WorkspaceCtx } from '../data/wsStore'
import { LESSONS } from '../onboarding/lessons'
import { RELEASES } from '../onboarding/releases'
import { memory, type Person } from './memory'

export type World = {
  // Who the world's people are: a workspace's members are named from here.
  people?: readonly Person[]
  workspaces?: readonly Omit<WorkspaceCtx, 'canvas'>[]
  // Who has seen every lesson, so none covers what the page is about; anyone else is new to the app.
  seenAll?: readonly string[]
  // Anything else, by its path: invites, requests to join, admins.
  docs?: Readonly<Record<string, object>>
  // The Realtime Database's tree (who is here now: `presence/{wid}/{uid}`).
  tree?: Readonly<Record<string, unknown>>
}

// A person's onboarding with every lesson seen, the welcome done, the newest release given: nothing the coach shows
// over a flow or a situation.
export const seenAll = (now: number) => ({
  v: 1,
  audience: 'new',
  startedAt: now,
  seen: Object.fromEntries(LESSONS.map((l) => [l.id, l.v])),
  armed: [],
  tipsOff: true,
  lastRelease: RELEASES[0]?.id ?? '',
  welcome: 'done',
  at: { tipsOff: now, welcome: now, lastRelease: now },
  updatedAt: now,
})

const put = (path: string, data: object) => memory.docs.set(path, structuredClone(data))
const without = ({ id: _id, ...rest }: Record<string, unknown>) => rest

// A workspace's own documents by their paths (its members aside): what plant writes, and what a change is told apart by.
export function docsOf(ws: Omit<WorkspaceCtx, 'canvas'>): Record<string, object> {
  const { wid, workspace } = ws
  const docs: Record<string, object> = { [`workspaces/${wid}`]: without(workspace as unknown as Record<string, unknown>) }
  for (const [coll, byId] of toDocs({ ...ws, canvas: 'main' })) {
    if (coll === 'workspace') continue
    const rows = coll === COMPETITOR_FEATURES
    for (const [id, d] of byId) {
      if (rows) docs[`workspaces/${wid}/${ITEMS}/${id}`] = toItemDoc(without(d))
      else docs[coll === 'docBodies' ? `workspaces/${wid}/documents/${id}/content/body` : `workspaces/${wid}/${coll}/${id}`] = without(d)
    }
  }
  // One that tests an idea holds Test an idea's six and its record, as step 5's move left every live one (D-538 phase 4).
  if (usesOf(workspace).includes('idea')) {
    const founder = founderFile as unknown as BundleData
    const had = (ws.cardTypes ?? []).map((t) => ({ id: t.id }))
    for (const w of appTypeWrites(had, [founder], workspace.createdAt, workspace.ownerId)) docs[`workspaces/${wid}/cardTypes/${w.id}`] ??= w.set!
    docs[`workspaces/${wid}/bundles/${SIX_BUNDLE}`] ??= { version: founder.version, owner: founder.owner, ids: Object.fromEntries(sixOf(SIX_BUNDLE).map((k) => [k, k])), at: workspace.createdAt, by: workspace.ownerId }
  }
  return docs
}

export function plant(world: World) {
  const named = new Map((world.people ?? []).map((p) => [p.uid, p.name]))
  for (const ws of world.workspaces ?? []) {
    const { wid, workspace } = ws
    for (const [path, d] of Object.entries(docsOf(ws))) put(path, d)
    for (const uid of workspace.memberIds) {
      const name = named.get(uid)
      if (!name) throw new Error(`world: ${wid}'s member ${uid} is not one of its people`)
      put(`workspaces/${wid}/members/${uid}`, { name, joinedAt: workspace.createdAt })
    }
  }
  for (const uid of world.seenAll ?? []) put(`users/${uid}/private/onboarding`, seenAll(memory.now()))
  for (const [path, data] of Object.entries(world.docs ?? {})) put(path, data)
  Object.assign(memory.tree, structuredClone(world.tree ?? {}))
}

// The world alone, whatever was there before (a gallery example's state, a lesson's scene), told to every listener.
export function plantAnew(world: World) {
  memory.docs.clear()
  for (const k of Object.keys(memory.tree)) delete memory.tree[k]
  memory.files.clear()
  plant(world)
  memory.changed()
}

// Documents set (`null`: deleted) over what is there, mid-page (an example's next state, a scene's step); listeners
// told only when one changed, so a page may say the same again (while drawing) at no cost.
export function plantMore(docs: Readonly<Record<string, object | null>>) {
  let moved = false
  for (const [path, data] of Object.entries(docs)) {
    const was = memory.docs.get(path)
    if (data === null ? was === undefined : JSON.stringify(was) === JSON.stringify(data)) continue
    if (data === null) memory.docs.delete(path)
    else put(path, data)
    moved = true
  }
  if (moved) memory.changed()
}

// A workspace changed as a person's writes would change it (a lesson's scene, D-494): what differs between the two
// written over what is there, what's gone deleted; the page hears of it as of any write.
export function changeWorkspace(was: Omit<WorkspaceCtx, 'canvas'>, next: Omit<WorkspaceCtx, 'canvas'>) {
  const before = docsOf(was)
  const after: Record<string, object | null> = docsOf(next)
  for (const path of Object.keys(before)) if (!(path in after)) after[path] = null
  plantMore(after)
}
