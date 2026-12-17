// Import of a workspace's own card types and their cards (D-502; the review's C3, L4, K7, K8): a type's field keys
// are kept whole or the field is left out, never cut apart from the values that name them; a card keeps only values
// of its type's fields, each by its kind; at most OWN_TYPES_MAX types come over, once each.
import { describe, expect, it } from 'vitest'
import { cleanCardType, cleanCardTypes, cleanOwnCard } from '../../src/model/clean'
import { ownTypeDef, fieldKeyFor, type CardTypeDoc } from '../../src/model/ownTypes'
import { OWN_TYPES_MAX } from '../../src/model/limits'
import { BUNDLE_COLLECTIONS, makeBundle } from '../../src/io/bundle'

const typeOf = (d: Record<string, unknown>) => ownTypeDef({ id: d.id as string, ...(cleanCardType({ id: d.id as string, ...d }, 1) as Omit<CardTypeDoc, 'id'>) })

describe('importing own card types', () => {
  it('keeps a long field key whole, so its values still find it (K7)', () => {
    // A 90-letter key, as the app made from 30 ligatures before its keys were held to 30 (fieldKeyFor no longer makes
    // one, P6); a repeated label's `-2` past 30.
    const label = 'ﬃ'.repeat(30)
    const key = 'ffi'.repeat(30)
    expect(fieldKeyFor(label).length).toBeLessThanOrEqual(30)
    const raw = { id: 'ct-a', name: 'A', tone: 'gold', fields: [{ key, label, kind: 'text' }, { key: `${'x'.repeat(30)}-2`, label: 'X', kind: 'text' }] }
    const t = cleanCardType(raw, 1)!
    expect((t.fields as { key: string }[]).map((f) => f.key)).toEqual([key, `${'x'.repeat(30)}-2`])
    const card = cleanOwnCard({ id: 'c', type: 'ct-a', title: 't', x: 0, y: 0, values: { [key]: 'v', [`${'x'.repeat(30)}-2`]: 'w' } }, 1, typeOf(raw))!
    expect(card.values).toEqual({ [key]: 'v', [`${'x'.repeat(30)}-2`]: 'w' })
  })

  it("leaves out a field whose key Firestore can't take, and a repeated key (C3, K7)", () => {
    const raw = { id: 'ct-a', name: 'A', tone: 'gold', fields: [{ key: '', label: 'E', kind: 'text' }, { key: '__x__', label: 'R', kind: 'text' }, { key: 'a.b', label: 'D', kind: 'text' }, { key: 'k', label: 'K', kind: 'text' }, { key: 'k', label: 'K again', kind: 'number' }] }
    expect(cleanCardType(raw, 1)!.fields).toEqual([{ key: 'k', label: 'K', kind: 'text' }])
    const card = cleanOwnCard({ id: 'c', type: 'ct-a', title: 't', x: 0, y: 0, values: { '': 'e', __x__: 'r', 'a.b': 'd', k: 'v' } }, 1, typeOf(raw))!
    expect(card.values).toEqual({ k: 'v' })
  })

  it("keeps only the values of its type's fields, each by its kind (L4)", () => {
    const raw = {
      id: 'ct-a',
      name: 'A',
      tone: 'gold',
      fields: [
        { key: 'n', label: 'N', kind: 'number' },
        { key: 'c', label: 'C', kind: 'choice', options: ['low', 'high'] },
        { key: 't', label: 'T', kind: 'text' },
        { key: 'l', label: 'L', kind: 'long' },
      ],
    }
    const t = typeOf(raw)
    const values = (v: Record<string, unknown>) => cleanOwnCard({ id: 'c', type: 'ct-a', title: 't', x: 0, y: 0, values: v }, 1, t)!.values
    expect(values({ n: 3, c: 'high', t: 'x', l: 'y', other: 'z' })).toEqual({ n: 3, c: 'high', t: 'x', l: 'y' })
    expect(values({ n: 'lots', c: 'medium' })).toBeUndefined()
    expect(values({ n: '2.5' })).toEqual({ n: 2.5 })
    expect(values({ n: Infinity, t: {}, l: ['a'] })).toBeUndefined()
    // A number field turned into text keeps its numbers (SAFE_TURNS).
    expect(values({ t: 4 })).toEqual({ t: 4 })
  })

  it("brings no card of a type it doesn't know", () => {
    expect(cleanOwnCard({ id: 'c', type: 'ct-a', title: 't', x: 0, y: 0 }, 1)).toBeNull()
    expect(cleanOwnCard({ id: 'c', type: 'ct-a', title: 't', x: 0, y: 0 }, 1, typeOf({ id: 'ct-b', name: 'B', tone: 'gold' }))).toBeNull()
  })

  it('takes at most OWN_TYPES_MAX types, each id once (K8)', () => {
    const many = Array.from({ length: OWN_TYPES_MAX + 5 }, (_, i) => ({ id: `ct-t${i}`, name: `T${i}`, tone: 'gold' }))
    const { types, skipped } = cleanCardTypes([{ id: 'ct-t0', name: 'Again', tone: 'lime' }, ...many], 1)
    expect(types).toHaveLength(OWN_TYPES_MAX)
    expect(types[0]).toMatchObject({ id: 'ct-t0', fields: { name: 'Again' } })
    expect(new Set(types.map((t) => t.id)).size).toBe(OWN_TYPES_MAX)
    expect(skipped).toBe(6)
  })
})

describe('exporting own card types', () => {
  it("leaves out who made a type: a person's id stays in the workspace", () => {
    const data = Object.fromEntries(BUNDLE_COLLECTIONS.map((c) => [c, []])) as unknown as Parameters<typeof makeBundle>[1]
    data.cardTypes = [{ id: 'ct-a', name: 'A', tone: 'gold', createdBy: 'uid-1', createdAt: 1 }]
    expect(makeBundle({ name: 'W' }, data, []).cardTypes).toEqual([{ id: 'ct-a', name: 'A', tone: 'gold', createdAt: 1 }])
  })
})
