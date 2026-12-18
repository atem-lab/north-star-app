// A type's links changed by steps (D-517, step 5.2): what each step keeps, what is refused, what a deleted type takes.
import { describe, expect, it } from 'vitest'
import { linksAfter, linksWithout } from '../../src/ops/typeLinks'
import { ownTypeDef, type CardTypeDoc, type LinkSteps, type StoredLink } from '../../src/model/ownTypes'
import { OWN_LINKS_MAX } from '../../src/model/limits'

const doc = (id: string, links?: StoredLink[]): CardTypeDoc => ({ id, name: 'Case', tone: 'lime', ...(links ? { links } : {}) })
const known = new Set(['idea', 'problem', 'customer', 'ct-case', 'ct-partner', ...Array.from({ length: 12 }, (_, i) => `ct-t${i}`)])
const after = (links: StoredLink[], steps: unknown) => linksAfter('update_card_type', doc('ct-case', links), steps as LinkSteps, known)
const IDEA: StoredLink = { to: 'idea', kind: 'for', there: 'Money', must: true }

describe('linksAfter', () => {
  it('makes a link, `relates` when no kind is said', () => {
    expect(after([], { set: [{ to: 'idea' }, { to: 'ct-partner', kind: 'depends-on', must: true, there: ' Deals ' }] })).toEqual([{ to: 'idea', kind: 'relates' }, { to: 'ct-partner', kind: 'depends-on', there: 'Deals', must: true }])
  })
  it('changes only what a step says, in its place', () => {
    const two = [IDEA, { to: 'problem', kind: 'relates' }]
    expect(after(two, { set: [{ to: 'idea', kind: 'solves' }] })).toEqual([{ ...IDEA, kind: 'solves' }, two[1]])
    expect(after(two, { set: [{ to: 'idea', must: false, there: null }] })[0]).toEqual({ to: 'idea', kind: 'for' })
    expect(after(two, { drop: ['idea'] })).toEqual([two[1]])
  })
  it('gives what the app reads back the same', () => {
    const links = after([IDEA], { set: [{ to: 'problem', kind: 'solves' }] })
    expect(after(ownTypeDef(doc('ct-case', links)) && links, {})).toEqual(links)
  })
  it('makes room with a drop in the same step, and refuses one too many', () => {
    const full = Array.from({ length: OWN_LINKS_MAX }, (_, i) => ({ to: `ct-t${i}`, kind: 'for' }))
    expect(() => after(full, { set: [{ to: 'idea' }] })).toThrow(/at most 8/)
    expect(after(full, { set: [{ to: 'idea' }], drop: ['ct-t0'] })).toHaveLength(OWN_LINKS_MAX)
  })
  it.each([
    ['itself', { set: [{ to: 'ct-case' }] }, /itself/],
    ['a type there is not', { set: [{ to: 'ct-gone' }] }, /no card type ct-gone/],
    ['a kind there is not', { set: [{ to: 'idea', kind: 'eats' }] }, /kind of link/],
    ['one type twice', { set: [{ to: 'idea' }], drop: ['idea'] }, /twice/],
    ['a link it has not', { drop: ['problem'] }, /no link to problem/],
    ['a `must` that is no yes or no', { set: [{ to: 'idea', must: 'yes' }] }, /yes or no/],
    ['steps that are no lists', { set: { to: 'idea' } }, /lists/],
  ])('refuses %s', (_, steps, why) => expect(() => after([IDEA], steps)).toThrow(why))
})

describe('linksWithout', () => {
  it('takes the links to a deleted type from the others, and leaves the rest', () => {
    const types = [doc('ct-gone', [{ to: 'ct-case', kind: 'for' }]), doc('ct-case', [IDEA, { to: 'ct-gone', kind: 'relates' }]), doc('ct-partner', [{ to: 'ct-gone', kind: 'for' }]), doc('ct-t1', [IDEA])]
    expect(linksWithout(types, 'ct-gone')).toEqual([{ id: 'ct-case', links: [IDEA] }, { id: 'ct-partner', links: [] }])
  })
})
