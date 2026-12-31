// Everything in one workspace, live. Loaded once by the workspace layout (D-036): the canvas's pieces (D-176), the
// cards on its planes (D-187), the text written anywhere (D-188), the matrices' cells (D-204), what hangs off the cards,
// the comment threads and the documents you may see.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { type Card, type CardFields } from './cards'
import type { Folder } from './folders'
import type { WithId } from './hooks'
import { useDoc, useRanged, useWorkspaceCollection } from './hooks'
import { collection, documentId, endBefore, orderBy, query, startAt } from './backend/firestore'
import { db } from './store'
import { fetchCount } from './reads'
import { useRestHeld } from '../state/whole'
import type { Label } from './labels'
import type { Cell } from './matrix'
import type { Edge } from './edges'
import type { Evidence } from './evidence'
import type { Comparison, CompetitorFeature } from './competitorFeatures'
import type { Piece, Thread, Workspace } from './model'
import { useAuth } from './auth'
import { useDocuments, type Doc } from './documents'
import type { Task } from './tasks'
import type { Place } from './places'
import type { Canvas, Spot } from './canvases'
import { OWN_CARDS, type CardTypeDoc, type ListRow } from '../model/ownTypes'
import { forgetOwnTypes, showOwnTypes, type CardTypeDef } from '../model/cardTypes'
import { founderPack } from '../model/packs/founder'
import { sixShown, usesOf } from '../model/uses'
import type { InstalledBundle } from '../model/installed'
import { showCurrency } from '../model/values'
import { ITEMS } from '../model/cardMove'
import { canvasesFrom, cardsFrom, featureRowsFrom, labelsFrom, listRowsFrom, ownTypesFrom, piecesFrom, placedFrom, placesFrom, spotsFrom, threadsFrom, type RawDoc } from '../model/fromDocs'

export type WorkspaceData = {
  // The workspace's canvases in order, `main` first even without its doc (D-302).
  canvases: Canvas[]
  // Every piece, on every canvas (`canvasId`, D-302): what's drawn filters them to the one shown (`piecesOn`). One on
  // more than its own says them all (`canvases`, D-302's session 3).
  pieces: WithId<Piece>[]
  // Pieces on canvases besides their own (D-302's session 3); one whose piece or canvas is gone is skipped.
  spots: Spot[]
  cards: Card[]
  // The workspace's own card types as stored (`cardTypes/`, D-502); the registry holds the shown workspace's as types.
  cardTypes?: CardTypeDoc[]
  // The bundles installed here (D-538, model/installed.ts), with the rest: nothing on the canvas waits for them.
  bundles?: InstalledBundle[]
  // Text always has a space (`pieceId`); a doc without one isn't the app's and is skipped.
  labels: Label[]
  // Comment threads (D-192), each in a space (`planeId`); one without is skipped.
  threads: WithId<Thread>[]
  // Every matrix's cells (D-204).
  cells: Cell[]
  // What was learned about a card (D-137) and a competitor's features (D-164): counted on the cards (D-205).
  evidence: Evidence[]
  competitorFeatures: CompetitorFeature[]
  // A workspace's own types' list rows (phase 4.2), kept in `items` beside a competitor's features.
  listRows?: ListRow[]
  // Which of a competitor's features matches one of ours (D-221).
  comparisons: Comparison[]
  // Links between cards (D-207).
  edges: Edge[]
  // The documents you may see (D-232): the shared ones and your own, newest first. Summaries only.
  documents: WithId<Doc>[]
  // Every kanban's tasks (D-251).
  tasks: Task[]
  // Folders of documents (D-415).
  folders: WithId<Folder>[]
  // Cards on planes besides their home (D-281); one whose card or plane is gone is skipped.
  places: Place[]
}

type CardDoc = { pieceId?: string; title?: string; name?: string; x?: number; y?: number } & CardFields

// The list from before while it holds the same things in the same order: a list made again from unchanged parts (cards
// when only places changed, places when only cards did) doesn't draw anything again.
function useSame<T>(list: T[]): T[] {
  const kept = useRef(list)
  const was = kept.current
  if (was !== list && (was.length !== list.length || list.some((x, i) => x !== was[i]))) kept.current = list
  return kept.current
}

// The workspace's own types are what the screen asks (cardTypes.ts' registry): this workspace's whole list, told
// before anything under it draws (a type renamed is drawn renamed in the same pass), replacing what it told before;
// forgotten when it closes, so the next workspace never sees them. Told again after a mount (dev mounts twice).
// With them, which of Test an idea's six it shows (model/uses.ts' sixShown): those it holds, those with cards.
function useShownTypes(defs: readonly CardTypeDef[], docs: readonly { id: string }[], uses: unknown, cards: readonly { type?: unknown }[]) {
  const me = useRef({}).current
  const here = [...docs.map((d) => d.id), ...cards.map((c) => String(c.type))]
  const key = [...usesOf({ uses }), '|', ...new Set(here)].sort().join(' ')
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the key says all the set is made from
  const six = useMemo(() => sixShown(usesOf({ uses }), new Set(here), founderPack()), [key])
  showOwnTypes(defs, me, six)
  useLayoutEffect(() => {
    showOwnTypes(defs, me, six)
  }, [defs, me, six])
  useLayoutEffect(() => () => forgetOwnTypes(me), [me])
}

// A big collection is read in stretches of ids (hooks.ts `useRanged`), each about this many documents: an answer
// that size is a short piece of work for the page (D-458, measured: the page never held still over 80 ms), where
// thousands in one answer hold it for half a second. A small collection is one stretch, as before.
const STRETCH = 300
const STRETCHES_MAX = 8
const NO_CUTS: string[] = []
// Ids made by Firestore begin with any of these alike, so cuts spread evenly over them make stretches about as big as
// each other.
const ID_STARTS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
function cutsFor(count: number): string[] {
  const k = Math.min(STRETCHES_MAX, Math.ceil(count / STRETCH))
  return k <= 1 ? NO_CUTS : Array.from({ length: k - 1 }, (_, i) => ID_STARTS[Math.round(((i + 1) * ID_STARTS.length) / k)])
}
const END = '\uf8ff'

type Cuts = { cells: string[]; evidence: string[]; competitorFeatures: string[]; comparisons: string[] }
const ONE_EACH: Cuts = { cells: NO_CUTS, evidence: NO_CUTS, competitorFeatures: NO_CUTS, comparisons: NO_CUTS }

// How the second tier's collections are cut, from how many documents each holds (the server counts them: four small
// reads and one for each matrix or table, at once). A cell's id begins with its matrix's (`matrix_row_col`), so its
// stretches are cut inside each matrix or table, by how its row's key begins. What lies before, between and after the
// cuts is always asked for too (hooks.ts), so nothing is left out whatever the counts were. Null until counted; when
// counting fails, one stretch each, as it was before.
function useCuts(wid: string, on: boolean, lenses: readonly string[], rows: string): Cuts | null {
  const [cuts, setCuts] = useState<{ of: string; cuts: Cuts } | null>(null)
  const of = `${wid}|${lenses.join(',')}`
  useEffect(() => {
    if (!on) return
    // Counted once for a workspace: a matrix made later starts empty and needs no cut.
    if (cuts) return
    let here = true
    const col = (name: string) => collection(db(), 'workspaces', wid, name)
    const count = (name: string) => fetchCount(col(name), `${wid}/${name}`)
    const inLens = (m: string) => fetchCount(query(col('cells'), orderBy(documentId()), startAt(`${m}_`), endBefore(`${m}_${END}`)), `${wid}/cells of a matrix`)
    Promise.all([count('evidence'), count(rows), count('comparisons'), Promise.all(lenses.map(inLens))]).then(
      ([evidence, competitorFeatures, comparisons, perLens]) => {
        if (!here) return
        const big = perLens.reduce((a, b) => a + b, 0) > STRETCH
        const cells = big ? lenses.flatMap((m, i) => (perLens[i] ? [`${m}_`, ...cutsFor(perLens[i]).map((c) => `${m}_${c}`), `${m}_${END}`] : [])) : NO_CUTS
        setCuts({ of, cuts: { cells, evidence: cutsFor(evidence), competitorFeatures: cutsFor(competitorFeatures), comparisons: cutsFor(comparisons) } })
      },
      () => here && setCuts({ of, cuts: ONE_EACH }),
    )
    return () => void (here = false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wid, on])
  return cuts?.cuts ?? null
}

// A workspace opens in two tiers (D-458, docs/specs/loads.md):
// - the frame: what the canvas can't be drawn without (pieces, canvases, spots, the cards, text, places, links, tasks,
//   threads, document summaries). `isLoading` is these, and the curtain waits for them only.
// - the fill: drawn on the canvas but big and not what it stands on (matrix cells, evidence, competitors' features,
//   comparisons), and folders (only the Docs place reads them). Asked for once the frame has answered: listeners
//   started together answer together, so asked for with the frame they would hold it back (measured: a big
//   workspace's frame is there in 0.24 s, with the cells in 4.4 s).
// `whole`: both tiers here. Nothing writes before that (state/whole.ts).
export function useWorkspaceData(wid: string): { data: WorkspaceData; isLoading: boolean; whole: boolean; error: Error | null } {
  const pieces = useWorkspaceCollection<Piece>(wid, 'pieces')
  const canvasDocs = useWorkspaceCollection<Omit<Canvas, 'id'>>(wid, 'canvases')
  // Each step is src/model/fromDocs.ts' (the ops' project runs the same ones, S3).
  const canvases = useMemo(() => canvasesFrom(canvasDocs.data as RawDoc[]), [canvasDocs.data])
  const spotDocs = useWorkspaceCollection<Omit<Spot, 'id'>>(wid, 'pieceSpots')
  const spots = useSame(useMemo(() => spotsFrom(spotDocs.data as RawDoc[], pieces.data, canvases), [spotDocs.data, pieces.data, canvases]))
  // Each piece says the canvases it's on when that's more than its own; the others stay the same objects.
  const shared = useSame(useMemo(() => piecesFrom(pieces.data as unknown as RawDoc[], spots), [pieces.data, spots]))
  // A workspace's own types and their cards (D-502): the types read first, so their cards are known when drawn.
  const typeDocs = useWorkspaceCollection<Record<string, unknown>>(wid, 'cardTypes')
  const ownCards = useWorkspaceCollection<CardDoc>(wid, OWN_CARDS)
  const ownTypes = ownTypesFrom(typeDocs.data as RawDoc[])
  const wsDoc = useDoc<Workspace>(`workspaces/${wid}`)
  useShownTypes(ownTypes, typeDocs.data as { id: string }[], wsDoc.data?.uses, ownCards.data as { type?: unknown }[])
  // What its money fields count in (D-536), told before anything under it draws, as its types are.
  showCurrency(wsDoc.data?.currency)
  const labelDocs = useWorkspaceCollection<Omit<Label, 'id'>>(wid, 'labels')
  const labels = useSame(useMemo(() => labelsFrom(labelDocs.data as RawDoc[]), [labelDocs.data]))
  const edges = useWorkspaceCollection<Omit<Edge, 'id'>>(wid, 'edges')
  const threadDocs = useWorkspaceCollection<Thread>(wid, 'threads')
  const tasks = useWorkspaceCollection<Omit<Task, 'id'>>(wid, 'tasks')
  const placeDocs = useWorkspaceCollection<Omit<Place, 'id'>>(wid, 'places')
  const { user } = useAuth()
  const documents = useDocuments(wid, user?.id)
  const frame = [canvasDocs, spotDocs, pieces, typeDocs, ownCards, labelDocs, placeDocs, edges, threadDocs, tasks, documents]
  const framed = !frame.some((l) => l.isLoading)
  // (A flow may hold the rest back, dev only: state/whole.ts.)
  const held = useRestHeld()
  const rest = framed && !held
  const lenses = useMemo(() => pieces.data.filter((p) => p.kind === 'matrix' || p.kind === 'table').map((p) => p.id), [pieces.data]) // kit-ok: which pieces have cells, to cut their ids; not a view telling kinds apart
  // A competitor's features: kept in `items` (D-499 step 2.5).
  const cuts = useCuts(wid, rest, lenses, ITEMS)
  const cut = rest && !!cuts
  const cells = useRanged<Cell>(wid, 'cells', cuts?.cells ?? NO_CUTS, cut)
  const evidence = useRanged<Omit<Evidence, 'id'>>(wid, 'evidence', cuts?.evidence ?? NO_CUTS, cut)
  const rowDocs = useRanged<Record<string, unknown>>(wid, ITEMS, cuts?.competitorFeatures ?? NO_CUTS, cut)
  const comparisons = useRanged<Omit<Comparison, 'id'>>(wid, 'comparisons', cuts?.comparisons ?? NO_CUTS, cut)
  // Each with the card of ours it matches, its own or an old comparison's (D-538 phase 4 step 4.4).
  const rows = useMemo(() => featureRowsFrom([], rowDocs.data as RawDoc[], comparisons.data as unknown as RawDoc[]) as unknown as WithId<Omit<CompetitorFeature, 'id'>>[], [rowDocs.data, comparisons.data])
  const competitorFeatures = { ...rowDocs, data: rows }
  const listRows = useMemo(() => listRowsFrom(rowDocs.data as RawDoc[]), [rowDocs.data])
  const folders = useRanged<Folder>(wid, 'folders', NO_CUTS, rest)
  const bundles = useRanged<Omit<InstalledBundle, 'id'>>(wid, 'bundles', NO_CUTS, rest)
  const fill = [cells, evidence, competitorFeatures, comparisons, folders, bundles]
  const threads = useSame(useMemo(() => threadsFrom(threadDocs.data as unknown as RawDoc[]), [threadDocs.data]))
  const cards = useMemo(
    () =>
      // Every card is in `cards` (D-499's move): the six's read back through the move, own types' as they are.
      cardsFrom(ownCards.data as RawDoc[], ownTypes),
    [ownCards.data, ownTypes],
  )
  const places = useSame(useMemo(() => placesFrom(placeDocs.data as RawDoc[], pieces.data, cards), [placeDocs.data, pieces.data, cards]))
  // Each card says the planes it's on when that's more than its home (D-281); the others stay the same objects.
  const placed = useSame(useMemo(() => placedFrom(cards, places), [cards, places]))
  // The canvas shows once the frame has answered (links, tasks and threads with it, so they don't pop in after it); the
  // fill follows, and nothing writes until it is here too (`whole`), so a delete in the first moments sees what hangs
  // off a card. Any listener's error is the workspace's.
  const all = [...frame, ...fill]
  // The same object while nothing in it changed (the workspace's context is built from it).
  const data = useMemo(
    () => ({ canvases, spots, pieces: shared, cards: placed, cardTypes: typeDocs.data as unknown as CardTypeDoc[], labels, threads, cells: cells.data, evidence: evidence.data, competitorFeatures: competitorFeatures.data, listRows, comparisons: comparisons.data, edges: edges.data, documents: documents.data, tasks: tasks.data, places, folders: folders.data, bundles: bundles.data as InstalledBundle[] }),
    [folders.data, bundles.data, canvases, spots, shared, placed, typeDocs.data, labels, threads, cells.data, evidence.data, competitorFeatures.data, listRows, comparisons.data, edges.data, documents.data, tasks.data, places],
  )
  return {
    data,
    isLoading: !framed,
    whole: framed && !fill.some((l) => l.isLoading),
    error: all.find((l) => l.error)?.error ?? null,
  }
}
