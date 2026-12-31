// Dev only: what `npm run check:flows`' flows that write and `npm run measure:loads` start from (D-455, D-458, D-494):
// signed in, with every lesson seen so none covers the screen, on a workspace made for it by the app's own import
// (importWorkspace: the .zip's bundle, cleaned and checked as a person's file is). The flows run on the situations' stage
// (Firebase in memory, the stage's own person signed in by the address); the measure on the emulators (a test person
// signed in here), since it measures Firestore itself. Reached only through `window.__flow`; never in the app's build.
import { collection, doc } from './backend/firestore'
import { putDoc } from './writes'
import { fetchDocs } from './reads'
import { BUNDLE_COLLECTIONS, BUNDLE_FORMAT, BUNDLE_VERSION, sixInCards, type Bundle } from '../io/bundle'
import { seenAll } from '../memory/world'
import { signInAsTestUser } from './auth'
import { firebase } from './firebase'
import { db } from './store'
import { importWorkspace } from './importWorkspace'
import { OWN_CARDS } from '../model/ownTypes'

// `uses`: what the workspace is for, as a file keeps it (left out: as an old file, testing an idea).
type Seed = { name?: string; uses?: string[] } & Partial<Record<(typeof BUNDLE_COLLECTIONS)[number], Record<string, unknown>[]>>

// On the emulators a test person by name; on the stage whoever the address signed in already.
export async function signIn(name = 'Alice') {
  await signInAsTestUser(name)
  const user = firebase?.auth.currentUser
  if (!user) throw new Error('not signed in')
  await putDoc(doc(db(), 'users', user.uid, 'private', 'onboarding'), seenAll(Date.now()))
  return user.uid
}

// A workspace made from `seed` (the bundle's collections, each doc with its own `id`), and the new ids of its pieces by
// name and its cards by title, as the import gave them new ones.
export async function seed(s: Seed) {
  const uid = firebase?.auth.currentUser?.uid
  if (!uid) throw new Error('sign in first (__flow.signIn)')
  const bundle = { format: BUNDLE_FORMAT, version: BUNDLE_VERSION, exportedAt: new Date().toISOString(), workspace: { name: s.name ?? 'Flow', ...(s.uses && { uses: s.uses }) }, documents: [] } as unknown as Bundle
  for (const c of BUNDLE_COLLECTIONS) (bundle as unknown as Record<string, unknown>)[c] = s[c] ?? []
  // A seed may keep Test an idea's six in their old collections (`customers`…), as an older file does: read into
  // `cards` the same way (D-538 phase 4 step 4.5).
  const { workspaceId: wid, skipped } = await importWorkspace(sixInCards(bundle, s as Record<string, unknown>), uid, s.name ?? 'Flow')
  const col = (c: string) => fetchDocs(collection(db(), 'workspaces', wid, c))
  const pieces = Object.fromEntries((await col('pieces')).docs.map((d) => [String(d.data().name ?? d.id), d.id]))
  const cards: Record<string, string> = {}
  // Born moved (D-499 phase 2): every card is in `cards`.
  for (const d of (await col(OWN_CARDS)).docs) cards[String(d.data().title ?? d.data().name ?? d.id)] = d.id
  return { wid, skipped, pieces, cards }
}
