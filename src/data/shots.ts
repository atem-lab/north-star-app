// A link's pictures over time (D-524, docs/specs/media.md §8f): read while its page is open; taken, put and deleted by the
// server (`siteShot`, functions/src/shots.ts), so none of it is in the workspace's undo. The newest is on the link itself.
import { collection, doc } from './backend/firestore'
import { linkBody, type Shot } from '../model/shots'
import { callFunction } from './firebase'
import { useDoc, useQuery } from './hooks'
import { fetchDoc, fetchDocs } from './reads'
import { db } from './store'

const path = (wid: string, id: string) => `workspaces/${wid}/documents/${id}/shots`
const shotsOf = (wid: string, id: string) => collection(db(), path(wid, id))

// As many as a link keeps (SHOTS_MAX): read whole.
export const useShots = (wid: string, id: string) => useQuery<Shot>(shotsOf(wid, id), path(wid, id))
export const useShot = (wid: string, id: string, sid: string | undefined) => useDoc<Shot>(sid ? `${path(wid, id)}/${sid}` : null)
// The page's words that day; '' when none were kept (a picture of one's own).
export const readShotWords = async (wid: string, id: string, sid: string) => ((await fetchDoc(doc(shotsOf(wid, id), sid, 'words', 'body'))).data() as { text?: string } | undefined)?.text ?? ''

// What the agent's `read_document` reads of a link; null when it has no picture with words, or may not be read.
export const readLinkBody = async (wid: string, id: string) => {
  try {
    return await linkBody((await fetchDocs(shotsOf(wid, id))).docs.map((s) => ({ ...(s.data() as Shot), id: s.id })), (sid) => readShotWords(wid, id, sid))
  } catch {
    return null
  }
}

const call = <T,>(wid: string, docId: string, ask: object, fallback: string) => callFunction<T>('siteShot', { wid, docId, ...ask }, fallback, { timeout: 70_000 })
export const takeShot = (wid: string, id: string) => call<{ shot: string; covered: boolean }>(wid, id, { do: 'take' }, 'The picture couldn’t be taken. Try again.')
export type OwnShot = { picture: string; thumb: string; width: number; height: number }
export const putShot = (wid: string, id: string, own: OwnShot) => call<{ shot: string }>(wid, id, { do: 'own', ...own }, 'The picture couldn’t be kept. Try again.')
export const deleteShot = (wid: string, id: string, shot: string) => call(wid, id, { do: 'drop', shot }, 'The picture couldn’t be deleted. Try again.')
