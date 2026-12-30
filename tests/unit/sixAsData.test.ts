// D-538 phase 4 (founder-bundle.md §8): Test an idea's six are data, in a file of their own (founder.types.json, out of
// what loads right after the first screen), read as every workspace type is (ownTypeDef, D-540: they look as any type
// made from data). Until step 4.2 only where their cards keep their values is theirs (`fixed`, `collection`, the title
// and notes keys); their fields are held to what they were (the snapshot, taken when the code still stood for them).
import { describe, expect, it } from 'vitest'
import founder from '../../src/bundles/founder.json'
import six from '../../src/bundles/founder.types.json'
import { checkAppTypes } from '../../src/bundles/check'
import { ownTypeDef, type CardTypeDoc } from '../../src/model/ownTypes'
import { ownTypes, typeDef, typesInOrder, type CardTypeDef } from '../../src/model/cardTypes'
import { withTypesOf } from '../../src/model/fromDocs'
import { sixDocs } from '../../src/model/packs/founder'
import type { BundleType } from '../../src/bundles/format'

const files = six.types as unknown as BundleType[]
const asData = (key: string) => {
  const { key: _k, ...t } = files.find((x) => x.key === key)!
  return ownTypeDef({ ...t, id: key } as CardTypeDoc)
}
const fieldsOf = (t: CardTypeDef) => [...t.fields].map(({ key, label, kind, options }) => ({ key, label, kind, options })).sort((a, b) => a.key.localeCompare(b.key))
// Where their cards keep their values until step 4.2: all that is theirs alone.
const STORAGE = new Set(['fixed', 'collection', 'titleKey', 'notesKey'])

describe("Test an idea's six as data", () => {
  it('are whole, all six, in the order of the code', () => {
    expect(checkAppTypes(six, founder as never)).toEqual([])
    expect(files.map((t) => t.key)).toEqual(typesInOrder().map((t) => t.id))
    expect(founder.app).toEqual(files.map((t) => t.key))
  })
  it('a file that is wrong is told so, never mended', () => {
    const [first, ...rest] = files
    expect(checkAppTypes({ bundle: 'sales', types: rest }, founder as never)).toEqual([
      "its types say they are sales's, not founder's",
      'its types are the app\'s six it is, in order: customer, problem, competitor, idea, feature, package',
      "problem's link names a type that is not one of them",
      "competitor's link names a type that is not one of them",
      "idea's link names a type that is not one of them",
      "feature's link names a type that is not one of them",
      "package's link names a type that is not one of them",
    ])
    expect(checkAppTypes({ bundle: 'founder', types: [{ ...first, tone: 'red' }, ...rest] }, founder as never)).toEqual(['customer is not a card type: a name, one of the colours'])
  })
  it('are read as the workspace writes them, else as their file has them (step 4.3)', () => {
    const doc = { ...sixDocs()[0], meaning: 'The people we sell to.', bundle: 'founder' } as CardTypeDoc
    withTypesOf({ cardTypes: [doc] }, () => {
      expect(typeDef('customer').meaning).toBe('The people we sell to.')
      expect(typeDef('customer').fixed).toBe(true)
      expect(typesInOrder()[0].meaning).toBe('The people we sell to.')
      expect(typeDef('problem').meaning).toBe(asData('problem').meaning)
      expect(ownTypes().map((t) => t.id)).toEqual([])
    })
    expect(typeDef('customer').meaning).toBe(asData('customer').meaning)
  })
  for (const t of typesInOrder()) {
    it(`${t.id}: read as any type is, its fields as they were`, () => {
      const data = asData(t.id) as unknown as Record<string, unknown>
      const read = t as unknown as Record<string, unknown>
      expect([...new Set([...Object.keys(data), ...Object.keys(read)])].filter((k) => !STORAGE.has(k) && JSON.stringify(data[k]) !== JSON.stringify(read[k]))).toEqual([])
      expect(fieldsOf(t)).toMatchSnapshot()
    })
  }
})
