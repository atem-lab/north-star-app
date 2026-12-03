// A seed for the flows that write (scripts/check-flows.mjs `seed`): one deck (a kanban holding tasks, D-251) with two
// columns, two tasks in the first and one in the second, so a task has a next column to go to and company there.
export const DECK = {
  name: 'Deck',
  pieces: [
    {
      id: 'p-deck',
      kind: 'kanban',
      x: 0,
      y: 0,
      w: 1000,
      h: 600,
      name: 'Launch',
      kanban: {
        cols: [
          { id: 'todo', name: 'todo' },
          { id: 'doing', name: 'doing' },
        ],
      },
    },
  ],
  tasks: [
    { id: 't-cooks', pieceId: 'p-deck', col: 'todo', order: 1, title: 'Call ten home cooks' },
    { id: 't-menu', pieceId: 'p-deck', col: 'todo', order: 2, title: 'Write the first menu' },
    { id: 't-site', pieceId: 'p-deck', col: 'doing', order: 1, title: 'Put up the waitlist page' },
  ],
}

// The deck in focus, as the address opens it.
export const deckFocus = (ids) => `/workspaces/${ids.wid}?focus=${ids.pieces.Launch}`
