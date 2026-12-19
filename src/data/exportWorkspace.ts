// Export (D-080, D-246): every content collection read once, whole, when asked, and the documents you may see with their
// content.
import { isFileKind } from '../model/shapes'
import { collection, query, where } from './backend/firestore'
import { fetchDoc, fetchDocs } from './reads'
import { BUNDLE_COLLECTIONS, makeBundle, type Bundle, type BundleCollection, type BundleDocument, type Raw } from '../io/bundle'
import { bodyRef, filesAvailable, readFile, type DocBody } from './documents'
import { db } from './store'

// `leftOut`: documents that are files (images, PDFs) that stayed behind: before Storage is live (D-083), or one that
// couldn't be read. With it, a file travels in the .zip under files/<id>/ with its thumbnail (D-425).
export async function exportWorkspace(wid: string, uid: string, workspace: { name: string; description?: string }): Promise<{ bundle: Bundle; leftOut: number }> {
  const col = (name: string) => collection(db(), 'workspaces', wid, name)
  const snaps = await Promise.all(BUNDLE_COLLECTIONS.map((c) => fetchDocs(col(c))))
  const data = Object.fromEntries(
    BUNDLE_COLLECTIONS.map((c, i) => [c, snaps[i].docs.map((d) => ({ ...d.data(), id: d.id }) as Raw)]),
  ) as Record<BundleCollection, Raw[]>

  // The shared ones and your own: the two queries the rules can prove (documents.ts).
  const [shared, mine] = await Promise.all([fetchDocs(query(col('documents'), where('shared', '==', true))), fetchDocs(query(col('documents'), where('uid', '==', uid)))])
  const summaries = new Map([...shared.docs, ...mine.docs].map((d) => [d.id, { ...d.data(), id: d.id } as Raw]))
  const textual = [...summaries.values()].filter((d) => d.kind === 'markdown' || d.kind === 'report')
  const documents: BundleDocument[] = await Promise.all(
    textual.map(async (d) => {
      // Who added it stays here; the name they had is kept to show.
      const { uid: _uid, path: _path, thumbPath: _thumb, ...rest } = d
      const body = (await fetchDoc(bodyRef(wid, d.id))).data() as DocBody | undefined
      return { ...rest, body: body ?? {} }
    }),
  )
  const files: Record<string, Uint8Array> = {}
  const fileDocs = filesAvailable ? [...summaries.values()].filter((d) => isFileKind(d.kind) && typeof d.path === 'string') : []
  const bytes = async (path: string) => new Uint8Array(await (await readFile(path)).arrayBuffer())
  const carried = await Promise.all(
    fileDocs.map(async (d): Promise<BundleDocument | null> => {
      const { uid: _uid, path, thumbPath, ...rest } = d
      try {
        const file = `files/${d.id}/${String(path).split('/').pop()}`
        files[file] = await bytes(String(path))
        const thumb = typeof thumbPath === 'string' ? `files/${d.id}/thumb.webp` : undefined
        if (thumb) files[thumb] = await bytes(String(thumbPath)).catch(() => new Uint8Array())
        // What is said in a recording, written out (D-521); not how the writing went.
        const lines = d.kind === 'audio' ? ((await fetchDoc(bodyRef(wid, d.id))).data() as DocBody | undefined)?.lines : undefined
        return { ...rest, file, ...(lines?.length && { body: { lines } }), ...(thumb && files[thumb].length && { thumb }) }
      } catch {
        return null
      }
    }),
  )
  const sent = carried.filter((d): d is BundleDocument => !!d)
  // Links (D-515): always, their preview picture with them where files are kept (a link without it still travels).
  const links = await Promise.all(
    [...summaries.values()].filter((d) => d.kind === 'link').map(async (d): Promise<BundleDocument> => {
      const { uid: _uid, thumbPath, ...rest } = d
      if (!filesAvailable || typeof thumbPath !== 'string') return rest
      const thumb = `files/${d.id}/${thumbPath.split('/').pop()}`
      files[thumb] = await bytes(thumbPath).catch(() => new Uint8Array())
      return { ...rest, ...(files[thumb].length && { thumb }) }
    }),
  )
  return { bundle: { ...makeBundle(workspace, data, [...documents, ...sent, ...links]), files }, leftOut: summaries.size - textual.length - sent.length - links.length }
}
