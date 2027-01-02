// Import (D-080, D-246): a bundle becomes a new workspace you own. Every id is new, and everything that points at
// something follows it: cards their plane, text its space, links and evidence their cards, a package its members, a
// matrix or a table its planes, cards and cells, a document piece its document, a card's other planes (D-281). Anything pointing at something that isn't
// in the file is left out (a card on a plane that didn't come over, a link to a card that didn't). Not undoable: it's a
// new workspace; if a write fails, the half-made workspace is deleted.
import { usesOf } from '../model/uses'
import { collection, doc, type DocumentReference } from './backend/firestore'
import { noted } from '../state/loads'
import { sendFile } from './writes'
import {
  cleanCanvas,
  cleanFolder,
  cleanCard,
  cleanCardTypes,
  cleanOwnCard,
  cleanCell,
  cleanComparison,
  cleanCompetitorFeature,
  cleanDocument,
  cleanFileDocument,
  cleanLinkDocument,
  cleanEdge,
  cleanEvidence,
  cleanLabel,
  cleanPiece,
  cleanPlace,
  cleanSpot,
  cleanTask,
  type Bundle,
  type Ids,
} from '../io/bundle'
import { type AnyType } from './cards'
import { isSixId, SIX_BUNDLE, sixDocs, sixOf } from '../model/packs/founder'
import { version as founderVersion, owner as founderOwner } from '../bundles/founder.json'
import { matchedList, typeCan } from '../model/cardTypes'
import { CANVAS } from './labels'
import { MAIN } from './canvases'
import { SUB, subKey } from './matrix'
import { db } from './store'
import { filesAvailable } from './documents'
import { createWorkspace, deleteWorkspace } from './workspaces'
import { docBytes, wholeBatches } from './batches'
import { spotId } from '../model/canvases'
import { placeId } from '../model/placement'
import { comparisonId, isFileKind } from '../model/shapes'
import { cellKey } from '../model/matrix'
import { ID_MAX, OWN_LIST_ROWS_MAX, OWN_TYPES_PER_BATCH, PACKAGE_MEMBERS_MAX } from '../model/limits'
import { COMPETITOR_FEATURES, ITEMS, toItemDoc } from '../model/cardMove'
import { isOwnTypeId, OWN_CARDS, OWN_LIST, ownTypeDef, type CardTypeDoc } from '../model/ownTypes'
import { cleanCardType, cleanInstalled, cleanListRow, rowOurs, type Raw } from '../model/clean'
import { newestShot, shotType, type Shot } from '../model/shots'

// A document's content rule reads its summary (getAfter), and a batch's rules may read at most 20 documents.
const DOCUMENTS_PER_BATCH = 6

// `skipped`: docs left out (broken, or pointing at what didn't come over).
export type ImportResult = { workspaceId: string; written: number; skipped: number }

type Write = [DocumentReference, object]

export async function importWorkspace(bundle: Bundle, uid: string, name: string): Promise<ImportResult> {
  // What it is for, as the file kept it (D-538 step 8), so what was installed stays so; a file without it (made before
  // bundles were recorded, none of which carried a record) tested an idea, and nothing is written.
  const uses = bundle.workspace.uses
  const wid = await createWorkspace(bundle.workspace.name, uid, bundle.workspace.description, uses && usesOf({ uses }))
  const col = (c: string) => collection(db(), 'workspaces', wid, c)
  const now = Date.now()
  const writes: Write[] = []
  const docWrites: Write[][] = []
  let skipped = 0

  // New ids first, for everything that can be pointed at: pieces, cards (and competitor features), documents.
  const pieceIds = new Map(bundle.pieces.map((p) => [p.id, doc(col('pieces')).id]))
  const cardIds = new Map<string, { id: string; type: AnyType | 'competitorFeature' }>()
  // A card comes over when it can be read and its plane is in the file (D-187); only then has it a new id, so nothing that
  // names it (a row, a member, a link, evidence) is written for a card that isn't.
  // Test an idea's six's first (in `cards`, as every card, D-538 phase 4 step 4.5; an older file's read into it).
  // An older file's status kept on top goes into its values, as step 5's move did (D-538 phase 4).
  const six = (bundle.cards ?? []).filter((d) => isSixId(d.type)).map((d) => (d.validation ? { ...d, values: { validation: d.validation, ...(d.values as object) } } : d))
  for (const d of six) if (pieceIds.has(d.pieceId as string) && cleanCard(d.type as AnyType, d, now)) cardIds.set(d.id, { id: doc(col('cards')).id, type: d.type as AnyType })
  for (const d of bundle.competitorFeatures) cardIds.set(d.id, { id: doc(col('competitorFeatures')).id, type: 'competitorFeature' })
  // A workspace's own types keep their ids (`ct-…`, their names), each once, at most as many as a workspace holds;
  // their cards get new ones and keep only their type's fields (D-502).
  const own = cleanCardTypes(bundle.cardTypes ?? [], now)
  skipped += own.skipped
  const ownTypes = new Map(own.types.map((t) => [t.id, ownTypeDef({ id: t.id, ...t.fields } as CardTypeDoc)]))
  for (const t of own.types) writes.push([doc(col('cardTypes'), t.id), t.fields])
  const ownCard = (d: Raw) => {
    const type = ownTypes.get(String(d.type))
    return type && pieceIds.has(d.pieceId as string) ? cleanOwnCard(d, now, type) : null
  }
  const mine = (bundle.cards ?? []).filter((d) => !isSixId(d.type))
  for (const d of mine) if (ownCard(d)) cardIds.set(d.id, { id: doc(col('cards')).id, type: d.type as AnyType })
  // The bundles installed (D-538) keep their ids, naming only the types that came over (or the app's own).
  for (const d of bundle.bundles ?? []) {
    const record = cleanInstalled(d, now, uid, (t) => ownTypes.has(t) || !isOwnTypeId(t))
    if (record) writes.push([doc(col('bundles'), String(d.id)), record])
    else skipped++
  }
  // Test an idea's six are kept as the workspace's own type docs (D-538 phase 4 step 5): those the file didn't carry
  // are written where it tests an idea, as a bundle installed writes them (ops/appTypes.ts, kept out of this part: it
  // would split the code it shares with the workspaces page), and its record where an older file (before bundles were
  // recorded) has none.
  const recorded = (bundle.bundles ?? []).some((d) => String(d.id) === SIX_BUNDLE)
  if (recorded || (!bundle.bundles?.length && usesOf({ uses }).includes('idea'))) {
    for (const d of sixDocs()) {
      const fields = !own.types.some((t) => t.id === d.id) && cleanCardType({ ...d, bundle: SIX_BUNDLE }, now)
      if (fields) writes.push([doc(col('cardTypes'), d.id), { ...fields, createdBy: uid }])
    }
    if (!recorded) writes.push([doc(col('bundles'), SIX_BUNDLE), { version: founderVersion, owner: founderOwner, ids: Object.fromEntries(sixOf(SIX_BUNDLE).map((k) => [k, k])), at: now, by: uid }])
  }
  const docIds = new Map(bundle.documents.map((d) => [d.id, doc(col('documents')).id]))
  // Folders (D-415): a file from before them has none.
  const folderIds = new Map((bundle.folders ?? []).map((d) => [d.id, doc(col('folders')).id]))
  const key = (v: unknown) => (typeof v === 'string' ? v : '')
  const ids: Ids = {
    card: (v) => cardIds.get(key(v)),
    piece: (v) => pieceIds.get(key(v)),
    doc: (v) => docIds.get(key(v)),
    folder: (v) => folderIds.get(key(v)),
  }

  const put = (ref: DocumentReference, fields: object | null) => (fields ? writes.push([ref, fields]) : skipped++)

  // The canvases (D-302): the first keeps its id (`main`), the others new ones; a name and their order. A piece or the
  // canvas's text on one that didn't come over goes on the first.
  const canvasIds = new Map<string, string>([[MAIN, MAIN]])
  for (const d of bundle.canvases) {
    const fields = cleanCanvas(d, now)
    if (!fields || (canvasIds.has(d.id) && d.id !== MAIN)) {
      skipped++
      continue
    }
    const id = d.id === MAIN ? MAIN : doc(col('canvases')).id
    canvasIds.set(d.id, id)
    writes.push([doc(col('canvases'), id), fields])
  }
  const onCanvas = (v: unknown) => {
    const id = typeof v === 'string' ? canvasIds.get(v) : undefined
    return id && id !== MAIN ? { canvasId: id } : {}
  }

  // Kept by old id: a kanban's tasks go into the columns written (D-251).
  const cleanPieces = new Map(bundle.pieces.map((d) => [d.id, cleanPiece(d, now, ids)]))
  for (const d of bundle.pieces) {
    const fields = cleanPieces.get(d.id)
    put(doc(col('pieces'), pieceIds.get(d.id)!), fields ? { ...fields, ...onCanvas(d.canvasId) } : null)
  }

  // A piece on other canvases (D-302's session 3): a canvas and a piece that came over, not its own; once per canvas.
  const spotted = new Set<string>()
  for (const d of bundle.pieceSpots) {
    const piece = ids.piece(d.pieceId)
    const canvas = typeof d.canvasId === 'string' ? canvasIds.get(d.canvasId) : undefined
    const home = bundle.pieces.find((p) => p.id === d.pieceId)
    const homeCanvas = (home && typeof home.canvasId === 'string' && canvasIds.get(home.canvasId)) || MAIN
    const at = cleanSpot(d, now)
    const id = spotId(canvas ?? '', piece ?? '')
    if (!piece || !canvas || !cleanPieces.get(d.pieceId as string) || canvas === homeCanvas || !at || spotted.has(id)) {
      skipped++
      continue
    }
    spotted.add(id)
    writes.push([doc(col('pieceSpots'), id), { canvasId: canvas, pieceId: piece, ...at }])
  }

  // Cards written, with their home: a place needs its card here, on another plane than that.
  const homes = new Map<string, string>()
  for (const d of six) {
    const type = d.type as AnyType
    const fields = cleanCard(type, d, now)
    const on = ids.piece(d.pieceId)
    if (!fields || !on) {
      skipped++
      continue
    }
    // A package's members (D-239) that came over: of a type that holds cards.
    const members = typeCan(type, 'holds') && { memberIds: (Array.isArray(d.memberIds) ? (d.memberIds as unknown[]) : []).flatMap((m) => ids.card(m)?.id ?? []).slice(0, PACKAGE_MEMBERS_MAX) }
    writes.push([doc(col('cards'), cardIds.get(d.id)!.id), { ...fields, pieceId: on, ...members }])
    homes.set(cardIds.get(d.id)!.id, on)
  }

  for (const d of mine) {
    const fields = ownCard(d)
    const on = ids.piece(d.pieceId)
    if (!fields || !on) {
      skipped++
      continue
    }
    // What it holds (phase 4.1) by their new ids; one that didn't come over is let go.
    const held = (fields as { memberIds?: unknown }).memberIds
    const members = Array.isArray(held) && { memberIds: held.flatMap((m) => ids.card(m)?.id ?? []) }
    writes.push([doc(col('cards'), cardIds.get(d.id)!.id), { ...fields, ...members, pieceId: on }])
    homes.set(cardIds.get(d.id)!.id, on)
  }

  // A list's rows (phase 4.2): with their card's new id, cleaned against its type's list; one whose card didn't come
  // over, whose type has no list, or past what a card's list holds, is left out.
  const listed = new Map<string, number>()
  const rowIds = new Map<string, string>()
  for (const d of (bundle.items ?? []).filter((x) => x.list === OWN_LIST)) {
    const card = ids.card(d.cardId)
    const list = card ? ownTypes.get(card.type)?.lists.find((l) => l.key === OWN_LIST) : undefined
    const fields = card && cleanListRow(d, now, list)
    const held = listed.get(card?.id ?? '') ?? 0
    if (!card || !fields || held >= OWN_LIST_ROWS_MAX) {
      skipped++
      continue
    }
    listed.set(card.id, held + 1)
    const to = doc(col('items'))
    if (typeof d.id === 'string') rowIds.set(d.id, to.id)
    // Its match (D-538), by the card's new id; one to a card that didn't come over is let go.
    const ours = rowOurs(d) && ids.card(rowOurs(d))?.id
    writes.push([to, { cardId: card.id, ...fields, ...(ours ? { ours } : {}) }])
  }

  // The other planes a card is on (D-281): a plane that came over, not its home; once per plane. The id is fixed by the two.
  const placed = new Set<string>()
  for (const d of bundle.places) {
    const card = ids.card(d.cardId)
    const plane = ids.piece(d.planeId)
    const fields = cleanPlace(d, now)
    const id = placeId(plane ?? '', card?.id ?? '')
    const ok = card && card.type !== 'competitorFeature' && plane && homes.has(card.id) && homes.get(card.id) !== plane
    if (!ok || !fields || cleanPieces.get(d.planeId as string)?.kind !== 'plane' || placed.has(id)) {
      skipped++
      continue
    }
    placed.add(id)
    writes.push([doc(col('places'), id), { planeId: plane, cardId: card.id, type: card.type, ...fields }])
  }

  // What the rows of a type's list are matched to: a competitor's, or a type's like one (D-525); none for any other.
  const matchedBy = (type: string) => (ownTypes.get(type)?.lists.find((l) => l.matches) ?? matchedList(type))?.matches
  // An older file's matches, on its comparisons: in id order as the export read them (Firestore lists by id), so the
  // last is the one the app showed. What isn't an id names no card (ids.card finds nothing for it).
  const oldMatch = new Map<string, string>()
  for (const c of bundle.comparisons) oldMatch.set(c.competitorFeatureId as string, c.featureId as string)
  // A competitor's feature with no name is left out (firestore.rules' validItem refuses a blank one), and nothing
  // matches it.
  for (const d of bundle.competitorFeatures) {
    const owner = ids.card(d.competitorId)
    const fields = cleanCompetitorFeature(d, now)
    if (typeof fields.name !== 'string' || !fields.name.trim()) {
      cardIds.delete(d.id)
      skipped++
      continue
    }
    // Its match (D-538 phase 4 step 4.4), by the card's new id, of the type its competitor's list matches; else let go.
    // An older file's, kept on a comparison, as the move brought them over: the last naming it, in id order.
    const said = rowOurs(d) ?? oldMatch.get(d.id)
    const ours = said && ids.card(said)
    const matches = owner && matchedBy(owner.type)
    put(doc(col('competitorFeatures'), cardIds.get(d.id)!.id), owner && matches ? { competitorId: owner.id, ...fields, ...(ours && ours.type === matches && { ours: ours.id }) } : null)
  }

  // One per feature of ours and competitor, its id fixed by the two; an older file's match is on the row now.
  const compared = new Set<string>()
  for (const d of bundle.comparisons) {
    const feature = ids.card(d.featureId)
    const competitor = ids.card(d.competitorId)
    const id = comparisonId(feature?.id ?? '', competitor?.id ?? '')
    // Ours of a type another's list matches, theirs of a type whose list matches it (D-164).
    if (!feature || !competitor || matchedBy(competitor.type) !== feature.type || compared.has(id)) {
      skipped++
      continue
    }
    compared.add(id)
    writes.push([
      doc(col('comparisons'), id),
      { featureId: feature.id, competitorId: competitor.id, ...cleanComparison(d, now) },
    ])
  }

  // Links: both ends came over; no link to itself, no exact twin.
  const linked = new Set<string>()
  for (const d of bundle.edges) {
    const from = ids.card(d.fromId)
    const to = ids.card(d.toId)
    const fields = cleanEdge(d)
    const twin = `${from?.id}>${to?.id}>${fields?.kind}>${fields?.label ?? ''}`
    if (!from || !to || !fields || from.id === to.id || linked.has(twin)) {
      skipped++
      continue
    }
    linked.add(twin)
    writes.push([doc(col('edges')), { fromId: from.id, fromType: from.type, toId: to.id, toType: to.type, ...fields }])
  }

  // Evidence (D-137) on a customer, problem or idea, or on a card of a type of its own that can be tested (D-525).
  for (const d of bundle.evidence) {
    const on = ids.card(d.nodeId)
    const fields = cleanEvidence(d, now, ids)
    const ok = on && (ownTypes.get(on.type)?.abilities.status ?? typeCan(on.type, 'status'))
    put(doc(col('evidence')), ok && fields ? { nodeId: on.id, nodeType: on.type, ...fields } : null)
  }

  // Text (D-188): on the canvas, or on a plane that came over.
  for (const d of bundle.labels) {
    const fields = cleanLabel(d, now)
    const on = d.pieceId === CANVAS ? CANVAS : ids.piece(d.pieceId)
    // On the canvas: which one (D-302).
    put(doc(col('labels')), fields && on ? { ...fields, pieceId: on, ...(on === CANVAS ? onCanvas(d.canvasId) : {}) } : null)
  }

  // A matrix's or a table's cells (D-204, D-209): its piece came over; a row or column that's a card takes the card's new
  // id, a typed one keeps its own. The id is fixed by the three.
  const celled = new Set<string>()
  for (const d of bundle.cells) {
    const matrix = ids.piece(d.matrixId)
    // What a card unfolded into, `card~criterion` (D-249): the card's new id, the criterion's kept; a list's
    // row (D-499 phase 8) has its new one.
    const one = (v: string) => {
      const [card, sub] = v.split(SUB)
      return sub === undefined ? (ids.card(v)?.id ?? v) : subKey(ids.card(card)?.id ?? card, rowIds.get(sub) ?? sub)
    }
    const at = (v: unknown) => (typeof v === 'string' && v && v.length <= ID_MAX && !v.includes('/') ? one(v) : undefined)
    const row = at(d.row)
    const column = at(d.col)
    const id = cellKey(matrix ?? '', row ?? '', column ?? '')
    if (!matrix || !row || !column || celled.has(id)) {
      skipped++
      continue
    }
    celled.add(id)
    writes.push([doc(col('cells'), id), { matrixId: matrix, row, col: column, ...cleanCell(d, now) }])
  }

  // A kanban's tasks (D-251): their kanban came over, in one of its columns (else its first); the card they're for when
  // it came over too.
  for (const d of bundle.tasks) {
    const on = ids.piece(d.pieceId)
    const fields = cleanTask(d, now)
    const cols = cleanPieces.get(typeof d.pieceId === 'string' ? d.pieceId : '')?.kanban?.cols ?? []
    if (!on || !fields || !cols.length) {
      skipped++
      continue
    }
    const column = cols.some((c) => c.id === d.col) ? (d.col as string) : cols[0].id
    const card = ids.card(d.cardId)
    writes.push([doc(col('tasks')), { ...fields, pieceId: on, col: column, uid, ...(card && card.type !== 'competitorFeature' && { cardId: card.id, cardType: card.type }) }])
  }

  // Folders (D-415): yours now, in the folder they were in when it came over.
  for (const d of bundle.folders ?? []) {
    const fields = cleanFolder(d, now)
    const parent = folderIds.get(key(d.parent))
    put(doc(col('folders'), folderIds.get(d.id)!), fields && { ...fields, ...(parent && parent !== folderIds.get(d.id) && { parent }), uid })
  }

  // Documents (D-232): yours now, shared as they were, under the name of whoever added them. The summary first, as its
  // content's rule reads it.
  // Files (D-425): their bytes go up under the new ids first (storage.rules lets a member put a file before its summary),
  // then their summaries with the other documents. Where files aren't kept yet, they're left out.
  const files: Write[][] = []
  for (const d of bundle.documents.filter((x) => isFileKind(x.kind))) {
    const clean = filesAvailable ? cleanFileDocument(d, now, ids) : null
    const bytes = clean && bundle.files?.[clean.file]
    if (!clean || !bytes) {
      skipped++
      continue
    }
    const id = docIds.get(d.id)!
    const at = `workspaces/${wid}/documents/${id}`
    const path = `${at}/${clean.file.split('/').pop()}`
    const thumb = clean.thumb && bundle.files?.[clean.thumb]
    try {
      await putFile(path, bytes, clean.contentType)
      if (thumb) await putFile(`${at}/thumb.webp`, thumb, 'image/webp')
    } catch {
      skipped++
      continue
    }
    files.push([[doc(col('documents'), id), { ...clean.summary, path, ...(thumb && { thumbPath: `${at}/thumb.webp` }), uid, name: clean.summary.name ?? name }], ...(clean.body ? [[doc(col('documents'), id, 'content', 'body'), clean.body] as Write] : [])])
  }
  docWrites.push(...files)

  // Links (D-515): the summary, its preview picture uploaded first when the file holds one and files are kept.
  for (const d of bundle.documents.filter((x) => x.kind === 'link')) {
    const clean = cleanLinkDocument(d, now, ids)
    if (!clean) {
      skipped++
      continue
    }
    const id = docIds.get(d.id)!
    const bytes = filesAvailable && clean.thumb ? bundle.files?.[clean.thumb] : undefined
    const ext = clean.thumb?.split('.').pop()?.toLowerCase()
    const type = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : ext === 'gif' ? 'image/gif' : 'image/jpeg'
    let thumbPath: string | undefined
    if (bytes?.length) {
      const path = `workspaces/${wid}/documents/${id}/preview.${ext === 'jpg' || ext === 'jpeg' || !ext ? 'jpg' : ext}`
      thumbPath = await putFile(path, bytes, type).then(() => path, () => undefined)
    }
    // Its site's pictures over time (D-526): their files first, then the records with the summary, yours now as it is.
    const link = doc(col('documents'), id)
    const shots: (Shot & { id: string })[] = []
    const words: Write[] = []
    for (const s of filesAvailable ? clean.shots : []) {
      const ref = doc(collection(link, 'shots'))
      const { file, thumb, words: text, ...rest } = s
      const up = async (from: string, to: string) => {
        const path = `workspaces/${wid}/documents/${id}/${to}.${/\.(png|jpg)$/.exec(from)?.[1] ?? 'webp'}`
        const b = bundle.files?.[from]
        if (!b?.length) throw new Error('missing')
        await putFile(path, b, shotType(path))
        return path
      }
      try {
        const [path, small] = [await up(file, `shot-${ref.id}`), await up(thumb, `shot-${ref.id}-thumb`)]
        shots.push({ ...rest, id: ref.id, name: rest.name || name, uid, path, thumb: small })
        if (text) words.push([doc(ref, 'words', 'body'), { text }])
      } catch {
        skipped++
      }
    }
    const shot = newestShot(shots)
    docWrites.push([
      [link, { ...clean.summary, ...(thumbPath && { thumbPath }), ...(shot && { shot }), uid, name: clean.summary.name ?? name }],
      ...shots.map(({ id: sid, ...s }): Write => [doc(link, 'shots', sid), s]),
      ...words,
    ])
  }

  for (const d of bundle.documents.filter((x) => !isFileKind(x.kind) && x.kind !== 'link')) {
    const clean = cleanDocument(d, now, ids)
    if (!clean) {
      skipped++
      continue
    }
    const ref = doc(col('documents'), docIds.get(d.id)!)
    docWrites.push([
      [ref, { ...clean.summary, uid, name: clean.summary.name ?? name }],
      [doc(ref, 'content', 'body'), clean.body],
    ])
  }

  try {
    await commit(writes)
    for (let i = 0; i < docWrites.length; i += DOCUMENTS_PER_BATCH) await commit(docWrites.slice(i, i + DOCUMENTS_PER_BATCH).flat())
  } catch (err) {
    // Half a workspace is worse than none: the server takes it away again, its files too.
    await deleteWorkspace(wid).catch(noted('clearing away a workspace whose import failed'))
    throw err
  }
  return { workspaceId: wid, written: writes.length + docWrites.length, skipped }
}

// A file's bytes into Storage (D-425).
const putFile = (path: string, bytes: Uint8Array, contentType: string) => sendFile(path, bytes, contentType)

// One after another, as batches.ts cuts them (one batch while it fits, D-369): a later one may need what an earlier wrote.
// The workspace is born moved (createWorkspace): the six's cards go to `cards` and a competitor's features to `items`,
// turned by the move (cardMove.ts), the same ids. Cut first by own types (byOwnTypes), in order, so a type's doc still
// lands before or with its cards.
async function commit(writes: Write[]) {
  for (const part of byOwnTypes(writes.map(asMoved)))
    for (const batch of wholeBatches(part, ([, fields]) => docBytes(fields), (b, [ref, fields]) => b.set(ref, fields))) await batch.commit()
}

// Writes cut, in order, so each part holds cards of at most OWN_TYPES_PER_BATCH own types: each such card's rule reads
// its type (firestore.rules' `typeThere`), and a batch's rules may read only 20 documents.
function byOwnTypes(writes: Write[]): Write[][] {
  const parts: Write[][] = [[]]
  let types = new Set<string>()
  for (const w of writes) {
    const [ref, fields] = w
    const type = ref.parent.id === OWN_CARDS ? (fields as { type?: unknown }).type : undefined
    if (typeof type === 'string' && isOwnTypeId(type) && !types.has(type)) {
      if (types.size >= OWN_TYPES_PER_BATCH) {
        parts.push([])
        types = new Set()
      }
      types.add(type)
    }
    parts[parts.length - 1].push(w)
  }
  return parts.filter((p) => p.length)
}

function asMoved([ref, fields]: Write): Write {
  const coll = ref.parent.id
  const ws = ref.parent.parent
  if (!ws) return [ref, fields]
  if (coll === COMPETITOR_FEATURES) return [doc(collection(db(), ws.path, ITEMS), ref.id), toItemDoc(fields as Record<string, unknown>)]
  return [ref, fields]
}
