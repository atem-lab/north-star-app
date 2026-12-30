import { example } from '../../../gallery/example'
import { screen } from '../../../gallery/screens'
import { P, PAZAR } from '../../../gallery/canvas'
import { PEOPLE } from '../../../demo/fixtures/pazar'
import { PACK_TYPES } from '../../../model/packs/more'
import type { CardTypeDoc } from '../../../model/ownTypes'
import { usePlace } from '../places/placeStore'
import { useBundlesAt } from './bundlesAt'

type At = Partial<ReturnType<typeof useBundlesAt.getState>>
const open = (page: boolean, at: At = {}) => () => (usePlace.setState({ open: 'bundles', page }), useBundlesAt.setState({ bundle: null, type: null, editing: false, stays: null, naming: false, ...at }))

// Pazar tests an idea (the six, as every workspace from before uses were ticked) and sells: Sell's three, recorded, one
// of them changed here; and a type made here.
const AT = PAZAR.workspace.createdAt
const sales: CardTypeDoc[] = PACK_TYPES.sales.map((t) => ({ ...t, createdAt: AT }))
const selling = (ws: typeof PAZAR): typeof PAZAR => ({
  ...ws,
  workspace: { ...ws.workspace, uses: ['idea', 'sell'] },
  cardTypes: [...sales.map((t) => (t.id === 'ct-deal' ? { ...t, name: 'Order' } : t)), { id: 'ct-cook', name: 'Cook', plural: 'Cooks', tone: 'gold', meaning: 'Someone who cooks the lunches we sell.', createdAt: AT }],
  bundles: [{ id: 'sales', version: '1.0', owner: 'northstar', ids: { account: 'ct-account', deal: 'ct-deal', objection: 'ct-objection' }, at: AT, by: PEOPLE.you.uid }],
})
const viewer = (ws: typeof PAZAR): typeof PAZAR => ({ ...selling(ws), workspace: { ...selling(ws).workspace, roles: { ...ws.workspace.roles, [PEOPLE.you.uid]: 'viewer' } } })

const on = { only: [P.lunch, P.product] }

export default example({
  name: 'Bundles place',
  place: 'panels/bundles',
  file: 'src/views/workspace/bundles/BundlesPlace.tsx',
  note: 'Bundles as a place (D-538 phase 2 steps 3 and 5): beside the canvas the list (here, made here, could add), a bundle or type in its place with `‹` back; as the page the list on the left, the map (bundles as frames, links solid inside one and dashed across; `edit links` the map of links to change) or what’s picked beside it. A bundle’s page adds or takes it out; Made here’s makes a new type, named or described; a type’s pane reads it, its own changed with `edit`, one changed here put back with `back to Sell’s`',
  states: {
    'beside the canvas': screen({ ...on, change: selling, then: open(false) }),
    'beside the canvas, a bundle': screen({ ...on, change: selling, then: open(false, { bundle: 'sales' }) }),
    'beside the canvas, a type': screen({ ...on, change: selling, then: open(false, { bundle: 'sales', type: 'ct-account' }) }),
    'as the page, the map': screen({ ...on, change: selling, then: open(true) }),
    'as the page, only the six': screen({ ...on, then: open(true) }),
    'as the page, a bundle here': screen({ ...on, change: selling, then: open(true, { bundle: 'sales' }) }),
    'as the page, one taken out, its types with cards stay': screen({ ...on, then: open(true, { bundle: 'sales', stays: { bundle: 'sales', said: "Account stays: it has cards. It is this workspace's now." } }) }),
    'as the page, one to add': screen({ ...on, change: selling, then: open(true, { bundle: 'research' }) }),
    // Its skills (D-538 phase 3) under its words, and what they may do.
    'as the page, Test an idea': screen({ ...on, change: selling, then: open(true, { bundle: 'founder' }) }),
    'beside the canvas, Test an idea, its skills narrow': screen({ ...on, change: selling, then: open(false, { bundle: 'founder' }) }),
    'as the page, made here': screen({ ...on, change: selling, then: open(true, { bundle: 'made-here' }) }),
    'as the page, made here, a new type named or described': screen({ ...on, change: selling, then: open(true, { bundle: 'made-here', naming: true }) }),
    'as the page, the map’s links in edit': screen({ ...on, change: selling, then: open(true, { editing: true }) }),
    'as the page, a type changed here': screen({ ...on, change: selling, then: open(true, { bundle: 'sales', type: 'ct-deal' }) }),
    'as the page, a type in edit': screen({ ...on, change: selling, then: open(true, { bundle: 'sales', type: 'ct-account', editing: true }) }),
    'as the page, one of the six': screen({ ...on, change: selling, then: open(true, { bundle: 'founder', type: 'problem' }) }),
    'as the page, one of the six in edit: its words and look (D-538 4.3b)': screen({ ...on, change: selling, then: open(true, { bundle: 'founder', type: 'problem', editing: true }) }),
    'as the page, a type of one to add': screen({ ...on, change: selling, then: open(true, { bundle: 'product', type: 'ct-bug' }) }),
    'as the page, a viewer': screen({ ...on, change: viewer, then: open(true, { bundle: 'sales' }) }),
  },
})
