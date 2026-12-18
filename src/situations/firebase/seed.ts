// What a situation starts from (D-472, docs/specs/situations.md §2): the world the address names, who is signed in
// (`?person=`) and what data there is (`?data=`: `pazar`, `pazar-old` as before D-499's move, `none`), planted into
// Firebase in memory when the app starts Firebase (`initializeApp`, src/memory/world.ts). Its workspace is the demo's own Pazar under its fixed id, so an address like
// `/workspaces/pazar?focus=p-lunch` opens the same thing every time.
import { WID, pazar, workspace } from '../../demo/fixtures/pazar'
import { CAST } from '../../demo/fixtures/cast'
import { personKey } from './persons'
import { plant, type World } from '../../memory/world'

const param = (name: string) => new URLSearchParams(location.search).get(name)

// A type of Pazar's own (D-499), no card of it yet: what the card types window changes and deletes in a situation.
const SUPPLIER = 'ct-supplier'

const { cardsIn: _moved, ...notMoved } = workspace

// Pazar with someone waiting on its owner: an invite by email and a request to join. Its cards kept in `cards`, as
// every live workspace's are (D-499's move); `old`: kept as before the move, in the six's own collections, while the
// app still reads that way.
const withPazar = (old = false): Partial<World> => ({
  workspaces: [{ ...pazar, wid: WID, workspace: old ? notMoved : workspace }],
  docs: {
    [`workspaces/${WID}/cardTypes/${SUPPLIER}`]: { name: 'Supplier', tone: 'gold', icon: 'star', meaning: 'A farm or shop a cook buys from.', fields: [{ key: 'city', label: 'City', kind: 'text', show: 'face' }], createdAt: workspace.createdAt, createdBy: workspace.ownerId, updatedAt: workspace.createdAt },
    [`invites/${WID}_${CAST.ines.email}`]: { workspaceId: WID, email: CAST.ines.email, name: workspace.name, memberCount: workspace.memberIds.length, invitedBy: workspace.ownerId, at: workspace.createdAt },
    [`joinRequests/${WID}_${CAST.arda.uid}`]: { workspaceId: WID, uid: CAST.arda.uid, name: CAST.arda.name, email: CAST.arda.email, code: workspace.inviteCode || 'PAZAR1', createdAt: workspace.createdAt },
  },
})

export function situationWorld(): World {
  // Kept for the tab, as the person is (persons.ts): a page the app moves to without the address keeps it.
  const named = param('data')
  if (named) sessionStorage.setItem('situation:data', named) // kit-ok: the stage's own session, dev only
  const data = named ?? sessionStorage.getItem('situation:data') ?? 'pazar' // kit-ok: the stage's own session, dev only
  const world = data === 'pazar' || data === 'pazar-old' ? withPazar(data === 'pazar-old') : {}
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
