// Saved chats in Firestore (S16, D-312; docs/specs/agent.md §4.7; the shapes, caps and checks in src/agent/chats.ts):
// `workspaces/{wid}/agentChats/{id}` (the summary: uid, title, times, shared, model, turns) and its `content/body` (the
// turns and the chat's short ids). Private to whoever wrote it until they share it; then every member reads it, and
// still only its writer changes or deletes it (firestore.rules). Viewers keep their own chats too (D-098's spirit:
// viewers keep their own documents).
//
// Not content: no undo step, no change log (chats are nobody's work on the canvas). Never the key, never a tool's raw
// result: what's saved is what src/agent/chats.ts' chatDocs gives.
import { collection, deleteField, doc, limit, orderBy, query, where, type QueryConstraint } from './backend/firestore'
import { newBatch, patchDoc } from './writes'
import { fetchDoc, fetchDocs, watchQuery } from './reads'
import { firebase } from './firebase'
import { db } from './store'
import { chatTitle, FIRST_PAGE, pageChats, type ChatBody, type ChatCursor, type ChatSummary } from '../agent/chats'

const CHATS_KEPT = 20
export type ChatListItem = ChatSummary & { id: string }

const chatsOf = (wid: string) => collection(db(), 'workspaces', wid, 'agentChats')
const chatRef = (wid: string, id: string) => doc(chatsOf(wid), id)
const bodyRef = (wid: string, id: string) => doc(chatsOf(wid), id, 'content', 'body')

export const newChatId = (wid: string) => doc(chatsOf(wid)).id

export const chatsAvailable = () => !!firebase

// The summary and body in one batch (the body's rule reads the summary as the batch leaves it).
export async function saveChat(wid: string, id: string, summary: ChatSummary, body: ChatBody): Promise<void> {
  if (!chatsAvailable()) return
  const batch = newBatch()
  batch.set(chatRef(wid, id), summary)
  batch.set(bodyRef(wid, id), body)
  await batch.commit()
}

// Your chats and the ones shared with the workspace, newest first, `size` of each kind a page, each query with its own
// cursor (src/agent/chats.ts' pageChats): pass back the cursor it gave for the next page.
export async function listChats(wid: string, uid: string, o: { size?: number; cursor?: ChatCursor } = {}): Promise<{ items: ChatListItem[]; cursor: ChatCursor }> {
  if (!chatsAvailable()) return { items: [], cursor: { mineMore: false, sharedMore: false } }
  const fetchBy = (field: 'uid' | 'shared', value: string | boolean) => async (before: number | undefined, size: number) => {
    const page: QueryConstraint[] = [where(field, '==', value), orderBy('updatedAt', 'desc'), ...(before !== undefined ? [where('updatedAt', '<', before)] : []), limit(size)]
    return (await fetchDocs(query(chatsOf(wid), ...page))).docs.map((d) => ({ ...(d.data() as ChatSummary), id: d.id }))
  }
  return pageChats(fetchBy('uid', uid), fetchBy('shared', true), o.cursor ?? FIRST_PAGE, o.size ?? 20)
}

// Your newest ones, live (D-535): the eyes on the cards they were about, where you left off, what it has to tell you.
export function watchOwnChats(wid: string, uid: string, cb: (list: ChatListItem[]) => void): () => void {
  if (!chatsAvailable()) return () => {}
  return watchQuery(
    query(chatsOf(wid), where('uid', '==', uid), orderBy('updatedAt', 'desc'), limit(CHATS_KEPT)),
    `${wid}/agentChats/yours`,
    (snap) => cb(snap.docs.map((d) => ({ ...(d.data() as ChatSummary), id: d.id }))),
    () => cb([]),
  )
}

// What it told you has been read.
export const heardChat = (wid: string, id: string) => patchDoc(chatRef(wid, id), { told: deleteField() })

// A chat to reopen: its summary and body; null when it's gone or not yours to read.
export async function openChat(wid: string, id: string): Promise<{ summary: ChatSummary; body: ChatBody } | null> {
  if (!chatsAvailable()) return null
  try {
    const s = await fetchDoc(chatRef(wid, id))
    if (!s.exists()) return null
    const b = await fetchDoc(bodyRef(wid, id))
    return { summary: s.data() as ChatSummary, body: (b.data() as ChatBody | undefined) ?? { turns: [], ids: { v: 1, next: {}, ids: {} } } }
  } catch {
    return null
  }
}

export const renameChat = (wid: string, id: string, title: string) => patchDoc(chatRef(wid, id), { title: chatTitle(title), updatedAt: Date.now() })
export const shareChat = (wid: string, id: string, shared: boolean) => patchDoc(chatRef(wid, id), { shared })

// The body first in the batch (its rule reads the summary as it was before the batch).
export async function deleteChat(wid: string, id: string): Promise<void> {
  const batch = newBatch()
  batch.delete(bodyRef(wid, id))
  batch.delete(chatRef(wid, id))
  await batch.commit()
}
