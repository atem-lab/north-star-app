// `firebase/functions` in memory, the backend's other adapter (D-494, docs/specs/demo-seam.md; first the situations' stage's, D-472): a
// server function answered by a stand-in kept here. One with none yet fails, saying so, rather than pretending: give it
// one when a page needs it. Faults (`call:<name>:<how>`) act before this, at the door. Never in the app's build.
import { memory } from './memory'
import { getAuth } from './auth'
import { ref, set } from './database'
import { refreshGlances, type GlanceSource, type GlanceWs } from '../model/glanceRefresh'
import { isVideo } from '../model/embeds'
import { wordsIn, type SpokenLine } from '../model/writeOut'
import type { SummaryDoc } from '../model/summary'

type Data = Record<string, unknown>

// The documents right under a collection, as the refresh reads them.
const under = (coll: string) =>
  [...memory.docs].filter(([p]) => p.startsWith(`${coll}/`) && !p.slice(coll.length + 1).includes('/')).map(([p, d]) => ({ id: p.slice(coll.length + 1), data: d as Data }))
const at = (path: string) => memory.docs.get(path) as Data | undefined
const byIds = (coll: string, ids: readonly string[]) => ids.flatMap((id) => { const d = at(`${coll}/${id}`); return d ? [{ id, data: d }] : [] })
const newest = (field: string, after: number, max: number) => (list: { id: string; data: Data }[]) =>
  list.filter((d) => typeof d.data[field] === 'number' && (d.data[field] as number) > after).sort((a, b) => (b.data[field] as number) - (a.data[field] as number)).slice(0, max)

// The glance refresh's source in memory (model/glanceRefresh.ts, D-494 port 2): the server's steps, read from here.
const memorySource: GlanceSource = {
  workspace: async (wid) => at(`workspaces/${wid}`) as GlanceWs | undefined,
  reads: async (wid, uids) => new Map(uids.map((u) => [u, at(`workspaces/${wid}/threadReads/${u}`)])),
  keys: async (wid, uids) => new Map(uids.map((u) => [u, at(`users/${u}/glance/${wid}`)?.key as string | undefined])),
  picture: async (wid) => (at(`workspaces/${wid}/summary/main`) as SummaryDoc | undefined) ?? null,
  asking: async (wid) => under('joinRequests').filter((r) => r.data.workspaceId === wid).length,
  changesSince: async (wid, after, max) => newest('at', after, max)(under(`workspaces/${wid}/changes`)),
  threadsSince: async (wid, after, max) => newest('lastAt', after, max)(under(`workspaces/${wid}/threads`)),
  tasksOf: async (wid, uids) => under(`workspaces/${wid}/tasks`).filter((t) => uids.includes(t.data.assignee as string)),
  pieces: async (wid, ids) => byIds(`workspaces/${wid}/pieces`, ids),
  members: async (wid, uids) => byIds(`workspaces/${wid}/members`, uids),
  // Only compared with the one kept, so the text itself serves.
  hash: (text) => text,
  write: (uid, wid, g) => memory.docs.set(`users/${uid}/glance/${wid}`, g),
  remove: (uid, wid) => void memory.docs.delete(`users/${uid}/glance/${wid}`),
  done: async () => memory.changed(),
}

const SAID_MS = 500
const SAID: SpokenLine[] = [
  { t: 0, text: 'We bake at four and by noon I know if the day was good.' },
  { t: 14, text: 'Yesterday I threw away ten loaves. Most days it is ten loaves.' },
  { t: 31, text: 'Twenty euros a month to know how many to bake? Yes, at once.' },
]

const STAND_INS: Record<string, (data: Data) => unknown> = {
  // The copy of who may do what (D-426), as functions/src/mirror.ts keeps it: writing together waits for it (D-374).
  syncAccess: async ({ wid, doc }) => {
    await set(ref(undefined, `access/${wid}`), at(`workspaces/${wid}`)?.roles ?? null)
    const d = doc ? at(`workspaces/${wid}/documents/${doc}`) : undefined
    if (d) await set(ref(undefined, `docAccess/${wid}/${doc}`), { uid: d.uid, shared: d.shared === true, kind: d.kind })
    return { ok: true }
  },
  // Deleting the account (D-432): memory only says it went; signing out follows in the app.
  deleteAccount: () => ({ ok: true }),
  // A link read by the server (D-515, functions/src/link.ts): memory reads no site, so it says what the address
  // names (its host) and has no picture; example.com alone may be framed, as it may outside; a refused address is refused as the server would.
  lookLink: (data) => {
    let host = ''
    try {
      const u = new URL(String(data.url ?? ''))
      if (u.protocol === 'http:' || u.protocol === 'https:') host = u.hostname.replace(/^www\./, '')
    } catch {
      host = ''
    }
    if (!host) throw Object.assign(new Error('That address can’t be read.'), { code: 'functions/invalid-argument' })
    // As Figma answers our reader at times: an embed is named from its address then (D-518).
    if (host === 'figma.com') throw Object.assign(new Error('The site didn’t answer.'), { code: 'functions/unavailable' })
    // A video (D-519): what its maker would say of it, without its picture.
    if (isVideo(String(data.url))) return { title: `A video on ${host}`, excerpt: 'Its maker', siteName: host, thumbPath: null, frameable: true, duration: 272, width: 1280, height: 720, lookedAt: memory.now() }
    return { title: `A page on ${host}`, excerpt: null, siteName: host, thumbPath: null, frameable: host === 'example.com', lookedAt: memory.now() }
  },
  // Nobody has opened North Star's own key here (D-434).
  labStatus: () => ({ state: 'off', agreed: false, models: [], limitCents: 0, usedCents: 0, resets: '' }),
  // A recording written out (D-521, functions/src/writeOut.ts): nothing is heard here, so the same few lines come, a
  // part at a time, on whoever's key.
  writeOut: (data) => {
    const doc = `workspaces/${String(data.wid)}/documents/${String(data.doc)}`
    const total = SAID.length
    const kept = (at(`${doc}/content/body`)?.lines as unknown[] | undefined) ?? []
    const put = (done: number) => {
      const d = at(doc)
      if (!d) return
      const lines = done ? SAID.slice(0, done) : kept
      memory.docs.set(`${doc}/content/body`, { lines, writing: { state: done < total ? 'working' : 'done', run: 'memory', by: String(d.uid), at: Date.now(), updatedAt: Date.now(), done, total } })
      if (done === total) memory.docs.set(doc, { ...d, words: wordsIn(SAID) })
      memory.changed()
      if (done < total) setTimeout(() => put(done + 1), SAID_MS)
    }
    put(0)
    return { run: 'memory' }
  },
  // Your glances of your workspaces (docs/specs/glance.md), by the server's own refresh, read from memory.
  glanceMe: async (data) => {
    const uid = (getAuth().currentUser as { uid?: string } | null)?.uid
    const wids = Array.isArray(data.wids) ? (data.wids as string[]) : []
    let made = 0
    for (const wid of wids) {
      const ws = at(`workspaces/${wid}`) as GlanceWs | undefined
      if (!uid || !ws?.memberIds?.includes(uid)) continue
      await refreshGlances(memorySource, wid, { only: [uid], now: memory.now() })
      made++
    }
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
    return { data: await stand(data ?? {}) }
  }
}
