// @vitest-environment happy-dom
// A card's right-click names its type's door by what can be done there (the card types fix plan, P7, U5): `edit its
// type…` only for an editor on the workspace's own type (the pack's six stay as they are), `see its type…` otherwise;
// a card whose type is gone has no type to open (it can still be given another or deleted). And the `card types…` row
// opens on the workspace's first own type, else the pack's first, by the pack, never a type written by name.
import { afterEach, describe, expect, it } from 'vitest'
import { forgetOwnTypes, showOwnTypes, typesInOrder } from '../../src/model/cardTypes'
import { ownTypeDef, type CardTypeDoc } from '../../src/model/ownTypes'
import { planeCtx, planeItems } from '../../src/views/workspace/canvas/planeMenu'
import { useCanvasView } from '../../src/views/workspace/canvas/viewStore'
import type { Card } from '../../src/data/cards'

afterEach(() => {
  forgetOwnTypes()
  useCanvasView.setState({ typesOpen: null })
})

const card = (type: string) => ({ id: 'c1', type, pieceId: 'p1', title: 'x', x: 0, y: 0 }) as unknown as Card
const items = (type: string, editor: boolean) =>
  planeItems('card', 'c1', planeCtx('w', 'p1', editor, { cards: [card(type)], labels: [], edges: [], places: [], pieces: [] }, { author: 'A' }, [0, 0]))
const typeRow = (type: string, editor: boolean) => items(type, editor).find((e) => e.key === 'type') as { label?: string } | undefined

describe('a card’s type in its right-click', () => {
  it('lets an editor see, not edit, one of the pack’s six', () => {
    expect(typeRow(typesInOrder()[0].id, true)?.label).toBe('see its type…')
  })
  it('lets an editor edit the workspace’s own type, a viewer see it', () => {
    showOwnTypes([ownTypeDef({ id: 'ct-revenue', name: 'Revenue', tone: 'gold' } as CardTypeDoc)])
    expect(typeRow('ct-revenue', true)?.label).toBe('edit its type…')
    expect(typeRow('ct-revenue', false)?.label).toBe('see its type…')
  })
  it('offers no type to open for a card whose type is gone, still another type', () => {
    expect(typeRow('ct-gone', true)).toBeUndefined()
    expect(items('ct-gone', true).some((e) => e.key === 'retype')).toBe(true)
  })
})
