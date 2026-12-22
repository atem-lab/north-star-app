// What the agent knows and its recipes, as lines of the agent notes (D-535).
import { describe, expect, it } from 'vitest'
import { knownOf, recipeLine, recipesOf, withKnown, without, withRecipe } from '../../src/agent/recipes'

const NOTES = '# Agent notes\n\n- We sell to grocers first\n- Never say "platform"\n\n## Recipes\n\n- **Weekly check**: list what changed, then what is late\n\n## Words\n\n- Lunch means weekdays'

describe('the agent’s notes', () => {
  it('reads what it knows apart from its recipes', () => {
    expect(knownOf(NOTES)).toEqual(['We sell to grocers first', 'Never say "platform"', 'Lunch means weekdays'])
    expect(recipesOf(NOTES)).toEqual([{ name: 'Weekly check', steps: 'list what changed, then what is late' }])
    expect([knownOf(null), recipesOf(null)]).toEqual([[], []])
  })
  it('learns a line before the recipes, and starts the notes when there are none', () => {
    expect(knownOf(withKnown(NOTES, 'Prices are in euros'))).toEqual(['We sell to grocers first', 'Never say "platform"', 'Prices are in euros', 'Lunch means weekdays'].filter((x) => x !== 'Lunch means weekdays').concat('Lunch means weekdays'))
    expect(withKnown(null, 'Prices are\nin euros')).toBe('# Agent notes\n\n- Prices are in euros')
  })
  it('keeps a recipe under its heading, the rest untouched', () => {
    const now = withRecipe(NOTES, { name: 'Test plan', steps: 'one test a problem' })
    expect(recipesOf(now).map((r) => r.name)).toEqual(['Weekly check', 'Test plan'])
    expect(knownOf(now)).toEqual(knownOf(NOTES))
    expect(recipesOf(withRecipe(null, { name: 'A', steps: 'b' }))).toEqual([{ name: 'A', steps: 'b' }])
  })
  it('forgets one line only', () => {
    expect(knownOf(without(NOTES, 'Never say "platform"'))).toEqual(['We sell to grocers first', 'Lunch means weekdays'])
    expect(recipesOf(without(NOTES, recipeLine(recipesOf(NOTES)[0])))).toEqual([])
    expect(without(NOTES, 'not there')).toBe(NOTES)
  })
})
