// The glance refresh written once for the server and memory (model/glanceRefresh.ts, D-494 port 2): what it reads and
// which glances it writes, on a source kept in a map.
import { describe, expect, it } from 'vitest'
import { refreshGlances, type GlanceSource } from '../../src/model/glanceRefresh'

type Docs = Map<string, Record<string, unknown>>
const under = (docs: Docs, coll: string) => [...docs].filter(([p]) => p.startsWith(`${coll}/`) && !p.slice(coll.length + 1).includes('/')).map(([p, data]) => ({ id: p.slice(coll.length + 1), data }))

function source(docs: Docs) {
  const asked: string[] = []
  const src: GlanceSource = {
    workspace: async (wid) => docs.get(`workspaces/${wid}`) as never,
    reads: async (wid, uids) => new Map(uids.map((u) => [u, docs.get(`workspaces/${wid}/threadReads/${u}`)])),
    keys: async (wid, uids) => new Map(uids.map((u) => [u, docs.get(`users/${u}/glance/${wid}`)?.key as string | undefined])),
    picture: async () => null,
    asking: async (wid) => (asked.push('asking'), under(docs, 'joinRequests').filter((r) => r.data.workspaceId === wid).length),
    changesSince: async (wid, after, max) => under(docs, `workspaces/${wid}/changes`).filter((d) => (d.data.at as number) > after).sort((a, b) => (b.data.at as number) - (a.data.at as number)).slice(0, max),
    threadsSince: async () => [],
    tasksOf: async (wid, uids) => under(docs, `workspaces/${wid}/tasks`).filter((t) => uids.includes(t.data.assignee as string)),
    pieces: async () => [],
    members: async (wid, uids) => uids.flatMap((u) => { const d = docs.get(`workspaces/${wid}/members/${u}`); return d ? [{ id: u, data: d }] : [] }),
    hash: (t) => t,
    write: (uid, wid, g) => docs.set(`users/${uid}/glance/${wid}`, g),
    remove: (uid, wid) => void docs.delete(`users/${uid}/glance/${wid}`),
    done: async () => {},
  }
  return { src, asked }
}

const world = (): Docs =>
  new Map<string, Record<string, unknown>>([
    ['workspaces/w', { memberIds: ['a', 'b'], roles: { a: 'owner', b: 'editor' } }],
    ['workspaces/w/threadReads/a', { visited: 100 }],
    ['workspaces/w/threadReads/b', { visited: 300 }],
    ['workspaces/w/members/b', { name: 'Bea' }],
    ['workspaces/w/changes/c1', { by: 'b', at: 200, kinds: ['card'], ids: '' }],
    ['workspaces/w/tasks/t1', { title: 'Call the cook', pieceId: 'k', col: 'todo', assignee: 'a' }],
    ['joinRequests/w_x', { workspaceId: 'w', uid: 'x' }],
    ['users/old/glance/w', { key: 'k' }],
  ])

describe('refreshGlances', () => {
  it("writes each member's glance: who moved since their visit, their tasks, who asks (owners only)", async () => {
    const docs = world()
    const { src } = source(docs)
    expect(await refreshGlances(src, 'w', { now: 1000 })).toBe(2)
    const a = docs.get('users/a/glance/w') as Record<string, unknown>
    expect(JSON.stringify(a.moved)).toContain('Bea')
    expect(JSON.stringify(a.tasks)).toContain('Call the cook')
    expect(a.asking).toBe(1)
    const b = docs.get('users/b/glance/w') as Record<string, unknown>
    expect(b.moved).toEqual([])
    expect(b.asking).toBe(0)
  })

  it('writes nothing again when no glance changed, and removes the glances of who is gone', async () => {
    const docs = world()
    const { src } = source(docs)
    await refreshGlances(src, 'w', { now: 1000 })
    expect(await refreshGlances(src, 'w', { now: 2000, gone: ['old'] })).toBe(0)
    expect(docs.has('users/old/glance/w')).toBe(false)
  })

  it("asks who wants to join only when an owner's glance is made", async () => {
    const { src, asked } = source(world())
    await refreshGlances(src, 'w', { only: ['b'], now: 1000 })
    expect(asked).toEqual([])
  })
})
