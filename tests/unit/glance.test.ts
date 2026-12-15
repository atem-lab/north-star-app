// One person's glance of one workspace, as the server makes it for the workspaces page (docs/specs/glance.md).
import { describe, expect, it } from 'vitest'
import { GLANCE_MOVED_MAX, GLANCE_TASKS_MAX, glanceKey, makeGlance } from '../../src/model/glance'
import type { ChangeEntry } from '../../src/model/changeLog'

const ch = (by: string, at: number, kinds: ChangeEntry['kinds'] = ['ideas'], ids = [`i${at}`]): ChangeEntry => ({ by, at, kinds, ids, actor: 'person' })
const deck = { id: 'd', kanban: { cols: [{ id: 'todo', name: 'todo' }, { id: 'done', name: 'done', done: true }] } }
const base = { wid: 'w', uid: 'me', now: 1000, changes: [] as ChangeEntry[], names: {}, tasks: [], decks: [deck], owner: false, asking: 3, picture: null }

describe('makeGlance', () => {
  it('says nothing moved when you never visited', () => {
    const g = makeGlance({ ...base, changes: [ch('u1', 50)] })
    expect(g.moved).toEqual([])
    expect(g.visited).toBeUndefined()
  })
  it('counts others since your visit, not you, not before it, with their names', () => {
    const g = makeGlance({ ...base, reads: { visited: 10 }, changes: [ch('u1', 30), ch('me', 20), ch('u2', 15), ch('u1', 5)], names: { u1: 'Ayla Kaya' } })
    expect(g.moved.map((m) => [m.by, m.name, m.kinds.cards])).toEqual([['u1', 'Ayla Kaya', 1], ['u2', undefined, 1]])
    expect(g.cut).toBe(false)
  })
  it('is cut past ten people, or when the read stopped short of your visit', () => {
    const many = Array.from({ length: GLANCE_MOVED_MAX + 1 }, (_, i) => ch(`u${i}`, 100 - i))
    expect(makeGlance({ ...base, reads: { visited: 1 }, changes: many }).cut).toBe(true)
    expect(makeGlance({ ...base, reads: { visited: 1 }, changes: [ch('u1', 50)], full: true }).cut).toBe(true)
    expect(makeGlance({ ...base, reads: { visited: 60 }, changes: [ch('u1', 50)], full: true }).cut).toBe(false)
  })
  it('lists only your unfinished tasks, soonest due first', () => {
    const t = (id: string, assignee: string, col: string, due?: string) => ({ id, title: id, pieceId: 'd', col, assignee, due })
    const g = makeGlance({ ...base, tasks: [t('a', 'me', 'todo'), t('b', 'me', 'done', '2026-01-01'), t('c', 'u1', 'todo'), t('d', 'me', 'todo', '2026-02-01')] })
    expect(g.tasks.map((x) => x.id)).toEqual(['d', 'a'])
    expect(g.tasks[1]).not.toHaveProperty('due')
  })
  it('keeps at most fifty tasks and says there are more', () => {
    const tasks = Array.from({ length: GLANCE_TASKS_MAX + 1 }, (_, i) => ({ id: `t${i}`, title: 't', pieceId: 'd', col: 'todo', assignee: 'me' }))
    const g = makeGlance({ ...base, tasks })
    expect([g.tasks.length, g.more]).toEqual([GLANCE_TASKS_MAX, true])
  })
  it('says who wrote in Talk since your visit, only what you haven’t read, open, by others (D3)', () => {
    const th = (id: string, by: string, lastAt: number, more: Record<string, unknown> = {}) => ({ id, uid: 'x', lastUid: by, lastName: `${by} Name`, lastAt, ...more })
    const threads = [
      th('a', 'u1', 30, { mentions: ['me'] }),
      th('b', 'u2', 25),
      th('c', 'u1', 20),
      th('d', 'me', 40),
      th('e', 'u3', 35, { resolved: true }),
      th('f', 'u4', 22),
      th('g', 'u5', 5),
    ]
    const g = makeGlance({ ...base, reads: { visited: 10, seen: { f: 22 } }, threads })
    expect(g.talk).toEqual({ threads: 3, mentions: 1, at: 30, writers: [{ by: 'u1', name: 'u1 Name' }, { by: 'u2', name: 'u2 Name' }], others: 0 })
    expect(makeGlance({ ...base, threads }).talk).toBeNull()
    expect(makeGlance({ ...base, reads: { visited: 50 }, threads }).talk).toBeNull()
  })
  it('tells only owners who asks to join', () => {
    expect(makeGlance(base).asking).toBe(0)
    expect(makeGlance({ ...base, owner: true }).asking).toBe(3)
  })
  it('is the same whenever it was made', () => {
    expect(glanceKey(makeGlance(base))).toBe(glanceKey(makeGlance({ ...base, now: 9999 })))
    expect(glanceKey(makeGlance(base))).not.toBe(glanceKey(makeGlance({ ...base, owner: true })))
  })
})
