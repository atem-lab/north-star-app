// Field groups (D-538, founder-bundle.md §8 step 1.2): a made type's fields under small heads in its card's panel,
// set by the ops, kept by the cleaner, said to the agent.
import { describe, expect, it } from 'vitest'
import { counterIds } from '../../src/ops/newId'
import { validate } from '../../src/ops/validate'
import { project } from '../../src/ops/project'
import { buildBatch } from '../../src/ops/registry'
import { OpsRefused, type OpCtx } from '../../src/ops/types'
import { fieldSections, ownTypeDef, type CardTypeDoc } from '../../src/model/ownTypes'
import { cleanCardType } from '../../src/model/clean'
import { typeText } from '../../src/agent/read/ownTypes'
import { ALICE, fixtureWs, T } from './fixtures/ws'

type Ws = OpCtx['ws']
const at = (ws: Ws): OpCtx => ({ ws, actor: ALICE, now: T + 1000, newId: counterIds('new') })
const run = (ws: Ws, ops: { op: string; args: Record<string, unknown> }[]) => {
  const plans = buildBatch(at(ws), ops)
  expect(validate(plans, ws, ALICE)).toEqual({ ok: true })
  return project(ws, plans)
}
const panelOf = (ws: Ws) => ownTypeDef(ws.cardTypes!.find((t) => t.id === 'ct-lead') as CardTypeDoc).panel

const LEAD = {
  op: 'create_card_type',
  args: {
    name: 'Lead',
    meaning: 'Someone who might buy.',
    fields: [
      { label: 'Email', group: 'Contact' },
      { label: 'Budget', kind: 'money', group: 'Money' },
      { label: 'Phone', group: 'contact' },
      { label: 'Notes', kind: 'long' },
    ],
  },
}

describe('a type’s fields under their groups', () => {
  it('in the order each group first comes; the same word in another case one group; the rest under details', () => {
    expect(fieldSections([{ key: 'a', label: 'A', kind: 'text', group: 'Contact' }, { key: 'b', label: 'B', kind: 'text' }, { key: 'c', label: 'C', kind: 'text', group: 'contact' }])).toEqual([
      { section: 'Contact', fields: ['a', 'c'] },
      { section: 'details', fields: ['b'] },
    ])
  })

  it('made with groups, its panel has a section for each; they are kept on the type, never on a field', () => {
    const ws = run(fixtureWs(), [LEAD])
    const doc = ws.cardTypes!.find((t) => t.id === 'ct-lead')!
    expect(doc.groups).toEqual({ email: 'Contact', budget: 'Money', phone: 'Contact' })
    expect(doc.fields!.some((f) => 'group' in f)).toBe(false)
    expect(panelOf(ws)).toEqual([
      { section: 'Contact', fields: ['email', 'phone'] },
      { section: 'Money', fields: ['budget'] },
      { section: 'details', fields: ['notes'] },
    ])
  })

  it('a field moved into a group and out of one, by its key; another person’s change beside it stays', () => {
    let ws = run(fixtureWs(), [LEAD])
    ws = run(ws, [{ op: 'update_card_type', args: { type: 'ct-lead', group: [{ key: 'notes', group: 'Money' }, { key: 'email', group: null }] } }])
    expect(panelOf(ws)).toEqual([
      { section: 'details', fields: ['email'] },
      { section: 'Money', fields: ['budget', 'notes'] },
      { section: 'Contact', fields: ['phone'] },
    ])
    ws = run(ws, [{ op: 'update_card_type', args: { type: 'ct-lead', rename: [{ key: 'phone', label: 'Mobile' }] } }])
    expect(panelOf(ws)).toContainEqual({ section: 'Contact', fields: ['phone'] })
  })

  it('a field added under a group; a group step naming no field refused', () => {
    let ws = run(fixtureWs(), [LEAD])
    ws = run(ws, [{ op: 'update_card_type', args: { type: 'ct-lead', add: [{ label: 'Site', kind: 'link', group: 'Contact' }] } }])
    expect(panelOf(ws)[0]).toEqual({ section: 'Contact', fields: ['email', 'phone', 'site'] })
    expect(() => buildBatch(at(ws), [{ op: 'update_card_type', args: { type: 'ct-lead', group: [{ key: 'gone', group: 'X' }] } }])).toThrow(OpsRefused)
  })

  it('the cleaner keeps a group within its limit, a blank one none; a list’s rows have none', () => {
    const doc = cleanCardType({ id: 'ct-lead', tone: 'gold', name: 'Lead', fields: [{ key: 'a', label: 'A', kind: 'text', group: 'On it' }, { key: 'b', label: 'B', kind: 'text' }, { key: 'c', label: 'C', kind: 'text' }], groups: { a: '  ', b: 'x'.repeat(50), gone: 'G', c: 7 }, list: { one: 'row', fields: [{ key: 'r', label: 'R', kind: 'text' }] } }, T)!
    expect(doc.fields!.map((f) => Object.keys(f).includes('group'))).toEqual([false, false, false])
    expect(doc.groups).toEqual({ b: 'x'.repeat(30) })
    expect(ownTypeDef(doc as CardTypeDoc).lists[0].fields![0]).not.toHaveProperty('group')
  })

  it('the agent reads a field’s group, and the values of several', () => {
    const def = ownTypeDef({ id: 'ct-lead', name: 'Lead', tone: 'gold', fields: [{ key: 'email', label: 'Email', kind: 'text' }, { key: 'ch', label: 'Channels', kind: 'choices', options: ['email', 'phone'] }], groups: { email: 'Contact' } } as CardTypeDoc)
    expect(typeText(def)).toContain('Email (text) in "Contact" =email')
    expect(typeText(def)).toContain('Channels (choices of email|phone) =ch')
  })
})
