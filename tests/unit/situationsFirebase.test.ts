// The situations' Firebase in memory (D-472, docs/specs/situations.md §4) answers as Firestore and the Realtime Database
// do for what the app asks: if it didn't, a situation would show what the app never does.
import { beforeEach, describe, expect, it } from 'vitest'
import * as fs from '../../src/memory/firestore'
import * as rt from '../../src/memory/database'
import { memory } from '../../src/memory/memory'

const db = fs.getFirestore()
const tick = () => new Promise((r) => setTimeout(r, 5))
const ids = (s: { docs: { id: string }[] }) => s.docs.map((d) => d.id)

beforeEach(() => {
  memory.docs.clear()
  memory.tree = {}
})

describe('Firestore in memory', () => {
  const cards = fs.collection(db, 'workspaces', 'w', 'cards')
  beforeEach(async () => {
    for (const [id, x, tags] of [['a', 3, ['red']], ['b', 1, ['blue']], ['c', 2, ['red', 'blue']], ['d', 5, []]] as const) await fs.setDoc(fs.doc(cards, id), { x, tags })
  })

  it('reads a collection by id, only its own documents', async () => {
    await fs.setDoc(fs.doc(db, 'workspaces', 'w', 'cards', 'a', 'content', 'body'), { text: 'deeper' })
    expect(ids(await fs.getDocs(cards))).toEqual(['a', 'b', 'c', 'd'])
  })

  it('filters, orders, limits and cuts as Firestore does', async () => {
    expect(ids(await fs.getDocs(fs.query(cards, fs.where('x', '>', 1), fs.orderBy('x', 'desc'))))).toEqual(['d', 'a', 'c'])
    expect(ids(await fs.getDocs(fs.query(cards, fs.where('tags', 'array-contains', 'red'))))).toEqual(['a', 'c'])
    expect(ids(await fs.getDocs(fs.query(cards, fs.where(fs.documentId(), 'in', ['b', 'd']))))).toEqual(['b', 'd'])
    expect(ids(await fs.getDocs(fs.query(cards, fs.orderBy('x'), fs.limit(2))))).toEqual(['b', 'c'])
    expect(ids(await fs.getDocs(fs.query(cards, fs.orderBy(fs.documentId()), fs.startAt('b'), fs.endBefore('d'))))).toEqual(['b', 'c'])
    expect((await fs.getCountFromServer(fs.query(cards, fs.where('x', '<=', 2)))).data().count).toBe(2)
  })

  it('applies field values, dotted updates and merges', async () => {
    const a = fs.doc(cards, 'a')
    await fs.updateDoc(a, { x: fs.increment(2), tags: fs.arrayUnion('green', 'red'), 'meta.by': 'sam' })
    await fs.updateDoc(a, { tags: fs.arrayRemove('red') })
    await fs.setDoc(a, { meta: { at: fs.serverTimestamp() } }, { merge: true })
    const d = (await fs.getDoc(a)).data()!
    expect(d.x).toBe(5)
    expect(d.tags).toEqual(['green'])
    expect((d.meta as { by: string; at: number }).by).toBe('sam')
    expect(typeof (d.meta as { at: number }).at).toBe('number')
    await fs.updateDoc(a, { x: fs.deleteField() })
    expect((await fs.getDoc(a)).data()).not.toHaveProperty('x')
  })

  it('refuses an update of a document that isn’t there, and a batch lands whole or not at all', async () => {
    await expect(fs.updateDoc(fs.doc(cards, 'nope'), { x: 1 })).rejects.toMatchObject({ code: 'not-found' })
    const batch = fs.writeBatch().set(fs.doc(cards, 'e'), { x: 9 }).update(fs.doc(cards, 'nope'), { x: 1 })
    await expect(batch.commit()).rejects.toBeTruthy()
    expect((await fs.getDoc(fs.doc(cards, 'e'))).exists()).toBe(false)
  })

  it('applies a batch in order: a document set, then updated in the same batch (D-502: a card made, then arranged)', async () => {
    await fs.writeBatch().set(fs.doc(cards, 'n'), { x: 1, y: 1 }).update(fs.doc(cards, 'n'), { x: 7 }).commit()
    expect((await fs.getDoc(fs.doc(cards, 'n'))).data()).toEqual({ x: 7, y: 1 })
    await fs.writeBatch().delete(fs.doc(cards, 'n')).set(fs.doc(cards, 'n'), { y: 2 }).commit()
    expect((await fs.getDoc(fs.doc(cards, 'n'))).data()).toEqual({ y: 2 })
  })

  it('a listener answers at once, then only when what it sees changes', async () => {
    const seen: string[][] = []
    const off = fs.onSnapshot(fs.query(cards, fs.where('x', '<', 3)), (s: { docs: { id: string }[] }) => seen.push(ids(s)))
    await tick()
    await fs.setDoc(fs.doc(cards, 'd'), { x: 6 })
    await tick()
    await fs.setDoc(fs.doc(cards, 'e'), { x: 0 })
    await tick()
    off()
    await fs.setDoc(fs.doc(cards, 'f'), { x: 0 })
    await tick()
    expect(seen).toEqual([['b', 'c'], ['b', 'c', 'e']])
  })
})

describe('the Realtime Database in memory', () => {
  it('sets, updates, pushes and removes, and tells its listeners', async () => {
    const node = rt.ref(rt.getDatabase(), 'presence/w')
    const values: unknown[] = []
    const added: string[] = []
    const removed: string[] = []
    rt.onValue(node, (s) => values.push(s.val()))
    rt.onChildAdded(node, (s) => added.push(s.key!))
    rt.onChildRemoved(node, (s) => removed.push(s.key!))
    await tick()
    await rt.set(rt.child(node, 'sam'), { name: 'Sam', at: rt.serverTimestamp() })
    await rt.update(node, { 'ayla/name': 'Ayla' })
    await tick()
    await rt.remove(rt.child(node, 'sam'))
    await tick()
    expect(values[0]).toBeNull()
    expect(values.at(-1)).toEqual({ ayla: { name: 'Ayla' } })
    expect(added).toEqual(['sam', 'ayla'])
    expect(removed).toEqual(['sam'])
    const pushed = rt.push(node, { n: 1 })
    await pushed
    expect(pushed.key).toMatch(/^-/)
    expect(rt.ref(rt.getDatabase(), '.info/connected').toString()).toContain('.info/connected')
  })
})
