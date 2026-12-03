import { example, type GalleryCtx } from '../../../gallery/example'
import { screen } from '../../../gallery/screens'
import { P, PAZAR } from '../../../gallery/canvas'
import { MAIN, setCanvasHere } from '../../../data/canvases'
import { emptyKanban } from '../../../data/tasks'
import { KANBAN_TEMPLATES } from '../../../model/kanbanCards'
import type { WithId } from '../../../data/hooks'
import type { Piece } from '../../../data/model'
import { WorkspaceScreen } from '../canvas/WorkspaceScreen'
import { openTasks, usePlace } from '../places/placeStore'

type Ws = typeof PAZAR
const open = (page: boolean) => () => usePlace.setState({ open: 'tasks', page })
// Tasks as the page on a tab (a deck's id, `mine`, `all`), linked to a plane or not.
const page = (tab: string, linked: string | null = null) => () => {
  openTasks(tab, false, linked)
  usePlace.setState({ page: true })
}

const AT = PAZAR.workspace.createdAt + 9 * 24 * 3600 * 1000
const deck = (id: string, name: string, n: number, more: Partial<Piece> = {}): WithId<Piece> => ({ id, kind: 'kanban', x: n * 1300, y: 1600, w: 1200, h: 600, name, kanban: PAZAR.pieces.find((p) => p.id === P.deck)!.kanban, createdAt: AT + n, updatedAt: AT + n, ...more })
// Many decks, some with long names: the tabs keep one row and scroll.
const MANY = ['06 Hiring the first three cooks', '07 Press', '08 Pilot at Factory Berlin, second floor', '09 Legal', '10 Pricing tests', '11 App store', '12 Partners and lobbies'].map((name, i) => deck(`k-more-${i}`, name, i + 1))
const many = (ws: Ws): Ws => ({ ...ws, pieces: [...ws.pieces, ...MANY] })
// A deck of cards (D-268).
const CARDS = deck('k-priorities', '08 Priorities', 1, { kanban: { ...emptyKanban(), ...KANBAN_TEMPLATES.find((t) => t.key === 'priorities')!.setup() } })
const cards = (ws: Ws): Ws => ({ ...ws, pieces: [...ws.pieces, CARDS] })
// A long column: the board is taller than its part.
const tall = (ws: Ws): Ws => ({
  ...ws,
  tasks: [...ws.tasks, ...Array.from({ length: 9 }, (_, i) => ({ ...ws.tasks[0], id: `tk-more-${i}`, title: `Call lobby ${i + 1} about a shelf by the door`, order: 100 + i }))],
})
// The deck linked to the Lunch plane (D-255).
const linked = (ws: Ws): Ws => ({ ...ws, pieces: ws.pieces.map((p) => (p.id === P.deck ? { ...p, stuckTo: P.lunch } : p)) })

// The Launch days timeline linked to the deck (D-262): the page shows that one under the board, with its own tools.
const ownDays = (ws: Ws): Ws => ({ ...ws, pieces: ws.pieces.map((p) => (p.id === P.days ? { ...p, stuckTo: P.deck } : p)) })

const find = async (c: GalleryCtx) => {
  await c.wait(1400)
  c.click('button[aria-label="find in Tasks"]')
  await c.wait(200)
  c.type('shelf')
}

// Someone who may only read (D-098): the app's own screen with `editor` off.
function Viewer() {
  setCanvasHere(MAIN)
  return <WorkspaceScreen shown={MAIN} editor={false} />
}

const ALL = [P.lunch, P.deck, P.days]

export default example({
  name: 'Tasks place',
  place: 'panels/tasks',
  file: 'src/views/workspace/deck/TasksPlace.tsx',
  note: 'Tasks as a place (D-412): the workspace’s decks, mine, all · days. Beside the canvas a column; as the page (D-457) a deck as it stands in focus: the board in the middle, its days a floor under it, one dock, the tabs and the find on the breadcrumb’s row',
  states: {
    'beside the canvas: mine': screen({ only: [P.lunch, P.deck], then: open(false) }),
    'as the page: a deck and its days': screen({ only: ALL, then: open(true) }),
    'as the page: the days closed': screen({ only: ALL, then: async (c) => (open(true)(), await c.wait(1400), c.click('[aria-label="Deck"] button[aria-pressed="true"]')) }),
    'as the page: the find open': screen({ only: ALL, then: async (c) => (open(true)(), await find(c)) }),
    'as the page: mine': screen({ only: ALL, then: page('mine') }),
    'as the page: all · days': screen({ only: ALL, then: page('all') }),
    'as the page: many decks, long names': screen({ only: [...ALL, ...MANY.map((d) => d.id)], change: many, then: page(MANY[4].id) }),
    'as the page: a long column': screen({ only: ALL, change: tall, then: open(true) }),
    'as the page: a deck of cards': screen({ only: [P.lunch, P.product, CARDS.id], change: cards, then: page(CARDS.id) }),
    'as the page: linked to a plane': screen({ only: ALL, change: linked, then: page(P.deck, P.lunch) }),
    'as the page: a timeline linked to the deck': screen({ only: ALL, change: ownDays, then: open(true) }),
    'as the page: no deck yet': screen({ only: [P.lunch], then: open(true) }),
    'as the page: a viewer': { ...screen({ only: ALL, then: open(true) }), render: () => <Viewer /> },
  },
})
