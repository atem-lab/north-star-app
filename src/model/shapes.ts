// The fixed lists and limits the rules check, without Firebase (S3, D-312): what the cleaners (clean.ts) and the ops'
// validate need. The data/ files that owned them re-export them under the same names.

// competitorFeatures.ts
// A feature matched to a competitor (D-164): one per pair.
export const comparisonId = (featureId: string, competitorId: string) => `${featureId}_${competitorId}`
// Every match of a competitor's feature row to a card of ours (D-538 phase 4 step 4.4: each row's `ours`, an old
// comparison's read into it): the feature of ours, the competitor and their row.
export type FeatureMatch = { featureId: string; competitorId: string; rowId: string }
// Several rows of one competitor may match one of ours: the pair once (the first row), for what a pair is (a cell).
export function featureMatches(rows: readonly { id: string; competitorId: string; ours?: string }[]): FeatureMatch[] {
  const seen = new Set<string>()
  return rows.flatMap((f) => {
    if (!f.ours || seen.has(comparisonId(f.ours, f.competitorId))) return []
    seen.add(comparisonId(f.ours, f.competitorId))
    return [{ featureId: f.ours, competitorId: f.competitorId, rowId: f.id }]
  })
}
export const AVAILABILITIES = ['free', 'paid', 'enterprise', 'beta'] as const
export type Availability = (typeof AVAILABILITIES)[number]
export type CriterionScore = 'met' | 'part' | 'no'
export const CRITERION_SCORES: CriterionScore[] = ['met', 'part', 'no']

// documents.ts
// `link` (D-515): an address with what the site says of itself, read by the server (`lookLink`).
// `file` (D-529, media.md §10 O2): an Office document (Word, Excel, PowerPoint and the like), kept as it is, never shown.
export const DOC_KINDS = ['markdown', 'image', 'pdf', 'report', 'link', 'audio', 'file'] as const
export type DocKind = (typeof DOC_KINDS)[number]
export const DOC_COLS = ['kind', 'title', 'by', 'size', 'added'] as const
export type DocCol = (typeof DOC_COLS)[number]
// firestore.rules checks these.
// The kinds whose bytes are a file in Storage, and the types each takes (firestore.rules, storage.rules).
export const FILE_TYPES = {
  image: ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/svg+xml'],
  pdf: ['application/pdf'],
  // A recording (D-519).
  audio: ['audio/mp4', 'audio/mpeg', 'audio/wav', 'audio/webm', 'audio/ogg'],
  // An Office document (D-529): Word, Excel, PowerPoint, their open and Apple twins, and a CSV.
  file: [
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/msword',
    'application/vnd.ms-excel',
    'application/vnd.ms-powerpoint',
    'application/vnd.oasis.opendocument.text',
    'application/vnd.oasis.opendocument.spreadsheet',
    'application/vnd.oasis.opendocument.presentation',
    'application/vnd.apple.pages',
    'application/vnd.apple.numbers',
    'application/vnd.apple.keynote',
    'text/csv',
  ],
} as const
export type FileKind = keyof typeof FILE_TYPES
export const isFileKind = (kind: unknown): kind is FileKind => typeof kind === 'string' && Object.hasOwn(FILE_TYPES, kind)
export const DOC_LIMITS = { title: 300, excerpt: 400, text: 900_000 }

// evidence.ts
export const EVIDENCE_KINDS = ['interview', 'quote', 'data', 'observation', 'link'] as const
export type EvidenceKind = (typeof EVIDENCE_KINDS)[number]

// matrix.ts
// What a card can unfold into; only a feature's criteria for now (later its parts, a competitor's features).
export const UNFOLDS = ['criteria', 'list'] as const
export type Unfold = (typeof UNFOLDS)[number]
export const TONES = ['dim', 'fg', 'cyan', 'yellow', 'magenta', 'green', 'blue'] as const
export type Tone = (typeof TONES)[number]
export const CELL_KINDS = ['scale', 'number', 'text'] as const
export type CellKind = (typeof CELL_KINDS)[number]
export const TOTALS_AT = ['head', 'end', 'both'] as const
export type TotalsAt = (typeof TOTALS_AT)[number]
export const TOTALS_AS = ['squares', 'number', 'bar'] as const
export type TotalsAs = (typeof TOTALS_AS)[number]
// What a workspace is for (D-530): its use cases' ids, as firestore.rules' validUses takes them; their words in model/uses.ts.
export const USE_IDS = ['idea', 'build', 'learn', 'sell'] as const
export type UseId = (typeof USE_IDS)[number]
export const CONFIDENCES = ['documented', 'inferred', 'guess'] as const
export type Confidence = (typeof CONFIDENCES)[number]

// table.ts
// A card's own fields, shown as they are.
export const FIELDS = ['type', 'plane', 'status', 'tags', 'regions', 'priority', 'impact', 'effort', 'evidence'] as const
export type Field = (typeof FIELDS)[number]
export const OWN_KINDS = ['scale', 'number', 'text', 'check'] as const
export type OwnKind = (typeof OWN_KINDS)[number]
// How narrow and how wide a column may be dragged, in the table's px.
export const COL_W = { min: 48, max: 640 }

// tasks.ts
// The cards' fields a kanban's columns can come from (D-268): never type (dragging doesn't change a card's type).
export const CARD_FIELDS = ['status', 'impact', 'effort', 'priority'] as const
export type CardField = (typeof CARD_FIELDS)[number]

// Value lists named once (D-399): the cleaners, the ops' argument schemas and the views read them here.
// Evidence: for or against what it's about.
export const STANCES = ['supports', 'contradicts'] as const
// A heading's size, and a paragraph's or a note's text size.
export const HEADING_SIZES = ['heading', 'subheading', 'minor'] as const
export const TEXT_SCALES = ['small', 'medium', 'large'] as const
// A deck's lanes (D-256), and a timeline's rows (D-262: `kanban` is by deck).
export const KANBAN_ROWS = ['assignee', 'card'] as const
export const TIMELINE_ROWS = ['kanban', 'assignee', 'card'] as const
// A documents list shown as, and a named box's tone on a deck of cards (D-269).
export const DOC_VIEWS = ['table', 'shelf'] as const
export const BOX_TONES = ['good', 'bad'] as const
