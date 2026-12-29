// @vitest-environment happy-dom
// A card type as a person meets it (the card types fix plan, P7), in Bundles' type pane since the card types window went
// (D-538 phase 2 step 5): a stored type is read through its cleaner, so a crafted one never breaks it (C2); what the
// ops would refuse isn't offered (`+ new type` past OWN_TYPES_MAX, a field past OWN_TYPE_FIELDS_MAX, U3); a type picked
// next starts its form afresh (U2); changing a card's type offers the workspace's own types from that workspace, never
// another's that is shown (U2 of the review).
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { act, createElement as h } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { forgetOwnTypes, showOwnTypes } from '../../src/model/cardTypes'
import { ownTypeDef, type CardTypeDoc } from '../../src/model/ownTypes'
import { OWN_TYPE_FIELDS_MAX, OWN_TYPES_MAX } from '../../src/model/limits'
import { NewType, TypeBody, type TypeChange } from '../../src/views/workspace/cardTypes/TypeBody'
import { RetypeWindow } from '../../src/views/workspace/panels/RetypeWindow'
import { useCanvasView } from '../../src/views/workspace/canvas/viewStore'
import type { Card } from '../../src/model/cards'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let root: Root
let host: HTMLElement
beforeEach(() => {
  host = document.createElement('div')
  document.body.appendChild(host)
  root = createRoot(host)
})
afterEach(() => {
  act(() => root.unmount())
  host.remove()
  document.body.innerHTML = ''
  forgetOwnTypes()
  useCanvasView.setState({ retyping: null })
})

const draw = (el: ReturnType<typeof h>) => act(() => root.render(el))
const text = () => document.body.textContent ?? ''
const doc = (id: string, name: string, extra: Partial<CardTypeDoc> = {}): CardTypeDoc => ({ id, name, tone: 'gold', ...extra }) as CardTypeDoc
// A type's pane as Bundles draws one of this workspace's own, in edit.
const win = (stored: CardTypeDoc[], current: string, cards: Card[] = [], change: (c: TypeChange) => void = () => {}) => {
  const d = stored.find((x) => x.id === current)!
  return h(TypeBody, { stacked: true, t: ownTypeDef(d), doc: d, cards, change, remove: () => {} })
}

describe('a card type in edit', () => {
  it('draws a crafted type (a null field, a choice whose values are a string) without throwing (C2)', () => {
    const crafted = doc('ct-odd', 'Odd', { fields: [null, { key: 'kind', label: 'Kind', kind: 'choice', options: 'a,b' }, { key: 'size', label: 'Size', kind: 'weird' }] as unknown as CardTypeDoc['fields'] })
    expect(() => draw(win([crafted], 'ct-odd'))).not.toThrow()
    const labels = [...document.querySelectorAll<HTMLInputElement>('input[aria-label^="The field "]')].map((i) => i.value)
    expect(labels).toEqual(['Kind', 'Size'])
  })

  it('offers no new type once the workspace holds OWN_TYPES_MAX of its own (U3)', () => {
    draw(h(NewType, { full: true, onMade: () => {}, describe: () => {} }))
    expect(document.querySelector('input[aria-label="The new type\'s name"], textarea[aria-label="The new type\'s name"]')).toBeNull()
    expect(text()).toContain(`at most ${OWN_TYPES_MAX}`)
  })

  it('offers no new field once the type holds OWN_TYPE_FIELDS_MAX (U3)', () => {
    const fields = Array.from({ length: OWN_TYPE_FIELDS_MAX }, (_, i) => ({ key: `f${i}`, label: `F${i}`, kind: 'text' }))
    draw(win([doc('ct-big', 'Big', { fields })], 'ct-big'))
    expect(document.querySelector('[aria-label="A new field\'s name"]')).toBeNull()
    expect(text()).toContain(`at most ${OWN_TYPE_FIELDS_MAX}`)
  })

  it('starts a type picked next afresh: a question asked about the last one goes (U2)', () => {
    const a = doc('ct-a', 'Alpha', { fields: [{ key: 'amount', label: 'Amount', kind: 'text' }] })
    const b = doc('ct-b', 'Beta', { fields: [{ key: 'amount', label: 'Amount', kind: 'text' }] })
    const held = { id: 'c1', type: 'ct-a', pieceId: 'p', title: 'x', x: 0, y: 0, values: { amount: '3' } } as unknown as Card
    draw(win([a, b], 'ct-a', [held]))
    const bin = document.querySelector<HTMLButtonElement>('button[aria-label="Delete Amount"]')!
    act(() => bin.click())
    expect(document.querySelector('[role="alertdialog"]')).not.toBeNull()
    draw(win([a, b], 'ct-b', [held]))
    expect(document.querySelector('[role="alertdialog"]')).toBeNull()
  })

  // Typed as a person types: the value set through React's setter, then Enter.
  const typeIn = (el: HTMLInputElement, v: string, enter = true) =>
    act(() => {
      el.focus()
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, v)
      el.dispatchEvent(new Event('input', { bubbles: true }))
      if (enter) el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    })

  it("renames a choice's value written only differently, asking nothing, so the cards holding it keep it", () => {
    const changes: unknown[] = []
    const t = doc('ct-r', 'Risk', { fields: [{ key: 'level', label: 'Level', kind: 'choice', options: ['low', 'high'] }] })
    const held = { id: 'c1', type: 'ct-r', pieceId: 'p', title: 'x', x: 0, y: 0, values: { level: 'high' } } as unknown as Card
    draw(win([t], 'ct-r', [held], (c) => void changes.push(c)))
    typeIn(document.querySelector<HTMLInputElement>('input[aria-label="Level\'s values"]')!, 'low, High')
    expect(document.querySelector('[role="alertdialog"]')).toBeNull()
    expect(changes).toEqual([{ choices: [{ key: 'level', add: [], drop: [], rename: [{ from: 'high', to: 'High' }] }] }])
  })

  it('adds a choice field only with its values', () => {
    const changes: unknown[] = []
    const t = doc('ct-r', 'Risk')
    draw(win([t], 'ct-r', [], (c) => void changes.push(c)))
    typeIn(document.querySelector<HTMLInputElement>('input[aria-label="A new field\'s name"]')!, 'Level', false)
    const choice = [...document.querySelectorAll<HTMLElement>('[aria-label="The new field\'s kind"] button, [aria-label="The new field\'s kind"] [role="radio"]')].find((b) => /one of a few|choice/.test(b.textContent ?? ''))!
    act(() => choice.click())
    expect(document.querySelector<HTMLButtonElement>('button[aria-label="Add the field"]')!.disabled).toBe(true)
    typeIn(document.querySelector<HTMLInputElement>('input[aria-label="The new field\'s values"]')!, 'low, high')
    expect(changes).toEqual([{ add: [{ label: 'Level', kind: 'choice', options: ['low', 'high'], show: 'face' }] }])
  })
})

describe('changing a card’s type', () => {
  it('offers the own types of the workspace it is in, never another shown one', () => {
    showOwnTypes([ownTypeDef(doc('ct-elsewhere', 'Elsewhere'))])
    const card = { id: 'c1', type: 'idea', pieceId: 'p', title: 'An idea', x: 0, y: 0 } as unknown as Card
    const ws = { cards: [card], cardTypes: [doc('ct-here', 'Here')], edges: [], places: [], tasks: [], evidence: [], competitorFeatures: [], featureMatches: [] } as never
    draw(h(RetypeWindow, { card, ws, onGo: () => {}, onClose: () => {} }))
    expect(text()).toContain('Here')
    expect(text()).not.toContain('Elsewhere')
  })
})
