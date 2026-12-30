// A workspace's own types' links (D-499 phase 5, docs/specs/card-types.md §4.4): read from the doc, the kind a drawn link
// gets, the flow read from them, and the sections they add to both cards' panels.
import { describe, expect, it } from 'vitest'
import { addableTypes, inFlow, linkFits, linkKindFor, panelOf, typeDef, withOwnTypes, type LinkSection } from '../../src/model/cardTypes'
import { ownTypeDef, type StoredLink } from '../../src/model/ownTypes'
import { OWN_LINKS_MAX } from '../../src/model/limits'
import type { AnyType } from '../../src/model/cards'

const type = (name: string, links?: unknown) => ownTypeDef({ id: `ct-${name.toLowerCase()}`, name, tone: 'lime', links: links as StoredLink[] })
const CASE = 'ct-case' as AnyType
const links = (id: AnyType) => panelOf(typeDef(id)).filter((i): i is LinkSection => typeof i !== 'string' && 'links' in i)

describe("a type's links as read", () => {
  it('keeps one to each type, of a kind there is, never to itself; anything else is left out', () => {
    const t = type('Case', [{ to: 'idea', kind: 'for', must: true }, { to: 'idea', kind: 'solves' }, { to: 'problem', kind: 'eats' }, { to: 'ct-case', kind: 'for' }, null, 'x', { kind: 'for' }, { to: 'ct-partner', kind: 'depends-on', there: ' Deals ', must: 'yes' }])
    expect(t.relations).toEqual([
      { from: 'ct-case', kind: 'for', to: 'idea', here: 'for', there: 'Cases', expected: true },
      { from: 'ct-case', kind: 'depends-on', to: 'ct-partner', here: 'depends on', there: 'Deals' },
    ])
    expect(type('Case', 'none').relations).toEqual([])
    expect(type('Case', Array.from({ length: 20 }, (_, i) => ({ to: `ct-t${i}`, kind: 'for' }))).relations).toHaveLength(OWN_LINKS_MAX)
  })
})

describe('the kind a drawn link gets', () => {
  it("is the type's own, one way only; the pack's are as they were", () => {
    withOwnTypes([type('Case', [{ to: 'idea', kind: 'depends-on' }])], () => {
      expect(linkKindFor(CASE, 'idea')).toBe('depends-on')
      expect(linkKindFor('idea', CASE)).toBe('relates')
      expect(linkKindFor('idea', 'problem')).toBe('solves')
    })
    expect(linkKindFor(CASE, 'idea')).toBe('relates')
  })
})

describe('the flow', () => {
  const ids = (l: { id: string }[]) => l.map((t) => t.id)
  it('puts a type after those it links to, else in the order made', () => {
    const own = [type('Case', [{ to: 'ct-partner', kind: 'depends-on' }, { to: 'idea', kind: 'for' }]), type('Goal'), type('Partner')]
    expect(ids(inFlow(own))).toEqual(['ct-partner', 'ct-case', 'ct-goal'])
    withOwnTypes(own, () => expect(ids(addableTypes())).toEqual(['customer', 'problem', 'competitor', 'idea', 'feature', 'ct-partner', 'ct-case', 'ct-goal']))
  })
  it('holds every type once when links go round in a circle', () => {
    const own = [type('A', [{ to: 'ct-b', kind: 'for' }]), type('B', [{ to: 'ct-c', kind: 'for' }]), type('C', [{ to: 'ct-a', kind: 'for' }])]
    expect(ids(inFlow(own)).sort()).toEqual(['ct-a', 'ct-b', 'ct-c'])
  })
})

describe('the sections links add', () => {
  it("shows on both panels: what the card needs on its own, the type's name for it on the other", () => {
    withOwnTypes([type('Case', [{ to: 'idea', kind: 'for', there: 'Money', must: true }])], () => {
      expect(links(CASE)).toEqual([{ links: 'for', match: [{ kinds: ['for'], dir: 'out', other: 'idea' }], add: { label: 'idea', types: ['idea'], kind: 'for', from: 'me' }, needs: 'an idea' }, { links: 'for', match: [{ kinds: ['for'], dir: 'out', other: 'customer' }], add: { label: 'customer', types: ['customer'], kind: 'for', from: 'me' } }])
      expect(links('idea').find((i) => i.links === 'money')).toMatchObject({ links: 'money', add: { label: 'case', types: ['ct-case'], kind: 'for', from: 'other' } })
    })
    expect(links('idea')[0].links).toBe('solves')
  })
  it("comes before a pack's section that would take the same link", () => {
    withOwnTypes([type('Case', [{ to: 'customer', kind: 'for' }])], () => {
      const e = { fromId: 'k', toId: 'c', fromType: CASE, toType: 'customer', kind: 'for' }
      expect(links('customer').find((s) => s.match.some((m) => linkFits(e, 'c', m)))?.links).toBe('cases')
    })
  })
  it('says where each goes when two are of one kind, and adds nothing for a type that is gone', () => {
    withOwnTypes([type('Case', [{ to: 'idea', kind: 'for' }, { to: 'problem', kind: 'for' }, { to: 'ct-gone', kind: 'relates' }])], () => expect(links(CASE).map((s) => s.links)).toEqual(['for · ideas', 'for · problems', 'for']))
  })
})
