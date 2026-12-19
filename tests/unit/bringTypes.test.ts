import { describe, expect, it } from 'vitest'
import { PACKS } from '../../src/model/packs'
import { PACK_TYPES } from '../../src/model/packs/more'
import { cleanCardTypes } from '../../src/model/clean'
import { typesInOrder } from '../../src/model/cardTypes'
import { OWN_FACE_ROWS_MAX, OWN_TYPES_MAX } from '../../src/model/limits'
import { ownTypeDef, type CardTypeDoc } from '../../src/model/ownTypes'
import { bringTypes } from '../../src/ops/bringTypes'
import { OpsRefused } from '../../src/ops/types'

const ctx = (cardTypes: CardTypeDoc[] = []) => ({ ws: { cardTypes }, now: 100, actor: { uid: 'alice', name: 'Alice' } as never })

describe('the packs (D-522)', () => {
  for (const { id } of PACKS)
    it(`${id}: within the limits, whole through the cleaner, named apart from the six`, () => {
      const types = PACK_TYPES[id]
      const { types: clean, skipped } = cleanCardTypes(types as never, 1)
      expect(skipped).toBe(0)
      clean.forEach((t, i) => {
        const { id: _id, ...doc } = types[i]
        expect(t.fields).toEqual({ ...doc, createdAt: 1 })
      })
      const six = typesInOrder().flatMap((t) => [t.name.toLowerCase(), t.plural.toLowerCase()])
      for (const t of types) {
        expect(six).not.toContain(t.name.toLowerCase())
        expect(t.meaning).toBeTruthy()
        expect((t.fields ?? []).filter((f) => f.show === 'face').length).toBeLessThanOrEqual(OWN_FACE_ROWS_MAX)
      }
      expect(new Set(types.map((t) => t.tone)).size).toBe(types.length)
    })
})

describe('bringTypes', () => {
  it('makes each a type of this workspace, linked to each other, in their order', () => {
    const p = bringTypes(ctx(), PACK_TYPES.research)
    expect(p.writes.map((w) => w.id)).toEqual(['ct-question', 'ct-interview', 'ct-finding', 'ct-source'])
    expect(p.writes[2].set).toMatchObject({ name: 'Finding', createdBy: 'alice', createdAt: 102, links: [{ to: 'ct-question', must: true }, { to: 'ct-interview' }, { to: 'ct-source' }] })
    expect(p.label).toBe('bring in 4 card types')
  })

  it('a name here already is that type: not made twice, and links go to it', () => {
    const mine: CardTypeDoc = { id: 'ct-ask', name: 'question', tone: 'gold' }
    const p = bringTypes(ctx([mine]), PACK_TYPES.research)
    expect(p.writes.map((w) => w.id)).not.toContain('ct-question')
    expect(p.writes.find((w) => w.id === 'ct-finding')!.set!.links).toContainEqual({ to: 'ct-ask', kind: 'relates', must: true })
    expect(() => bringTypes(ctx([{ ...mine, name: 'Account' }]), [PACK_TYPES.sales[0]])).toThrow(OpsRefused)
  })

  it('an id taken by another type gets a new one; a link to a type not brought is left out', () => {
    const p = bringTypes(ctx([{ id: 'ct-deal', name: 'Contract', tone: 'gold' }]), [PACK_TYPES.sales[1]])
    expect(p.writes[0].id).not.toBe('ct-deal')
    // `ct-account` isn't here and wasn't brought.
    expect(p.writes[0].set).not.toHaveProperty('links')
    // A link to the id of a type that isn't the one it meant: `ct-deal` here is a Contract.
    const o = bringTypes(ctx([{ id: 'ct-deal', name: 'Contract', tone: 'gold' }]), [PACK_TYPES.sales[2]])
    expect(o.writes[0].set).not.toHaveProperty('links')
    // Not brought, but here by name: its link finds it.
    const w = bringTypes(ctx([{ id: 'ct-acc', name: 'Account', tone: 'gold' }]), [PACK_TYPES.sales[1]], PACK_TYPES.sales)
    expect(w.writes[0].set!.links).toEqual([{ to: 'ct-acc', kind: 'part-of', must: true }])
  })

  it('refuses past what a workspace holds, and skips what can’t be read', () => {
    const many = Array.from({ length: OWN_TYPES_MAX - 1 }, (_, i) => ({ id: `ct-t${i}`, name: `T${i}`, tone: 'sand' }) as CardTypeDoc)
    expect(() => bringTypes(ctx(many), PACK_TYPES.sales)).toThrow(/at most/)
    expect(bringTypes(ctx(many), [PACK_TYPES.sales[0]]).writes).toHaveLength(1)
    expect(() => bringTypes(ctx(), [{ id: 'nope', name: 'x', tone: 'red' } as never])).toThrow(OpsRefused)
    expect(ownTypeDef(PACK_TYPES.sales[0]).name).toBe('Account')
  })
})
