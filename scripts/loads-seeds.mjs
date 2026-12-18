// The workspaces `npm run measure:loads` opens (docs/specs/loads.md): made the same on every run, so what the measure
// counts (listeners started, documents read) is the same too. Bundle-shaped, as an export's workspace.json holds a
// workspace (the app's own import makes them: src/data/flowSeed.ts, born moved: the six's cards in `cards`, a
// competitor's features in `items`, `cardsIn: 'cards'` on the workspace, as every live one is since D-499's move).
// - small: a workspace a week old.
// - big: as big as the biggest real one measured by hand on 2026-12-03 (39 pieces, 116 cards, about 3,400 matrix
//   cells, 1,100 comparisons, 240 links): where waiting for everything is felt.
const STEPS = ['none', 'partial', 'full', 'better']
const KINDS = ['interview', 'quote', 'data', 'observation', 'link']

function workspace(name, n) {
  const pieces = []
  const cards = { customers: [], problems: [], competitors: [], ideas: [], features: [] }
  const out = { name, pieces, ...cards, competitorFeatures: [], comparisons: [], edges: [], evidence: [], labels: [], cells: [], tasks: [] }
  // Planes in a row, each with its share of every type's cards laid on a grid.
  for (let p = 0; p < n.planes; p++) pieces.push({ id: `plane-${p}`, kind: 'plane', x: p * 1400, y: 0, w: 1200, h: 900, name: `${String(p + 1).padStart(2, '0')} Plane` })
  let spot = 0
  for (const [type, count] of Object.entries(n.cards))
    for (let i = 0; i < count; i++) {
      const plane = spot % n.planes
      const at = Math.floor(spot / n.planes)
      cards[type].push({ id: `${type}-${i}`, pieceId: `plane-${plane}`, title: `${type.slice(0, -1)} ${i + 1}`, x: 25 + (at % 5) * 225, y: 25 + Math.floor(at / 5) * 125 })
      spot++
    }
  for (let i = 0; i < n.labels; i++) out.labels.push({ id: `label-${i}`, pieceId: `plane-${i % n.planes}`, kind: 'paragraph', text: `A note about the plan, number ${i + 1}.`, x: 25, y: 700 + (i % 4) * 40 })
  // Links: each idea solves a problem, each problem is a customer's, features to ideas, round and round until enough.
  const pairs = [['ideas', 'problems', 'solves'], ['problems', 'customers', 'for'], ['features', 'ideas', 'relates']]
  for (let i = 0; out.edges.length < n.edges; i++) {
    const [from, to, kind] = pairs[i % pairs.length]
    const a = cards[from][Math.floor(i / pairs.length) % cards[from].length]
    const b = cards[to][(Math.floor(i / pairs.length) * 7 + Math.floor(i / (pairs.length * cards[from].length))) % cards[to].length]
    if (!a || !b) break
    out.edges.push({ id: `edge-${i}`, fromId: a.id, toId: b.id, kind, label: `l${i}` })
  }
  const tested = [...cards.customers, ...cards.problems, ...cards.ideas]
  for (let i = 0; i < n.evidence; i++) out.evidence.push({ id: `ev-${i}`, nodeId: tested[i % tested.length].id, text: `What we heard, number ${i + 1}: they do it by hand today.`, kind: KINDS[i % KINDS.length], stance: i % 4 ? 'supports' : 'contradicts' })
  for (let i = 0; i < n.theirFeatures; i++) out.competitorFeatures.push({ id: `cf-${i}`, competitorId: cards.competitors[i % cards.competitors.length].id, name: `Their feature ${i + 1}` })
  for (let i = 0; out.comparisons.length < n.comparisons; i++) {
    const f = cards.features[i % cards.features.length]
    const c = cards.competitors[Math.floor(i / cards.features.length)]
    if (!c) break
    out.comparisons.push({ id: `cmp-${i}`, featureId: f.id, competitorId: c.id })
  }
  // The first matrix is features × competitors (every card of each joins by itself); the others are typed names.
  const matrix = (id, name, x, setup) => pieces.push({ id, kind: 'matrix', x, y: 1000, w: 900, h: 600, name, matrix: { cell: 'scale', steps: STEPS.map((s) => ({ id: s, glyph: '●', label: s, tone: 'cyan' })), ...setup } })
  const fill = (id, rows, cols) => rows.forEach((r, i) => cols.forEach((c, j) => out.cells.push({ id: `${id}-${i}-${j}`, matrixId: id, row: r, col: c, value: STEPS[(i + j) % STEPS.length] })))
  if (n.matrices > 0) {
    matrix('matrix-0', 'Coverage', 0, { rows: { type: 'feature', items: [] }, cols: { type: 'competitor', items: [] } })
    fill('matrix-0', cards.features.map((c) => c.id), cards.competitors.map((c) => c.id))
  }
  for (let m = 1; m < n.matrices; m++) {
    // Ids as the app gives a typed row or column (six of 0-9a-z, any of them first), the same on every run.
    const id = (k) => ((k * 2654435761) % 2176782336).toString(36).padStart(6, '0')
    const rows = Array.from({ length: n.side }, (_, i) => ({ id: id(m * 1000 + i + 1), name: `Row ${i + 1}` }))
    const cols = Array.from({ length: n.side }, (_, i) => ({ id: id(m * 1000 + 500 + i + 1), name: `Column ${i + 1}` }))
    matrix(`matrix-${m}`, `Scores ${m}`, m * 1000, { rows: { items: rows }, cols: { items: cols } })
    fill(`matrix-${m}`, rows.map((r) => r.id), cols.map((c) => c.id))
  }
  if (n.tasks) {
    pieces.push({ id: 'deck', kind: 'kanban', x: 0, y: 1700, w: 1000, h: 600, name: 'Launch', kanban: { cols: [{ id: 'todo', name: 'todo' }, { id: 'doing', name: 'doing' }, { id: 'done', name: 'done' }] } })
    for (let i = 0; i < n.tasks; i++) out.tasks.push({ id: `task-${i}`, pieceId: 'deck', col: ['todo', 'doing', 'done'][i % 3], order: i + 1, title: `Task ${i + 1}` })
  }
  return out
}

export const SEEDS = {
  small: workspace('Small', { planes: 2, cards: { customers: 3, problems: 4, competitors: 6, ideas: 4, features: 8 }, labels: 6, edges: 12, evidence: 8, theirFeatures: 12, comparisons: 16, matrices: 1, side: 0, tasks: 6 }),
  big: workspace('Big', { planes: 6, cards: { customers: 7, problems: 10, competitors: 30, ideas: 14, features: 45 }, labels: 70, edges: 240, evidence: 135, theirFeatures: 210, comparisons: 1100, matrices: 3, side: 32, tasks: 40 }),
}

// The workspaces page with many workspaces (REFACTOR-PLAN D1, docs/specs/glance.md): `n` workspaces another person
// shares with you, each visited by you, with their changes since, tasks they gave you (one finished), its picture,
// and in the ones you own someone asking to join. Written past the rules (the emulator's admin), as a team's months
// would leave them: the documents' paths and fields, in the order to write them. Each kept as moved (`cardsIn`), as the
// rules have every new workspace.
export function manyWorkspaces(me, other, n = 20, now = Date.now()) {
  const docs = []
  const put = (path, fields) => docs.push({ path, fields })
  const visited = now - 2 * 86_400_000
  for (let i = 0; i < n; i++) {
    const wid = `many-${me.slice(0, 8)}-${i}`
    const owner = i % 2 === 0
    put(`workspaces/${wid}`, { name: `Team ${i + 1}`, ownerId: other, memberIds: [other, me], roles: { [other]: 'owner', [me]: owner ? 'owner' : 'editor' }, inviteCode: `MANY${String(i).padStart(4, '0')}`, cardsIn: 'cards', createdAt: now - (n - i) * 86_400_000 })
    put(`workspaces/${wid}/members/${me}`, { name: 'Me', joinedAt: now - 30 * 86_400_000 })
    put(`workspaces/${wid}/members/${other}`, { name: 'Ayla Kaya', joinedAt: now - 30 * 86_400_000 })
    put(`workspaces/${wid}/threadReads/${me}`, { seen: {}, visited, tasks: visited, updatedAt: visited })
    put(`workspaces/${wid}/summary/main`, { by: other, at: now - 3_600_000, n: 0, pieces: '', cards: '' })
    for (let c = 0; c < 3; c++) put(`workspaces/${wid}/changes/ch-${c}`, { by: other, at: now - (c + 1) * 3_600_000, kinds: ['ideas'], ids: `idea-${c},idea-${c + 1}`, actor: 'person' })
    put(`workspaces/${wid}/pieces/deck`, { kind: 'kanban', x: 0, y: 0, w: 1000, h: 600, name: 'Launch', createdAt: now - 10 * 86_400_000, kanban: { cols: [{ id: 'todo', name: 'todo' }, { id: 'done', name: 'done', done: true }] } })
    for (let t = 0; t < 2; t++)
      put(`workspaces/${wid}/tasks/task-${t}`, { pieceId: 'deck', col: t ? 'done' : 'todo', order: t + 1, title: `Task ${t + 1} of team ${i + 1}`, assignee: me, assigneeName: 'Me', givenBy: other, givenAt: now - 3_600_000, uid: other, createdAt: now - 3_600_000, updatedAt: now - 3_600_000 })
    if (owner) put(`joinRequests/${wid}_asker`, { workspaceId: wid, uid: 'asker', name: 'Someone', code: `MANY${String(i).padStart(4, '0')}`, createdAt: now - 3_600_000 })
  }
  return docs
}
