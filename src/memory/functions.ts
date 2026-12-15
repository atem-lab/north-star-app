// `firebase/functions` in memory, the backend's other adapter (D-494, docs/specs/demo-seam.md; first the situations' stage's, D-472): a
// server function answered by a stand-in kept here. One with none yet fails, saying so, rather than pretending: give it
// one when a page needs it. Faults (`call:<name>:<how>`) act before this, at the door. Never in the app's build.
import { memory } from './memory'
import { getAuth } from './auth'
import { makeGlance } from '../model/glance'
import { fromChangeDoc, type ChangeEntry } from '../model/changeLog'
import type { SummaryDoc } from '../model/summary'

type Data = Record<string, unknown>
const STAND_INS: Record<string, (data: Data) => unknown> = {
  // The copy of who may do what (D-426): the memory has no rules to keep it for.
  syncAccess: () => ({ ok: true }),
  // Deleting the account (D-432): memory only says it went; signing out follows in the app.
  deleteAccount: () => ({ ok: true }),
  // Your glances of your workspaces (docs/specs/glance.md): made from the memory as the server makes them from
  // Firestore (functions/src/glance.ts), by the same `makeGlance`.
  glanceMe: (data) => {
    const uid = (getAuth().currentUser as { uid?: string } | null)?.uid
    const wids = Array.isArray(data.wids) ? (data.wids as string[]) : []
    let made = 0
    for (const wid of wids) {
      const ws = memory.docs.get(`workspaces/${wid}`) as { memberIds?: string[]; roles?: Record<string, string> } | undefined
      if (!uid || !ws?.memberIds?.includes(uid)) continue
      const under = (coll: string) => [...memory.docs].filter(([p]) => p.startsWith(`${coll}/`) && !p.slice(coll.length + 1).includes('/')).map(([p, d]) => ({ ...(d as Data), id: p.slice(coll.length + 1) }) as Data & { id: string })
      const root = `workspaces/${wid}`
      const reads = memory.docs.get(`${root}/threadReads/${uid}`) as { visited?: number; tasks?: number; seen?: Record<string, number> } | undefined
      const changes = under(`${root}/changes`)
        .map(({ id, ...d }) => fromChangeDoc(id, d))
        .filter((e): e is ChangeEntry => !!e)
        .sort((a, b) => b.at - a.at)
      const names = Object.fromEntries(under(`${root}/members`).map((m) => [m.id, String(m.name ?? '')]))
      const tasks = under(`${root}/tasks`).map((t) => t as unknown as Parameters<typeof makeGlance>[0]['tasks'][number])
      const glance = makeGlance({
        wid,
        uid,
        now: memory.now(),
        reads,
        changes,
        threads: under(`${root}/threads`).map((t) => t as unknown as NonNullable<Parameters<typeof makeGlance>[0]['threads']>[number]),
        names,
        tasks,
        decks: under(`${root}/pieces`),
        owner: ws.roles?.[uid] === 'owner',
        asking: under('joinRequests').filter((r) => r.workspaceId === wid).length,
        picture: (memory.docs.get(`${root}/summary/main`) as SummaryDoc | undefined) ?? null,
      })
      memory.docs.set(`users/${uid}/glance/${wid}`, glance)
      made++
    }
    memory.changed()
    return { made }
  },
}

export const getFunctions = () => ({ type: 'functions' })
export const connectFunctionsEmulator = () => {}
export function httpsCallable(_f: unknown, name: string) {
  return async (data: Data) => {
    await memory.answer()
    const stand = STAND_INS[name]
    if (!stand) throw Object.assign(new Error(`${name} has no stand-in in memory yet`), { code: 'functions/unimplemented' })
    return { data: stand(data ?? {}) }
  }
}
