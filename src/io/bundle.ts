// A whole workspace as one file (D-080, D-246): a .zip holding `workspace.json`. Only the content travels: the canvas's
// pieces (planes, matrices, tables, documents lists and documents, kanbans) and what's in them, a kanban's tasks (D-251), the cards and everything on them
// (links, evidence, competitor features, matched features, packages), the other planes cards are on (D-281), the canvases and the other canvases pieces
// are on (D-302), text, matrix and table cells, and the documents
// you can see with their content. Members, roles, invite codes, comment threads (D-159) and anything AI never do.
// Version 2 (D-246); files from before it (version 1, North Star 1.0) are refused (D-248).
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate'
import { str } from '../model/clean'
import { findType } from '../model/cardTypes'
import { FEATURE_LIST, fromCardsDoc, fromItemDoc } from '../model/cardMove'
import { OWN_LIST } from '../model/ownTypes'
import type { BundleDocument, Raw } from '../model/clean'
export type { BundleDocument, Raw } from '../model/clean'

export const BUNDLE_FORMAT = 'north-star.workspace'
export const BUNDLE_VERSION = 2

// Every content collection, as stored.
export const BUNDLE_COLLECTIONS = [
  'pieces',
  'customers',
  'problems',
  'competitors',
  'ideas',
  'features',
  'packages',
  'competitorFeatures',
  'comparisons',
  'edges',
  'evidence',
  'labels',
  'cells',
  'tasks',
  'places',
  // The canvases (D-302) and the pieces on more than their own (its session 3); a file without them is all on the first.
  'canvases',
  'pieceSpots',
  // Folders of documents (D-415); a file without them has its documents at the top.
  'folders',
  // A workspace's own card types and their cards (D-502); a file without them has none.
  'cardTypes',
  'cards',
  // A moved workspace's list rows (D-499 step 2.5): a competitor's features go back to theirs, so only a workspace's own
  // types' rows (phase 4.2) are here.
  'items',
  // The bundles installed (D-538): which, from what version, the ids their keys got; a file without them has none.
  'bundles',
] as const
export type BundleCollection = (typeof BUNDLE_COLLECTIONS)[number]

export type Bundle = {
  format: typeof BUNDLE_FORMAT
  version: number
  exportedAt: string
  // `uses`: what the six's switch said (D-530, model/uses.ts), carried since D-538 step 8 as written; the import keeps
  // only use cases (usesOf); a file without it reads as testing an idea.
  workspace: { name: string; description?: string; uses?: string[] }
  documents: BundleDocument[]
  // Files' bytes (D-425), by their names in the .zip (`files/<id>/<name>`): never in workspace.json.
  files?: Record<string, Uint8Array>
} & Record<BundleCollection, Raw[]>

class BundleError extends Error {}

export function makeBundle(workspace: { name: string; description?: string; uses?: unknown }, data: Record<BundleCollection, Raw[]>, documents: BundleDocument[]): Bundle {
  const bundle = {
    format: BUNDLE_FORMAT,
    version: BUNDLE_VERSION,
    exportedAt: new Date().toISOString(),
    workspace: { name: workspace.name, ...(workspace.description && { description: workspace.description }), ...(Array.isArray(workspace.uses) && { uses: workspace.uses as string[] }) },
    documents,
  } as Bundle
  for (const c of BUNDLE_COLLECTIONS) bundle[c] = data[c]
  // A type's maker is a person's id: it stays in the workspace (an import makes the type the importer's).
  bundle.cardTypes = (data.cardTypes ?? []).map(({ createdBy: _, ...d }) => d as Raw)
  return sixInOwnCollections(bundle)
}

// The file keeps the six in their own collections, and a competitor's features in theirs, whichever way the workspace
// keeps them (D-499 phase 2, steps 2.4 and 2.5):
// a `cards` doc of one of the six goes back to its type's collection through the move (cardMove.ts), so a moved
// workspace exports the same file, and a file holding them in `cards` imports the same. A workspace's own types stay
// in `cards`.
function sixInOwnCollections<B extends Record<BundleCollection, Raw[]>>(bundle: B): B {
  const own: Raw[] = []
  const back: Partial<Record<BundleCollection, Raw[]>> = {}
  for (const d of bundle.cards ?? []) {
    const t = findType(d.type as string)
    if (!t?.fixed) own.push(d)
    else {
      const coll = t.collection as BundleCollection
      back[coll] = [...(back[coll] ?? []), { ...fromCardsDoc(d).doc, id: d.id } as Raw]
    }
  }
  // A competitor's features kept as `items` go back to `competitorFeatures` the same way (step 2.5).
  const rows = (bundle.items ?? []).filter((d) => d.list === FEATURE_LIST).map((d) => ({ ...fromItemDoc(d), id: d.id }) as Raw)
  // A workspace's own types' list rows (phase 4.2) stay in `items`, as kept.
  const listRows = (bundle.items ?? []).filter((d) => d.list === OWN_LIST)
  if (own.length === (bundle.cards ?? []).length && listRows.length === (bundle.items ?? []).length) return bundle
  const out = { ...bundle, cards: own, items: listRows }
  for (const [c, list] of Object.entries(back) as [BundleCollection, Raw[]][]) out[c] = [...(bundle[c] ?? []), ...list]
  if (rows.length) out.competitorFeatures = [...(bundle.competitorFeatures ?? []), ...rows]
  return out
}

export function zipBundle(bundle: Bundle): Blob {
  const { files = {}, ...json } = bundle
  // Images and PDFs are packed already: stored, not squeezed again.
  const packed = Object.fromEntries(Object.entries(files).map(([name, bytes]) => [name, [bytes, { level: 0 }] as [Uint8Array, { level: 0 }]]))
  const zip = zipSync({ 'workspace.json': strToU8(JSON.stringify(json, null, 2)), ...packed }, { level: 6 })
  return new Blob([zip as Uint8Array<ArrayBuffer>], { type: 'application/zip' })
}

const docs = (v: unknown): Raw[] => (Array.isArray(v) ? v.filter((d): d is Raw => !!d && typeof d === 'object' && typeof (d as Raw).id === 'string') : [])

// Reads a .zip from an export, or its workspace.json on its own.
export async function readBundle(file: File): Promise<Bundle> {
  const bytes = new Uint8Array(await file.arrayBuffer())
  let text: string
  let files: Record<string, Uint8Array> = {}
  // "PK": a zip.
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) {
    let entries: Record<string, Uint8Array>
    try {
      entries = unzipSync(bytes, { filter: (f) => f.name.endsWith('workspace.json') || f.name.startsWith('files/') })
    } catch {
      throw new BundleError('That zip file could not be opened.')
    }
    const entry = Object.keys(entries).find((n) => n.endsWith('workspace.json'))
    if (!entry) throw new BundleError('No workspace.json in that zip: is it a North Star export?')
    text = strFromU8(entries[entry])
    files = Object.fromEntries(Object.entries(entries).filter(([n]) => n.startsWith('files/')))
  } else {
    text = strFromU8(bytes)
  }
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new BundleError('That file is not a North Star export.')
  }
  const b = raw as Partial<Bundle>
  if (!b || b.format !== BUNDLE_FORMAT) throw new BundleError('That file is not a North Star export.')
  if (typeof b.version !== 'number' || b.version > BUNDLE_VERSION) {
    throw new BundleError('That export comes from a newer version of North Star. Reload the page and try again.')
  }
  if (b.version < BUNDLE_VERSION) throw new BundleError('That export comes from North Star 1.0, which this version no longer reads.')
  const description = str(b.workspace?.description, 1000)
  const bundle = {
    format: BUNDLE_FORMAT,
    version: b.version,
    exportedAt: typeof b.exportedAt === 'string' ? b.exportedAt : '',
    workspace: { name: str(b.workspace?.name, 200)?.trim() || 'Imported workspace', ...(description && { description }), ...(Array.isArray(b.workspace?.uses) && { uses: b.workspace.uses }) },
    documents: docs(b.documents),
    files,
  } as Bundle
  for (const c of BUNDLE_COLLECTIONS) bundle[c] = docs(b[c])
  return sixInOwnCollections(bundle)
}

// ---- Cleaning (every clean* below) lives in src/model/clean.ts, without Firebase (S3); re-exported here.
export { cleanCard, cleanCompetitorFeature, cleanComparison, cleanEvidence, cleanEdge, cleanLabel, cleanPiece, cleanPlace, cleanTask, cleanCell, cleanDocument, cleanFileDocument, cleanLinkDocument, cleanCanvas, cleanSpot, cleanFolder, cleanCardTypes, cleanOwnCard } from '../model/clean'
export type { Ids } from '../model/clean'

// A file name safe on every system: "Example: Tablebook" → "example-tablebook".
export function fileSlug(name: string) {
  return (
    name
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[^\w\s-]/g, '')
      .trim()
      .replace(/[\s_-]+/g, '-')
      .slice(0, 60) || 'workspace'
  )
}

export function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  // Give the browser a moment to start the download before the URL goes.
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
