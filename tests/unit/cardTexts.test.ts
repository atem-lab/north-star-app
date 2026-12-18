// What the finder looks through on a card (card-types.md §8): its title, each field of its type by label (the six's
// at the card's top level, a workspace's own type's in `values`), its notes.
import { describe, expect, it } from 'vitest'
import { cardTexts } from '../../src/model/cardName'
import { withOwnTypes } from '../../src/model/cardTypes'
import { ownTypeDef } from '../../src/model/ownTypes'
import type { Card } from '../../src/model/cards'

const base = { pieceId: 'p', x: 0, y: 0 }

describe('cardTexts', () => {
  it("reads a competitor's fields where the six keep them, a list joined", () => {
    const c = { ...base, id: 'c1', type: 'competitor', title: 'Acme', description: 'cheap rides', regions: ['US', 'Europe'], notes: 'seen in May' } as unknown as Card
    const t = cardTexts(c)
    expect(t[0]).toEqual(['', 'Acme'])
    expect(t).toContainEqual(['what they do', 'cheap rides'])
    expect(t.find(([, v]) => v === 'US, Europe')).toBeTruthy()
    expect(t.at(-1)).toEqual(['notes', 'seen in May'])
  })

  it("reads a workspace's own type's values by its fields' labels, nothing for an empty one", () => {
    const def = ownTypeDef({ id: 'ct-partner', name: 'Partner', tone: 'gold', fields: [{ key: 'city', label: 'City', kind: 'text' }, { key: 'size', label: 'Size', kind: 'number' }] })
    const c = { ...base, id: 'c2', type: 'ct-partner', title: '', values: { city: 'Berlin' } } as unknown as Card
    expect(withOwnTypes([def], () => cardTexts(c))).toEqual([['city', 'Berlin']])
  })

  it("reads a made type's list rows (phase 4.3), each by what a row is called, before its notes", () => {
    const def = ownTypeDef({ id: 'ct-supplier', name: 'Supplier', tone: 'sand', list: { one: 'Product', fields: [{ key: 'price', label: 'Price', kind: 'number' }] } })
    const c = { ...base, id: 'c3', type: 'ct-supplier', title: 'Lenz', notes: 'n' } as unknown as Card
    const rows = [
      { cardId: 'c3', values: { name: 'Croissant', price: 2.5 } },
      { cardId: 'other', values: { name: 'Not here' } },
    ]
    expect(withOwnTypes([def], () => cardTexts(c, rows))).toEqual([['', 'Lenz'], ['product', 'Croissant · 2.5'], ['notes', 'n']])
  })
})
