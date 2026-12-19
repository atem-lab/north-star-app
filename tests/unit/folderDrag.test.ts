// Where a document or a folder held on Docs' page may be let go (folderDrag.ts).
import { expect, it } from 'vitest'
import { folderPath, mayGoInto } from '../../src/views/workspace/documents/folderDrag'

const f = (id: string, parent?: string) => ({ id, name: id, parent, uid: 'a', createdAt: 0, updatedAt: 0 })
const folders = [f('pilot'), f('receipts', 'pilot'), f('november', 'receipts'), f('research')]

it('never takes a folder into itself or what is in it, nor where it already is', () => {
  const pilot = { id: 'pilot', name: 'pilot', from: null, folder: true }
  expect(['pilot', 'receipts', 'november', null].map((into) => mayGoInto(pilot, into, folders))).toEqual([false, false, false, false])
  expect(mayGoInto(pilot, 'research', folders)).toBe(true)
  expect(mayGoInto({ id: 'november', name: 'november', from: 'receipts', folder: true }, null, folders)).toBe(true)
})
it('takes a document anywhere but where it is', () => {
  const d = { id: 'd', name: 'd', from: 'receipts' }
  expect(['receipts', 'november', 'pilot', null].map((into) => mayGoInto(d, into, folders))).toEqual([false, true, true, true])
})
it('ends on folders that hold each other', () => {
  expect(folderPath('a', [f('a', 'b'), f('b', 'a')]).length).toBe(2)
})
