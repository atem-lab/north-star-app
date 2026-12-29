// Every ability a card type has is open to anyone making a type or a bundle (D-536 step 7, card-abilities.md): no
// ability ships without its stored form (a type's doc, kept by the cleaner), its switch in the card types window, the
// agent's words for it (create_card_type's or update_card_type's args) and its lesson. And a bundle's type written as a
// stored doc reads back with every ability it had.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { cleanCardType } from '../../src/model/clean'
import { ownTypeDef, type CardTypeDoc } from '../../src/model/ownTypes'
import { PACK_TYPES } from '../../src/model/packs/more'
import { REGISTRY } from '../../src/ops/registry'
import { LESSONS } from '../../src/onboarding/lessons'

// Where a type is changed since the card types window went (D-538 phase 2 step 5): its pane, and Bundles' map of links.
const WINDOW = readFileSync('src/views/workspace/cardTypes/TypeBody.tsx', 'utf8') + readFileSync('src/views/workspace/bundles/BundlesPlace.tsx', 'utf8')
const lesson = LESSONS.find((l) => l.id === 'card-types')!
const taught = lesson.pages.map((p) => p.body).join(' ')
const argsOf = (op: string) => Object.keys(REGISTRY.get(op)!.args.properties ?? {})

// Each ability: a doc that has it, the key it is stored under, the window's switch and the lesson's word for it.
const ABILITIES: { key: keyof CardTypeDoc; doc: Partial<CardTypeDoc>; window: string; lesson: string }[] = [
  { key: 'holds', doc: { holds: true }, window: 'label="holds cards"', lesson: '`holds cards`' },
  { key: 'parts', doc: { parts: true }, window: 'label="has parts"', lesson: '`has parts`' },
  { key: 'judged', doc: { judged: true }, window: 'label="judged on"', lesson: '`judged on`' },
  { key: 'face', doc: { face: { wide: true } }, window: 'label="wide cards"', lesson: '`wide cards`' },
  { key: 'plan', doc: { plan: true }, window: 'label="has a plan"', lesson: '`has a plan`' },
  { key: 'tested', doc: { tested: true }, window: 'label="can be tested"', lesson: '`can be tested`' },
  { key: 'role', doc: { role: 'pain' }, window: 'label="what it is like"', lesson: 'Like a customer, a problem, a competitor or an idea' },
  { key: 'list', doc: { list: { one: 'Product', many: 'Products', fields: [] } }, window: 'label="list inside"', lesson: '`a list inside`' },
  { key: 'stage', doc: { fields: [{ key: 'step', label: 'Step', kind: 'choice', options: ['a', 'b'] }], stage: { key: 'step' } }, window: 'label="its stage"', lesson: '`its stage`' },
  { key: 'counts', doc: { counts: [{ what: 'count', over: 'linked' }] }, window: 'label="what it counts"', lesson: '`what it counts`' },
  { key: 'links', doc: { links: [{ to: 'customer', kind: 'for' }] }, window: 'm.TypeMap', lesson: '`edit links`' },
]

describe('every ability is open to anyone making a type', () => {
  for (const a of ABILITIES)
    it(`${String(a.key)}: stored, switched in the window, the agent's, taught`, () => {
      const doc = { id: 'ct-x', name: 'X', tone: 'gold', createdAt: 1, ...a.doc } as CardTypeDoc
      expect(cleanCardType(doc, 1)?.[a.key], 'kept by the cleaner').toBeTruthy()
      expect(WINDOW, 'its switch in the card types window').toContain(a.window)
      expect([...argsOf('create_card_type'), ...argsOf('update_card_type')], "the agent's words for it").toContain(a.key === 'face' ? 'wide' : a.key)
      expect(taught, 'its lesson').toContain(a.lesson)
    })
})

describe('a bundle type written as a stored doc reads back whole', () => {
  for (const [bundle, types] of Object.entries(PACK_TYPES))
    for (const t of types)
      it(`${bundle}: ${t.name}`, () => {
        // Its id is the document's own, beside what is stored in it.
        const back = { ...cleanCardType(JSON.parse(JSON.stringify(t)), 1), id: t.id } as CardTypeDoc
        const [a, b] = [ownTypeDef(t), ownTypeDef(back)]
        expect(b.abilities).toEqual(a.abilities)
        expect(b.fields).toEqual(a.fields)
        expect(b.stage).toEqual(a.stage)
        expect(b.counts).toEqual(a.counts)
        expect(b.lists).toEqual(a.lists)
        expect(b.relations).toEqual(a.relations)
        expect(b.face).toEqual(a.face)
      })
})
