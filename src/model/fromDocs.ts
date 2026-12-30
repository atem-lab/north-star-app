// Firestore docs → the workspace's items, without Firebase or React (S3, D-312): the one conversion the live listeners
// (data/workspaceData.ts' `useWorkspaceData`, a step per memo) and the ops' `project` (src/ops/project.ts, all at once)
// both run, so a preview can never draw something the real write wouldn't.
//
// Every doc here is `{ ...data, id }`, as hooks.ts' useQuery gives it. What a step leaves out is not the app's (a card,
// label or thread without its space, a canvas without a name, a place or spot whose two ends aren't both there).
import { ALL_TYPES, CARD_COLLECTION, toCards, type AnyType, type Card, type CardDoc } from './cards'
import { withOwnTypes, type CardTypeDef } from './cardTypes'
import { isSixId, sixDef } from './packs/founder'
import { FEATURE_LIST, fromCardsDoc, fromItemDoc } from './cardMove'
import { isOwnTypeId, ownTypeDef, OWN_LIST, type CardTypeDoc, type ListRow } from './ownTypes'
import { canvasList, canvasOf, type Canvas, type Spot } from './canvases'
import type { WithId } from '../data/hooks'
import type { Piece, Thread } from '../data/model'
import type { Label } from './labels'
import type { InstalledBundle } from './installed'
import type { Place } from '../data/places'
import type { WorkspaceData } from '../data/workspaceData'

// A raw doc with its id.
export type RawDoc = Record<string, unknown> & { id: string }

// The workspace's collections the listeners read, by their Firestore names (documents are read apart: who may see one
// depends on who's signed in, documents.ts' useDocuments).
export const WS_COLLECTIONS = [
  'canvases',
  'pieceSpots',
  'pieces',
  'customers',
  'problems',
  'competitors',
  'ideas',
  'features',
  'packages',
  'labels',
  'cells',
  'evidence',
  'competitorFeatures',
  'comparisons',
  'edges',
  'threads',
  'tasks',
  'places',
  // Folders of documents (D-415).
  'folders',
  // A workspace's own card types and their cards (ownTypes.ts, D-502).
  'cardTypes',
  'cards',
  // A list's rows kept apart from their card, once its workspace is moved (D-499 step 2.5): a competitor's features.
  'items',
  // The bundles installed here (D-538, model/installed.ts).
  'bundles',
] as const
export type WsCollection = (typeof WS_COLLECTIONS)[number]
export type Docs = Record<WsCollection, RawDoc[]>

// The card type a card collection holds.
export const TYPE_OF_COLLECTION = Object.fromEntries(ALL_TYPES.map((t) => [CARD_COLLECTION[t], t])) as Record<string, AnyType>

// ---- One step each (the hook memoises them one by one).

export const canvasesFrom = (docs: RawDoc[]): Canvas[] => canvasList(docs as unknown as WithId<Omit<Canvas, 'id'>>[])

// Spots whose piece and canvas are both there.
export function spotsFrom(docs: RawDoc[], pieces: { id: string }[], canvases: Canvas[]): Spot[] {
  const ids = new Set(pieces.map((p) => p.id))
  const names = new Set(canvases.map((c) => c.id))
  return (docs as unknown as Spot[]).filter((s) => ids.has(s.pieceId) && names.has(s.canvasId))
}

// A piece on more than its own canvas (D-302's session 3) with them: the same object while it and they are the same.
const withCanvases = new WeakMap<object, { key: string; piece: WithId<Piece> }>()
function onCanvases(p: WithId<Piece>, canvases: string[]): WithId<Piece> {
  const key = canvases.join(' ')
  const was = withCanvases.get(p)
  if (was?.key === key) return was.piece
  const piece = { ...p, canvases }
  withCanvases.set(p, { key, piece })
  return piece
}

// Each piece says the canvases it's on when that's more than its own; the others stay the same objects.
export function piecesFrom(docs: RawDoc[], spots: Spot[]): WithId<Piece>[] {
  const pieces = docs as unknown as WithId<Piece>[]
  if (!spots.length) return pieces
  const on = new Map<string, Spot[]>()
  for (const s of spots) on.set(s.pieceId, [...(on.get(s.pieceId) ?? []), s])
  return pieces.map((p) => {
    const ss = on.get(p.id)?.filter((s) => s.canvasId !== canvasOf(p))
    return ss?.length ? onCanvases(p, [canvasOf(p), ...ss.sort((a, b) => a.createdAt - b.createdAt).map((s) => s.canvasId)]) : p
  })
}

// Every card collection's docs as cards, in the types' order (customers … features, packages; D-499), then the
// workspace's own types' cards (`own`: its types, ownTypesFrom). A `cards` doc of one of the six (a moved workspace,
// card-types.md §9 step 2.3) is read as it was in its own collection, through the move (cardMove.ts): one path,
// whichever way the workspace keeps them. A card in both places (a move stopped half way) is read once: the copy in
// `cards` wins. A card whose type isn't the pack's nor one of `own` is an `unknown type` card (cardTypes.ts), never
// left out nor thrown on: it can be given another type or deleted.
export function cardsFrom(byType: Record<AnyType, RawDoc[]>, inCards: RawDoc[] = [], own: readonly CardTypeDef[] = []): Card[] {
  const moved = new Map<AnyType, RawDoc[]>()
  const mine: RawDoc[] = []
  const pack = new Set<string>(ALL_TYPES)
  for (const d of inCards) {
    if (!pack.has(d.type as string)) mine.push(d)
    else {
      const { type, doc } = fromCardsDoc(d)
      moved.set(type, [...(moved.get(type) ?? []), { ...doc, id: d.id }])
    }
  }
  const inOne = new Set(inCards.map((d) => d.id))
  const kept = (ds: RawDoc[] | undefined) => (ds ?? []).filter((d) => !inOne.has(d.id))
  return withOwnTypes(own, () => [...ALL_TYPES.flatMap((t) => toCards(t, [...kept(byType[t]), ...(moved.get(t) ?? [])] as CardDoc[])), ...ownCardsFrom(mine)])
}

// The workspace's own types (D-502) as definitions, in the order they were made; one that can't be read (a crafted
// doc) is left out, so its cards read as `unknown type`. Pure: the same docs give the same list (the registry is told
// by the caller: data/workspaceData.ts for the workspace shown, `withTypesOf` for work on a copy).
const defsMade = new WeakMap<readonly RawDoc[], CardTypeDef[]>()
export function ownTypesFrom(docs: readonly RawDoc[]): CardTypeDef[] {
  const was = defsMade.get(docs)
  if (was) return was
  const defs = (docs as unknown as CardTypeDoc[])
    .filter((d) => d && (isOwnTypeId(d.id) || isSixId(d.id)) && typeof d.name === 'string')
    .sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0))
    .flatMap((d) => {
      try {
        // One of Test an idea's six as the workspace writes it (D-538 phase 4 step 4.3).
        return [isSixId(d.id) ? sixDef(d) : ownTypeDef(d)]
      } catch {
        return []
      }
    })
  defsMade.set(docs, defs)
  return defs
}

// `fn` run with a workspace's own types as the registry's (cardTypes.ts' `withOwnTypes`): work on a copy of a
// workspace (an op built on a projection, a check, the server agent) asks its types, never the ones shown.
export const withTypesOf = <T>(ws: { cardTypes?: readonly CardTypeDoc[] }, fn: () => T): T => withOwnTypes(ownTypesFrom((ws.cardTypes ?? []) as unknown as RawDoc[]), fn)

// Cards in `cards` of a type not in the pack: a workspace's own (`ct-…`), known or not; any other type isn't the app's.
const ownCardsFrom = (docs: RawDoc[]): Card[] => {
  const byType = new Map<string, CardDoc[]>()
  for (const d of docs as unknown as CardDoc[]) if (isOwnTypeId(d.type)) byType.set(d.type!, [...(byType.get(d.type!) ?? []), d])
  return [...byType].flatMap(([t, ds]) => toCards(t as AnyType, ds))
}

// Text always has a space (`pieceId`); a doc without one isn't the app's.
export const labelsFrom = (docs: RawDoc[]): Label[] => (docs as unknown as Label[]).filter((l) => l.pieceId)

// Comment threads each have a space (`planeId`); one without is skipped.
export const threadsFrom = (docs: RawDoc[]): WithId<Thread>[] => (docs as unknown as WithId<Thread>[]).filter((t) => t.planeId)

// Places whose plane and card are both there.
export function placesFrom(docs: RawDoc[], pieces: WithId<Piece>[], cards: Card[]): Place[] {
  const planes = new Set(pieces.filter((p) => p.kind === 'plane').map((p) => p.id))
  const ids = new Set(cards.map((c) => c.id))
  return (docs as unknown as Place[]).filter((p) => planes.has(p.planeId) && ids.has(p.cardId))
}

// A card on more than its home (D-281) with its planes: the same object while it and its planes are the same.
const withPlanes = new WeakMap<Card, { key: string; card: Card }>()
function planesOn(c: Card, planes: string[]): Card {
  const key = planes.join(' ')
  const was = withPlanes.get(c)
  if (was?.key === key) return was.card
  const card = { ...c, planes }
  withPlanes.set(c, { key, card })
  return card
}

// Each card says the planes it's on when that's more than its home (D-281); the others stay the same objects.
export function placedFrom(cards: Card[], places: Place[]): Card[] {
  if (!places.length) return cards
  const on = new Map<string, Place[]>()
  for (const p of places) on.set(p.cardId, [...(on.get(p.cardId) ?? []), p])
  return cards.map((c) => {
    const ps = on.get(c.id)?.filter((p) => p.planeId !== c.pieceId)
    return ps?.length ? planesOn(c, [c.pieceId, ...ps.sort((a, b) => a.createdAt - b.createdAt).map((p) => p.planeId)]) : c
  })
}

// A workspace's own types' list rows (phase 4.2): the `items` kept as `rows`, each with its card and a values map.
export function listRowsFrom(items: RawDoc[]): ListRow[] {
  return items.filter((d) => d.list === OWN_LIST && typeof d.cardId === 'string' && !!d.values && typeof d.values === 'object' && !Array.isArray(d.values)) as unknown as ListRow[]
}

// A competitor's features (D-499 step 2.5): those kept as before, then a moved workspace's `items` of that list, read
// back into the same shape. Each says the card of ours it matches (D-538 phase 4 step 4.4): its own `ours`, else the
// old comparison doc's `competitorFeatureId` pointing at it, until the move (step 5) brings those over.
export function featureRowsFrom(docs: RawDoc[], items: RawDoc[], comparisons: readonly RawDoc[] = []): RawDoc[] {
  const rows = items.filter((d) => d.list === FEATURE_LIST)
  const all = rows.length ? [...docs, ...rows.map((d) => ({ ...fromItemDoc(d), id: d.id }) as RawDoc)] : docs
  const old = new Map(comparisons.filter((c) => typeof c.competitorFeatureId === 'string').map((c) => [c.competitorFeatureId as string, c.featureId]))
  return old.size ? all.map((r) => (typeof r.ours === 'string' || !old.has(r.id) ? r : { ...r, ours: old.get(r.id) })) : all
}

// ---- All at once (the ops' project, tests): the same steps in the hook's order. `documents` pass through as given.
export function fromDocs(docs: Docs, documents: WorkspaceData['documents'] = []): WorkspaceData {
  const canvases = canvasesFrom(docs.canvases)
  const spots = spotsFrom(docs.pieceSpots, docs.pieces, canvases)
  const pieces = piecesFrom(docs.pieces, spots)
  const own = ownTypesFrom(docs.cardTypes ?? [])
  const cards = cardsFrom(Object.fromEntries(ALL_TYPES.map((t) => [t, docs[CARD_COLLECTION[t] as WsCollection]])) as Record<AnyType, RawDoc[]>, docs.cards ?? [], own)
  // Places are checked against the pieces as stored (the hook's `pieces.data`), not the ones with canvases.
  const places = placesFrom(docs.places, docs.pieces as unknown as WithId<Piece>[], cards)
  return {
    canvases,
    spots,
    pieces,
    cards: placedFrom(cards, places),
    cardTypes: (docs.cardTypes ?? []) as unknown as CardTypeDoc[],
    bundles: (docs.bundles ?? []) as unknown as InstalledBundle[],
    labels: labelsFrom(docs.labels),
    threads: threadsFrom(docs.threads),
    cells: docs.cells as unknown as WorkspaceData['cells'],
    evidence: docs.evidence as unknown as WorkspaceData['evidence'],
    competitorFeatures: featureRowsFrom(docs.competitorFeatures, docs.items ?? [], docs.comparisons ?? []) as unknown as WorkspaceData['competitorFeatures'],
    listRows: listRowsFrom(docs.items ?? []),
    comparisons: docs.comparisons as unknown as WorkspaceData['comparisons'],
    edges: docs.edges as unknown as WorkspaceData['edges'],
    documents,
    tasks: docs.tasks as unknown as WorkspaceData['tasks'],
    places,
    folders: (docs.folders ?? []) as unknown as WorkspaceData['folders'],
  }
}
