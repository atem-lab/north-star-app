// Plans checked before anything is written (S3, docs/specs/agent.md §5 R6): who may write, each write's shape (the
// cleaners in src/model/clean.ts, which mirror firestore.rules) and every reference a written doc makes (its plane,
// piece, canvas, card, link ends…), which the rules don't check. References are checked against the workspace as it
// would be after all the plans (so a thing made in the same batch counts, a thing deleted in it doesn't). Every error
// says how to put it right, for the model as much as for people.
//
// Only what the plans bring in is refused: the app never cleans up references to deleted things (D-141: a package's
// members, a matrix's hidden cards, a plane rule, a task's card, `stuckTo`), and old docs hold fields the cleaners would
// rewrite (a deck without columns, a step without an id, an untrimmed name). So each written doc is checked as it was
// too: a reference already dangling before isn't the plan's, and a field's shape counts only when the plan changed it.
import { USE_IDS } from '../model/shapes'
import { CARD_COLLECTION, CARD_TYPES, type AnyType } from '../model/cards'
import { matchedList, typeDef, typeCan, typesInOrder, typeWord } from '../model/cardTypes'
import { isOwnTypeId, listOf, matchedListOf, OWN_LIST, TYPE_TONES, ROW_NAME, type CardTypeDoc } from '../model/ownTypes'
import { isInstalled } from '../model/installed'
import { CANVAS } from '../model/labels'
import { MAIN } from '../model/canvases'
import { TYPE_OF_COLLECTION, WS_COLLECTIONS, type RawDoc } from '../model/fromDocs'
import { fromCardsDoc, toCardsDoc, type StoredCard } from '../model/cardMove'
import { isSixId } from '../model/packs/founder'
import { cleanCanvas, cleanCard, cleanCell, cleanComparison, cleanCompetitorFeature, cleanEdge, cleanEvidence, cleanLabel, cleanPiece, cleanPlace, cleanSpot, cleanTask, type Ids, type Raw } from '../model/clean'
import type { WorkspaceCtx } from '../data/wsStore'
import { docAt, toDocs, WriteError, writeTo, type DocStore } from './docs'
import { a } from './util'
import { DOC_COLLS, isDelete, type Coll, type OpActor, type OpError, type Plan, type Verdict, type Write } from './types'
import { NOTES_ID, NOTES_MAX, NOTES_ROLE } from '../model/notes'
import { DOC_LIMITS } from '../model/shapes'
import { AUTHOR_NAME_MAX, CANVAS_NAME_MAX, DESCRIPTION_MAX, WORKSPACE_NAME_KEPT_MAX, ID_MAX, OWN_TYPE_FIELDS_MAX, OWN_TYPES_PER_BATCH, OWN_LIST_FIELDS_MAX, PACKAGE_MEMBERS_MAX, TITLE_MAX } from '../model/limits'

const COLLS = new Set<string>([...WS_COLLECTIONS, 'workspace', ...DOC_COLLS])

// The agent notes' summary (S16, src/model/notes.ts): the fields and types it may hold; firestore.rules checks the same.
const NOTES_FIELDS: Record<string, (v: unknown) => boolean> = {
  kind: (v) => v === 'markdown',
  role: (v) => v === NOTES_ROLE,
  title: (v) => typeof v === 'string' && !!v.trim() && v.length <= DOC_LIMITS.title,
  excerpt: (v) => typeof v === 'string' && v.length <= DOC_LIMITS.excerpt,
  origin: (v) => v === 'assistant' || v === 'upload',
  uid: (v) => typeof v === 'string' && !!v && v.length <= ID_MAX,
  name: (v) => typeof v === 'string' && v.length <= AUTHOR_NAME_MAX,
  shared: (v) => v === true,
  contentType: (v) => v === 'text/markdown',
  size: (v) => Number.isInteger(v) && (v as number) >= 0,
  words: (v) => Number.isInteger(v) && (v as number) >= 0,
  createdAt: (v) => typeof v === 'number',
  updatedAt: (v) => typeof v === 'number',
}
const NOTES_NEEDED = ['kind', 'role', 'title', 'origin', 'uid', 'name', 'shared', 'size', 'createdAt', 'updatedAt']
// S17: an op's own markdown document (create_document); no role (only the notes have one), shared or not.
const DOC_OK: Record<string, (v: unknown) => boolean> = { ...Object.fromEntries(Object.entries(NOTES_FIELDS).filter(([k]) => k !== 'role')), shared: (v) => typeof v === 'boolean' }
const DOC_NEEDED = ['kind', 'title', 'origin', 'uid', 'name', 'shared', 'size', 'createdAt', 'updatedAt']

// Fields a cleaner leaves to the importer (references, who made it): checked here by type and as references instead.
export const KEPT: Record<string, Record<string, 'string' | 'number' | 'strings'>> = {
  card: { pieceId: 'string', memberIds: 'strings' },
  labels: { pieceId: 'string', canvasId: 'string' },
  pieces: { canvasId: 'string' },
  edges: { fromId: 'string', fromType: 'string', toId: 'string', toType: 'string' },
  evidence: { nodeId: 'string', nodeType: 'string' },
  competitorFeatures: { competitorId: 'string', ours: 'string' },
  comparisons: { featureId: 'string', competitorId: 'string', competitorFeatureId: 'string' },
  places: { planeId: 'string', cardId: 'string', type: 'string' },
  tasks: { pieceId: 'string', col: 'string', cardId: 'string', cardType: 'string', uid: 'string', assignee: 'string', assigneeName: 'string', givenAt: 'number', givenBy: 'string', learned: 'string', updatedAt: 'number' },
  cells: { matrixId: 'string', row: 'string', col: 'string' },
  canvases: { createdBy: 'string' },
  pieceSpots: { canvasId: 'string', pieceId: 'string' },
}

function same(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false
  if (Array.isArray(a) !== Array.isArray(b)) return false
  const ka = Object.keys(a)
  const kb = Object.keys(b)
  return ka.length === kb.length && ka.every((k) => same((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]))
}

const typeOk = (v: unknown, t: 'string' | 'number' | 'strings') =>
  t === 'string' ? typeof v === 'string' : t === 'number' ? typeof v === 'number' && Number.isFinite(v) : Array.isArray(v) && v.every((x) => typeof x === 'string')

// Where an undefined value hides (Firestore refuses them), as a dotted path; null when there's none.
function undefinedAt(v: unknown, path = ''): string | null {
  if (v === undefined) return path || '(the value)'
  if (v && typeof v === 'object' && !isDelete(v))
    for (const [k, x] of Object.entries(v)) {
      const at = undefinedAt(x, path ? `${path}.${k}` : k)
      if (at) return at
    }
  return null
}

// A piece's fields that name other things (cleanPiece asks the Ids for them).
const REF_FIELDS = new Set(['stuckTo', 'docId', 'matrix', 'table', 'kanban', 'timeline'])

// Read from the types, not named (check:kit's typeName): evidence backs a type with a status (D-137, D-525), a workspace's
// own as it would be after the plans; a competitor's
// features and their comparisons belong to the type holding the pack's matched list, or one like it, and match the type
// it names.
const tested = (type: AnyType, store: DocStore) => (isOwnTypeId(type) ? docAt(store, 'cardTypes', type)?.tested === true : typeCan(type, 'status'))
const listed = (type: AnyType, store: DocStore) => (isOwnTypeId(type) ? matchedListOf(docAt(store, 'cardTypes', type)?.role) : matchedList(type))
const OURS = () => typesInOrder().flatMap((t) => t.lists).find((l) => l.matches)!.matches!
const titleOf = (coll: Coll) => (coll === 'workspace' ? 'the workspace' : `${coll}/`)

export function validate(plans: Plan[], ws: WorkspaceCtx, actor: OpActor): Verdict {
  const errors: OpError[] = []
  const say = (op: string, message: string, fix: string) => errors.push({ op, message, fix })

  // Who: viewers read only (D-098). Their own documents and comments come with the ops that write them (S4+).
  if (actor.role === 'viewer') {
    for (const p of plans)
      say(p.op, 'viewers can only read this workspace', 'ask an owner to make you an editor (Settings → people); until then, only read and suggest')
    return { ok: false, errors }
  }

  // Handles: one id each across the batch.
  const handles = new Map<string, string>()
  for (const p of plans)
    for (const [h, id] of Object.entries(p.ids)) {
      const was = handles.get(h)
      if (was && was !== id) say(p.op, `the handle ${h} names two different new things`, `give each new thing its own handle ($a, $b, …)`)
      handles.set(h, id)
    }

  // Shapes, in order, on the docs as they'd be at that point.
  const start = toDocs(ws)
  const store = toDocs(ws)
  const written = new Map<string, { op: string; coll: Coll; id: string }>()
  // Own types whose cards the batch makes, retypes or deletes: each costs the batch, or its undo, one read of the type
  // in the rules (`typeThere`, `keepsType`), and a batch's rules read at most 20 documents.
  const ownTypes = new Set<string>()
  let pastBudget: string | null = null
  for (const p of plans) {
    for (const w of p.writes) {
      const bad = shapeOfWrite(w, ws, store, actor)
      if (bad) {
        say(p.op, bad.message, bad.fix)
        continue
      }
      const typeWas = w.coll === 'cards' ? docAt(store, 'cards', w.id)?.type : undefined
      try {
        writeTo(store, w)
      } catch (e) {
        if (!(e instanceof WriteError)) throw e
        say(p.op, `${titleOf(w.coll)}${w.coll === 'workspace' ? '' : w.id} isn't there to change`, `make it first (a set or a create op), or check the id`)
        continue
      }
      const typeNow = w.coll === 'cards' ? docAt(store, 'cards', w.id)?.type : undefined
      if (typeWas !== typeNow)
        for (const t of [typeWas, typeNow]) if (typeof t === 'string' && isOwnTypeId(t)) ownTypes.add(t)
      if (!pastBudget && ownTypes.size > OWN_TYPES_PER_BATCH) pastBudget = p.op
      written.set(`${w.coll}/${w.id}`, { op: p.op, coll: w.coll, id: w.id })
    }
  }
  if (pastBudget)
    say(
      pastBudget,
      `this makes, retypes or deletes cards of ${ownTypes.size} of the workspace's own types at once; one go takes at most ${OWN_TYPES_PER_BATCH}`,
      `make them in two goes: the cards of up to ${OWN_TYPES_PER_BATCH} own types first, the rest after`,
    )

  // What each written doc holds and points at, once all the plans are written.
  for (const { op, coll, id } of written.values()) {
    const d = docAt(store, coll, id)
    if (!d) continue
    const was = docAt(start, coll, id)
    const { problems, refs } = checkDoc(coll, d, store, ws)
    const before = was ? checkDoc(coll, was, start, ws) : null
    const old = new Set(before?.refs.map((m) => m.message))
    const oldShape = new Set(before?.problems.map((m) => m.message))
    // A field's shape: only when the plan changed it (every field of a new doc); the doc's as a whole, only when new.
    for (const m of problems) if (!was || (m.field ? !same(fieldOf(coll, was, m.field), fieldOf(coll, d, m.field)) : !oldShape.has(m.message))) say(op, `${titleOf(coll)}${id}: ${m.message}`, m.fix)
    for (const m of refs) if (!old.has(m.message)) say(op, `${titleOf(coll)}${id}: ${m.message}`, m.fix)
  }
  return errors.length ? { ok: false, errors } : { ok: true }
}

// A field of a doc as its problems name it: one of the six's cards in `cards` by the name its type's cleaner gives it
// (D-538 phase 4 step 4.5a: `regions`, `priority`… read from its values), or by its path in `values`.
function fieldOf(coll: Coll, d: RawDoc, field: string): unknown {
  if (coll !== 'cards' || !isSixId(d.type)) return d[field]
  if (field.startsWith('values.')) return (d.values as Record<string, unknown> | undefined)?.[field.slice(7)]
  return field in d ? d[field] : fromCardsDoc(d as StoredCard).doc[field]
}

// `field`: the field it's about, when it's one field's.
type Problem = { message: string; fix: string; field?: string }

function shapeOfWrite(w: Write, ws: WorkspaceCtx, store: DocStore, actor: OpActor): Problem | null {
  if (!COLLS.has(w.coll)) return { message: `there is no collection ${String(w.coll)}`, fix: `use one of: ${[...COLLS].join(', ')}` }
  if (typeof w.id !== 'string' || !w.id || w.id.includes('/') || w.id.length > 1500)
    return { message: `${String(w.id)} isn't an id`, fix: 'use the id the op gave it (ctx.newId()), without "/"' }
  const kinds = [w.set !== undefined, w.patch !== undefined, w.del === true].filter(Boolean).length
  if (w.merge && !w.set) return { message: `${w.coll}/${w.id}: merge goes with a set`, fix: 'use set with merge, or a patch' }
  if (kinds !== 1) return { message: `${w.coll}/${w.id}: a write is one of set, patch or del`, fix: 'split it into separate writes' }
  if (w.coll === 'threads') return { message: 'comments are not written by ops yet', fix: 'leave comments out of the batch for now' }
  if (w.coll === 'documents' || w.coll === 'docBodies') {
    if (w.id !== NOTES_ID) {
      // S17: a new markdown document of the person's own (create_document), made whole; never someone's existing one.
      if (!w.set || w.merge) return { message: `${w.coll}/${w.id}: a document is made whole (a set), never changed by an op`, fix: 'use create_document for a new document' }
      if (docAt(store, w.coll, w.id)) return { message: `${w.coll}/${w.id} is already there: ops only make new documents`, fix: 'use create_document, which makes a new one' }
      if (w.coll === 'documents' && w.set.uid !== actor.uid) return { message: 'a document an op makes is the person\'s own', fix: 'use create_document (its author is whoever acts)' }
    } else if (!w.set || w.merge) return { message: `${w.coll}/${w.id}: the agent notes are written whole (a set)`, fix: 'use update_notes' }
  }
  if (w.coll === 'workspace') {
    if (w.id !== ws.wid) return { message: `the workspace doc is ${ws.wid}, not ${w.id}`, fix: `use id ${ws.wid}` }
    if (!w.patch) return { message: 'the workspace doc is only ever patched', fix: 'patch its name or description' }
    const extra = Object.keys(w.patch).filter((k) => k !== 'name' && k !== 'description' && k !== 'uses')
    if (extra.length) return { message: `only the workspace's name, description and use cases can be changed, not ${extra.join(', ')}`, fix: 'patch only name, description or uses' }
    // Its use cases (D-530): the known ids, as firestore.rules' validUses takes them.
    const uses = w.patch.uses
    if (uses !== undefined && (!Array.isArray(uses) || uses.length > USE_IDS.length || uses.some((u) => !(USE_IDS as readonly unknown[]).includes(u))))
      return { message: `the use cases are a list of ${USE_IDS.join(', ')}`, fix: 'patch uses with those ids' }
  }
  const body = w.set ?? w.patch
  if (body) {
    if (typeof body !== 'object' || Array.isArray(body)) return { message: `${w.coll}/${w.id}: set and patch take an object`, fix: 'pass the fields as an object' }
    const at = undefinedAt(body)
    if (at) return { message: `${w.coll}/${w.id}: ${at} is undefined, which Firestore refuses`, fix: 'leave the field out; to take a field away, patch it with DELETE' }
    if (w.set && !w.merge) {
      const del = Object.entries(w.set).find(([, v]) => isDelete(v))
      if (del) return { message: `${w.coll}/${w.id}: DELETE (${del[0]}) only works in a patch or a set with merge`, fix: 'leave the field out of the set' }
    }
    if (w.set) {
      if ('id' in w.set) return { message: `${w.coll}/${w.id}: a doc doesn't hold its own id`, fix: 'take `id` out of the fields' }
    }
  }
  if (w.del && w.coll !== 'workspace' && !docAt(store, w.coll, w.id)) return { message: `${w.coll}/${w.id} isn't there to delete`, fix: 'check the id, or leave the delete out' }
  return null
}

// Kinds of the things a doc can point at, as the store holds them now.
function look(store: DocStore, ws: WorkspaceCtx) {
  const piece = (id: unknown) => (typeof id === 'string' ? docAt(store, 'pieces', id) : undefined)
  const cardType = (id: unknown): AnyType | undefined => {
    if (typeof id !== 'string') return undefined
    for (const [coll, t] of Object.entries(TYPE_OF_COLLECTION)) if (store.get(coll as Coll)?.has(id)) return t
    // A card of a workspace's own type (D-502) says its type.
    const own = store.get('cards')?.get(id)
    return own && typeof own.type === 'string' ? (own.type as AnyType) : undefined
  }
  const canvas = (id: unknown) => id === MAIN || (typeof id === 'string' && !!docAt(store, 'canvases', id))
  const docIds = new Set(ws.documents.map((d) => d.id))
  return { piece, cardType, canvas, doc: (id: unknown) => typeof id === 'string' && docIds.has(id) }
}

// The doc's shape (by its cleaner) and its references.
function checkDoc(coll: Coll, d: RawDoc, store: DocStore, ws: WorkspaceCtx): { problems: Problem[]; refs: Problem[] } {
  const problems: Problem[] = []
  const refs: Problem[] = []
  const has = look(store, ws)
  const ref = (message: string, fix: string) => refs.push({ message, fix })
  // One of the six's cards as every card is kept (D-538 phase 4 step 4.5a): checked as its own collection's doc was, by
  // its type's cleaner, what isn't a key it keeps (at the top or in `values`) refused first.
  const six = coll === 'cards' && isSixId(d.type)
  const raw = (six ? { ...fromCardsDoc(d as StoredCard).doc, id: d.id } : d) as Raw
  if (six) {
    const back = toCardsDoc(d.type as AnyType, raw as StoredCard)
    for (const k of Object.keys(d)) if (k !== 'id' && !(k in back)) problems.push({ field: k, message: `a ${typeWord(d.type as AnyType).toLowerCase()} has no ${k}`, fix: 'put its fields in values, its notes in body' })
    const kept = (back.values ?? {}) as Record<string, unknown>
    for (const k of Object.keys((d.values ?? {}) as object)) if (!(k in kept)) problems.push({ field: `values.${k}`, message: `a ${typeWord(d.type as AnyType).toLowerCase()} has no field ${k}`, fix: `its fields: ${typeDef(d.type as AnyType).fields.map((f) => f.key).join(', ') || 'none'}` })
  }
  // Ids a setup names that aren't there (cleanPiece asks through these).
  const missing: string[] = []
  const ids: Ids = {
    card: (old) => {
      if (old === undefined) return undefined
      const t = has.cardType(old)
      if (!t) missing.push(`card ${String(old)}`)
      return t ? { id: old as string, type: t } : undefined
    },
    piece: (old) => {
      if (old === undefined) return undefined
      if (has.piece(old)) return old as string
      missing.push(`piece ${String(old)}`)
      return undefined
    },
    doc: (old) => {
      if (old === undefined) return undefined
      if (has.doc(old)) return old as string
      missing.push(`document ${String(old)}`)
      return undefined
    },
  }
  const cardColl = TYPE_OF_COLLECTION[coll] ?? (six ? (d.type as AnyType) : undefined)
  let cleaned: Record<string, unknown> | null | undefined
  let kept: Record<string, 'string' | 'number' | 'strings'> = {}
  const now = 0
  if (cardColl) ((cleaned = cleanCard(cardColl, raw, now)), (kept = KEPT.card))
  else if (coll === 'labels') ((cleaned = cleanLabel(raw, now)), (kept = KEPT.labels))
  else if (coll === 'pieces') ((cleaned = cleanPiece(raw, now, ids)), (kept = KEPT.pieces))
  else if (coll === 'edges') ((cleaned = cleanEdge(raw)), (kept = KEPT.edges))
  else if (coll === 'evidence') {
    // The recording it's from may be someone's own, or gone (D-521): not this person's to see, the evidence still theirs to edit.
    cleaned = cleanEvidence(raw, now, { doc: (old) => (typeof old === 'string' ? old : undefined) })
    kept = KEPT.evidence
  }
  else if (coll === 'competitorFeatures') {
    ;((cleaned = cleanCompetitorFeature(raw, now)), (kept = KEPT.competitorFeatures))
    // Never blank: firestore.rules' items rule refuses it (validItem).
    if (typeof d.name !== 'string' || !d.name.trim()) problems.push({ field: 'name', message: "a competitor's feature needs a name, and this one is blank", fix: 'give it a name' })
  }
  else if (coll === 'comparisons') ((cleaned = cleanComparison(raw, now)), (kept = KEPT.comparisons))
  else if (coll === 'places') ((cleaned = cleanPlace(raw, now)), (kept = KEPT.places))
  else if (coll === 'tasks') ((cleaned = cleanTask(raw, now)), (kept = KEPT.tasks))
  else if (coll === 'cells') ((cleaned = cleanCell(raw, now)), (kept = KEPT.cells))
  else if (coll === 'canvases') {
    ;((cleaned = cleanCanvas(raw, now)), (kept = KEPT.canvases))
    // The cleaner puts a canvas that lost its order first (an import's file); an op says where it goes.
    if (typeof d.order !== 'number') problems.push({ field: 'order', message: 'a canvas needs an order (a number)', fix: 'put it after the others: the largest order + 1' })
  } else if (coll === 'pieceSpots') ((cleaned = cleanSpot(raw, now)), (kept = KEPT.pieceSpots))
  else if (coll === 'cards') {
    // A card of a workspace's own type (D-502): what every card has, a type the workspace knows, its values a map.
    // Its type one the workspace holds as it would be after the plans (a type made in the batch counts, a type only
    // shown or another workspace's doesn't), as create_card checks ctx.ws.cardTypes.
    if (!isOwnTypeId(d.type as string) || !docAt(store, 'cardTypes', d.type as string)) problems.push({ field: 'type', message: `${String(d.type)} isn't a card type of this workspace`, fix: 'make it first with create_card_type' })
    if (typeof d.title !== 'string' || typeof d.x !== 'number' || typeof d.y !== 'number') problems.push({ message: 'a card needs a title, x and y', fix: 'use create_card' })
    if (d.values !== undefined && (typeof d.values !== 'object' || Array.isArray(d.values) || Object.keys(d.values as object).length > OWN_TYPE_FIELDS_MAX)) problems.push({ field: 'values', message: 'values is a map of the type\'s fields', fix: 'name each field by its label' })
    // A type that holds cards (phase 4) keeps its members as a package does: a list of cards of the workspace.
    const holds = docAt(store, 'cardTypes', d.type as string)?.holds === true
    // A judged type (D-538) keeps its must-haves as a feature does: at most 8, as the rules say.
    const judged = docAt(store, 'cardTypes', d.type as string)?.judged === true
    const extra = Object.keys(d).filter((k) => !['id', 'type', 'pieceId', 'title', 'body', 'x', 'y', 'tags', 'folded', 'values', 'stageAt', 'createdAt', 'updatedAt', ...(holds ? ['memberIds', 'w', 'h'] : []), ...(judged ? ['criteria'] : [])].includes(k))
    if (extra.length) problems.push({ field: extra[0], message: `a card of the workspace's own type has no ${extra.join(', ')}`, fix: extra.includes('memberIds') ? 'switch on holds cards for its type first' : extra.includes('criteria') ? 'switch on judged for its type first' : 'put its fields in values' })
    if (judged && d.criteria !== undefined && (!Array.isArray(d.criteria) || d.criteria.length > 8)) problems.push({ field: 'criteria', message: 'criteria is a list of at most 8 must-haves', fix: 'keep the ones that matter' })
    if (holds && d.memberIds !== undefined && (!Array.isArray(d.memberIds) || d.memberIds.length > PACKAGE_MEMBERS_MAX)) problems.push({ field: 'memberIds', message: `memberIds is a list of at most ${PACKAGE_MEMBERS_MAX} card ids`, fix: 'hold fewer cards' })
    // Its frame (D-531): a size the rules take.
    for (const k of ['w', 'h']) if (holds && d[k] !== undefined && !(typeof d[k] === 'number' && (d[k] as number) > 0 && (d[k] as number) <= 100000)) problems.push({ field: k, message: `${k} is the frame's size, a number above 0`, fix: 'draw it again' })
  } else if (coll === 'items') {
    // A row of a list inside a workspace's own type's card (phase 4.2): its card one of a type with a list, a name.
    const v = d.values as Record<string, unknown> | undefined
    if (d.list !== OWN_LIST) problems.push({ field: 'list', message: "a row written by an op is a workspace's own type's list row", fix: 'use create_list_row' })
    if (!v || typeof v !== 'object' || Array.isArray(v) || typeof v[ROW_NAME] !== 'string' || !(v[ROW_NAME] as string).trim()) problems.push({ field: 'values', message: 'a row needs a name', fix: 'give it a name' })
    else if ((v[ROW_NAME] as string).length > TITLE_MAX) problems.push({ field: 'values', message: `a row's name is at most ${TITLE_MAX} characters`, fix: 'shorten it' })
    else if (Object.keys(v).length > OWN_LIST_FIELDS_MAX + 1) problems.push({ field: 'values', message: `a row holds its name and at most ${OWN_LIST_FIELDS_MAX} fields`, fix: 'keep the fields its list has' })
    const t = has.cardType(d.cardId)
    if (!t) ref(`its card ${String(d.cardId)} isn't a card in the workspace`, 'add the row to a card that is there')
    else {
      const type = docAt(store, 'cardTypes', t) as CardTypeDoc | undefined
      if (!type || !listOf(type)) ref(`its card ${String(d.cardId)} is of a type with no list inside`, 'switch on a list for its type first (update_card_type list)')
    }
  } else if (coll === 'cardTypes') {
    if (!isOwnTypeId(d.id) || typeof d.name !== 'string' || !TYPE_TONES.includes(String(d.tone))) problems.push({ message: 'a card type needs a ct- id, a name and one of the own colours', fix: 'use create_card_type' })
  } else if (coll === 'bundles') {
    if (!isInstalled(d)) problems.push({ message: 'a bundle installed says its version, its owner, the ids its types got, when and by whom', fix: 'use install_bundle' })
  }
  else if (coll === 'documents' && d.id !== NOTES_ID) {
    // S17: a markdown document an op made (create_document): the shape the app writes for an uploaded .md.
    for (const k of DOC_NEEDED) if (!(k in d)) problems.push({ field: k, message: `a document needs ${k}`, fix: 'use create_document' })
    for (const [k, v] of Object.entries(d)) {
      if (k === 'id') continue
      const ok = DOC_OK[k]
      if (!ok) problems.push({ field: k, message: `${k} isn't a field an op's document can have`, fix: `leave ${k} out` })
      else if (!ok(v)) problems.push({ field: k, message: `${k} has a value a document doesn't allow`, fix: 'use create_document' })
    }
  } else if (coll === 'docBodies' && d.id !== NOTES_ID) {
    const extra = Object.keys(d).filter((k) => k !== 'id' && k !== 'text')
    if (extra.length) problems.push({ field: extra[0], message: `a document's body holds only its text, not ${extra.join(', ')}`, fix: 'use create_document' })
    if (typeof d.text !== 'string' || d.text.length > DOC_LIMITS.text) problems.push({ field: 'text', message: `a document's text is at most ${DOC_LIMITS.text} characters`, fix: 'make it shorter' })
    if (!docAt(store, 'documents', String(d.id))) ref('the body has no document', 'write the documents/ summary in the same batch (create_document does)')
  } else if (coll === 'documents') {
    for (const k of NOTES_NEEDED) if (!(k in d)) problems.push({ field: k, message: `the agent notes need ${k}`, fix: 'use update_notes' })
    for (const [k, v] of Object.entries(d)) {
      if (k === 'id') continue
      const ok = NOTES_FIELDS[k]
      if (!ok) problems.push({ field: k, message: `${k} isn't a field the agent notes can have`, fix: `leave ${k} out` })
      else if (!ok(v)) problems.push({ field: k, message: `${k} has a value the agent notes don't allow`, fix: 'use update_notes' })
    }
  } else if (coll === 'docBodies') {
    const extra = Object.keys(d).filter((k) => k !== 'id' && k !== 'text')
    if (extra.length) problems.push({ field: extra[0], message: `the notes' body holds only its text, not ${extra.join(', ')}`, fix: 'use update_notes' })
    if (typeof d.text !== 'string' || d.text.length > NOTES_MAX) problems.push({ field: 'text', message: `the agent notes are text of at most ${NOTES_MAX} characters`, fix: 'shorten them: keep what matters for later chats' })
    if (!docAt(store, 'documents', String(d.id))) ref('the notes have no summary document', 'write the documents/ summary in the same batch (update_notes does)')
  } else if (coll === 'workspace') {
    if (typeof d.name !== 'string' || !d.name.trim() || d.name.length > WORKSPACE_NAME_KEPT_MAX) problems.push({ field: 'name', message: `the workspace needs a name (1–${WORKSPACE_NAME_KEPT_MAX} characters)`, fix: 'give it a name' })
    if (d.description !== undefined && (typeof d.description !== 'string' || d.description.length > DESCRIPTION_MAX))
      problems.push({ field: 'description', message: `the description is at most ${DESCRIPTION_MAX} characters`, fix: 'shorten it' })
  }

  if (cleaned === null && missing.length) {
    // What it points at is missing: that's the error (below), not its shape.
  } else if (cleaned === null) problems.push({ message: `isn't a valid ${coll === 'pieces' ? 'piece' : coll === 'canvases' ? 'canvas' : coll === 'pieceSpots' ? 'spot' : cardColl ?? coll.replace(/s$/, '')}`, fix: hintFor(coll, cardColl) })
  else if (cleaned) {
    for (const [k, v] of Object.entries(raw)) {
      if (k === 'id') continue
      if (k in kept) {
        if (!typeOk(v, kept[k])) problems.push({ field: k, message: `${k} must be ${kept[k] === 'strings' ? 'a list of strings' : `a ${kept[k]}`}`, fix: `set ${k} to the right type` })
        continue
      }
      // A field the cleaner dropped or rewrote because what it names is missing: the reference error says it.
      if (missing.length && REF_FIELDS.has(k)) continue
      if (!(k in cleaned)) problems.push({ field: k, message: `${k} isn't a field it can have, or its value is of the wrong type or not one it allows`, fix: `leave ${k} out, or give it a value of the right kind (${hintFor(coll, cardColl)})` })
      else if (!same(v, cleaned[k])) problems.push({ field: k, message: `${k} is too long, out of range or not one of the allowed values`, fix: `use what ${coll} allows for ${k}` })
    }
  }
  for (const m of missing) ref(`points at ${m}, which isn't in the workspace`, 'make it earlier in the batch, or use an id that exists (look it up with search or get)')

  // References the cleaners leave out.
  const plane = (id: unknown, what: string) => {
    const p = has.piece(id)
    if (!p) ref(`${what} ${String(id)} isn't a piece in the workspace`, 'use the id of an existing plane (or one made earlier in the batch)')
    else if (p.kind !== 'plane') ref(`${what} ${String(id)} is ${a(String(p.kind))}, not a plane`, 'put it on a plane')
  }
  const card = (id: unknown, type: unknown, what: string, only?: AnyType[]) => {
    const t = has.cardType(id)
    if (!t) return ref(`${what} ${String(id)} isn't a card in the workspace`, 'use the id of an existing card (or one made earlier in the batch)')
    if (type !== undefined && type !== t) ref(`${what} ${String(id)} is ${a(t)}, not ${a(String(type))}`, `say ${t}`)
    if (only && !only.includes(t)) ref(`${what} ${String(id)} is ${a(t)}; it must be ${a(only.join(' or '))}`, `use ${a(only.join(' or '))}`)
  }
  // A card that lists features: a competitor, or one of a type like it.
  const holder = (id: unknown) => {
    card(id, undefined, 'its competitor')
    const t = has.cardType(id)
    if (t && !listed(t, store)) ref(`its competitor ${String(id)} is ${a(t)}, which lists no features`, 'use a competitor, or a card of a type like one')
  }
  if (coll === 'cards') {
    plane(d.pieceId, 'its plane')
    if (Array.isArray(d.memberIds)) for (const m of d.memberIds) card(m, undefined, 'member')
  }
  // (One of the six's in `cards` is checked just above, once.)
  if (cardColl && coll !== 'cards') {
    plane(d.pieceId, 'its plane')
    if (Array.isArray(d.memberIds)) for (const m of d.memberIds) card(m, undefined, 'member')
  } else if (coll === 'labels') {
    if (d.pieceId !== CANVAS) plane(d.pieceId, 'its plane')
    if (d.canvasId !== undefined && !has.canvas(d.canvasId)) ref(`canvas ${String(d.canvasId)} isn't in the workspace`, 'use an existing canvas id (or leave canvasId out for the first)')
    if (d.canvasId !== undefined && d.pieceId !== CANVAS) ref('only text on the canvas has a canvasId (text on a plane goes with its plane)', 'leave canvasId out')
  } else if (coll === 'pieces') {
    if (d.canvasId !== undefined && !has.canvas(d.canvasId)) ref(`canvas ${String(d.canvasId)} isn't in the workspace`, 'use an existing canvas id (or leave canvasId out for the first)')
    if (d.stuckTo !== undefined) {
      const host = has.piece(d.stuckTo)
      const hosts = d.kind === 'timeline' ? ['kanban', 'plane'] : ['plane']
      if (host && !hosts.includes(String(host.kind))) ref(`${a(String(d.kind))} sticks to ${a(hosts.join(' or '))}, not ${a(String(host.kind))}`, 'stick it to a plane (a timeline to a deck or a plane)')
      if (d.stuckTo === d.id) ref("a piece can't stick to itself", 'stick it to another piece')
    }
  } else if (coll === 'pieceSpots') {
    const p = has.piece(d.pieceId)
    if (!p) ref(`piece ${String(d.pieceId)} isn't in the workspace`, 'use an existing piece id')
    if (!has.canvas(d.canvasId)) ref(`canvas ${String(d.canvasId)} isn't in the workspace`, 'use an existing canvas id')
    if (d.id !== `${String(d.canvasId)}_${String(d.pieceId)}`) ref(`a spot's id is <canvasId>_<pieceId>, not ${d.id}`, `use ${String(d.canvasId)}_${String(d.pieceId)}`)
  } else if (coll === 'edges') {
    card(d.fromId, d.fromType, 'its start')
    card(d.toId, d.toType, 'its end')
    if (d.fromId === d.toId) ref('a link joins two different cards', 'pick another card for one end')
  } else if (coll === 'evidence') {
    card(d.nodeId, d.nodeType, 'its card')
    const t = has.cardType(d.nodeId)
    if (t && !tested(t, store)) ref(`its card ${String(d.nodeId)} is of a type that isn't tested`, isOwnTypeId(t) ? 'switch on `tested` for its type first (update_card_type), or put it in its notes' : 'put evidence on a customer, problem or idea, or in its notes')
  }
  else if (coll === 'competitorFeatures') {
    holder(d.competitorId)
    // Its match (D-538 phase 4 step 4.4): a card of ours there.
    if (d.ours !== undefined) card(d.ours, OURS(), 'the feature of ours it matches')
  }
  else if (coll === 'items' && d.ours !== undefined) {
    // A row's match (D-538): a card there, of the type its list is compared with.
    const type = docAt(store, 'cardTypes', String(has.cardType(d.cardId))) as CardTypeDoc | undefined
    const to = type && listOf(type)?.compares
    if (!to) ref("its list isn't compared with a type", 'set what its list is compared with first (update_card_type list.compares)')
    else card(d.ours, to, 'the card it is matched to')
  }
  else if (coll === 'comparisons') {
    card(d.featureId, OURS(), 'its feature')
    holder(d.competitorId)
    if (d.competitorFeatureId !== undefined && !docAt(store, 'competitorFeatures', String(d.competitorFeatureId)))
      ref(`competitor feature ${String(d.competitorFeatureId)} isn't in the workspace`, 'use an existing competitor feature id')
  } else if (coll === 'places') {
    plane(d.planeId, 'its plane')
    card(d.cardId, d.type, 'its card')
    if (d.id !== `${String(d.planeId)}_${String(d.cardId)}`) ref(`a place's id is <planeId>_<cardId>, not ${d.id}`, `use ${String(d.planeId)}_${String(d.cardId)}`)
    const home = has.cardType(d.cardId) && (docAt(store, 'cards', String(d.cardId)) ?? docAt(store, CARD_COLLECTION[has.cardType(d.cardId)!] as Coll, String(d.cardId)))
    if (home && home.pieceId === d.planeId) ref('the card is already at home on that plane', 'leave the place out')
  } else if (coll === 'tasks') {
    const p = has.piece(d.pieceId)
    if (!p) ref(`deck ${String(d.pieceId)} isn't in the workspace`, 'use an existing deck id (or one made earlier in the batch)')
    else if (p.kind !== 'kanban') ref(`${String(d.pieceId)} is ${a(String(p.kind))}, not a deck`, 'put the task on a deck')
    if (d.cardId !== undefined) card(d.cardId, d.cardType, 'its card')
  } else if (coll === 'cells') {
    const p = has.piece(d.matrixId)
    if (!p) ref(`matrix ${String(d.matrixId)} isn't in the workspace`, 'use an existing matrix or table id')
    else if (p.kind !== 'matrix' && p.kind !== 'table') ref(`${String(d.matrixId)} is ${a(String(p.kind))}, not a matrix or table`, 'use a matrix or table id')
  }
  return { problems, refs }
}

function hintFor(coll: Coll, type?: AnyType): string {
  if (type) return `a card needs x and y (numbers) and a ${typeDef(type).titleKey}; ${CARD_TYPES.join(', ')} and package each have their own fields`
  switch (coll) {
    case 'labels':
      return 'text needs x and y; a section also w and h'
    case 'pieces':
      return 'a piece needs a kind (plane, matrix, table, documents, document, kanban, timeline), x, y, w and h (sizes > 0)'
    case 'edges':
      return 'a link needs a kind'
    case 'evidence':
      return 'evidence needs text, a kind (interview, quote, data, observation, link) and a stance (supports, contradicts)'
    case 'places':
      return 'a place needs x and y'
    case 'canvases':
      return `a canvas needs a name (1–${CANVAS_NAME_MAX} characters) and an order`
    case 'pieceSpots':
      return 'a spot needs x and y in canvas px'
    case 'tasks':
      return 'a task needs a title and an order (a number)'
    default:
      return 'see src/model/clean.ts for the fields it takes'
  }
}
