// Dev only, on the emulators: what `npm run check:flows`' flows that write need (D-455, scripts/check-flows.mjs). The
// demo's stages refuse every write, so a flow that makes, moves, deletes or undoes runs in the real app here instead:
// signed in as a test person, on a workspace made for it by the app's own import (importWorkspace: the .zip's bundle,
// cleaned and checked as a person's file is), with every lesson seen so none covers the screen. Reached only through
// `window.__flow`, set by main.tsx in dev on the emulators; never in a build.
import { collection, doc } from './backend/firestore'
import { putDoc } from './writes'
import { fetchDocs } from './reads'
import { BUNDLE_COLLECTIONS, BUNDLE_FORMAT, BUNDLE_VERSION, type Bundle } from '../io/bundle'
import { LESSONS } from '../onboarding/lessons'
import { RELEASES } from '../onboarding/releases'
import { signInAsTestUser } from './auth'
import { firebase } from './firebase'
import { db } from './store'
import { importWorkspace } from './importWorkspace'
import { ALL_TYPES, CARD_COLLECTION } from './cards'

type Seed = { name?: string } & Partial<Record<(typeof BUNDLE_COLLECTIONS)[number], Record<string, unknown>[]>>

export async function signIn(name = 'Alice') {
  await signInAsTestUser(name)
  const user = firebase?.auth.currentUser
  if (!user) throw new Error('not signed in')
  await putDoc(doc(db(), 'users', user.uid, 'private', 'onboarding'), seenAll(Date.now()))
  return user.uid
}

// A person's onboarding with every lesson seen, the welcome done, the newest release given: nothing the coach shows
// over a flow or a situation (src/situations/firebase/seed.ts).
export const seenAll = (now: number) => ({
  v: 1,
  audience: 'new',
  startedAt: now,
  seen: Object.fromEntries(LESSONS.map((l) => [l.id, l.v])),
  armed: [],
  tipsOff: true,
  lastRelease: RELEASES[0]?.id ?? '',
  welcome: 'done',
  at: { tipsOff: now, welcome: now, lastRelease: now },
  updatedAt: now,
})

// A workspace made from `seed` (the bundle's collections, each doc with its own `id`), and the new ids of its pieces by
// name and its cards by title, as the import gave them new ones.
export async function seed(s: Seed) {
  const uid = firebase?.auth.currentUser?.uid
  if (!uid) throw new Error('sign in first (__flow.signIn)')
  const bundle = { format: BUNDLE_FORMAT, version: BUNDLE_VERSION, exportedAt: new Date().toISOString(), workspace: { name: s.name ?? 'Flow' }, documents: [] } as unknown as Bundle
  for (const c of BUNDLE_COLLECTIONS) (bundle as unknown as Record<string, unknown>)[c] = s[c] ?? []
  const { workspaceId: wid, skipped } = await importWorkspace(bundle, uid, s.name ?? 'Flow')
  const col = (c: string) => fetchDocs(collection(db(), 'workspaces', wid, c))
  const pieces = Object.fromEntries((await col('pieces')).docs.map((d) => [String(d.data().name ?? d.id), d.id]))
  const cards: Record<string, string> = {}
  for (const t of ALL_TYPES) for (const d of (await col(CARD_COLLECTION[t])).docs) cards[String(d.data().title ?? d.data().name ?? d.id)] = d.id
  return { wid, skipped, pieces, cards }
}
