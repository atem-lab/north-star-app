// The workspaces page's made-up workspaces and what moved in them (D-480), for the page's example and its parts': times
// from now, so "2h ago" reads the same whenever the gallery opens. The page's example plants them as documents
// (`worldOf`, D-494) and gets its glances as the app does, from the server's refresh (in memory); a part given a glance
// as a value gets one made by the same `makeGlance` (`sampleGlance`).
import type { AuthUser } from '../data/auth'
import type { WithId } from '../data/hooks'
import type { Invite, JoinRequest, Role, Workspace } from '../data/model'
import { makeGlance, type Glance, type MyTask } from '../model/glance'
import type { World } from '../memory/world'
import { makeSummary, type SummaryDoc } from '../model/summary'
import type { ChangeEntry } from '../model/changeLog'
import { day } from './samples'

export const ME: AuthUser = { id: 'demo', email: 'you@example.com', name: 'Sam Doe', photoURL: null }
const MIN = 60_000 // tokens-ok: a minute in ms, for made-up times
const HOUR = 60 * MIN
const DAY = 24 * HOUR

const ws = (id: string, name: string, role: Role, members: number, made: number, about = ''): WithId<Workspace> => {
  const others = Array.from({ length: members - 1 }, (_, i) => `u${i}`)
  const roles: Record<string, Role> = { demo: role }
  others.forEach((u) => (roles[u] = 'editor'))
  if (role !== 'owner') roles.u0 = 'owner'
  return { id, name, description: about || undefined, ownerId: role === 'owner' ? 'demo' : 'u0', memberIds: ['demo', ...others], roles, inviteCode: 'QRSTUVWX', createdAt: Date.now() - made * DAY }
}

// A made-up first canvas: planes with cards, a deck, a table, laid out by a seed.
function picture(seed: number): SummaryDoc {
  let s = seed
  const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280)
  const kinds = ['plane', 'plane', 'kanban', 'plane', 'table', 'matrix'] as const
  const n = 3 + Math.floor(r() * 3)
  const pieces = Array.from({ length: n }, (_, i) => ({ id: `p${i}`, kind: kinds[i % kinds.length], x: (i % 3) * 1100, y: Math.floor(i / 3) * 800, w: 900 + r() * 200, h: 600 + r() * 150 }))
  const types = ['customer', 'problem', 'competitor', 'idea', 'feature'] as const
  const cards = Array.from({ length: 40 }, () => ({ type: types[Math.floor(r() * types.length)], pieceId: `p${Math.floor(r() * n)}`, x: Math.floor(r() * 5) * 225, y: Math.floor(r() * 5) * 125 }))
  return { ...makeSummary(pieces, cards, []), by: 'u0', at: Date.now() }
}
const change = (by: string, kinds: ChangeEntry['kinds'], n: number, ago: number): ChangeEntry => ({ by, at: Date.now() - ago, kinds, ids: Array.from({ length: n }, (_, i) => `x${i}`), actor: 'person' })
const thread = (id: string, by: string, name: string, ago: number, mentionsMe = false) => ({ id, uid: by, lastUid: by, lastName: name, lastAt: Date.now() - ago, ...(mentionsMe && { mentions: ['demo'] }) })
const task = (id: string, title: string, due: number | null, givenAgo = 0): MyTask => ({ id, title, pieceId: 'deck', due: due === null ? undefined : day(due), givenBy: 'u0', givenAt: Date.now() - (givenAgo || 3 * DAY) })

export const FEW = [
  ws('w-pazar', 'Pazar', 'owner', 3, 90, 'Home cooks sell tomorrow’s lunch to the offices round the corner.'),
  ws('w-lunch', 'Office lunch subscriptions', 'editor', 5, 80, 'Weekly lunch plans for teams of 10–50.'),
  ws('w-pets', 'Pet-sitting marketplace', 'owner', 2, 70),
  ws('w-audit', 'Rival audit, Q4', 'viewer', 4, 60),
  ws('w-climb', 'Second-hand climbing gear', 'owner', 1, 50),
]
export const MANY = [...FEW, ...['Clinic booking for small towns', 'Tutors on demand', 'Farm boxes', 'Repair cafés', 'Used textbooks', 'Coworking for parents'].map((name, i) => ws(`w-x${i}`, name, i % 3 ? 'editor' : 'owner', 2 + (i % 4), 40 - i))]

// What a workspace shows on its tile: your visit, the picture, what moved and who moved it, the conversations, who is
// in it now, your tasks, who asks to join.
type Shown = { visited?: number; tasksSeen?: number; summary?: SummaryDoc | null; since?: ChangeEntry[]; here?: string[]; names?: Record<string, string>; tasks?: MyTask[]; asking?: number; threads?: NonNullable<Parameters<typeof makeGlance>[0]['threads']> }

export const GLANCE: Record<string, Shown> = {
  'w-pazar': {
    visited: Date.now() - 2 * HOUR,
    asking: 2,
    summary: picture(3),
    since: [change('u1', ['ideas', 'problems'], 8, 40 * MIN), change('u2', ['tasks'], 2, HOUR)],
    names: { u1: 'Ayla Kaya', u2: 'Jonas Berg' },
    threads: [thread('c1', 'u1', 'Ayla Kaya', 30 * MIN, true), thread('c2', 'u2', 'Jonas Berg', 70 * MIN)],
    here: ['Ayla Kaya'],
    tasks: [task('t1', 'Portion counter: send at 9 pm sharp', -1), task('t2', 'Move the order cut-off from 8 pm to 9 pm', 1, HOUR), task('t3', 'Book the Factory lobby for a tasting day', 3, HOUR)],
  },
  'w-lunch': {
    visited: Date.now() - 26 * HOUR,
    summary: picture(7),
    since: [change('u3', ['pieces', 'ideas', 'features'], 13, 5 * HOUR), change('u1', ['tasks'], 3, 20 * HOUR)],
    names: { u3: 'Deniz Acar', u1: 'Ayla Kaya' },
    threads: [thread('c3', 'u3', 'Deniz Acar', 4 * HOUR)],
    tasks: [task('t4', 'Call five office managers in Mitte', 1, 4 * HOUR), task('t5', 'Price the 10-seat plan', 5)],
  },
  'w-pets': { visited: Date.now() - 6 * DAY, summary: picture(11), since: [change('u0', ['documents', 'cells'], 7, DAY)], names: { u0: 'Mert Öz' }, tasks: [task('t6', 'Insurance for sitters?', -1), task('t7', 'Interview six dog owners', 2)] },
  'w-audit': { visited: Date.now() - 21 * DAY, summary: picture(19), here: ['Lale Şen'], since: [change('u0', ['competitors'], 14, 2 * DAY)], names: { u0: 'Lale Şen' } },
  'w-climb': { visited: Date.now() - 64 * DAY, summary: null, tasks: [task('t8', 'List gear that keeps its value', null)] },
}
export const INVITES: WithId<Invite>[] = [{ id: 'i1', workspaceId: 'w-x', email: 'you@example.com', name: 'Kitchen robots for cafés', memberCount: 4, invitedBy: 'u0', at: Date.now() - DAY }]
export const REQUESTS: WithId<JoinRequest>[] = [{ id: 'r1', workspaceId: 'w-y', uid: 'demo', name: 'You', email: 'you@example.com', code: 'QRSTUVWX', createdAt: Date.now() - DAY }]

// A glance as the server would make it from what a workspace shows, for a part given one as a value.
export const sampleGlance = (wid: string, d: Shown = GLANCE[wid] ?? {}): Glance =>
  makeGlance({
    wid,
    uid: 'demo',
    now: Date.now(),
    reads: { visited: d.visited, tasks: d.tasksSeen },
    changes: [...(d.since ?? [])].sort((a, b) => b.at - a.at),
    threads: d.threads ?? [],
    names: d.names ?? {},
    tasks: (d.tasks ?? []).map((t) => ({ ...t, assignee: 'demo', col: 'todo' })),
    decks: [],
    owner: true,
    asking: d.asking ?? 0,
    picture: d.summary ?? null,
  })

type Lists = { workspaces?: WithId<Workspace>[]; invites?: WithId<Invite>[]; requests?: WithId<JoinRequest>[] }
const without = <T extends { id: string }>({ id: _id, ...rest }: T) => rest

// Your workspaces, what each shows (GLANCE), the invites and requests, as the documents they are in Firebase.
export function worldOf({ workspaces = [], invites = [], requests = [] }: Lists): World {
  const docs: Record<string, object> = {}
  const tree: Record<string, Record<string, object>> = {}
  for (const w of workspaces) {
    const root = `workspaces/${w.id}`
    docs[root] = without(w)
    const d = GLANCE[w.id]
    if (!d) continue
    docs[`${root}/threadReads/demo`] = { ...(d.visited && { visited: d.visited }), ...(d.tasksSeen && { tasks: d.tasksSeen }) }
    if (d.summary) docs[`${root}/summary/main`] = d.summary
    d.since?.forEach((c, i) => (docs[`${root}/changes/c${i}`] = { by: c.by, at: c.at, kinds: c.kinds, ids: c.ids.join(','), actor: c.actor }))
    for (const [uid, name] of Object.entries(d.names ?? {})) docs[`${root}/members/${uid}`] = { name, joinedAt: w.createdAt }
    for (const { id, ...t } of d.threads ?? []) docs[`${root}/threads/${id}`] = t
    for (const { id, ...t } of d.tasks ?? []) docs[`${root}/tasks/${id}`] = { ...t, assignee: 'demo', col: 'todo' }
    for (let i = 0; i < (d.asking ?? 0); i++) docs[`joinRequests/${w.id}_r${i}`] = { workspaceId: w.id, uid: `r${i}`, name: `Asking ${i + 1}`, email: `r${i}@example.com`, code: w.inviteCode, createdAt: Date.now() - HOUR }
    // Who is in it now, by the names the tile knows them by.
    const uidOf = Object.fromEntries(Object.entries(d.names ?? {}).map(([uid, name]) => [name, uid]))
    for (const name of d.here ?? []) (tree.presence ??= {})[w.id] = { ...tree.presence?.[w.id], [uidOf[name] ?? name]: { name, ts: Date.now(), since: Date.now() - HOUR } }
  }
  for (const i of invites) docs[`invites/${i.id}`] = without(i)
  for (const r of requests) docs[`joinRequests/${r.id}`] = without(r)
  return { docs, tree }
}
