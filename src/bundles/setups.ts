// A bundle's setups (D-538 phase 2 step 6, founder-bundle.md §5): ready-made matrices, tables and decks written as
// data in its file, naming types by key (a key of this bundle, of one it needs, or one of the app's six), with no ids:
// those are made when one is used, and a key becomes the type's id here (the record's, else `ct-<key>`). The matrix,
// table and deck menus offer the app's own (the blank ones, every card, tasks, priorities) and the setups of the
// bundles installed here (`templatesFor`); the agent's `template` names one of them too. Pure.
//
// The ops read it, and they load right after the first screen: so only the files that have setups are read here
// (`SETUP_BUNDLES`), not all four (tests/unit/bundleSetups.test.ts holds that every file with setups is listed).
import type { BundleData } from './format'
import founder from './founder.json'
import { installedOf, type InstalledBundle } from '../model/installed'
import { usesOf } from '../model/uses'
import { andLike } from '../model/cardTypes'
import type { AnyType } from '../model/cards'
import { newId, SCALES } from '../model/scales'
import type { Axis, MatrixSetup } from '../model/matrix'
import type { Column, FieldRef, TableSetup } from '../model/table'
import type { CellKind, OwnKind, Unfold } from '../model/shapes'
import type { BoxName, KanbanSetup } from '../data/tasks'
import { MATRIX_APP } from '../model/matrix'
import { TABLE_APP } from '../model/table'
import { DECK_APP } from '../model/kanbanCards'
import { sixOf } from '../model/packs/founder'

export const SETUP_KINDS = ['matrix', 'table', 'deck'] as const
export type SetupKind = (typeof SETUP_KINDS)[number]

// An axis of a matrix: every card of a type (and the workspace's own like it), or names typed (`noun` says what one is).
export type SetupAxis = { type?: string; noun?: string; names?: string[]; unfold?: Unfold }
export type MatrixData = { rows: SetupAxis; cols: SetupAxis; cell: CellKind; scale: string; notRelevant?: boolean; confidence?: boolean; reading?: boolean }
// A table: the cards of these types (`like`: and the workspace's own like them), its columns a card's field (a field of
// a bundle's type written `key:field`) or its own, of a kind (a scale by its key).
export type TableColumnData = { field?: string; name?: string; kind?: OwnKind; scale?: string }
export type TableData = { types: string[]; like?: boolean; cols: TableColumnData[] }
// A deck that holds cards: those of these types, in columns by a field (and rows by another), corners named.
export type DeckData = { types: string[]; colField: string; rowField?: string; names?: BoxName[] }
export type BundleSetup = { key: string; name: string; hint: string } & ({ kind: 'matrix'; matrix: MatrixData } | { kind: 'table'; table: TableData } | { kind: 'deck'; deck: DeckData })

// A setup to start from, as the menus list it: the app's, or a bundle's (`bundle` its name).
export type Template<S> = { key: string; name: string; hint: string; bundle?: string; setup: (id?: () => string) => S }
export type SetupShape = { matrix: MatrixSetup; table: TableSetup; deck: Partial<KanbanSetup> }

const stepsOf = (scale: string) => (SCALES.find((s) => s.key === scale) ?? SCALES[0]).steps

function axisOf(a: SetupAxis, idOf: (k: string) => string, id: () => string): Axis {
  const type = a.type ? (idOf(a.type) as AnyType) : undefined
  const like = type ? andLike(type) : []
  return {
    ...(type ? { type } : {}),
    // Those like it, when the workspace has any.
    ...(like.length > 1 ? { also: like.slice(1) } : {}),
    ...(a.noun ? { noun: a.noun } : {}),
    ...(a.unfold ? { unfold: a.unfold } : {}),
    items: (a.names ?? []).map((name) => ({ id: id(), name })),
  }
}

const fieldOf = (f: string, idOf: (k: string) => string): FieldRef => (f.includes(':') ? (`${idOf(f.split(':')[0])}:${f.split(':')[1]}` as FieldRef) : (f as FieldRef))

// A bundle's setup made, its keys named by this workspace's ids.
export function madeSetup<K extends SetupKind>(given: BundleSetup, idOf: (k: string) => string, id: () => string = newId): SetupShape[K] {
  const s = given as BundleSetup
  if (s.kind === 'matrix') {
    const m = s.matrix
    return { rows: axisOf(m.rows, idOf, id), cols: axisOf(m.cols, idOf, id), cell: m.cell, steps: stepsOf(m.scale), ...(m.notRelevant ? { notRelevant: true } : {}), ...(m.confidence ? { confidence: true } : {}), ...(m.reading ? { reading: true } : {}) } as unknown as SetupShape[K]
  }
  if (s.kind === 'table') {
    const t = s.table
    const types = t.types.map(idOf)
    const cols: Column[] = t.cols.map((c) => ({ id: id(), ...(c.field ? { field: fieldOf(c.field, idOf) } : {}), ...(c.name ? { name: c.name } : {}), ...(c.kind ? { kind: c.kind } : {}), ...(c.scale ? { steps: stepsOf(c.scale) } : {}) }))
    return { rows: { rules: [{ field: 'type', values: t.like ? [...new Set(types.flatMap((x) => andLike(x as AnyType)))] : types }], items: [] }, cols } as unknown as SetupShape[K]
  }
  const d = s.deck
  return { holds: 'cards', colField: d.colField, ...(d.rowField ? { rowField: d.rowField } : {}), source: { rules: [{ field: 'type', values: d.types.map(idOf) }], items: [] }, ...(d.names ? { names: d.names.map((n) => ({ ...n })) } : {}) } as unknown as SetupShape[K]
}

// A key's id here: the record's (what installing gave it), else the id a key gets (one of the app's six stays itself).
const idsOf = (b: BundleData, record?: InstalledBundle) => (k: string) => record?.ids[k] ?? (sixOf(b.id).includes(k) || !b.types.some((t) => t.key === k) ? k : `ct-${k}`)

// A bundle's setups of one kind, as templates.
export function bundleTemplates<K extends SetupKind>(kind: K, b: BundleData, record?: InstalledBundle): Template<SetupShape[K]>[] {
  return (b.setups ?? [])
    .filter((s): s is BundleSetup & { kind: K } => s.kind === kind)
    .map((s) => ({ key: s.key, name: s.name, hint: s.hint, bundle: b.name, setup: (id?: () => string) => madeSetup(s, idsOf(b, record), id) }))
}

// The bundles that have setups, as their files write them.
export const SETUP_BUNDLES = [founder] as unknown as readonly BundleData[]

const APP: { [K in SetupKind]: { first: Template<SetupShape[K]>[]; last: Template<SetupShape[K]>[] } } = { matrix: MATRIX_APP, table: TABLE_APP, deck: DECK_APP }

// What a menu offers: the app's own first ones, the setups of the bundles installed here, then the app's last ones
// (a blank one ends the list, as it always did).
export function templatesFor<K extends SetupKind>(kind: K, installed: ReadonlySet<string>, records: readonly InstalledBundle[] = []): Template<SetupShape[K]>[] {
  const app = APP[kind] as { first: Template<SetupShape[K]>[]; last: Template<SetupShape[K]>[] }
  const here = SETUP_BUNDLES.filter((b) => installed.has(b.id)).flatMap((b) => bundleTemplates(kind, b, records.find((r) => r.id === b.id)))
  return [...app.first, ...here, ...app.last]
}

// As if every bundle were here: the gallery's, and the agent's words, which name any (one of a bundle not here is
// refused, saying which bundle to add: `templateNamed`).
export const everyTemplate = <K extends SetupKind>(kind: K) => templatesFor(kind, new Set(SETUP_BUNDLES.map((b) => b.id)))
export const templateKeys = (kind: SetupKind): string[] => [...new Set(everyTemplate(kind).map((t) => t.key))]

// A template by its key here, or the bundle that has it (not installed here), or nothing by that key.
export function templateNamed<K extends SetupKind>(kind: K, key: string, installed: ReadonlySet<string>, records: readonly InstalledBundle[] = []): { template?: Template<SetupShape[K]>; bundle?: string } {
  const template = templatesFor(kind, installed, records).find((t) => t.key === key)
  if (template) return { template }
  return { bundle: SETUP_BUNDLES.find((b) => (b.setups ?? []).some((x) => x.kind === kind && x.key === key))?.name }
}

// The bundles installed in a workspace as read: its records and its ticked use cases (installedOf).
export const installedHere = (ws: { bundles?: readonly InstalledBundle[]; workspace?: { uses?: unknown } | null }) => installedOf(ws, usesOf(ws.workspace))
