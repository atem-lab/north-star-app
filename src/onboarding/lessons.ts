// Every lesson of the onboarding (D-315), as data: drawn by one renderer
// per format (onboarding.md §4), linted by `npm run check:lessons` (scripts/check-lessons.mjs, onboarding.md §8.2).
// Plain data: no React, no Firebase, only `import type` (erased), so a Node script (type stripping) and vitest load it.
//
// How the words are written:
// - `…` in backticks is a key or an on-screen word as the app writes it (`⌘F`, `esc`, `0`, `done`): drawn as a chip.
// - `{owner}` (the workspace's maker), `{peer}` (a person here), `{piece}` (the piece the event is about): filled in
//   when shown.
// - A title ≤ 6 words, a body ≤ 40 (its `extra` line counted in), ≤ 8 pages for anyone (D-349, D-351). Never "board" or "kanban" on
//   screen: "plane", "deck" (D-180, D-301). Payload values in `when` are the code's names (`kind: 'kanban'`), never shown.
//
// A changed feature bumps its lesson's `v` (and a line in releases.ts): it then shows once more, as `NEW`.
import type { Role } from '../data/model'
import type { Audience } from './seenMerge'

export type { Audience, Role }

// Every event a lesson listens for (onboarding.md §5.5). events.ts emits them all.
export const EVENTS = [
  // Workspace open + the curtain revealed; the workspaces page.
  'canvas-open', 'workspaces-open', 'ws-made', 'join-requested',
  // useCanvasView.
  'focus-in', 'focus-out', 'edit-on', 'edit-off', 'card-selected', 'cards-multi', 'link-selected', 'linking',
  'drawing-section', 'packing', 'bringing', 'to-canvas', 'confirming', 'beside-open', 'console-shown', 'piece-moved',
  'card-moved', 'cell-picked', 'axis-unfold', 'parts-folded',
  // Writes (tracked() / the store): what this tab made or changed.
  'piece-made', 'card-made', 'text-made', 'link-made', 'task-made', 'package-made', 'stuck', 'unstuck', 'unframed',
  'framed', 'brought', 'canvas-made', 'moved-canvas', 'evidence-added', 'status-set', 'doc-uploaded', 'undo', 'deleted',
  'task-for-card', 'task-moved',
  // Other stores.
  'wizard', 'setup-open', 'finder-open', 'threads-open', 'thread-open', 'side-view', 'docs-open', 'bundles-open', 'following', 'filter-open',
  'filter-set', 'doc-reader', 'settings-open', 'task-given', 'peer-joined', 'edit-refused', 'types-open',
  // The URL.
  'canvas-switch',
  // One-line hooks.
  'plus-open', 'context-menu', 'menu-open', 'crumb-open', 'sidenav-rest', 'guide-open',
] as const
export type LessonEvent = (typeof EVENTS)[number]

// The payload each event carries (what `when` may match). `kind` is always "what kind of thing": a piece kind, a card
// type, a text kind, a link kind, a filter.
export const PAYLOADS: Record<LessonEvent, readonly string[]> = {
  'canvas-open': ['first', 'empty'],
  'workspaces-open': ['empty'],
  'ws-made': [],
  'join-requested': [],
  // `shows`: what a media piece in focus shows (a document's kind).
  'focus-in': ['kind', 'empty', 'holds', 'shows'],
  'focus-out': ['kind'],
  'edit-on': ['kind'],
  'edit-off': ['kind'],
  // `can`: what the card's type can do (CANS), for the pages that ask it.
  'card-selected': ['kind', 'can'],
  'cards-multi': ['count'],
  'link-selected': ['kind'],
  linking: [],
  'drawing-section': [],
  packing: [],
  bringing: [],
  'to-canvas': ['share'],
  confirming: ['kind', 'shared'],
  'beside-open': ['kind'],
  'console-shown': ['kind', 'editing'],
  'piece-moved': ['kind', 'editing'],
  'card-moved': ['focus'],
  'cell-picked': ['kind', 'framed'],
  'axis-unfold': [],
  'parts-folded': [],
  'piece-made': ['kind', 'holds'],
  'card-made': ['kind', 'own'],
  'text-made': ['kind'],
  'link-made': ['kind'],
  'task-made': [],
  'package-made': [],
  stuck: ['kind'],
  unstuck: ['kind'],
  unframed: ['kind', 'holds'],
  framed: ['kind'],
  brought: [],
  'canvas-made': [],
  'moved-canvas': ['share'],
  'evidence-added': [],
  'status-set': [],
  'doc-uploaded': [],
  undo: [],
  deleted: ['confirmed', 'shared'],
  'task-for-card': [],
  // A task's column changed; `done`: it landed in the deck's finished column.
  'task-moved': ['done'],
  wizard: ['kind'],
  'setup-open': ['kind'],
  'finder-open': ['headings'],
  'threads-open': [],
  'thread-open': ['kind'],
  'side-view': [],
  // Docs opened, beside the canvas or as the page (D-412).
  'docs-open': [],
  // Bundles opened, beside the canvas or as the page (D-538).
  'bundles-open': [],
  following: [],
  'filter-open': ['kind'],
  'filter-set': ['kind'],
  'doc-reader': [],
  'settings-open': ['page'],
  'task-given': ['byOther'],
  'peer-joined': [],
  'edit-refused': [],
  'types-open': [],
  'canvas-switch': [],
  'plus-open': ['plane'],
  'context-menu': ['kind'],
  'menu-open': [],
  'crumb-open': [],
  'sidenav-rest': [],
  'guide-open': [],
}

// What a lesson sits beside: `data-learn="<anchor>"` in the app (O6). None: the middle of the screen.
export const ANCHORS = [
  'sidenav', 'plus', 'plus-menu', 'pending-row', 'workspaces-empty', 'piece', 'console', 'console-unframe', 'dock', 'dock-view', 'toast',
  'bond', 'split', 'prompt', 'card', 'card-panel', 'panel-status', 'panel-for', 'link-bar', 'package-band',
  'filter-strip', 'menu', 'text-bar', 'sticky', 'crosshair', 'heading', 'wizard', 'cell-bar', 'axis', 'setup',
  'side-view', 'tasks', 'people', 'follow-label', 'thread', 'threads', 'finder', 'crumb', 'settings-menu',
  'settings-people',
] as const
export type Anchor = (typeof ANCHORS)[number]

// The surfaces the queue counts as busy (onboarding.md §5.4) that a lesson may show on top of: it is about that surface,
// so that one busy source (and typing inside it) doesn't hold it back.
export const WITHIN = ['wizard', 'finder', 'menu', 'setup', 'settings', 'threads', 'following', 'typing'] as const
export type Within = (typeof WITHIN)[number]

export const ROLES = ['owner', 'editor', 'viewer'] as const satisfies readonly Role[]
export const AREAS = ['start', 'canvas', 'planes', 'links', 'text', 'lenses', 'documents', 'decks', 'together', 'canvases', 'settings'] as const
export type Area = (typeof AREAS)[number]
export const FORMATS = ['welcome', 'guide', 'lesson', 'empty'] as const
export type Format = (typeof FORMATS)[number]
// The names a lesson's words may fill in.
export const PLACEHOLDERS = ['owner', 'peer', 'piece'] as const
// What a page may wait for: the side nav's tasks button (shown while the canvas has a deck or a timeline, TasksTool.tsx).
export const PAGE_IFS = ['has-tasks-button'] as const
// What a card's type can do, as a page may ask it (`can`, `cannot`): its abilities (model/cardTypes.ts' TypeAbilities),
// and `for`, tagged for a customer (a `for` link from it, or the customer it is for). The trigger says it (card-selected's
// `can`, events.ts); played from `?`, nothing is said and every page shows.
export const CANS = ['status', 'parts', 'holds', 'plan', 'tags', 'for'] as const
export type Can = (typeof CANS)[number]

// An event's payload must match: a value, or one of a list.
export type Match = Record<string, string | boolean | readonly string[]>
export type Trigger = { event: LessonEvent; when?: Match }

export type Page = {
  title: string
  body: string
  // Its tab in the modal's row of pages: one short word (else the title's last word, words.ts tabFor).
  tab?: string
  // The demo (`src/demo/scenes/<scene>.tsx`). None: words only.
  scene?: string
  // Only for these roles (default: the lesson's).
  roles?: readonly Role[]
  // Only for this audience (the welcome's page 1).
  audience?: Audience
  // Only while this is true when shown.
  if?: (typeof PAGE_IFS)[number]
  // Only when the trigger's `kind` is one of these (a stuck table opens beside, a stuck deck in Tasks).
  kinds?: readonly string[]
  // Only when the card's type can (or can't) do this, as the trigger's `can` says (a page about status, a package's).
  can?: Can
  cannot?: Can
  // A line added after the body for these roles (the viewer's on the welcome's last page).
  extra?: { roles: readonly Role[]; line: string }
}

// A row of the kind guide (onboarding.md §4.2): `key` is the `+` menu's row key, `label` its words.
export type GuideRow = {
  key: string
  label: string
  v: number
  // What it is, when to use it.
  lines: readonly [string, string]
  scene: string
  // Which `+` menu shows it: the canvas's, a focused plane's, or both.
  where: 'canvas' | 'plane' | 'both'
}

// An empty state's framed choice (the workspaces page).
export type Choice = { label: string; line: string }

type Base = {
  id: string
  v: number
  roles: readonly Role[]
  area: Area
  // The decision(s) that made the feature as it is now (`### D-xxx` in decisions-log.md).
  since: string
  // Any of these shows it (the first time).
  trigger: readonly Trigger[]
  // Any of these retires it unshown (onboarding.md §5.4).
  doneWhen?: readonly Trigger[]
  anchor?: Anchor
  // While one of these is queued or showing, this one waits until it closes or is retired, then shows after the
  // calm/cooldown (onboarding.md §5.4). The general lesson goes first when one event triggers both.
  after?: readonly string[]
  // Already taught by these: seen, this one is retired.
  unless?: readonly string[]
  // The busy surface it may show on (it's about it).
  within?: Within
  // Was: stays a moment after its anchor's menu closed. Set on none since D-349 (no lesson shows over a menu) and read by
  // nothing but queue.test.ts, which holds that.
  linger?: boolean
}
export type PagedLesson = Base & { format: 'welcome' | 'lesson'; pages: readonly Page[] }
export type GuideLesson = Base & { format: 'guide'; rows: readonly GuideRow[] }
// An empty state: framed choices laid into its anchor on the page (only the workspaces page's now; the canvas's,
// plane's and timeline's faint lines were removed, D-353).
export type LineLesson = Base & { format: 'empty'; choices: readonly Choice[] }
export type Lesson = PagedLesson | GuideLesson | LineLesson

const ALL: readonly Role[] = ['owner', 'editor', 'viewer']
const EDITORS: readonly Role[] = ['owner', 'editor']
const OWNERS: readonly Role[] = ['owner']
const VIEWERS: readonly Role[] = ['viewer']
// The pieces that open in a window or lie unframed (D-206, D-228); a document unframes too (D-234).
const LENSES = ['matrix', 'table', 'kanban', 'timeline', 'documents']
const STICKING = ['matrix', 'table', 'kanban', 'timeline']

export const LESSONS: readonly Lesson[] = [
  // 1. Start: the canvas's welcome, the workspaces page, asking to join. The welcome is about the canvas only: what's
  // inside a piece is taught when that piece is first opened (D-349).
  {
    id: 'welcome', v: 6, format: 'welcome', roles: ALL, area: 'start', since: 'D-174, D-349, D-351, D-357, D-496, D-500, D-522',
    trigger: [{ event: 'canvas-open', when: { first: true } }],
    pages: [
      { audience: 'new', title: 'This is your canvas', tab: 'canvas', body: "A canvas is an endless surface for your project. Drag the empty space to move around, scroll to zoom round the pointer, press `0` to see everything at once.", scene: 'canvas-fit' },
      { audience: 'invited', title: '{owner} started this workspace', tab: 'canvas', body: "You're on its canvas: an endless surface for this project. Drag the empty space to move around, scroll to zoom, press `0` to see everything at once.", scene: 'canvas-fit' },
      { roles: EDITORS, title: 'Everything here is a piece', tab: 'pieces', body: "Each box on a canvas is a piece: a plane for your cards, a table, a matrix, a deck of tasks, a timeline, or documents. Text sits between them. Press the `+` to add one.", scene: 'plus-adds-plane' },
      { roles: VIEWERS, title: 'Everything here is a piece', tab: 'pieces', body: 'Each box on a canvas is a piece: a plane for cards, a table, a matrix, a deck of tasks, a timeline, or documents. Text sits between them.', scene: 'lens-focus' },
      { roles: VIEWERS, title: "You're here to read", tab: 'reading', body: 'As a viewer you look around, comment, and keep your own documents. Changing the work stays with owners and editors; ask one if you need to edit.', scene: 'thread' },
      { title: 'Each piece has its tools', tab: 'edge', body: "A piece's name runs up the coloured edge on its left. Point at the piece and its tools come out on that edge: go inside it, edit it, link it to a plane. `⋯` holds what doesn't fit.", scene: 'console-appear' },
      { title: 'Go inside a piece', tab: 'inside', body: 'Double-click a piece, or press `focus` on its left edge, to work inside it on the whole screen. `esc` brings you back out to the canvas.', scene: 'focus-ink' },
      { title: 'The column on the left', tab: 'tools', body: 'Where you are, what you can do, where else to go. In its middle: add, fit to see everything, find anything, `?` for the guide. On top, the canvas you are on; at its foot, Talk, Tasks and Docs.', scene: 'sidenav-fit' },
      { title: 'More than one canvas', tab: 'canvases', body: "Big work can split into several canvases. The cover at the top left lists them when pressed: pick one to go there, or, if you edit, make a new one with `new canvas`.", scene: 'canvases' },
      { title: 'Work together, live', tab: 'people', body: "Everyone here is a square bottom left, with their cursor on the canvas; click one to follow them. Right-click anything to comment on it, and they'll see it.", scene: 'peers-comment' },
    ],
  },
  {
    id: 'workspaces', v: 6, format: 'lesson', roles: ALL, area: 'start', since: 'D-338, D-345, D-349, D-480, D-506, D-522',
    trigger: [{ event: 'workspaces-open' }],
    pages: [
      { title: 'Your workspaces', tab: 'workspaces', body: "A workspace is one project: its canvases, cards, tasks and people, in its own colour. The one you left is on top. Each says what moved and who wrote in Talk while you were away, and who's in it now." },
      { title: 'Start, join or bring one', tab: 'start', body: "`+ new` at the top starts one: name it on its tile and pick its card types. `join` asks for a teammate's code. The last tile, `Bring one in`, imports a .zip; so does dropping the file anywhere." },
      { title: 'Each one', tab: 'actions', body: "Open a workspace with a click. Its `⋯`, or a right-click on it, holds the rest: open in a new tab, rename it, copy its invite code, leave it, or delete it." },
      { title: 'What waits for you', tab: 'needs', body: "On the right: invites, people asking to join yours, codes you sent, then the tasks given to you by when they're due, in their workspace's colour. Under it, what others did while you were away." },
    ],
  },
  {
    // D-481: starting one is the page's big tile itself ("Ayna"), so the two ways left are drawn under it.
    id: 'workspaces-empty', v: 6, format: 'empty', roles: ALL, area: 'start', since: 'D-062, D-338, D-481, D-506',
    trigger: [{ event: 'workspaces-open', when: { empty: true } }], doneWhen: [{ event: 'ws-made' }, { event: 'join-requested' }], anchor: 'workspaces-empty', after: ['workspaces'],
    choices: [
      { label: 'Join a teammate’s', line: 'Paste the code they gave you. An owner lets you in.' },
      { label: 'Bring one in', line: 'A .zip exported from North Star. Drop it anywhere on this page.' },
    ],
  },
  {
    id: 'join-pending', v: 2, format: 'lesson', roles: ALL, area: 'start', since: 'D-062, D-349',
    trigger: [{ event: 'join-requested' }],
    pages: [{ title: 'Waiting for an owner', body: 'Your code asked to join. An owner lets you in from Settings, under people. This page updates by itself the moment they do; meanwhile you can close it.' }],
  },

  // 2. The `+` and the pieces
  {
    id: 'kind-guide', v: 1, format: 'guide', roles: EDITORS, area: 'canvas', since: 'D-176, D-301, D-529',
    trigger: [{ event: 'plus-open' }], anchor: 'plus-menu', within: 'menu',
    rows: [
      { key: 'plane', label: 'plane', v: 1, where: 'canvas', scene: 'kind-plane', lines: ['A space for cards.', 'Customers, problems, competitors, ideas and features live here, linked.'] },
      { key: 'matrix', label: 'matrix…', v: 1, where: 'canvas', scene: 'kind-matrix', lines: ['Score one list against another: competitors × features, ideas × criteria.', 'Cells hold scales, numbers or text.'] },
      { key: 'table', label: 'table…', v: 1, where: 'canvas', scene: 'kind-table', lines: ['Cards as rows, chosen by rules (type, status, tag, plane).', 'Add your own columns to compare them.'] },
      { key: 'documents', label: 'documents', v: 1, where: 'canvas', scene: 'kind-documents', lines: ['Your files: notes, research, reports.', 'Private until you share them.'] },
      { key: 'kanban', label: 'deck…', v: 1, where: 'canvas', scene: 'kind-deck', lines: ['Columns of tasks, or cards sorted by a field.', 'Drag between columns; give tasks to people and days.'] },
      { key: 'timeline', label: 'timeline', v: 1, where: 'canvas', scene: 'kind-timeline', lines: ['Tasks on a strip of days.', 'Drag to move them; draw to plan a new one.'] },
      { key: 'computer', label: 'from your computer…', v: 2, where: 'canvas', scene: 'media-place', lines: ['Pictures, PDFs, recordings, notes and Office files from this computer.', 'An Office file is a card you download; pasting or dropping works too.'] },
      { key: 'web', label: 'from the web…', v: 1, where: 'canvas', scene: 'media-use', lines: ['An address: a site, a video or a tool.', 'It says which before it goes on the canvas.'] },
      { key: 'record', label: 'record', v: 2, where: 'canvas', scene: 'media-recording', lines: ['Record what is said here; ask everyone first.', 'Stopped, it goes on the canvas, for everyone to hear.'] },
      { key: 'page', label: 'write a page', v: 1, where: 'canvas', scene: 'media-place', lines: ['A page written here, on the canvas for everyone.', 'Others can write in it with you.'] },
      { key: 'heading', label: 'heading', v: 1, where: 'both', scene: 'kind-heading', lines: ['A big title on the canvas.', 'Headings are places: the finder takes you to them.'] },
      { key: 'paragraph', label: 'paragraph', v: 1, where: 'both', scene: 'kind-paragraph', lines: ['A block of text, light Markdown.', 'For notes that belong next to the work.'] },
      { key: 'sticky', label: 'sticky note', v: 1, where: 'both', scene: 'kind-sticky', lines: ['A quick paper note in a colour.', 'It shows who wrote it and when.'] },
      { key: 'section', label: 'section', v: 1, where: 'both', scene: 'kind-section', lines: ['Draw a frame round things.', "It carries what's inside when moved."] },
      { key: 'title', label: 'project title', v: 1, where: 'canvas', scene: 'kind-title', lines: ["Your workspace's name and what you're building, big.", 'Once per workspace.'] },
      { key: 'customer', label: 'customer', v: 1, where: 'plane', scene: 'card-customer', lines: ['Who has the problem.', "Other cards say who they're `for`."] },
      { key: 'problem', label: 'problem', v: 1, where: 'plane', scene: 'card-problem', lines: ['What hurts.', 'Give it a status and evidence for or against it.'] },
      { key: 'competitor', label: 'competitor', v: 1, where: 'plane', scene: 'card-competitor', lines: ['Who else solves it.', 'Their features sit inside the card.'] },
      { key: 'idea', label: 'idea', v: 1, where: 'plane', scene: 'card-idea', lines: ['How you might solve it.', 'Test it; log what you learn.'] },
      { key: 'feature', label: 'feature', v: 1, where: 'plane', scene: 'card-feature', lines: ["What you'd build.", 'Parts, must-haves, and what it rests on.'] },
      { key: 'package', label: 'package', v: 2, where: 'plane', scene: 'kind-package', lines: ['Draw a frame round cards to group them.', 'Drag cards in and out; pull its edges.'] },
      { key: 'existing', label: 'existing card…', v: 1, where: 'plane', scene: 'kind-existing', lines: ['Bring a card from another plane.', "It's the same card, in two places."] },
      { key: 'more', label: 'more types…', v: 1, where: 'plane', scene: 'kind-more', lines: ['Bundles of card types you could add.', 'Bundles opens beside the canvas with them.'] },
    ],
  },
  {
    id: 'piece-made', v: 6, format: 'lesson', roles: EDITORS, area: 'canvas', since: 'D-180, D-182, D-210, D-228, D-289, D-306, D-307, D-349, D-357, D-500, D-503, D-513',
    trigger: [{ event: 'piece-made' }],
    pages: [
      { title: "It's in edit mode", tab: 'edit', body: 'A new piece starts in edit mode: its left edge turns black and its name is typed there. Drag it to move it, pull an edge or a corner to resize it. Hold `alt` to move off the grid.', scene: 'edit-move-resize' },
      { kinds: [...LENSES, 'media'], title: 'Framed or unframed', tab: 'frame', body: "Framed, it's a window you open to work in. `unframe` on its left edge lays it on the canvas at its own size, live: click and type in it right there. Point at it and `frame` puts it back.", scene: 'unframe' },
      { kinds: STICKING, title: 'Stick it to a plane', tab: 'stick', body: "Drop it near a plane's edge and it sticks: it reads only that plane's cards and moves with it. `link to…` picks a plane by name. Point at the seam or the line to a far plane: `unlink` lets go.", scene: 'stick' },
      { title: 'Other canvases', tab: 'canvas', body: '`move to…` on its left edge takes the piece to another canvas, or to a new one you name right there. `also on…` puts the same piece on one more canvas; `⧉ 2` then says it is on two.', scene: 'canvases-share' },
      { title: "Done when you're done", tab: 'done', body: 'Press `done` on its left edge to leave edit mode: it looks just as it did in edit. Pieces only move in edit mode, so nothing shifts by accident; `edit` brings it back.', scene: 'edit-done' },
      { title: 'Nothing is lost', tab: 'undo', body: 'Deleting a piece asks first, and takes what it holds with it. Every change, a delete too, can be undone with `⌘Z` and done again with `⇧⌘Z`.' },
    ],
  },
  {
    id: 'beside', v: 2, format: 'lesson', roles: ALL, area: 'canvas', since: 'D-211, D-349',
    trigger: [{ event: 'beside-open' }],
    pages: [
      { title: 'Side by side', tab: 'beside', body: 'A piece stuck to the plane opens beside it, sharing the screen. Drag the line between them to give one side more room. Each side has its own dock.', scene: 'beside' },
      { title: 'They follow each other', tab: 'follow', body: 'Pick a row beside, and the plane glides to its card. Select a card on the plane, and its row lights up. `esc` closes the side.', scene: 'beside-pick' },
    ],
  },

  // 3. Planes and cards
  {
    id: 'focus-plane', v: 4, format: 'lesson', roles: ALL, area: 'planes', since: 'D-184, D-185, D-187, D-207, D-227, D-233, D-349, D-499, D-534',
    trigger: [{ event: 'focus-in', when: { kind: 'plane' } }],
    pages: [
      { title: "You're inside a plane", tab: 'plane', body: 'A plane is a space for cards. Drag to look around, scroll to zoom, `0` fits it all. Its tools float at the foot and step back while you work; move the pointer and they come back. `esc` goes back.', scene: 'plane-inside' },
      { roles: EDITORS, title: 'Five kinds of card', tab: 'kinds', body: 'Customers have problems. Competitors solve them today; your ideas solve them better; features build the ideas. Each kind has its own colour, on the card and on its edge.', scene: 'kind-plane' },
      { roles: EDITORS, title: 'Make a card', tab: 'make', body: 'Press `+`, or right-click the plane, and pick a type: the card appears with its panel open. Type its name; Enter keeps it, Tab starts the next of its type, `esc` takes it away.', scene: 'card-make-name' },
      { roles: EDITORS, title: 'Link cards', tab: 'links', body: "Point at a card and drag its `›` onto another. The link's kind says what it means: solves, for, competes, depends on. Links make the chain from customer to feature.", scene: 'link-draw' },
      { roles: EDITORS, title: 'Several at once', tab: 'many', body: 'Shift-click cards, or hold `alt` and drag a box round them. Move them together, copy, duplicate, line them up, tag them, or bundle them into a package.', scene: 'multi-select' },
      { roles: VIEWERS, title: 'Read a card', tab: 'cards', body: 'Click a card to open its panel on the right: what it is, the evidence for and against it, its links and notes.', scene: 'card-panel' },
      { title: 'Show only some', tab: 'filter', body: "The dock's filter shows only some types, one customer's cards, a tag or a region, or a value of your own types' choices. It passes: leaving the plane clears it.", scene: 'plane-filter' },
    ],
  },
  {
    id: 'card-panel', v: 7, format: 'lesson', roles: ALL, area: 'planes', since: 'D-221, D-137, D-044, D-225, D-226, D-254, D-349, D-378, D-499, D-516, D-540',
    trigger: [{ event: 'card-selected' }],
    pages: [
      { title: 'Everything about a card', tab: 'panel', body: 'A card you open comes to the middle, and what it’s tied to stays lit. Its panel shows only what it holds; `Add`, at the end, has the rest. Drag its left edge to widen it; `esc` closes it.', scene: 'card-panel' },
      { can: 'status', title: 'Is it true?', tab: 'evidence', body: 'Customers, problems and ideas have a status: hypothesis, testing, validated, invalidated. Evidence for or against shows on the card as cells, filled for, hollow against; `!` when they disagree.', scene: 'evidence' },
      { can: 'for', title: "Who it's for", tab: 'for', body: "A `for` link tags a card with a customer, so each customer is a segment. The plane's filter, FOR, then shows only that customer's cards.", scene: 'for-filter' },
      { kinds: ['competitor'], title: 'Their features inside', tab: 'features', body: "A competitor holds its features as small cards inside it. Point at it to see them; open its panel to add more and match them to ours.", scene: 'competitor-features' },
      { kinds: ['feature'], roles: EDITORS, title: 'Parts fold inside', tab: 'parts', body: 'A feature can hold parts, linked as part of. `−` folds them into the card as a tree; a part’s panel shows its parent.', scene: 'parts' },
      { can: 'status', roles: EDITORS, title: 'Tasks test cards', tab: 'tasks', body: 'The panel lists a card’s tasks and adds new ones. A card being tested offers `+ test it`; once that task is done, `+ log what it taught` turns its result into evidence.', scene: 'task-learned' },
      { cannot: 'holds', roles: EDITORS, title: 'Another type', tab: 'type', body: '`change type` in its panel, or a right-click, makes a card another type. It asks first and says what carries over; the rest goes into its notes. Its links and tasks stay, and undo brings it back.', scene: 'card-retype' },
    ],
  },
  {
    id: 'card-types', v: 16, format: 'lesson', roles: ALL, area: 'planes', since: 'D-499, D-517, D-522, D-523, D-525, D-530, D-536, D-538',
    trigger: [{ event: 'types-open' }],
    pages: [
      { title: 'Kinds of card', tab: 'types', body: "Each card is of a type: its name, colour, fields and what it can do. They come in bundles, and the ones made here are under `Made here`, in Bundles.", scene: 'kind-types' },
      { roles: EDITORS, title: 'Make your own', tab: 'own', body: "`Made here`'s `+ new type` names one, or `describe it` and the agent shows one. `edit` gives it a colour, a sign and fields: by the badge, a row, at the foot or in its panel. `wide cards` give room.", scene: 'card-type-make' },
      { roles: EDITORS, title: 'Back to its bundle', tab: 'back', body: "A bundle's type changed here says so. `back to Sell's` puts it back as Sell has it; what that takes from cards is said first.", scene: 'card-type-bring' },
      { roles: EDITORS, title: 'What it can do', tab: 'can do', body: '`holds cards` lets its cards hold others, as a package does; `has parts` makes them of smaller ones. `a list inside` gives each card rows, each `compared with` a card of another type; `judged on`, must-haves a matrix scores.', scene: 'card-type-abilities' },
      { roles: EDITORS, title: 'Where they are, what they count', tab: 'count', body: 'Tick `its stage` under a choice field: its card shows where it is and for how long. `what it counts` works numbers out from linked, held or listed cards, open ones, sums of money; press one to see them.', scene: 'card-type-count' },
      { roles: EDITORS, title: 'Plan, test, compare', tab: 'plan', body: '`has a plan` gives a priority, impact, effort and confidence; `rated by` keeps some. `can be tested`, a status and evidence. Like a customer, a problem, a competitor or an idea, they link and compare as those do.', scene: 'card-type-plan' },
      { roles: EDITORS, title: 'How they link', tab: 'links', body: "Bundles' map, `edit links`: every type here. Drag from a type of your own to another, then press the word on the line: its kind, and whether every card needs one. Cards made next follow it.", scene: 'card-type-map' },
      { roles: EDITORS, title: 'Taking things away', tab: 'delete', body: 'Deleting a field asks first when cards hold a value in it. A type goes only once no card is of it: `change type` moves them first.', scene: 'card-type-delete' },
    ],
  },
  {
    id: 'own-card-made', v: 1, format: 'lesson', roles: EDITORS, area: 'planes', since: 'D-499',
    trigger: [{ event: 'card-made', when: { own: true } }],
    pages: [
      { title: 'A card of your own type', tab: 'card', body: "It's made and named as any card. Its fields are in its panel; the ones you put on its face show on the card. `edit its type…` on its right-click changes the type.", scene: 'own-card-made' },
    ],
  },
  {
    id: 'link-made', v: 2, format: 'lesson', roles: EDITORS, area: 'links', since: 'D-207, D-128, D-233, D-349',
    trigger: [{ event: 'link-made' }],
    pages: [
      { title: 'What does it mean?', tab: 'kind', body: 'The bar under a selected link picks its kind: solves, for, competes, depends on, part of. Give it a label, turn it round, or remove it.', scene: 'link-bar' },
      { title: 'Shown when it matters', tab: 'shown', body: "`for` and `relates` links stay hidden until one of their cards is selected, so the plane stays readable. The filter's LINKS shows them all.", scene: 'for-filter' },
    ],
  },
  {
    id: 'package-made', v: 3, format: 'lesson', roles: EDITORS, area: 'planes', since: 'D-239, D-245, D-349, D-531',
    trigger: [{ event: 'package-made' }],
    pages: [
      { title: 'A package', tab: 'package', body: 'Draw a package round cards from the + or a right-click: the cards inside go in. Or select cards and group them as one. Drag its band to move them all; `−` folds it, `+` opens it again.', scene: 'package' },
      { title: 'In and out', tab: 'in & out', body: 'Drag a card wholly into its frame and it goes in; drag it wholly out and it comes out. Select it and pull a corner or an edge for room. Any type that holds cards works so.', scene: 'package' },
      { title: 'Packages nest', tab: 'nest', body: 'A package can hold other packages. Its confidence comes from what it holds, so it rises as its cards are tested and validated.', scene: 'package' },
      { title: 'Ranked with features', tab: 'rank', body: 'A priorities deck ranks features and packages side by side, by impact, effort and confidence, and suggests which come first.', scene: 'priorities' },
    ],
  },
  {
    id: 'brought', v: 2, format: 'lesson', roles: EDITORS, area: 'planes', since: 'D-281, D-349',
    trigger: [{ event: 'brought' }],
    pages: [
      { title: 'The same card, twice', tab: 'shared', body: "It's one card in two places: edit it here or there and both change. `⧉ 2` on it, and its panel's PLANES, say where else it is.", scene: 'shared-card' },
      { title: 'Deleting a shared card', tab: 'delete', body: 'Delete takes it off this plane only; it stays on the others. `delete everywhere` removes it from every plane.' },
    ],
  },

  // 4. Text
  {
    id: 'text-made', v: 3, format: 'lesson', roles: EDITORS, area: 'text', since: 'D-188, D-190, D-330, D-050, D-196, D-349',
    trigger: [{ event: 'text-made', when: { kind: ['heading', 'paragraph'] } }],
    pages: [
      { title: 'Type in it', tab: 'type', body: 'Double-click text to type in it. It saves as you type; `esc` or a click away ends it, and one go is one undo step.', scene: 'text-edit' },
      { title: 'Its bar', tab: 'bar', body: "Select text and a bar appears under it: size, bold, italic, capitals, colour, delete. A paragraph's right edge sets how wide it is.", scene: 'text-edit' },
      { kinds: ['heading'], title: 'Headings are places', tab: 'places', body: 'Every heading shows in the finder as a place to go: pick it and the canvas glides there. Use them to name the areas of your canvas.', scene: 'finder-heading' },
    ],
  },
  {
    id: 'sticky-made', v: 3, format: 'lesson', roles: EDITORS, area: 'text', since: 'D-257, D-349, D-376',
    trigger: [{ event: 'text-made', when: { kind: 'sticky' } }],
    pages: [{ title: 'A sticky note', body: 'Paper in a colour, with who wrote it and when on its band. It grows with its text, and any side or corner drags it bigger; `▾` folds a long one back to its first lines.', scene: 'sticky' }],
  },
  {
    id: 'section-draw', v: 3, format: 'lesson', roles: EDITORS, area: 'text', since: 'D-130, D-349, D-376',
    trigger: [{ event: 'text-made', when: { kind: 'section' } }],
    pages: [{ title: 'A section', body: 'A section frames things that belong together. Name it in its edge. Moving it carries everything fully inside it; any side or corner resizes it.', scene: 'section' }],
  },

  // 5. Matrix and table: taught when first made or opened, wizard and setup included (D-349).
  {
    id: 'matrix', v: 2, format: 'lesson', roles: ALL, area: 'lenses', since: 'D-204, D-212, D-216, D-133, D-249, D-349, D-499',
    trigger: [{ event: 'piece-made', when: { kind: 'matrix' } }, { event: 'focus-in', when: { kind: 'matrix' } }], after: ['piece-made'],
    pages: [
      { title: 'A matrix', tab: 'matrix', body: 'A matrix scores one list against another: competitors against features, ideas against criteria. Its rows and columns come from every card of a type, your own types too, typed names, or single cards.', scene: 'kind-matrix' },
      { title: 'Working in a window', tab: 'window', body: '`focus` opens it in the middle with its dock below; `esc` goes back. Unframed, it lies on the canvas and you work on it right there.', scene: 'lens-focus' },
      { roles: EDITORS, title: 'Scoring cells', tab: 'score', body: "Click a cell, click again to step it, or type `1`–`9`. Arrows move between cells, `-` means it doesn't apply, Backspace clears it.", scene: 'matrix-keys' },
      { roles: VIEWERS, title: 'Reading the scores', tab: 'reading', body: "Each cell scores a row against a column. `—` means it doesn't apply. Totals, when shown, add up a row or a column.", scene: 'matrix-keys' },
      { title: 'How sure?', tab: 'sure', body: 'A score can say how sure it is: documented, `~` inferred, or `?` a guess, with a note that explains it.', scene: 'matrix-sure' },
      { roles: EDITORS, title: 'Judged on', tab: 'judged', body: "A feature can list what it's judged on. Unfold its axis and those criteria open as rows; score them and the feature's cell reads from them. Your own type's list inside unfolds into rows too.", scene: 'criteria' },
      { roles: EDITORS, title: 'Change it any time', tab: 'setup', body: "`setup` in the dock has every choice the wizard asked, and more: the axes, what a cell holds, totals.", scene: 'matrix-wizard' },
    ],
  },
  {
    id: 'table', v: 3, format: 'lesson', roles: ALL, area: 'lenses', since: 'D-209, D-213, D-218, D-224, D-349, D-508, D-499',
    trigger: [{ event: 'piece-made', when: { kind: 'table' } }, { event: 'focus-in', when: { kind: 'table' } }], after: ['piece-made'],
    pages: [
      { title: 'A table', tab: 'table', body: 'A table lists cards as rows, picked by rules: a plane, a type, a status, a tag. New cards that match join it by themselves.', scene: 'table-rules' },
      { title: 'Working in a window', tab: 'window', body: '`focus` opens it in the middle with its dock below; `esc` goes back. Unframed, it lies on the canvas and you work on it right there.', scene: 'lens-focus' },
      { roles: EDITORS, title: 'Working in cells', tab: 'cells', body: 'Click a cell: a bar under it sets its step, types in it, clears it or ticks it, as in a matrix. Enter or a double-click types too; arrows move between cells.', scene: 'table-keys' },
      { roles: EDITORS, title: 'Sort and size', tab: 'sort', body: "Click a column's head to sort the rows by it. Drag a head's edge to widen its column; everyone here sees the same widths.", scene: 'table-keys' },
      { roles: VIEWERS, title: 'Reading a table', tab: 'reading', body: "Each row is a card. Click a head to sort by it; click a card's name to open its panel.", scene: 'table-keys' },
      { roles: EDITORS, title: 'Your own columns', tab: 'yours', body: "`setup` in the dock adds columns of your own beside the cards' fields: a scale, a number, a few words, or a check. The fields of your own card types are there too.", scene: 'table-setup' },
      { roles: EDITORS, title: 'Which rows', tab: 'rows', body: '`setup` also holds the rules that pick the rows: a plane, a type, a status, a tag or a title, each one is or is not. Cards and names can be added by hand too.', scene: 'table-rules' },
    ],
  },

  // 6. Documents
  {
    id: 'documents', v: 5, format: 'lesson', roles: ALL, area: 'documents', since: 'D-232, D-349, D-373, D-374, D-392',
    trigger: [{ event: 'focus-in', when: { kind: 'documents' } }, { event: 'piece-made', when: { kind: 'documents' } }], after: ['piece-made'],
    pages: [
      { title: 'Your files', tab: 'files', body: 'A documents list holds notes, research and reports. Upload `.md` files, or drop them on the list.', scene: 'documents' },
      { title: 'Private until shared', tab: 'private', body: 'A new document is yours alone. Only you, its author, can share it with everyone here or take it back: right-click its row.', scene: 'documents' },
      { title: 'Read beside', tab: 'beside', body: 'In focus, a click opens a document next to the list, to read as a page, with its headings to jump between. Open several side by side.', scene: 'doc-beside' },
      { title: 'Write one', tab: 'write', body: "`write` starts a new document; `¶` on a row or `edit` on its page writes in one. Type on the page as it reads. Every owner and editor can write in a shared one together: you see where each types.", scene: 'documents' },
    ],
  },
  {
    id: 'doc-place', v: 9, format: 'lesson', roles: EDITORS, area: 'documents', since: 'D-234, D-349, D-515, D-518, D-519, D-521, D-532, D-534',
    trigger: [{ event: 'piece-made', when: { kind: 'media' } }], after: ['piece-made'],
    pages: [
      { title: 'Pictures and links', tab: 'paste', body: 'Paste a picture, or a web address on its own, on the canvas: it goes where you look, for everyone here. Drop pictures in too. A link shows what its site says; `open` on its left edge goes there.', scene: 'media-place' },
      { title: 'A site, used in place', tab: 'use', body: 'Sites, and Figma, Miro or Google files, with `live` on their card work here: `use it here`, `done` to give the pointer back, `keep live` to keep it so. `focus` opens a piece beside the canvas. Only you see it.', scene: 'media-use' },
      { title: 'Video by its link', tab: 'video', body: 'A YouTube, Vimeo or Loom address stands as its picture. `play` starts it right there, with its own controls; `still` brings the picture back. Only you see it playing.', scene: 'media-video' },
      { title: 'A recording', tab: 'recording', body: "Drop a sound file, or record one from the `+`. Its wave jumps where you press; it plays on while you move, with a bar at the foot. Ask everyone first; recording without their yes is often a crime.", scene: 'media-recording' },
      { title: 'Talk about one spot', tab: 'pins', body: 'Right-click a picture where you mean, or a wave at its moment: `comment` puts a pin there. Press a pin to open what was said; on a recording, `play from` takes you to its moment.', scene: 'media-pins' },
      { title: 'Only a part of it', tab: 'part', body: 'A picture can be cropped, a recording cut to a part: `crop` or `part` on its left edge. Only this piece changes; the whole stays in Docs and comes back from the same tool.', scene: 'media-part' },
      { title: 'A recording, written out', tab: 'written', body: 'In its focus, `write it out` first says the cost and who pays; the sound goes to OpenAI. Press a line to hear it. Tick lines to use them as evidence for or against a card.', scene: 'media-words' },
      { title: 'A document on the canvas', tab: 'document', body: 'A placed document is a window anyone here can read. Unframe it to read it on the canvas itself.', scene: 'doc-place' },
    ],
  },
  {
    id: 'site-days', v: 1, format: 'lesson', roles: EDITORS, area: 'documents', since: 'D-526',
    trigger: [{ event: 'focus-in', when: { kind: 'media', shows: 'link' } }],
    pages: [
      { title: 'How a site looked', tab: 'picture', body: '`take its picture` keeps the whole page as it looks today, with its day. Some sites say no: `use my own` takes a screenshot you paste or choose. Right-click a spot on a picture and `comment` on it.', scene: 'media-days' },
      { title: 'Two days beside each other', tab: 'two days', body: 'Take it again another day: each stays, up to 24. `two days` puts an earlier one beside it, scrolling together, and says which lines of the page changed.', scene: 'media-days' },
    ],
  },

  // 7. Decks and days
  {
    id: 'deck', v: 3, format: 'lesson', roles: ALL, area: 'decks', since: 'D-252, D-256, D-300, D-349, D-412',
    // A deck of tasks: a deck holding cards has its own lesson (card-deck).
    trigger: [
      { event: 'piece-made', when: { kind: 'kanban', holds: 'tasks' } },
      { event: 'focus-in', when: { kind: 'kanban', holds: 'tasks' } },
      { event: 'unframed', when: { kind: 'kanban', holds: 'tasks' } },
    ],
    after: ['piece-made'],
    pages: [
      { title: 'A deck of tasks', tab: 'deck', body: 'Columns are steps, and each task sits in one. Drag a task to another column to move it along; a cyan line shows where it lands.', scene: 'deck-drag' },
      { roles: EDITORS, title: 'Adding tasks', tab: 'add', body: '`+ task` under a column types one. Enter adds it and keeps the field open for the next.', scene: 'deck-add' },
      { title: "A task's panel", tab: 'task', body: 'Click a task to open it: who it is given to, its due day, its card, a checklist and notes. Overdue days turn magenta.', scene: 'task-panel' },
      { title: 'Only some tasks', tab: 'filter', body: "The dock's filter shows only tasks given to someone, due soon, for a card, or with a label. It passes: closing the deck clears it.", scene: 'deck-filter' },
      { title: 'Lanes', tab: 'lanes', body: '`lanes` in the dock splits the deck into rows by person or by card. Dropping a task in a lane gives it to that person or card; a lane folds away.', scene: 'deck-filter' },
      { title: 'Tasks beside you', tab: 'beside', body: 'Tasks, bottom left, opens your decks beside the canvas from anywhere, so you can move tasks while you work.', scene: 'side-view' },
    ],
  },
  {
    id: 'card-deck', v: 3, format: 'lesson', roles: EDITORS, area: 'decks', since: 'D-253, D-271, D-349, D-499',
    trigger: [{ event: 'piece-made', when: { kind: 'kanban', holds: 'cards' } }, { event: 'focus-in', when: { kind: 'kanban', holds: 'cards' } }], after: ['piece-made'],
    pages: [
      { title: 'Cards on a deck', tab: 'cards', body: "Here the columns are one field's values: status, impact, effort or priority. Drop a card in a column and that field changes.", scene: 'card-deck' },
      { title: 'Your own types too', tab: 'own types', body: "A choice field of a card type you made can be the columns as well: pick it in `setup`, under `columns from`. The deck then holds that type's cards.", scene: 'card-type-lens' },
      { title: 'Suggested order', tab: 'order', body: '`order` ranks cards by impact × confidence ÷ effort, as P1–P3. It only suggests: it never writes anything.', scene: 'priorities' },
    ],
  },
  {
    id: 'docs', v: 11, format: 'lesson', roles: ALL, area: 'decks', since: 'D-232, D-412, D-415, D-457, D-459, D-460, D-516, D-519, D-524',
    trigger: [{ event: 'docs-open' }],
    pages: [
      { title: 'Docs', tab: 'docs', body: 'Every document you may see, in folders. A row opens it here; `open ↗` gives it its window. What you do in Docs is on the left edge, under the canvas’s tools: write, upload or record.' },
      { roles: EDITORS, title: 'Folders', tab: 'folders', body: "Press the arrows: Docs takes the whole window, folders at the left; drag the line beside them to widen them. Drag a document or folder into another, or use its row's arrow. `New folder` is on the left edge." },
    ],
  },
  {
    id: 'bundles', v: 6, format: 'lesson', roles: ALL, area: 'planes', since: 'D-530, D-538',
    trigger: [{ event: 'bundles-open' }],
    pages: [
      { title: 'Bundles', tab: 'bundles', body: "Card types come in bundles. The map shows every bundle here and to add, and how their types link. A card's `edit its type…` opens its type here; the `+`'s `more types…`, what you could add." },
      { roles: EDITORS, title: 'Add one, change one', tab: 'add', body: "A bundle's page adds it to this workspace, or takes it out; types with cards stay. A type's `edit` changes it here only. Settings' card types and the card types window are here now." },
      { title: 'Ready-made', tab: 'ready-made', body: "A bundle brings ready-made matrices, tables and decks too: its page lists them. While it's here, the `+`'s matrix, table and deck start from them." },
      { title: 'Its words', tab: 'words', body: "A bundle has words of its own, like Test an idea's segment: its page says what they mean. While it's here, lessons colour them, and the agent reads them that way." },
      { title: 'Its skills', tab: 'skills', body: "A bundle brings skills for the agent, like Test an idea's /compare: its page lists them and what they may do. While it's here, type / in the agent's box to use one. They only propose." },
    ],
  },
  {
    id: 'side-view', v: 10, format: 'lesson', roles: ALL, area: 'decks', since: 'D-300, D-314, D-349, D-412, D-419, D-422, D-457, D-459, D-516, D-524',
    trigger: [{ event: 'side-view' }],
    pages: [
      { title: 'Tasks, beside you', tab: 'tasks', body: "Tasks opens beside the canvas from anywhere, or with `t`. The tabs are its decks. `New task` and a deck's days are on the left edge. Drag the column's edge past the middle: Tasks takes the whole window.", scene: 'side-view' },
      { title: 'Yours', tab: 'mine', body: '`mine` lists the tasks given to you, from every deck. The find narrows it, or a deck, to the tasks with your words.', scene: 'side-mine' },
      { title: 'Every deck on days', tab: 'days', body: '`all · days` puts the tasks of every deck on one strip of days.', scene: 'side-mine' },
    ],
  },
  {
    id: 'timeline', v: 2, format: 'lesson', roles: ALL, area: 'decks', since: 'D-262, D-304, D-314, D-349',
    trigger: [{ event: 'focus-in', when: { kind: 'timeline' } }, { event: 'piece-made', when: { kind: 'timeline' } }], after: ['piece-made'],
    pages: [
      { title: 'Days without end', tab: 'days', body: "A timeline shows a deck's tasks on a strip of days. Drag sideways through time; pinch, or pick day, week, month or quarter.", scene: 'timeline-scroll' },
      { roles: EDITORS, title: 'Plan by drawing', tab: 'draw', body: 'Draw across days on a row, then pick its card: that makes a task. Drag a task to move it, or its ends to change its days.', scene: 'timeline-draw' },
    ],
  },
  {
    id: 'tasks-given', v: 3, format: 'lesson', roles: ALL, area: 'decks', since: 'D-261, D-349, D-422',
    trigger: [{ event: 'task-given', when: { byOther: true } }],
    pages: [{ title: 'A task for you', body: "Someone gave you a task. The count by the decks button is tasks given to you since you last looked; `mine` in Tasks lists them all." }],
  },

  // 8. Together
  {
    id: 'people-here', v: 3, format: 'lesson', roles: ALL, area: 'together', since: 'D-169, D-331, D-067, D-191, D-349',
    trigger: [{ event: 'peer-joined' }],
    pages: [
      { title: '{peer} is here', tab: 'here', body: 'Their square is bottom left, their cursor on the canvas, their selection marked in their colour. A faint square means they are away.', scene: 'peers-cursors' },
      { title: 'Follow them', tab: 'follow', body: 'Click their square to see what they see, wherever they go, into a plane and out. `esc`, a pan of your own, or their square again stops it.', scene: 'follow' },
    ],
  },
  {
    id: 'comment', v: 11, format: 'lesson', roles: ALL, area: 'together', since: 'D-192, D-197, D-349, D-393, D-398, D-402, D-405, D-412, D-416, D-435, D-436, D-457',
    trigger: [{ event: 'thread-open' }, { event: 'threads-open' }], within: 'threads',
    pages: [
      { title: 'Comments stay on things', tab: 'comments', body: 'Right-click a plane, card, text, link or task and pick `comment`. The conversation stays on that thing.', scene: 'thread' },
      { title: 'Its chip', tab: 'chip', body: 'A chip under its corner counts the messages. Magenta means something new for you; `@` means you were mentioned. Click the chip to open it.', scene: 'thread' },
      { title: 'Every conversation', tab: 'threads', body: "Talk, bottom left, opens the list beside the canvas: what's new on top, then channels, then things. Open one and the list becomes a rail beside it. Its head takes you to the thing; the arrows give Talk the window.", scene: 'threads-panel' },
      { title: 'A card in a message', tab: 'cards', body: 'Type `#` and part of a card’s name, then pick it: the card goes into your message. A press on it takes anyone to that card on the canvas.', scene: 'threads-panel' },
      { title: 'Channels', tab: 'channels', body: 'The plus in Talk’s head starts a conversation on nothing, for the whole team: name it, and your first message opens it.', scene: 'threads-panel' },
    ],
  },

  // 9. Canvases and settings
  {
    id: 'canvases', v: 5, format: 'lesson', roles: ALL, area: 'canvases', since: 'D-302, D-305, D-306, D-307, D-313, D-349, D-496, D-503',
    // After the menu closes (no `within`): a modal never covers an open menu.
    trigger: [{ event: 'crumb-open' }, { event: 'canvas-made' }, { event: 'canvas-switch' }, { event: 'to-canvas' }],
    pages: [
      { title: 'More than one canvas', tab: 'canvases', body: "Big work splits into canvases. The cover at the top left lists them; pick one to go there, or make a new one.", scene: 'canvases' },
      { roles: EDITORS, title: 'Move or share a piece', tab: 'move', body: 'In a piece\'s right-click, or on its left edge in edit, `move to…` takes it to another canvas. `also on…` puts the same piece there too; `⧉ 2` says it is on two.', scene: 'canvases-share' },
      { roles: EDITORS, title: 'Deleting a shared piece', tab: 'delete', body: 'Delete then asks: `only from here` keeps it on the other canvases, `delete everywhere` removes it from all of them.' },
    ],
  },
  {
    id: 'settings', v: 7, format: 'lesson', roles: ALL, area: 'settings', since: 'D-097, D-349, D-417, D-474, D-491',
    // Shown once Settings closes: a modal Window, nothing shows over it (D-349, D-359).
    trigger: [{ event: 'settings-open' }],
    pages: [
      { title: 'Settings', tab: 'you', body: 'YOU holds your account: how you sign in, another way to add, deleting it. And the display: how big everything on the screen is, theme, motion, the background. It is kept in this browser.' },
      { title: 'This workspace', tab: 'workspace', body: 'Under the workspace’s name: its name and what you are building, the people in it, and export: the whole workspace as a .zip. A line under a page says when something there waits for you.' },
    ],
  },
  {
    id: 'people-settings', v: 2, format: 'lesson', roles: OWNERS, area: 'settings', since: 'D-062, D-098, D-349',
    trigger: [{ event: 'settings-open', when: { page: 'people' } }], after: ['settings'],
    pages: [
      { title: "Who's in", tab: 'people', body: 'Owners let people in with a code or an email invite, and choose who edits and who only reads. A new code turns the old one off.' },
      { title: 'Asking to join', tab: 'asking', body: 'Someone who enters your code waits under `asking to join`. `let in` adds them as an editor; `deny` turns them away.' },
    ],
  },
  {
    id: 'viewer', v: 2, format: 'lesson', roles: VIEWERS, area: 'settings', since: 'D-098, D-349',
    trigger: [{ event: 'edit-refused' }],
    pages: [{ title: "You're reading here", body: 'As a viewer you can look, comment and keep your own documents, but not change the work. Ask an owner to make you an editor.' }],
  },
]

// A lesson by id.
export const lessonById = (id: string): Lesson | undefined => LESSONS.find((l) => l.id === id)
