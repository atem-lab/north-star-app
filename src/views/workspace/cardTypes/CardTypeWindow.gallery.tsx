import { useState } from 'react'
import { example } from '../../../gallery/example'
import { ownTypes, typesInOrder } from '../../../model/cardTypes'
import { knowOwnType, REVENUE } from '../../../gallery/panels'
import { ownTypeDef, type CardTypeDoc } from '../../../model/ownTypes'
import { createCardType, updateCardType } from '../../../ops/cardTypes'
import { DELETE, type OpCtx } from '../../../ops/types'
import { counterIds } from '../../../ops/newId'

import { CardTypeWindow, type TypeEdit } from './CardTypeWindow'

// The window as it opens, on the pack's six and one of the workspace's own (D-502's Revenue); a type picked in its list.
function Open({ first }: { first: string }) {
  knowOwnType()
  const [current, setCurrent] = useState(first)
  return <CardTypeWindow pack={typesInOrder()} own={ownTypes()} current={current} onPick={setCurrent} onClose={() => {}} workspaceName="Pazar" />
}

// Changed where it's shown (step 3.3): the real ops on a made-up store, so a refusal, a new field's key and the card
// on the right are the app's.
function Editable({ first }: { first: string }) {
  const [docs, setDocs] = useState<CardTypeDoc[]>(() => (knowOwnType(), [REVENUE]))
  const [current, setCurrent] = useState(first)
  const ctx = (): OpCtx => ({ ws: { cardTypes: docs } as unknown as OpCtx['ws'], actor: { uid: 'alice', name: 'Alice' } as OpCtx['actor'], now: Date.now(), newId: counterIds('g') })
  const edit: TypeEdit = {
    create: (name) => {
      try {
        const w = createCardType(ctx(), { name, meaningLater: true }).writes[0]
        setDocs((d) => [...d, { id: w.id, ...w.set } as CardTypeDoc])
        return w.id
      } catch {
        return null
      }
    },
    change: (id, change) => {
      try {
        const w = updateCardType(ctx(), { type: id, ...change }).writes[0]
        if (!w?.patch) return
        setDocs((all) =>
          all.map((d) => {
            if (d.id !== id) return d
            const next = { ...d, ...w.patch } as Record<string, unknown>
            for (const [k, v] of Object.entries(w.patch!)) if (v === DELETE) delete next[k]
            return next as CardTypeDoc
          }),
        )
      } catch {
        // Refused: the app says why in its toast; here nothing changes.
      }
    },
  }
  return <CardTypeWindow pack={typesInOrder()} own={docs.map(ownTypeDef)} stored={docs} edit={edit} current={current} onPick={setCurrent} onClose={() => {}} workspaceName="Pazar" />
}

export default example({
  name: 'CardTypeWindow',
  place: 'canvas/cards',
  file: 'src/views/workspace/cardTypes/CardTypeWindow.tsx',
  note: 'the card types window (D-499 phase 3, direction A "Workshop"): the types on the paper side, the one picked as aligned rows, a live card of it full, compact and far; a workspace\'s own type changed where it\'s shown (step 3.3: name, colour, meaning, fields added, renamed, moved, on the face or in the panel), `+ new type` named first; the six stay as they are',
  states: {
    'a feature (the pack’s, fixed)': () => <Open first="feature" />,
    'a competitor (a list inside)': () => <Open first="competitor" />,
    'a package (holds cards)': () => <Open first="package" />,
    'the workspace’s own type': () => <Open first="ct-revenue" />,
    'the workspace’s own type, to change': () => <Editable first="ct-revenue" />,
    'a new type, named first': () => <Editable first="+new" />,
    'the pack’s six, beside one to change': () => <Editable first="idea" />,
  },
})
