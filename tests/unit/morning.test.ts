// The agent's note on the first opening of a day (D-535).
import { describe, expect, it } from 'vitest'
import { morningNote } from '../../src/agent/morning'

const change = (by: string, at: number, ids: string[]) => ({ id: `${by}${at}`, by, at, kinds: ['cards' as const], ids, actor: 'person' as const })
const base = { uid: 'me', since: 100, today: '2026-12-23', names: { a: 'Ayla Kaya', b: 'Jonas' }, tasks: [], isCard: (id: string) => id.startsWith('c') }

describe('the morning note', () => {
  it('says nothing when nobody did anything and nothing is due', () => {
    expect(morningNote({ ...base, changes: [change('me', 200, ['c1']), change('a', 50, ['c2'])] })).toBeNull()
  })
  it('names who changed things since, and where to look', () => {
    expect(morningNote({ ...base, changes: [change('a', 200, ['c1', 'c2', 'e1'])] })).toEqual({ says: 'Ayla changed 3 things since you were here.', cards: ['c1', 'c2'] })
    expect(morningNote({ ...base, changes: [change('a', 300, ['c1']), change('b', 200, ['c3'])] })?.says).toBe('Ayla changed 1 thing since you were here, and 1 other did too.')
  })
  it('says what of yours is due, not what is later or someone else’s', () => {
    const tasks = [{ title: 'Call the baker', assignee: 'me', due: '2026-12-23', cardId: 'c9' }, { title: 'Later', assignee: 'me', due: '2026-12-30' }, { title: 'Not mine', assignee: 'a', due: '2026-12-01' }]
    expect(morningNote({ ...base, changes: [], tasks })).toEqual({ says: '“Call the baker” is due.', cards: ['c9'] })
  })
})
