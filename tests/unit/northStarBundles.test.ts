// North Star's four bundles as data (D-538 phase 2 step 1, founder-bundle.md §5): each file whole by the format's check,
// what the app shows of them the same as the files say, and a bundle that's wrong told what is wrong, never mended.
import { describe, expect, it } from 'vitest'
import { NORTH_STAR_BUNDLES } from '../../src/bundles'
import { checkBundle } from '../../src/bundles/check'
import { typeDocsOf } from '../../src/bundles/format'
import { PACKS } from '../../src/model/packs'
import { PACK_TYPES } from '../../src/model/packs/more'
import { USES } from '../../src/model/uses'
import { keysOfBundle } from '../../src/model/packs/founder'

const keysOf = new Map(NORTH_STAR_BUNDLES.map((b) => [b.id, keysOfBundle(b)]))
const good = {
  id: 'events',
  version: '0.1',
  owner: 'northstar',
  name: 'Events',
  line: 'Venues and who comes.',
  types: [{ key: 'venue', name: 'Venue', tone: 'sand' }],
}

describe("North Star's bundles", () => {
  it('each file is whole', () => {
    for (const b of NORTH_STAR_BUNDLES) expect(checkBundle(b, keysOf).problems, b.id).toEqual([])
  })
  it('a key is one type across the four', () => {
    const all = NORTH_STAR_BUNDLES.flatMap((b) => b.types.map((t) => t.key))
    expect(new Set(all).size).toBe(all.length)
  })
  it('the use cases and the packs say what the files say', () => {
    expect(USES.map((u) => [u.bundle, u.name, u.line])).toEqual(NORTH_STAR_BUNDLES.map((b) => [b.id, b.name, b.line]))
    expect(PACKS.map((p) => p.id)).toEqual(NORTH_STAR_BUNDLES.filter((b) => b.types.length).map((b) => b.id))
  })
  it("a type's keys become ids, the six staying themselves", () => {
    const deal = PACK_TYPES.sales.find((t) => t.id === 'ct-deal')!
    expect(deal).toMatchObject({
      bundle: 'sales',
      links: [{ to: 'ct-account', kind: 'part-of', must: true }],
    })
    expect(PACK_TYPES.product.find((t) => t.id === 'ct-request')!.links).toEqual([
      { to: 'feature', kind: 'relates' },
      { to: 'customer', kind: 'for' },
    ])
    expect(
      typeDocsOf({
        id: 'x',
        types: [
          {
            key: 'a',
            name: 'A',
            tone: 'sand',
            list: { one: 'Row', compares: 'b' },
          },
        ],
      })[0].list?.compares,
    ).toBe('ct-b')
  })
})

describe('a bundle that is wrong', () => {
  const problems = (raw: unknown, others = keysOf) => checkBundle(raw, others).problems
  it('takes a whole one', () => expect(problems(good)).toEqual([]))
  it('says what is missing or not a bundle', () => {
    expect(problems(null)).toEqual(['a bundle is an object'])
    expect(problems({ ...good, version: 'one' })).toEqual(['its version is two numbers, as 1.0'])
    expect(problems({ ...good, owner: 'someone' })[0]).toMatch(/owner/)
    expect(problems({ ...good, price: 3 })).toEqual(['"price" is not part of a bundle'])
    expect(problems({ ...good, types: [] })[0]).toMatch(/1–15 types/)
  })
  it('refuses a key twice, an id, or one of the six as a key', () => {
    expect(problems({ ...good, types: [good.types[0], good.types[0]] })).toEqual(['each type has a key of its own'])
    expect(problems({ ...good, types: [{ ...good.types[0], key: 'customer' }] })[0]).toMatch(/not one of the app's types/)
    expect(problems({ ...good, types: [{ ...good.types[0], id: 'ct-venue' }] })).toEqual(["venue has an id: a bundle's types have keys"])
  })
  it('refuses a link to a type it has not and does not need', () => {
    const linked = {
      ...good,
      types: [{ ...good.types[0], links: [{ to: 'account', kind: 'relates' }] }],
    }
    expect(problems(linked)[0]).toMatch(/names account/)
    expect(problems({ ...linked, needs: ['sales'] })).toEqual([])
    expect(problems({ ...linked, needs: ['nowhere'] })[0]).toMatch(/needs nowhere/)
    expect(
      problems({
        ...good,
        types: [{ ...good.types[0], links: [{ to: 'customer', kind: 'for' }] }],
      })[0],
    ).toMatch(/names customer/)
  })
  it('says what the card types cleaner would drop', () => {
    expect(problems({ ...good, types: [{ ...good.types[0], tone: 'pink' }] })[0]).toMatch(/not a card type/)
    expect(
      problems({
        ...good,
        types: [
          {
            ...good.types[0],
            fields: [{ key: 'a', label: 'A', kind: 'text', colour: 'red' }],
          },
        ],
      }),
    ).toEqual(["Venue's fields is not as a card type keeps it"])
  })
  it('words are a term and what it means', () => {
    expect(
      problems({
        ...good,
        words: [{ term: 'venue', means: 'where it happens' }],
      }),
    ).toEqual([])
    expect(problems({ ...good, words: [{ term: 'venue' }] })[0]).toMatch(/venue means something/)
    expect(problems({ ...good, words: [{ term: 'venue', forms: ['venues', 'Venue'], means: 'where it happens' }] })).toEqual(['Venue is said twice in its words'])
    expect(problems({ ...good, words: [{ term: 'venue', means: 'where', also: 1 }] })[0]).toMatch(/"also"/)
    expect(problems({ ...good, words: [{ term: 'venue?', means: 'where' }] })[0]).toMatch(/whole words/)
  })
})
