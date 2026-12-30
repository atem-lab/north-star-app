import { useState } from 'react'
import { example } from '../../../gallery/example'
import { showOwnTypes, typeDef } from '../../../model/cardTypes'
import { HEADACHE, HEADACHE_CARD, HOLDER, knowOwnType, OWN_CARD, PROJECT, PROJECT_CARD, RELEASE, REVENUE, SEGMENT, SUBSTITUTE, SUBSTITUTE_CARD, SUPPLIER, SUPPLIER_CARD, SUPPLIER_ROWS } from '../../../gallery/panels'
import { ownTypeDef, type CardTypeDoc, type ListRow } from '../../../model/ownTypes'
import { deleteCardType, updateCardType } from '../../../ops/cardTypes'
import { DELETE, type OpCtx } from '../../../ops/types'
import { counterIds } from '../../../ops/newId'
import { OWN_TYPE_FIELDS_MAX, OWN_TYPES_MAX } from '../../../model/limits'

import type { Card } from '../../../model/cards'
import { NewType, TypeBody, type TypeChange } from './TypeBody'

// A type read, as Bundles' pane shows one of the six or a bundle's not added (D-538 step 3); D-502's Revenue known.
function Open({ first }: { first: string }) {
  knowOwnType()
  return (
    <div style={{ maxWidth: 'var(--modal-w)' }}>
      <TypeBody stacked t={typeDef(first as never)} />
    </div>
  )
}

// `+ new type` on Made here's page: its name, or described to the agent.
function Naming({ full = false, describe = false }: { full?: boolean; describe?: boolean }) {
  return (
    <div style={{ maxWidth: 'var(--modal-w)' }}>
      <NewType full={full} onMade={() => {}} describe={describe ? () => {} : undefined} />
    </div>
  )
}

// Changed where it's shown (step 3.3): the real ops on a made-up store, so a refusal, a new field's key and the card
// on the right are the app's.
// With `cards`, the workspace holds Advertising, a Revenue with an amount and a kind: deleting either asks first.
function Editable({ first, cards = [], rows = [], start = [REVENUE], featured }: { featured?: ReadonlySet<string>; first: string; cards?: Card[]; rows?: ListRow[]; start?: CardTypeDoc[] }) {
  const [docs, setDocs] = useState<CardTypeDoc[]>(() => (knowOwnType(), start))
  const ctx = (): OpCtx => ({ ws: { cardTypes: docs, cards, listRows: rows } as unknown as OpCtx['ws'], actor: { uid: 'alice', name: 'Alice' } as OpCtx['actor'], now: Date.now(), newId: counterIds('g') })
  const edit = {
    change: (id: string, change: TypeChange) => {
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
    remove: (id: string) => {
      try {
        deleteCardType(ctx(), { type: id })
        setDocs((all) => all.filter((d) => d.id !== id))
      } catch {
        // Refused: cards are of it.
      }
    },
  }
  // Every type it holds known to the registry, as a workspace's listener does, so the live card reads its own.
  showOwnTypes(docs.map(ownTypeDef))
  const doc = docs.find((d) => d.id === first)
  if (!doc) return <Open first={first} />
  return (
    <div style={{ maxWidth: 'var(--modal-w)' }}>
      <TypeBody stacked t={ownTypeDef(doc)} doc={doc} cards={cards} rows={rows} featured={featured} change={(c) => edit.change(doc.id, c)} remove={() => edit.remove(doc.id)} />
    </div>
  )
}

// As many own types as a workspace may hold, one with as many fields as a type may hold: nothing more is offered.
const MANY: CardTypeDoc[] = [
  { ...REVENUE, fields: Array.from({ length: OWN_TYPE_FIELDS_MAX }, (_, i) => ({ key: `f${i + 1}`, label: `Field ${i + 1}`, kind: 'text' })) },
  ...Array.from({ length: OWN_TYPES_MAX - 1 }, (_, i) => ({ id: `ct-t${i + 1}`, name: `Type ${i + 1}`, tone: 'sand' }) as CardTypeDoc),
]
// A deal with a stage (D-536): its stage field ticked, each value's meaning beside it; its worth money, when it closes a
// date (step 2); one card in it for 12 days.
const DEAL: CardTypeDoc = {
  id: 'ct-deal', name: 'Deal', tone: 'gold', createdAt: 1,
  fields: [
    { key: 'stage', label: 'Stage', kind: 'choice', options: ['lead', 'proposal', 'won', 'lost'], show: 'face' },
    { key: 'worth', label: 'Worth', kind: 'money', show: 'face' },
    { key: 'closes', label: 'Closes', kind: 'date', show: 'face' },
  ],
  stage: { key: 'stage', means: { won: 'done', lost: 'stopped' } },
}
const DEAL_CARD = { id: 'deal-1', type: 'ct-deal', title: 'Acme lunch for 40', pieceId: 'p', x: 0, y: 0, values: { stage: 'proposal', worth: 18000, closes: '2027-03-15' }, stageAt: Date.now() - 12 * 86_400_000 } as unknown as Card // tokens-ok: twelve days back, the example's age

// An account counting its deals (D-536 step 3): how many open, what they're worth, how many won of all.
const ACCOUNT: CardTypeDoc = {
  id: 'ct-account', name: 'Account', tone: 'lime', createdAt: 3,
  counts: [
    { what: 'count', over: 'linked', of: 'ct-deal', open: true },
    { what: 'sum', over: 'linked', of: 'ct-deal', field: 'worth' },
  ],
}

// A lead with several values given to tick, several typed freely and a site (D-538, founder-bundle.md §8 step 1.1).
const LEAD: CardTypeDoc = {
  id: 'ct-lead', name: 'Lead', tone: 'fuchsia', createdAt: 4,
  fields: [
    { key: 'channels', label: 'Channels', kind: 'choices', options: ['email', 'phone', 'events'], show: 'face' },
    { key: 'markets', label: 'Markets', kind: 'choices', show: 'face' },
    { key: 'site', label: 'Site', kind: 'link', show: 'panel' },
  ],
}
const LEAD_CARD = { id: 'lead-1', type: 'ct-lead', title: 'Bakery Lenz', pieceId: 'p', x: 0, y: 0, values: { channels: ['email', 'events'], markets: ['Germany'], site: 'https://www.example.com' } } as unknown as Card

// A type written by hand outside the app: a field that is nothing, a choice whose values are one string, an unknown kind.
const CRAFTED = { ...REVENUE, fields: [null, { key: 'kind', label: 'Kind', kind: 'choice', options: 'sales,ads' }, { key: 'size', label: 'Size', kind: 'weird' }] } as unknown as CardTypeDoc

export default example({
  name: 'TypeBody',
  place: 'canvas/cards',
  file: 'src/views/workspace/cardTypes/TypeBody.tsx',
  note: 'a card type shown and changed, as Bundles\' type pane holds it (D-499 phase 3; the card types window gone with D-538 phase 2 step 5): the type as aligned rows, a live card of it full, compact and far; a workspace\'s own type changed where it\'s shown (step 3.3: name, colour, meaning, fields added, renamed, moved, on the face or in the panel), `+ new type` named first; taking away (step 3.4): a field or a choice\'s value deleted asks when cards hold it, a kind turns only safely, a type with no cards deleted; a choice field ticked as its stage, each value saying what it means, and what its cards count (D-536); the six stay as they are',
  states: {
    'a feature (the pack’s, fixed)': () => <Open first="feature" />,
    'a competitor (a list inside)': () => <Open first="competitor" />,
    'a package (holds cards)': () => <Open first="package" />,
    'the workspace’s own type': () => <Open first="ct-revenue" />,
    'the workspace’s own type, to change': () => <Editable first="ct-revenue" />,
    'a new type, named first': () => <Naming />,
    'a new type, named or described to the agent': () => <Naming describe />,
    'one with a card: deleting a field asks, the type can’t go': () => <Editable first="ct-revenue" cards={[OWN_CARD]} />,
    'one that holds cards (phase 4): switching it off asks': () => <Editable first="ct-release" start={[REVENUE, RELEASE]} cards={[HOLDER]} />,
    'one with a plan (D-523): switching it off asks': () => <Editable first="ct-project" start={[PROJECT, SEGMENT]} cards={[PROJECT_CARD]} />,
    'one with a plan of some fields (D-538 phase 4): rated by impact and effort, priority off asks': () => <Editable first="ct-project" start={[{ ...PROJECT, plan: ['impact', 'effort'] }, SEGMENT]} cards={[PROJECT_CARD]} />,
    'one like a customer (D-523)': () => <Editable first="ct-segment" start={[PROJECT, SEGMENT]} />,
    'one like a problem, tested (D-525)': () => <Editable first="ct-headache" start={[HEADACHE, SUBSTITUTE]} cards={[HEADACHE_CARD]} />,
    'one like a competitor: changing it asks when a card lists features': () => <Editable first="ct-substitute" start={[HEADACHE, SUBSTITUTE]} cards={[SUBSTITUTE_CARD]} featured={new Set([SUBSTITUTE_CARD.id])} />,
    'one with a field where the plan’s would stand': () => <Editable first="ct-revenue" start={[{ ...REVENUE, fields: [...(REVENUE.fields ?? []), { key: 'impact', label: 'Impact', kind: 'text' }] }]} />,
    'one whose list is compared with features (D-538)': () => <Editable first="ct-supplier" start={[REVENUE, { ...SUPPLIER, list: { ...SUPPLIER.list!, compares: 'feature' } }]} cards={[SUPPLIER_CARD]} rows={SUPPLIER_ROWS.map((r, i) => (i ? r : { ...r, ours: 'f-pickup' }))} />,
    'one with a list inside (phase 4.2): its row, its fields, grouped by': () => <Editable first="ct-supplier" start={[REVENUE, SUPPLIER]} cards={[SUPPLIER_CARD]} rows={SUPPLIER_ROWS} />,
    'as many types as it may hold: no new one': () => <Naming full describe />,
    'as many fields as a type may hold: no new one': () => <Editable first="ct-revenue" start={MANY} />,
    'one with a stage (D-536): its field ticked, each value’s meaning': () => <Editable first="ct-deal" start={[DEAL]} cards={[DEAL_CARD]} />,
    'one that counts (D-536): open deals and their worth, worked out': () => <Editable first="ct-account" start={[DEAL, ACCOUNT]} />,
    'one with parts (D-536 step 4): made of smaller ones': () => <Editable first="ct-deal" start={[{ ...DEAL, parts: true }, ACCOUNT]} />,
    'one with several values and a site (D-538)': () => <Editable first="ct-lead" start={[LEAD]} cards={[LEAD_CARD]} />,
    'one judged on must-haves (D-538)': () => <Editable first="ct-lead" start={[{ ...LEAD, judged: true }]} cards={[{ ...LEAD_CARD, criteria: [{ id: 'noon', text: 'Ready by noon' }] } as unknown as Card]} />,
    'one whose face is its own: places, looks, wide (D-538)': () => <Editable first="ct-deal" start={[{ ...DEAL, fields: DEAL.fields!.map((f) => (f.key === 'worth' ? { ...f, show: 'foot' as const } : f.key === 'closes' ? { ...f, show: 'head' as const } : f)), face: { looks: { stage: 'bar', closes: 'word', worth: 'word' }, wide: true } }]} cards={[DEAL_CARD]} />,
    'a type written by hand, read safely': () => <Editable first="ct-revenue" start={[CRAFTED]} />,
  },
})
