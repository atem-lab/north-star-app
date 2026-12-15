// A made-up world (D-494, docs/specs/demo-seam.md §2): everything a page with no Firebase starts from, said as what it
// is, and `plant` writing it into Firebase in memory as the app's own documents. The one way made-up data comes in: the
// situations' stage builds its world from the address (src/situations/firebase/seed.ts); the gallery's examples, the
// lessons' scenes and the flows' stages will too. A workspace is a fixture (src/demo/fixtures/), turned into its
// documents by ops/docs.ts' `toDocs` (held to the round trip by tests/unit/ops.test.ts).
import { toDocs } from '../ops/docs'
import type { WorkspaceCtx } from '../data/wsStore'
import { LESSONS } from '../onboarding/lessons'
import { RELEASES } from '../onboarding/releases'
import { memory, type Person } from './memory'

export type World = {
  // Who the world's people are: a workspace's members are named from here.
  people: readonly Person[]
  workspaces?: readonly Omit<WorkspaceCtx, 'canvas'>[]
  // Who has seen every lesson, so none covers what the page is about; anyone else is new to the app.
  seenAll?: readonly string[]
  // Anything else, by its path: invites, requests to join, admins.
  docs?: Readonly<Record<string, object>>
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

export function plant(world: World) {
  const named = new Map(world.people.map((p) => [p.uid, p.name]))
  for (const ws of world.workspaces ?? []) {
    const { wid, workspace } = ws
    put(`workspaces/${wid}`, without(workspace as unknown as Record<string, unknown>))
    for (const [coll, byId] of toDocs({ ...ws, canvas: 'main' })) {
      if (coll === 'workspace') continue
      for (const [id, d] of byId) put(coll === 'docBodies' ? `workspaces/${wid}/documents/${id}/content/body` : `workspaces/${wid}/${coll}/${id}`, without(d))
    }
    for (const uid of workspace.memberIds) {
      const name = named.get(uid)
      if (!name) throw new Error(`world: ${wid}'s member ${uid} is not one of its people`)
      put(`workspaces/${wid}/members/${uid}`, { name, joinedAt: workspace.createdAt })
    }
  }
  for (const uid of world.seenAll ?? []) put(`users/${uid}/private/onboarding`, seenAll(memory.now()))
  for (const [path, data] of Object.entries(world.docs ?? {})) put(path, data)
}
