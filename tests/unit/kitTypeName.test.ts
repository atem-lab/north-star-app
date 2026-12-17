import { describe, expect, it } from 'vitest'
// @ts-expect-error: a plain .mjs of the checks, no types
import { TYPE_NAME } from '../../scripts/kit-type-name.mjs'

// check:kit's typeName (D-499): the forms the review of 2026-12-17 found it missing, and what it must leave alone.
const hits = (line: string) => [...line.matchAll(TYPE_NAME as RegExp)].length

describe("check:kit's typeName", () => {
  it.each([
    ["if (c.type === 'idea')"],
    ['if (c.type == "problem")'],
    ["case 'package':"],
    ["const t = firstOwnType() ?? 'customer'"],
    ["const t = picked || 'feature'"],
    ["const FILLED = new Set<Card['type']>(['customer', 'problem', 'idea'])"],
    ['const ORDER = ["customer", "problem"]'],
    ["letter: typeDef('package').letter"],
    ["coll: cardColl('package')"],
    ["card(d.featureId, 'feature', 'its feature')"],
    ['tone: CARD_TONE.package'],
    ['<TypeMark type="package" />'],
    ["{ customer: 'who', problem: 'pain' }"],
    ['{ "idea": 1 }'],
  ])('catches %s', (line) => expect(hits(line)).toBeGreaterThan(0))

  it.each([
    ["plural(n, 'feature')"],
    ["ids.short('feature', f.id)"],
    ["const STATUSES = ['idea', 'planned', 'building']"],
    ["obj({ feature: s() }, ['feature'])"],
    ["const kinds = new Set(['card', 'piece'])"],
    ["{ id: 'package', forms: ['package', 'packages'] }"],
  ])('leaves %s alone', (line) => expect(hits(line)).toBe(0))
})
