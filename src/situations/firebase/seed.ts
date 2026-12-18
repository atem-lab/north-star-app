// What a situation starts from (D-472, docs/specs/situations.md §2): the world the address names, who is signed in
// (`?person=`) and what data there is (`?data=`: `pazar`, `none`), planted into
// Firebase in memory when the app starts Firebase (`initializeApp`, src/memory/world.ts). Its workspace is the demo's own Pazar under its fixed id, so an address like
// `/workspaces/pazar?focus=p-lunch` opens the same thing every time.
import { WID, pazar, workspace } from '../../demo/fixtures/pazar'
import { CAST } from '../../demo/fixtures/cast'
import { personKey } from './persons'
import { plant, type World } from '../../memory/world'

const param = (name: string) => new URLSearchParams(location.search).get(name)

// A type of Pazar's own (D-499), no card of it yet: what the card types window changes and deletes in a situation.
const SUPPLIER = 'ct-supplier'
// Another, with a list inside (phase 4.2), and one card of it on 02 Product holding one row: what a row's change and
// delete are refused on in a situation.
const GROCER = 'ct-grocer'
const LENZ = { card: 'w-lenz', row: 'r-croissant' }
// A second card of it whose row's kind is no choice any more (someone took `bread` away as it was saved).
const MARKET = { card: 'w-market', row: 'r-baguette' }
// A type whose cards hold others (phase 4.1) and have a field, and a card of it: both are refused in a situation.
const ROUTE = { type: 'ct-route', card: 'w-route' }

// Pazar with someone waiting on its owner: an invite by email and a request to join. Its cards kept in `cards`, as
// every live workspace's are (D-499's move).
const withPazar = (): Partial<World> => ({
  workspaces: [{ ...pazar, wid: WID, workspace }],
  docs: {
    [`workspaces/${WID}/cardTypes/${SUPPLIER}`]: { name: 'Supplier', tone: 'gold', icon: 'star', meaning: 'A farm or shop a cook buys from.', fields: [{ key: 'city', label: 'City', kind: 'text', show: 'face' }], createdAt: workspace.createdAt, createdBy: workspace.ownerId, updatedAt: workspace.createdAt },
    [`workspaces/${WID}/cardTypes/${GROCER}`]: { name: 'Grocer', tone: 'lime', icon: 'truck', meaning: 'A shop that sells to our cooks.', fields: [], list: { one: 'Product', fields: [{ key: 'kind', label: 'Kind', kind: 'choice', options: ['cheese', 'drinks'] }], groupBy: 'kind' }, createdAt: workspace.createdAt + 1, createdBy: workspace.ownerId, updatedAt: workspace.createdAt + 1 },
    [`workspaces/${WID}/cards/${LENZ.card}`]: { type: GROCER, pieceId: 'p-product', title: 'Bakery Lenz', x: 900, y: 0, values: {}, createdAt: workspace.createdAt, updatedAt: workspace.createdAt },
    [`workspaces/${WID}/items/${LENZ.row}`]: { cardId: LENZ.card, list: 'rows', values: { name: 'Croissant' }, createdAt: workspace.createdAt, updatedAt: workspace.createdAt },
    [`workspaces/${WID}/cards/${MARKET.card}`]: { type: GROCER, pieceId: 'p-product', title: 'Corner Market', x: 1150, y: 0, values: {}, createdAt: workspace.createdAt, updatedAt: workspace.createdAt },
    [`workspaces/${WID}/items/${MARKET.row}`]: { cardId: MARKET.card, list: 'rows', values: { name: 'Baguette', kind: 'bread' }, createdAt: workspace.createdAt, updatedAt: workspace.createdAt },
    [`workspaces/${WID}/cardTypes/${ROUTE.type}`]: { name: 'Route', tone: 'sand', icon: 'flag', meaning: 'A round of deliveries.', holds: true, fields: [{ key: 'day', label: 'Day', kind: 'text', show: 'face' }], createdAt: workspace.createdAt + 2, createdBy: workspace.ownerId, updatedAt: workspace.createdAt + 2 },
    [`workspaces/${WID}/cards/${ROUTE.card}`]: { type: ROUTE.type, pieceId: 'p-product', title: 'Morning round', x: 1150, y: 150, values: { day: 'Monday' }, createdAt: workspace.createdAt, updatedAt: workspace.createdAt },
    [`invites/${WID}_${CAST.ines.email}`]: { workspaceId: WID, email: CAST.ines.email, name: workspace.name, memberCount: workspace.memberIds.length, invitedBy: workspace.ownerId, at: workspace.createdAt },
    [`joinRequests/${WID}_${CAST.arda.uid}`]: { workspaceId: WID, uid: CAST.arda.uid, name: CAST.arda.name, email: CAST.arda.email, code: workspace.inviteCode || 'PAZAR1', createdAt: workspace.createdAt },
  },
})

export function situationWorld(): World {
  // Kept for the tab, as the person is (persons.ts): a page the app moves to without the address keeps it.
  const named = param('data')
  if (named) sessionStorage.setItem('situation:data', named) // kit-ok: the stage's own session, dev only
  const data = named ?? sessionStorage.getItem('situation:data') ?? 'pazar' // kit-ok: the stage's own session, dev only
  const world = data === 'pazar' ? withPazar() : {}
  const admin = personKey() === 'lab-admin' ? { [`admins/${CAST.you.uid}`]: { at: workspace.createdAt } } : {}
  return {
    people: Object.values(CAST),
    ...world,
    // Everyone but the new person has seen every lesson.
    seenAll: Object.values(CAST).filter((p) => p !== CAST.noor).map((p) => p.uid),
    docs: { ...world.docs, ...admin },
  }
}

export const seedSituation = () => plant(situationWorld())
