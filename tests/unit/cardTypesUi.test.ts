// @vitest-environment happy-dom
// The card types' windows as a person meets them (the card types fix plan, P7): the window reads a stored type through
// its cleaner, so a crafted one never breaks it (C2); it stops offering what the ops would refuse (`+ new type` past
// OWN_TYPES_MAX, a field past OWN_TYPE_FIELDS_MAX, U3); a type picked next starts its form afresh (U2); the door lives
// with the workspace, so Settings opens it from any page, and leaving the workspace shuts it (U1); changing a card's
// type offers the workspace's own types from that workspace, never another's that is shown (U2 of the review).
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { act, createElement as h } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { forgetOwnTypes, showOwnTypes, typesInOrder } from '../../src/model/cardTypes'
import { ownTypeDef, type CardTypeDoc } from '../../src/model/ownTypes'
import { OWN_TYPE_FIELDS_MAX, OWN_TYPES_MAX } from '../../src/model/limits'
import { CardTypeWindow, type TypeEdit } from '../../src/views/workspace/cardTypes/CardTypeWindow'
import { RetypeWindow } from '../../src/views/workspace/panels/RetypeWindow'
import { CardTypesDoor } from '../../src/views/workspace/cardTypes/CardTypesDoor'
import { WorkspaceContext } from '../../src/views/workspace/canvas/context'
import { makeStore, type WorkspaceCtx } from '../../src/data/wsStore'
import { NEW_TYPE, useCanvasView } from '../../src/views/workspace/canvas/viewStore'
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
  useCanvasView.setState({ typesOpen: null, retyping: null })
})

const draw = (el: ReturnType<typeof h>) => act(() => root.render(el))
const text = () => document.body.textContent ?? ''
const NOOP_EDIT: TypeEdit = { create: () => null, change: () => {}, remove: () => {} }
const doc = (id: string, name: string, extra: Partial<CardTypeDoc> = {}): CardTypeDoc => ({ id, name, tone: 'gold', ...extra }) as CardTypeDoc
const win = (stored: CardTypeDoc[], current: string, cards: Card[] = []) =>
  h(CardTypeWindow, { pack: typesInOrder(), own: stored.map(ownTypeDef), stored, edit: NOOP_EDIT, cards, current, onPick: () => {}, onClose: () => {} })

describe('the card types window', () => {
  it('draws a crafted type (a null field, a choice whose values are a string) without throwing (C2)', () => {
    const crafted = doc('ct-odd', 'Odd', { fields: [null, { key: 'kind', label: 'Kind', kind: 'choice', options: 'a,b' }, { key: 'size', label: 'Size', kind: 'weird' }] as unknown as CardTypeDoc['fields'] })
    expect(() => draw(win([crafted], 'ct-odd'))).not.toThrow()
    const labels = [...document.querySelectorAll<HTMLInputElement>('input[aria-label^="The field "]')].map((i) => i.value)
    expect(labels).toEqual(['Kind', 'Size'])
  })

  it('offers no new type once the workspace holds OWN_TYPES_MAX of its own (U3)', () => {
    const full = Array.from({ length: OWN_TYPES_MAX }, (_, i) => doc(`ct-t${i}`, `T${i}`))
    draw(win(full, NEW_TYPE))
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
    draw(h(CardTypeWindow, { pack: typesInOrder(), own: [ownTypeDef(t)], stored: [t], edit: { ...NOOP_EDIT, change: (_id, c) => void changes.push(c) }, cards: [held], current: 'ct-r', onPick: () => {}, onClose: () => {} }))
    typeIn(document.querySelector<HTMLInputElement>('input[aria-label="Level\'s values"]')!, 'low, High')
    expect(document.querySelector('[role="alertdialog"]')).toBeNull()
    expect(changes).toEqual([{ choices: [{ key: 'level', add: [], drop: [], rename: [{ from: 'high', to: 'High' }] }] }])
  })

  it('adds a choice field only with its values', () => {
    const changes: unknown[] = []
    const t = doc('ct-r', 'Risk')
    draw(h(CardTypeWindow, { pack: typesInOrder(), own: [ownTypeDef(t)], stored: [t], edit: { ...NOOP_EDIT, change: (_id, c) => void changes.push(c) }, cards: [], current: 'ct-r', onPick: () => {}, onClose: () => {} }))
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

describe('the card types door', () => {
  const ws = { wid: 'w1', workspace: { name: 'W' }, cardTypes: [], cards: [], evidence: [], competitorFeatures: [] } as unknown as WorkspaceCtx
  const door = (editor = true) => h(WorkspaceContext.Provider, { value: makeStore(ws) }, h(CardTypesDoor, { editor }))

  it('shuts the window when the workspace is left (U1)', () => {
    draw(door())
    act(() => useCanvasView.setState({ typesOpen: 'idea' }))
    draw(h('div'))
    expect(useCanvasView.getState().typesOpen).toBeNull()
  })

  it('opens the window over whatever page is shown, once its code is here (U1)', async () => {
    draw(door(false))
    act(() => useCanvasView.setState({ typesOpen: 'idea' }))
    for (let i = 0; i < 50 && !document.querySelector('nav[aria-label="Card types"]'); i++) await act(() => new Promise((r) => setTimeout(r, 20)))
    expect(document.querySelector('nav[aria-label="Card types"]')).not.toBeNull()
  })
})

describe('card types in Settings', () => {
  it('offers no new type once the workspace holds OWN_TYPES_MAX of its own (U3)', async () => {
    const { CardTypesSettings } = await import('../../src/views/workspace/cardTypes/CardTypesSettings')
    const full = Array.from({ length: OWN_TYPES_MAX }, (_, i) => doc(`ct-t${i}`, `T${i}`))
    const ws = { wid: 'w1', workspace: { name: 'W' }, cardTypes: full, cards: [] } as unknown as WorkspaceCtx
    draw(h(WorkspaceContext.Provider, { value: makeStore(ws) }, h(CardTypesSettings, { editor: true })))
    const add = [...document.querySelectorAll('button')].find((b) => b.textContent === '+ new type')!
    expect(add.disabled).toBe(true)
  })
})
