// A seed for flows/remaining.flow.mjs' 2.4: one plane, 01 Lunch (1200 wide), a card at its left and one at its right
// edge (a card is 200 wide), where a card's panel would cover it unless the view makes room.
export const EDGE = {
  name: 'Edge',
  pieces: [{ id: 'p-lunch', kind: 'plane', x: 0, y: 0, w: 1200, h: 725, name: '01 Lunch' }],
  customers: [{ id: 'c-office', pieceId: 'p-lunch', title: 'Office workers', x: 100, y: 100 }],
  problems: [{ id: 'r-greasy', pieceId: 'p-lunch', title: 'Lunch is greasy and dear', x: 1000, y: 300 }],
}

export const edgeFocus = (ids) => `/workspaces/${ids.wid}?focus=${ids.pieces['01 Lunch']}`
