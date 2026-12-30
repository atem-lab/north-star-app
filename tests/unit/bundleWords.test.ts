// A bundle's words (D-538 step 7): in the lessons' glossary and the agent's map only while it is installed; the app's
// words stay the app's; the four bundles' words held whole.
import { describe, expect, it } from 'vitest'
import { bundleTerms, wordsBlock, WORDED } from '../../src/bundles/words'
import { NORTH_STAR_BUNDLES } from '../../src/bundles'
import { TERMS, terms } from '../../src/onboarding/glossary'
import { LESSONS } from '../../src/onboarding/lessons'
import { makeIds, workspaceMap } from '../../src/agent/read'
import { smallWs } from './fixtures/workspaces'

const marked = (text: string, more = bundleTerms([])) =>
  terms(text, new Set(), more)
    .filter((b) => b.term)
    .map((b) => b.text)

describe("a bundle's words", () => {
  it('colour a lesson only while their bundle is installed', () => {
    const line = 'A `for` link tags a card with a customer, so each customer is a segment.'
    expect(marked(line)).toEqual(['link', 'card'])
    expect(marked(line, bundleTerms(['founder']))).toEqual(['link', 'card', 'segment'])
    expect(marked(line, bundleTerms(['sales']))).toEqual(['link', 'card'])
    // Its other forms too, any case, once a line.
    expect(marked('Two Segments, one segment.', bundleTerms(['founder']))).toEqual(['Segments'])
  })
  it("are read from every bundle's file, in their order", () => {
    expect(WORDED).toEqual(NORTH_STAR_BUNDLES.map((b) => ({ id: b.id, name: b.name, words: b.words })))
  })
  it('are the same array while the same bundles are here', () => {
    expect(bundleTerms(['sales', 'founder'])).toBe(bundleTerms(new Set(['founder', 'sales'])))
    expect(bundleTerms([])).toEqual([])
  })
  it("leave the app's own words the app's", () => {
    const clash = [{ id: 'x:card', forms: ['card'], meaning: 'something else' }]
    expect(terms('a card', new Set(), clash).find((b) => b.term)?.term?.id).toBe('card')
  })
  it("of the four never say a form twice, nor one of the app's, each meaning one short line", () => {
    const app = new Set(TERMS.flatMap((t) => t.forms.map((f) => f.toLowerCase())))
    const seen = new Set<string>()
    for (const b of NORTH_STAR_BUNDLES) {
      expect(b.words?.length, b.id).toBeGreaterThan(0)
      for (const w of b.words ?? [])
        for (const f of [w.term, ...(w.forms ?? [])]) {
          expect(app.has(f.toLowerCase()), f).toBe(false)
          expect(seen.has(f.toLowerCase()), f).toBe(false)
          seen.add(f.toLowerCase())
        }
    }
    // Test an idea's words are used by the lessons as they stand: one at least.
    const all = LESSONS.flatMap((l) => ('pages' in l && l.pages ? l.pages.map((p) => p.body) : [])).join(' ')
    expect(terms(all, new Set(), bundleTerms(['founder'])).some((b) => b.term?.id.startsWith('founder:'))).toBe(true)
  })
  it("are in the agent's map, named by their bundle, only while it is installed", () => {
    expect(wordsBlock([])).toEqual([])
    expect(wordsBlock(['sales']).join('\n')).toMatch(/- pipeline \(Sell\): Every deal/)
    const base = smallWs()
    const map = (w: object) => workspaceMap({ ...base, ...w }, makeIds(), { wordsOf: wordsBlock })
    // Without its caller's words the map has none: the bundles' files stay out of the workspace's code.
    expect(workspaceMap(base, makeIds())).not.toMatch(/Words of the bundles/)
    // A workspace from before use cases tests an idea: Test an idea's words.
    expect(map({ workspace: { ...base.workspace!, uses: undefined } })).toMatch(/- segment \(Test an idea\)/)
    const none = map({ workspace: { ...base.workspace!, uses: [] }, bundles: [] })
    expect(none).not.toMatch(/Words of the bundles/)
    const sell = map({ workspace: { ...base.workspace!, uses: [] }, bundles: [{ id: 'sales', version: '1.0', owner: 'northstar', ids: {}, at: 1, by: 'u' }] })
    expect(sell).toMatch(/- next step \(Sell\)/)
    expect(sell).not.toMatch(/segment/)
  })
})
