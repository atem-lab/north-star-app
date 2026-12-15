// What a situation starts from (D-472, docs/specs/situations.md §2): who is signed in (`?person=`) and what data there
// is (`?data=`), written into the Firebase in memory when the app starts Firebase (`initializeApp`). The workspaces are
// the demo's own fixtures (src/demo/fixtures/), turned into their documents by ops/docs.ts' `toDocs` (held to the round
// trip by tests/unit/ops.test.ts), under fixed ids, so an address like `/workspaces/pazar?focus=p-lunch` opens the same
// thing every time.
import { toDocs } from '../../ops/docs'
import { PEOPLE, WID, pazar, workspace } from '../../demo/fixtures/pazar'
import { PERSONS, personKey } from './persons'
import { seenAll } from '../../data/flowSeed'
import { memory } from '../../memory'

type Role = 'owner' | 'editor' | 'viewer'

const put = (path: string, data: object) => memory.docs.set(path, structuredClone(data))
const without = ({ id: _id, ...rest }: Record<string, unknown>) => rest

// A workspace from a fixture: its document, every content document, its members, its documents' bodies.
function writeWorkspace(ws: typeof pazar & { wid: string; workspace: typeof workspace }) {
  const roles: Record<string, Role> = { [PERSONS.owner.uid]: 'owner', [PERSONS.editor.uid]: 'editor', [PERSONS.viewer.uid]: 'viewer', [PEOPLE.jonas.uid]: 'editor' }
  put(`workspaces/${ws.wid}`, { ...without(ws.workspace as unknown as Record<string, unknown>), ownerId: PERSONS.owner.uid, memberIds: Object.keys(roles), roles })
  const docs = toDocs({ ...ws, canvas: 'main' })
  for (const [coll, byId] of docs) {
    if (coll === 'workspace') continue
    for (const [id, d] of byId) put(coll === 'docBodies' ? `workspaces/${ws.wid}/documents/${id}/content/body` : `workspaces/${ws.wid}/${coll}/${id}`, without(d))
  }
  const names: Record<string, string> = { [PERSONS.owner.uid]: PERSONS.owner.name, [PERSONS.editor.uid]: PERSONS.editor.name, [PERSONS.viewer.uid]: PERSONS.viewer.name, [PEOPLE.jonas.uid]: PEOPLE.jonas.name }
  for (const [uid, name] of Object.entries(names)) put(`workspaces/${ws.wid}/members/${uid}`, { name, joinedAt: ws.workspace.createdAt })
}

// Every lesson seen, so none covers what the situation is about; a new person has seen nothing.
const seenAllBy = (uid: string) => put(`users/${uid}/private/onboarding`, seenAll(memory.now()))

const param = (name: string) => new URLSearchParams(location.search).get(name)

export function seedSituation() {
  if (PERSONS.owner.uid !== PEOPLE.you.uid || PERSONS.editor.uid !== PEOPLE.ayla.uid || PERSONS.viewer.uid !== PEOPLE.lena.uid)
    throw new Error("situations: persons.ts no longer names Pazar's people (src/demo/fixtures/pazar.ts)")
  // Kept for the tab, as the person is (persons.ts): a page the app moves to without the address keeps it.
  const named = param('data')
  if (named) sessionStorage.setItem('situation:data', named) // kit-ok: the stage's own session, dev only
  const data = named ?? sessionStorage.getItem('situation:data') ?? 'pazar' // kit-ok: the stage's own session, dev only
  if (data === 'pazar') writeWorkspace({ ...pazar, wid: WID, workspace })
  for (const p of Object.values(PERSONS)) if (p.uid !== PERSONS.new.uid) seenAllBy(p.uid)
  // Waiting on the owner: an invite by email and a request to join.
  if (data === 'pazar') {
    put(`invites/${WID}_${PERSONS.invited.email}`, { workspaceId: WID, email: PERSONS.invited.email, name: workspace.name, memberCount: 4, invitedBy: PERSONS.owner.uid, at: workspace.createdAt })
    put(`joinRequests/${WID}_${PERSONS.asking.uid}`, { workspaceId: WID, uid: PERSONS.asking.uid, name: PERSONS.asking.name, email: PERSONS.asking.email, code: workspace.inviteCode ?? 'PAZAR1', createdAt: workspace.createdAt })
  }
  if (personKey() === 'lab-admin') put(`admins/${PERSONS.owner.uid}`, { at: workspace.createdAt })
}
