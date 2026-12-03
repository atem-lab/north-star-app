// A seed for the flows that write (scripts/check-flows.mjs `seed`): the bundle's collections, as an export's
// workspace.json holds them, each doc with its own id (the import gives new ones; `f.ids` maps them back by piece name
// and card title). One plane, 01 Lunch: a customer, the problem they have and the idea that solves it, linked.
export const LUNCH = {
  name: 'Lunch',
  pieces: [{ id: 'p-lunch', kind: 'plane', x: 0, y: 0, w: 1200, h: 725, name: '01 Lunch' }],
  customers: [{ id: 'c-office', pieceId: 'p-lunch', title: 'Office workers', x: 100, y: 100 }],
  problems: [{ id: 'r-greasy', pieceId: 'p-lunch', title: 'Lunch is greasy and dear', x: 100, y: 300 }],
  ideas: [{ id: 'i-preorder', pieceId: 'p-lunch', title: 'Pre-order from home cooks', x: 100, y: 500 }],
  edges: [
    { id: 'e-solves', fromId: 'i-preorder', toId: 'r-greasy', kind: 'solves' },
    { id: 'e-for', fromId: 'r-greasy', toId: 'c-office', kind: 'for' },
  ],
}

// The plane in focus, as the address opens it.
export const lunchFocus = (ids) => `/workspaces/${ids.wid}?focus=${ids.pieces['01 Lunch']}`
