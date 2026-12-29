import { example } from '../../../gallery/example'
import { onCanvas, PAZAR } from '../../../gallery/canvas'
import { withDeals, withPlanned } from '../../../gallery/panels'
import { emptyKanban } from '../../../data/tasks'
import { everyTemplate } from '../../../bundles/setups'

// Every deck template, as if every bundle were installed.
const DECKS = everyTemplate('deck')
import type { WithId } from '../../../data/hooks'
import type { Piece } from '../../../data/model'

const AT = PAZAR.workspace.createdAt + 9 * 24 * 3600 * 1000
const deck = (id: string, name: string, t: number): WithId<Piece> => ({ id, kind: 'kanban', x: 0, y: 1550, w: 1500, h: 700, name, kanban: { ...emptyKanban(), ...DECKS[t].setup() }, createdAt: AT, updatedAt: AT })
const PRIORITIES = deck('k-priorities', '08 Priorities', DECKS.findIndex((t) => t.key === 'priorities'))
const with_ = (p: WithId<Piece>) => (ws: typeof PAZAR) => ({ ...ws, pieces: [...ws.pieces, p] })

// Decks by a made type's choices (D-499 phase 8): the deals by stage, × size; and one whose field is gone.
const dealDeck = (id: string, name: string, kanban: Partial<NonNullable<Piece['kanban']>>): WithId<Piece> => ({ ...deck(id, name, 0), kanban: { ...emptyKanban(), holds: 'cards', source: { rules: [{ field: 'type', values: ['ct-deal'] }], items: [] }, ...kanban } })
const BY_STAGE = dealDeck('k-stage', '08 Deals', { colField: 'ct-deal:stage' })
const BY_BOTH = dealDeck('k-both', '08 Deals', { colField: 'ct-deal:stage', rowField: 'ct-deal:size', names: [{ col: 'trial', row: 'large', name: 'worth a visit', tone: 'good' }] })
const GONE = dealDeck('k-gone', '08 Deals', { colField: 'ct-deal:gone' })
const dealt = (p: WithId<Piece>) => onCanvas({ only: [p.id], change: (ws) => with_(p)(withDeals(ws)), focus: p.id })

export default example({
  name: 'Cards deck',
  place: 'canvas/pieces',
  file: 'src/views/workspace/deck/CardKanban.tsx',
  note: 'a deck holding cards: columns and rows are fields, a drop sets them (D-253, D-268)',
  states: {
    'priorities: on the canvas': onCanvas({ only: [PRIORITIES.id], change: with_(PRIORITIES) }),
    'priorities: in focus': onCanvas({ only: [PRIORITIES.id], change: with_(PRIORITIES), focus: PRIORITIES.id, note: 'effort × impact, the corners named (D-271)' }),
    // Set up over the types with a plan, the workspace's own among them (D-523).
    'priorities: with a made type’s cards': onCanvas({
      only: [PRIORITIES.id],
      change: (ws) => {
        const w = withPlanned(ws)
        return with_(deck(PRIORITIES.id, '08 Priorities', DECKS.findIndex((t) => t.key === 'priorities')))(w)
      },
      focus: PRIORITIES.id,
      note: 'the lime projects ranked beside the features',
    }),
    ...Object.fromEntries(
      DECKS.flatMap((tpl, i) => {
        if (tpl.key === 'tasks' || tpl.key === 'priorities') return []
        const d = deck(`k-${tpl.key}`, `09 ${tpl.name}`, i)
        return [[tpl.name, onCanvas({ only: [d.id], change: with_(d), focus: d.id, note: tpl.hint })]]
      }),
    ),
    'a made type’s choice': dealt(BY_STAGE),
    'a made type’s choices, both ways': dealt(BY_BOTH),
    'its field is gone': dealt(GONE),
  },
})
