// What a workspace is for (D-530, docs/specs/bundles.md): its use cases as read, and which of the six it shows.
import { afterEach, describe, expect, it } from 'vitest'
import { usesOf, sixShown } from '../../src/model/uses'
import { addableTypes, forgetOwnTypes, shownHolder, shownSix, showOwnTypes } from '../../src/model/cardTypes'
import { founderPack } from '../../src/model/packs/founder'

const ids = (ts: readonly { id: string }[]) => ts.map((t) => t.id)

describe('usesOf', () => {
  it('a workspace from before use cases tests an idea', () => expect(usesOf({})).toEqual(['idea']))
  it('none ticked is none', () => expect(usesOf({ uses: [] })).toEqual([]))
  it('the known ones, once, in the list order', () => expect(usesOf({ uses: ['sell', 'cook', 'idea', 'sell'] })).toEqual(['idea', 'sell']))
  it('not a list is none', () => expect(usesOf({ uses: 'idea' })).toEqual([]))
})

describe('sixShown', () => {
  it('none with nothing held or no cards of them', () => expect(sixShown(new Set(), founderPack()).size).toBe(0))
  it('only the ones held here or with cards', () => expect([...sixShown(new Set(['problem', 'ct-deal']), founderPack())]).toEqual(['problem']))
  it('all six where the workspace holds them', () => expect(sixShown(new Set(founderPack().map((t) => t.id)), founderPack()).size).toBe(6))
})

describe('the registry', () => {
  const me = {}
  afterEach(() => forgetOwnTypes(me))
  it('with no workspace shown, all six', () => expect(shownSix()).toHaveLength(6))
  it('a workspace shows only its six', () => {
    showOwnTypes([], me, new Set(['customer', 'package']))
    expect(ids(shownSix())).toEqual(['customer', 'package'])
    expect(ids(addableTypes())).toEqual(['customer'])
    expect(shownHolder()?.id).toBe('package')
  })
  it('none of the six: nothing to add, no package', () => {
    showOwnTypes([], me, new Set())
    expect(addableTypes()).toEqual([])
    expect(shownHolder()).toBeUndefined()
  })
})
