// D-538 phase 4 step 2 (founder-bundle.md §8): Test an idea's six written as data in a file of their own
// (founder.types.json, out of what loads right after the first screen), read through the path every workspace type
// takes (ownTypeDef), side by side with the code that still stands for them (packs/founder.ts). What is the same must
// stay the same; what differs is named here, with the step that closes it, so nothing differs unseen when step 3 reads
// them from the workspace and step 5 deletes the code.
import { describe, expect, it } from 'vitest'
import founder from '../../src/bundles/founder.json'
import six from '../../src/bundles/founder.types.json'
import { checkAppTypes } from '../../src/bundles/check'
import { ownTypeDef, type CardTypeDoc } from '../../src/model/ownTypes'
import { typeDef, typesInOrder, type CardTypeDef } from '../../src/model/cardTypes'
import type { BundleType } from '../../src/bundles/format'

const files = six.types as unknown as BundleType[]
const asData = (key: string) => {
  const { key: _k, ...t } = files.find((x) => x.key === key)!
  return ownTypeDef({ ...t, id: key } as CardTypeDoc)
}
// A field as both read it: what a person sees of it (data's `given`, `group` and `places` are more than the code says).
const fieldsOf = (t: CardTypeDef) => [...t.fields].map(({ key, label, kind, options }) => ({ key, label, kind, options })).sort((a, b) => a.key.localeCompare(b.key))
// Always apart until step 5 deletes them: where the code kept the six's cards before the move, and `fixed`.
const GONE_IN_5 = new Set(['fixed', 'collection', 'titleKey', 'notesKey'])
// What differs, by type, and when it closes.
const KNOWN: Record<string, string[]> = {
  // The panel's link sections: the code writes them by hand; a type as data has them worked out from its links and the
  // links to it (panelOf), which step 3 compares on the screen. `other links` is `links` on a type as data.
  customer: ['panel'],
  problem: ['panel', 'otherLinks'],
  idea: ['panel', 'otherLinks'],
  // Its link's own word (`competes for`, `rests on`): a type as data says the link kind's (`competes`, `inspired by`);
  // a link's word on its own side is step 3's.
  competitor: ['panel', 'otherLinks', 'relations'],
  // Its status at the foot after its plan's impact and effort, not before them; in its panel under details, not its plan.
  feature: ['face', 'panel', 'otherLinks', 'relations'],
  // Its impact and effort at its foot (the code showed none; a package is drawn as a frame or a folded card).
  package: ['face', 'panel', 'otherLinks'],
}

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
  for (const code of typesInOrder()) {
    it(`${code.id}: the same as the code, but what is named`, () => {
      const data = asData(code.id)
      expect(fieldsOf(data)).toEqual(fieldsOf(code))
      const a = data as unknown as Record<string, unknown>
      const b = typeDef(code.id) as unknown as Record<string, unknown>
      const differ = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => !GONE_IN_5.has(k) && k !== 'fields' && JSON.stringify(a[k]) !== JSON.stringify(b[k]))
      expect(differ).toEqual(KNOWN[code.id])
    })
  }
})
