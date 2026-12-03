import { example } from '../../../gallery/example'
import { screen } from '../../../gallery/screens'
import { docTexts, P, PAZAR } from '../../../gallery/canvas'
import { PEOPLE } from '../../../demo/fixtures/pazar'
import type { WithId } from '../../../data/hooks'
import type { Doc } from '../../../data/documents'
import { usePlace } from '../places/placeStore'
import { useDocsAt } from './DocsPlace'

type At = Partial<ReturnType<typeof useDocsAt.getState>>
const open = (page: boolean, at: At = {}) => () => (docTexts(), usePlace.setState({ open: 'docs', page }), useDocsAt.setState({ view: 'list', writing: null, ...at }))

// More to show than Pazar's two: documents at the top beside the folders, every kind, one of yours that only you see,
// one shown on the canvas, names that don't fit.
const AT = PAZAR.workspace.createdAt
const [interviews] = PAZAR.documents
const doc = (id: string, title: string, excerpt: string, n: number, more: Partial<Doc> = {}, who: { uid: string; name: string } = PEOPLE.lena): WithId<Doc> => ({
  ...interviews,
  id,
  title,
  excerpt,
  uid: who.uid,
  name: who.name,
  folderId: undefined,
  words: 180 + n * 97,
  createdAt: AT + n * 5 * 3600_000,
  updatedAt: AT + n * 5 * 3600_000,
  ...more,
})
const MIXED: WithId<Doc>[] = [
  ...PAZAR.documents,
  doc('doc-pricing', 'Pricing: what a lunch may cost', 'Three price points tried on the shelf at Factory, and what each did to the second order.', 9, {}, PEOPLE.ayla),
  doc('doc-notes', 'Notes to self before the pitch', 'Open with the queue at the salad bar. Do not say “platform”.', 12, { shared: false }, PEOPLE.you),
  doc('doc-permit', 'Food permit, Berlin Mitte', '', 7, { kind: 'pdf', contentType: 'application/pdf', pages: 14, words: undefined, size: 480_000 }, PEOPLE.jonas),
  doc('doc-shelf', 'The shelf at Factory, first morning', '', 5, { kind: 'image', contentType: 'image/jpeg', width: 1600, height: 1200, words: undefined, size: 1_240_000 }, PEOPLE.ayla),
  doc('doc-market', 'How big is office lunch in Berlin?', 'About 410,000 desk workers inside the ring; a third buy lunch out at least three days a week.', 3, { kind: 'report', sections: 5, sources: 12, words: undefined }, PEOPLE.you),
]
const mixed = (ws: typeof PAZAR): typeof PAZAR => ({
  ...ws,
  documents: MIXED,
  pieces: [...ws.pieces, { id: 'doc-on-canvas', kind: 'document', docId: 'doc-pricing', x: 2600, y: 1400, w: 600, h: 375, name: '08 Pricing', createdAt: AT, updatedAt: AT }],
})
const LONG = 'Everything we heard in the second round of interviews with office managers in Kreuzberg, Neukölln and Mitte, in the order we heard it'
const many = (ws: typeof PAZAR): typeof PAZAR => ({
  ...ws,
  folders: [...ws.folders, { id: 'f-long', name: 'Contracts, permits and everything the city office asked for', uid: PEOPLE.you.uid, createdAt: AT, updatedAt: AT }, ...['Cooks', 'Offices', 'Press'].map((name) => ({ id: `f-${name}`, name, uid: PEOPLE.you.uid, createdAt: AT, updatedAt: AT }))],
  documents: [
    doc('doc-long', LONG, 'A long name is cut where the line ends; pointing at it says all of it.', 40, { folderId: 'f-research' }),
    ...Array.from({ length: 28 }, (_, i) => doc(`doc-${i}`, `Interview ${String(i + 1).padStart(2, '0')}: ${['an office manager', 'a home cook', 'a team lead', 'a night-shift nurse'][i % 4]}`, 'What they ate yesterday, what it cost, and what they would change about it.', i + 1, { folderId: 'f-research' }, [PEOPLE.lena, PEOPLE.ayla, PEOPLE.jonas][i % 3])),
    ...PAZAR.documents,
  ],
})
// Folders four deep and many of them: Pilot / Receipts / 2026 / November, each level with more beside it.
const folder = (id: string, name: string, parent?: string) => ({ id, name, ...(parent ? { parent } : {}), uid: PEOPLE.you.uid, createdAt: AT, updatedAt: AT })
const deep = (ws: typeof PAZAR): typeof PAZAR => ({
  ...mixed(ws),
  folders: [
    ...ws.folders,
    folder('f-2026', '2026', 'f-receipts'),
    folder('f-2025', '2025', 'f-receipts'),
    folder('f-nov', 'November', 'f-2026'),
    folder('f-oct', 'October', 'f-2026'),
    folder('f-sites', 'Sites', 'f-pilot'),
    folder('f-factory', 'Factory Berlin', 'f-sites'),
    folder('f-round2', 'Second round, office managers', 'f-research'),
    folder('f-long', 'Contracts, permits and everything the city office asked for'),
    ...['Brand', 'Cooks', 'Hiring', 'Investors', 'Legal', 'Menus', 'Offices', 'Press', 'Suppliers'].map((name) => folder(`f-${name}`, name)),
  ],
  documents: [
    ...MIXED,
    ...['Flour and oil, Metro', 'Boxes, 400', 'Van hire, two days', 'Shelf rent, Factory'].map((t, i) => doc(`doc-r${i}`, t, 'Paid from the pilot’s budget.', 20 + i, { folderId: 'f-nov' }, [PEOPLE.jonas, PEOPLE.you][i % 2])),
    doc('doc-oct', 'October, all receipts', '', 18, { folderId: 'f-oct', kind: 'pdf', contentType: 'application/pdf', pages: 9, words: undefined, size: 310_000 }, PEOPLE.jonas),
    doc('doc-site', 'Factory Berlin: where the shelf stands', 'By the lifts on the second floor, next to the coffee.', 16, { folderId: 'f-factory' }, PEOPLE.ayla),
  ],
})
const none = (ws: typeof PAZAR): typeof PAZAR => ({ ...ws, documents: [], folders: [] })
// Lena only reads in Pazar: no folder tools, no rename or delete on what isn't hers.
const viewer = (ws: typeof PAZAR): typeof PAZAR => ({ ...mixed(ws), workspace: { ...ws.workspace, roles: { ...ws.workspace.roles, [PEOPLE.you.uid]: 'viewer' } } })

const on = { only: [P.lunch, P.docs] }

export default example({
  name: 'Docs place',
  place: 'panels/documents',
  file: 'src/views/workspace/documents/DocsPlace.tsx',
  note: 'Docs as a place (D-412), in folders (D-415): every document you may see. Beside the canvas rows, a row opening it in the list’s place. As the page (D-457) a file explorer: the tree of folders always on the left (the one you’re in lit), the path over the list with the find at its end, folders then documents as lines under sortable heads (or the documents as sheets); a document read takes the list’s place, the tree naming its folder’s documents and the path ending with its name; a dock on the foot, whose `edit` writes the document there, on the page (D-460; not shown here: the gallery’s documents have no text to open the editor on, see Document editor); what makes things in the HUD’s middle',
  states: {
    'beside the canvas': screen({ ...on, then: open(false) }),
    'in a folder': screen({ ...on, then: open(false, { folder: 'f-pilot' }) }),
    'one open in its place': screen({ ...on, then: open(false, { folder: 'f-research', open: 'doc-interviews' }) }),
    'as the page': screen({ ...on, change: mixed, then: open(true) }),
    'as the page, in a folder': screen({ ...on, change: mixed, then: open(true, { folder: 'f-pilot' }) }),
    'as the page, many and long names': screen({ ...on, change: many, then: open(true, { folder: 'f-research' }) }),
    'as the page, folders with long names': screen({ ...on, change: many, then: open(true) }),
    'as the page, deep in folders': screen({ ...on, change: deep, then: open(true, { folder: 'f-nov' }) }),
    'as the page, one read deep in folders': screen({ ...on, change: deep, then: open(true, { folder: 'f-nov', open: 'doc-r1' }) }),
    'as the page, a found one read': screen({ ...on, change: deep, then: open(true, { q: 'receipts', open: 'doc-oct' }) }),
    'as the page, renaming a folder': screen({ ...on, change: mixed, then: open(true, { renaming: 'f-pilot' }) }),
    'as the page, a shelf': screen({ ...on, change: mixed, then: open(true, { view: 'shelf' }) }),
    'as the page, found': screen({ ...on, change: many, then: open(true, { q: 'nurse' }) }),
    'as the page, nothing found': screen({ ...on, change: mixed, then: open(true, { q: 'invoice' }) }),
    'as the page, empty': screen({ ...on, change: none, then: open(true) }),
    'as the page, an empty folder': screen({ ...on, then: open(true, { folder: 'f-receipts' }) }),
    'as the page, one read': screen({ ...on, change: many, then: open(true, { folder: 'f-research', open: 'doc-interviews' }) }),
    'as the page, your own read': screen({ ...on, change: mixed, then: open(true, { open: 'doc-notes' }) }),
    'as the page, renaming': screen({ ...on, change: mixed, then: open(true, { renaming: 'doc-notes' }) }),
    'as the page, a card’s panel docked': screen({ ...on, change: mixed, card: 'i-plan', then: open(true) }),
    'as the page, one read, a card’s panel docked': screen({ ...on, change: many, card: 'i-plan', then: open(true, { folder: 'f-research', open: 'doc-interviews' }) }),
    'as the page, a viewer': screen({ ...on, change: viewer, then: open(true) }),
  },
})
