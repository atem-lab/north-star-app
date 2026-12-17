// The Founder pack (D-499, docs/specs/card-types.md, phase 1 step 1.1) says what the app does with the six today. Until
// the later steps read the pack instead, the app's own constants are the truth: this holds the pack to each of them.
import { describe, expect, it } from 'vitest'
import { ALL_TYPES, CARD_COLLECTION, CARD_TYPES, titleField, type AnyType } from '../../src/model/cards'
import { CARD_PLACEHOLDER } from '../../src/model/cardName'
import { defaultKind, LINK_KINDS } from '../../src/model/edges'
import { CARD_TONE } from '../../src/ui/foundation/cardTone'
import { linkKindFor, typeDef, typesInOrder, TYPE_ROLES, type LinkSection, type PanelItem } from '../../src/model/cardTypes'

const KINDS = new Set<string>(LINK_KINDS.map((k) => k.kind))
const isLinks = (p: PanelItem): p is LinkSection => typeof p === 'object' && 'links' in p

describe('the Founder pack', () => {
  it('is the six, in the flow order, fixed', () => {
    expect(typesInOrder().map((t) => t.id)).toEqual(ALL_TYPES)
    expect(typesInOrder().every((t) => t.fixed)).toBe(true)
    expect(typesInOrder().filter((t) => t.letter).map((t) => t.id)).toEqual([...CARD_TYPES])
  })

  it('keeps where each type is stored and named', () => {
    for (const id of ALL_TYPES) {
      const t = typeDef(id)
      expect(t.collection).toBe(CARD_COLLECTION[id])
      expect(t.titleKey).toBe(titleField(id))
      expect(t.notesKey).toBe(id === 'competitor' ? 'notes' : 'body')
      expect(t.tone).toBe(CARD_TONE[id])
      expect(t.placeholder).toBe(CARD_PLACEHOLDER[id])
    }
  })

  it('has one letter and one code each, and a role from the list', () => {
    const letters = typesInOrder().flatMap((t) => (t.letter ? [t.letter] : []))
    expect(new Set(letters).size).toBe(letters.length)
    const codes = typesInOrder().map((t) => t.code)
    expect(new Set(codes).size).toBe(codes.length)
    for (const t of typesInOrder()) expect(TYPE_ROLES).toContain(t.role)
  })

  it('draws a link of the kind the app gives it today', () => {
    for (const from of ALL_TYPES) for (const to of ALL_TYPES) expect(linkKindFor(from, to), `${from} → ${to}`).toBe(defaultKind(from, to))
  })

  it('names only known link kinds and types, its face only its own fields', () => {
    const types = new Set<string>(ALL_TYPES)
    for (const t of typesInOrder()) {
      const keys = new Set(t.fields.map((f) => f.key))
      for (const k of [t.face.head, ...t.face.rows, ...t.face.foot]) if (k) expect(keys, `${t.id}'s face: ${k}`).toContain(k)
      for (const r of t.relations) {
        expect(r.from).toBe(t.id)
        expect(KINDS).toContain(r.kind)
        expect(types).toContain(r.to)
      }
      for (const p of t.panel) {
        if (typeof p === 'string' && p.startsWith('list:')) expect(t.lists.map((l) => `list:${l.key}`)).toContain(p)
        if (!isLinks(p)) continue
        expect(KINDS).toContain(p.add.kind)
        for (const ty of p.add.types) expect(types).toContain(ty)
      }
    }
  })

  it('gives parts to the types whose parts fold today, and holding to the package', () => {
    // model/cardInside.ts' partsOf: same type only, competitors and packages aside (D-226).
    const parts: AnyType[] = ['customer', 'problem', 'idea', 'feature']
    expect(typesInOrder().filter((t) => t.abilities.parts).map((t) => t.id)).toEqual(parts)
    expect(typesInOrder().filter((t) => t.abilities.holds).map((t) => t.id)).toEqual(['package'])
    expect(typesInOrder().filter((t) => t.abilities.status).map((t) => t.id)).toEqual(['customer', 'problem', 'idea'])
  })

  it('refuses a type it does not know', () => {
    expect(() => typeDef('board' as AnyType)).toThrow()
  })
})
