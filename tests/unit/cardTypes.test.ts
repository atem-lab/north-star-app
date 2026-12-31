// The Founder pack (D-499, docs/specs/card-types.md, phase 1 step 1.1) says what the app does with the six today. Until
// the later steps read the pack instead, the app's own constants are the truth: this holds the pack to each of them.
import { describe, expect, it } from 'vitest'
import { ALL_TYPES, CARD_COLLECTION, CARD_TYPES, type AnyType } from '../../src/model/cards'
import { CARD_PLACEHOLDER } from '../../src/model/cardName'
import { LINK_KINDS } from '../../src/model/edges'
import { columnsOf } from '../../src/model/kanbanCards'
import { templatesFor } from '../../src/bundles/setups'
import { WS_COLLECTIONS } from '../../src/model/fromDocs'
import { BUNDLE_COLLECTIONS } from '../../src/io/bundle'
import { CARD_TONE } from '../../src/ui/foundation/cardTone'
import { expectedLinks, findType, linkFits, linkKindFor, typeDef, typesInOrder, TYPE_ROLES, type LinkSection, type PanelItem } from '../../src/model/cardTypes'

const KINDS = new Set<string>(LINK_KINDS.map((k) => k.kind))
const isLinks = (p: PanelItem): p is LinkSection => typeof p === 'object' && 'links' in p

describe('the Founder pack', () => {
  it('is the six, in the flow order, fixed', () => {
    expect(typesInOrder().map((t) => t.id)).toEqual(['customer', 'problem', 'competitor', 'idea', 'feature', 'package'])
    expect(ALL_TYPES).toEqual(typesInOrder().map((t) => t.id))
    expect(typesInOrder().every((t) => t.fixed)).toBe(true)
    expect(typesInOrder().map((t) => t.id).slice(0, -1)).toEqual([...CARD_TYPES])
  })

  it('keeps where each type is stored, named and coloured as before the pack', () => {
    // What the app had written out per type before phase 1 (cards.ts, cardTone.ts, cardName.ts, CardPanel.tsx,
    // summary.ts, which draws a card by its colour since D-538 phase 4); the app reads all of them from the pack now.
    const was: Record<AnyType, [string, string, string, string, string]> = {
      customer: ['customers', 'title', 'body', 'Who are they?', 'What do they do all day?'],
      problem: ['problems', 'title', 'body', 'What hurts?', 'How often, and what does it cost them?'],
      competitor: ['competitors', 'name', 'notes', 'Who else does it?', 'What stands out about them?'],
      idea: ['ideas', 'title', 'body', "What's the thought?", "What's the thought behind it?"],
      feature: ['features', 'title', 'body', 'What does it do?', 'What does it do, and for whom?'],
      package: ['packages', 'title', 'body', 'What does this piece deliver?', 'What it delivers, and what it bets on.'],
    }
    for (const id of ALL_TYPES) {
      const t = typeDef(id)
      expect([t.collection, t.titleKey, t.notesKey, t.placeholder, t.notesHint], id).toEqual(was[id])
      expect(t.tone).toBe(`var(--type-${id})`)
      expect(t.plural).toBe(`${id}s`)
      expect([CARD_COLLECTION[id], CARD_TONE[id], CARD_PLACEHOLDER[id]]).toEqual([t.collection, t.tone, t.placeholder])
    }
  })

  it('has one letter each, and a role from the list', () => {
    // The `+` menu's letters as they were (c, r, o, i, f; k for a package).
    expect(typesInOrder().map((t) => t.letter).join('')).toBe('croifk')
    for (const t of typesInOrder()) expect(TYPE_ROLES).toContain(t.role)
  })

  it('draws a link of the kind the app gives it today', () => {
    // The old board's defaultKind, written out: to a customer `for`, an idea solves a problem, a competitor competes with
    // a problem or an idea, a feature is inspired by an idea, anything else relates.
    const was = (from: AnyType, to: AnyType) =>
      to === 'customer' && from !== 'customer' ? 'for'
      : from === 'idea' && to === 'problem' ? 'solves'
      : from === 'competitor' && (to === 'problem' || to === 'idea') ? 'competes-with'
      : from === 'feature' && to === 'idea' ? 'inspired-by'
      : 'relates'
    for (const from of ALL_TYPES) for (const to of ALL_TYPES) expect(linkKindFor(from, to), `${from} → ${to}`).toBe(was(from, to))
  })

  it("expects a problem's customer, an idea's problem and a feature's idea (the agent's unlinked)", () => {
    expect(expectedLinks().map((r) => `${r.from} ${r.kind} ${r.to}`)).toEqual(['problem for customer', 'idea solves problem', 'feature inspired-by idea'])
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
        if (typeof p === 'object' && 'section' in p) for (const k of p.fields) expect(keys, `${t.id}'s ${p.section}: ${k}`).toContain(k)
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

  it("puts a card's links in the sections they did before the pack", () => {
    // CardPanel's tests before step 1.4: a link `e` of card `me` (an idea) is in a section when…
    const e = (kind: string, from: string, fromType: AnyType, to: string, toType: AnyType) => ({ kind, fromId: from, fromType, toId: to, toType })
    const solves = { kinds: ['solves'], dir: 'out' } as const
    expect(linkFits(e('solves', 'me', 'idea', 'p', 'problem'), 'me', solves)).toBe(true)
    expect(linkFits(e('solves', 'i2', 'idea', 'me', 'idea'), 'me', solves)).toBe(false)
    const features = { not: ['for'], other: 'feature' } as const
    expect(linkFits(e('inspired-by', 'f', 'feature', 'me', 'idea'), 'me', features)).toBe(true)
    expect(linkFits(e('relates', 'me', 'idea', 'f', 'feature'), 'me', features)).toBe(true)
    expect(linkFits(e('for', 'f', 'feature', 'me', 'idea'), 'me', features)).toBe(false)
    expect(linkFits(e('relates', 'me', 'idea', 'p', 'problem'), 'me', features)).toBe(false)
  })

  it("gives a deck's columns the values and types they had before the pack", () => {
    const cols = (f: 'status' | 'impact' | 'effort' | 'priority') => columnsOf(f, []).map((c) => `${c.id}:${c.types.join(',')}`)
    expect(cols('status')).toEqual([
      '-:customer,problem,idea,feature',
      ...['hypothesis', 'testing', 'validated', 'invalidated'].map((v) => `${v}:customer,problem,idea`),
      ...['idea', 'planned', 'building', 'shipped'].map((v) => `${v}:feature`),
    ])
    expect(cols('impact')).toEqual(['-:feature,package', 'low:feature,package', 'medium:feature,package', 'high:feature,package'])
    expect(cols('effort')).toEqual(['-:feature,package', 'S:feature,package', 'M:feature,package', 'L:feature,package'])
    expect(cols('priority')).toEqual(['-:feature', 'P1:feature', 'P2:feature', 'P3:feature'])
    expect(templatesFor('deck', new Set(['founder'])).map((t) => JSON.stringify(t.setup().source?.rules ?? []))).toEqual(['[]', '[{"field":"type","values":["feature"]}]', '[{"field":"type","values":["feature","package"]}]'])
  })

  it('reads and exports every card from `cards`, none from an old collection of its type (D-538 phase 4 step 4.5)', () => {
    const colls: string[] = typesInOrder().map((t) => t.collection)
    expect(WS_COLLECTIONS.filter((c) => colls.includes(c))).toEqual([])
    expect(BUNDLE_COLLECTIONS.filter((c) => colls.includes(c))).toEqual([])
    expect(WS_COLLECTIONS).toContain('cards')
    expect(BUNDLE_COLLECTIONS).toContain('cards')
  })

  it('knows no type it does not know, and never throws on one (an `unknown type`)', () => {
    expect(typeDef('board' as AnyType)).toMatchObject({ id: 'board', name: 'unknown type', fixed: false, fields: [] })
    expect(findType('board')).toBeUndefined()
    expect(findType(undefined)).toBeUndefined()
    expect(findType('idea')?.role).toBe('bet')
  })
})
