// A card type as data (D-499, docs/specs/card-types.md §4): what a card of that type keeps, can do, shows on its face
// and in its panel, which links it expects, and what it means. The six (customer, problem, competitor, idea, feature,
// package) are the Founder pack (packs/founder.ts), fixed, in this same format; a workspace's own types come in phase 3.
// Phase 1 moves every `card.type === '…'` in the app onto these definitions, one step at a time (§9, steps 1.2–1.8).
import type { Stage } from './stage'
import type { CountSpec } from './counts'
import { founderPack } from './packs/founder'
import { inText, isOwnTypeId, OWN_CARDS, OWN_LIST } from './ownTypes'
import { a } from './words'
import type { AnyType } from './cards'
import type { FaceLook } from './faceLooks'
import { FOR, type Edge, type KnownKind } from './edges'

// What a type is for (ownTypes.ts, where a type's doc is read without importing this file).
import { TYPE_ROLES, type TypeRole } from './ownTypes'
export { TYPE_ROLES, type TypeRole }

// A field's kind (§4.1). The six's fields are stored under their own keys until phase 2 puts every type's in `values`.
export type FieldKind = 'text' | 'long' | 'number' | 'money' | 'choice' | 'choices' | 'scale' | 'date' | 'link' | 'check' | 'person'
export type TypeField = {
  key: string
  label: string
  kind: FieldKind
  // A choice's or choices' values, in their order.
  options?: readonly string[]
  // The head it stands under in its card's panel (D-538); none, under `details`. A workspace's own types' only for now.
  group?: string
  // Several values read as places (D-538 phase 4, a competitor's regions): a filter by `Europe` keeps `Germany` too.
  places?: true
  // One its type is given by what it can do (`givenFields`, ownTypes.ts: a plan's three, a tested one's status): there
  // while that is on, never renamed, moved or dropped alone.
  given?: true
}

// A list inside the card (§3.3): rows that live only in it. The six's: a competitor's features (their own collection,
// grouped by category, each matched to one of our features) and a feature's must-haves (scored in a matrix).
export type TypeList = {
  key: string
  label: string
  // What a row is called, one and many.
  one: string
  many: string
  // The field its rows are grouped by in the panel and on the face.
  groupBy?: string
  // Its rows matched to cards of this type (a competitor's feature ≈ our feature).
  matches?: AnyType
  // A workspace's own type's list compared with (D-538 step 1.4): each row ≈ one card of this type, kept on the row
  // (`ours`); the card's panel lists the rows matched to it. Any type, the six's too.
  compares?: AnyType
  // Its rows scored as a matrix's rows (a feature's criteria, D-249).
  scored?: boolean
  // Shown on the face as the card grows under the pointer (a competitor's features), or only in the panel.
  onFace: boolean
  // A workspace's own type's list (phase 4.2): its rows' fields besides their name, kept in `values` (ownTypes.ts).
  fields?: readonly TypeField[]
}

// What the app already knows how to do, switched on per type (§3.2, §3.3).
export type TypeAbilities = {
  // hypothesis → testing → validated / invalidated, evidence for and against (D-137).
  status: boolean
  // `part of` a card of the same type, folded into it as a tree (D-226).
  parts: boolean
  // Picks cards as members, folds them in or frames them on the plane (a package, D-239).
  holds: boolean
  // Read by decks and the priorities template (D-268, D-271).
  plan: boolean
  tags: boolean
}

// The face's slots (§4.2): one field beside the badge, rows under the title, small facts at the foot; by key, each
// field's look (faceLooks.ts); `wide` a card 12 grid steps across, not 8 (D-538 step 1.5).
export type FaceSlots = { head?: string; rows: readonly string[]; foot: readonly string[]; looks?: Readonly<Record<string, FaceLook>>; wide?: boolean }

// Which of a card's links a panel section lists (§4.3): any rule that fits; `out` the card is the link's start, `in`
// its end; `other` the card at the far end is of this type.
export type LinkMatch = { kinds?: readonly KnownKind[]; not?: readonly KnownKind[]; dir?: 'out' | 'in'; other?: AnyType }
// A section of links with a name, and what its `+` adds: a link of `kind` to a card of `types`, drawn from this card
// (`me`) or from the one picked (`other`); `count`, how many in its head; `matched`, the rows of others' lists matched
// to this card under it (our feature ≈ a competitor's, D-164).
export type LinkSection = {
  links: string
  match: readonly LinkMatch[]
  add: { label: string; types: readonly AnyType[]; kind: KnownKind; from: 'me' | 'other' }
  count?: boolean
  matched?: boolean
  // What a card with no link here is said to need (phase 5: `an idea`).
  needs?: string
}
// A section of the type's own choice fields, a row each, by key (a feature's plan, a package's rating).
export type FieldsSection = { section: string; fields: readonly string[] }

// Whether a link of a card fits a section's rule: the card at its start (`out`) or end (`in`), its kind among `kinds`
// and not among `not`, the card at the far end of the type `other` or of one like it (D-525).
export function linkFits(e: Pick<Edge, 'fromId' | 'toId' | 'fromType' | 'toType' | 'kind'>, cardId: string, m: LinkMatch): boolean {
  const out = e.fromId === cardId
  const kind = e.kind as KnownKind
  return (!m.kinds || m.kinds.includes(kind)) && (!m.not || !m.not.includes(kind)) && (!m.dir || (m.dir === 'out') === out) && (!m.other || isLike(out ? e.toType : e.fromType, m.other))
}
// The panel's sections in order (§4.3), as CardPanel draws them today: the abilities' and the type's own, its link
// sections, and `take` (links a section shows elsewhere, kept out of `other links`: parts, what a feature rests on).
// Every card's own ones (other links, planes, tasks, tags, notes, talk) always follow, so they aren't listed.
export type PanelItem =
  | 'status'
  | 'evidence'
  | 'parts'
  | 'profile'
  | 'restsOn'
  | 'holds'
  | `list:${string}`
  | LinkSection
  | FieldsSection
  | { take: readonly LinkMatch[] }

// A link this type expects (§4.4): drawing one from `from` to `to` gives it `kind`; `here` names it on `from`'s panel,
// `there` on `to`'s; `expected`, a card with none is pointed out (the agent's `unlinked`).
export type TypeRelation = { from: AnyType; kind: KnownKind; to: AnyType; here: string; there: string; expected?: boolean }

export type CardTypeDef = {
  id: AnyType
  name: string
  plural: string
  // Its colour: a token (the six's `--type-*`, D-498).
  tone: string
  // Its sign on its small card in the `+` menu (D-499), never on the plane's badge; a name in the drawn set phase 3 adds.
  icon: string
  // The `+` menu's letter (a package's starts picking the cards it will hold, D-239).
  letter: string
  // What it is and when to make one: the `+` menu's guide, the lessons, the agent (§7.1).
  meaning: string
  role?: TypeRole
  fixed: boolean
  // The bundle a workspace's own type came with (D-530, a bundle's id: `product`); none, made here. The six's is
  // Founder, being fixed (`bundleOf`).
  bundle?: string
  // Where its cards are kept until phase 2 (one `cards` collection), and the fields its title and notes are stored in.
  collection: string
  titleKey: string
  notesKey: string
  // The faint question an empty card asks (D-358), and its notes' hint.
  placeholder: string
  notesHint: string
  fields: readonly TypeField[]
  lists: readonly TypeList[]
  abilities: TypeAbilities
  face: FaceSlots
  panel: readonly PanelItem[]
  // `other links` is called `links` on a type whose link sections are only others' (a customer's).
  otherLinks: string
  relations: readonly TypeRelation[]
  // Where its cards are (D-536): one choice field and what each of its values means (stage.ts).
  stage?: Stage
  // What its cards' faces count (D-536, counts.ts): at most three numbers, worked out when read.
  counts?: readonly CountSpec[]
}

let byIdMade: Map<string, CardTypeDef> | null = null
const BY_ID = { has: (id: string) => byId().has(id), get: (id: string) => byId().get(id) }
const byId = () => (byIdMade ??= new Map<string, CardTypeDef>(founderPack().map((t) => [t.id, t])))

// A workspace's own types (ownTypes.ts, `cardTypes/`), asked after the pack, whose ids they can never take (`ct-…`).
// Where they come from, first that holds:
// - a scope (`withOwnTypes`): the types of the workspace in hand, for one synchronous piece of work (an op built on a
//   projection, a check, the server agent's run), so nothing about one workspace ever reaches another;
// - the workspace shown (`showOwnTypes`, the live data's list, data/workspaceData.ts; forgotten when it closes,
//   `forgetOwnTypes`), with a preview's own on top (`overlayOwnTypes`, agent/preview.ts) while one is drawn, dropped
//   with it. Two workspaces open at once (one leaving as the next comes, the gallery's examples side by side) are
//   asked in turn, the one told last first.
// Each list is replaced whole, never added to: a type deleted, previewed and dropped, or another workspace's is gone.
type OwnList = ReadonlyMap<string, CardTypeDef>
// A list keeps Test an idea's six as the workspace writes them too (D-538 phase 4 step 4.3): asked before their file's.
const listOf = (defs: readonly CardTypeDef[]): OwnList => new Map(defs.map((d) => [d.id, d]))
const ALONE = {}
const shown = new Map<object, { from: readonly CardTypeDef[]; list: OwnList; six?: ReadonlySet<string> }>()
let overlay: OwnList | null = null
let scope: OwnList | null = null

// A workspace shown's own types, in the order made: the whole list, replacing the one `from` told before (the same
// list again changes nothing). `from`: who shows it (one per open workspace); left out, the only one. `six`: which of
// the Founder bundle's six it shows (D-530, model/uses.ts `sixShown`); left out, all six.
export function showOwnTypes(defs: readonly CardTypeDef[], from: object = ALONE, six?: ReadonlySet<string>) {
  const was = shown.get(from)
  if (was?.from === defs && was.six === six) return
  shown.delete(from)
  shown.set(from, { from: defs, list: listOf(defs), six })
}
// A workspace closed: its types are no longer asked.
export const forgetOwnTypes = (from: object = ALONE) => void shown.delete(from)
// A preview's own types drawn over the shown ones while it is open; null drops them.
export function overlayOwnTypes(defs: readonly CardTypeDef[] | null) {
  overlay = defs ? listOf(defs) : null
}
// `fn` run with exactly these as the workspace's own types (nested scopes: the innermost), the list before back after.
// Synchronous work only: what runs after an await is outside it.
export function withOwnTypes<T>(defs: readonly CardTypeDef[], fn: () => T): T {
  const was = scope
  scope = listOf(defs)
  try {
    return fn()
  } finally {
    scope = was
  }
}
// Test an idea's six, each as the workspace in hand writes it (its `cardTypes/{customer…}`), else as its file has it.
const sixHere = (): readonly CardTypeDef[] => founderPack().map((t) => ownOf(t.id) ?? t)
const shownLists = (): OwnList[] => [...shown.values()].reverse().map((s) => s.list)
function ownOf(id: string): CardTypeDef | undefined {
  if (scope) return scope.get(id)
  const over = overlay?.get(id)
  if (over) return over
  for (const l of shownLists()) {
    const t = l.get(id)
    if (t) return t
  }
  return undefined
}

// The Founder bundle's six this workspace shows (D-530): all of them in a scope, with no workspace shown, or where the
// one shown didn't say; else the ones its use cases bring or its cards still are. Offered in the `+`, the card types
// window and Settings, and to the agent; a card of one not shown is still read as its type (`findType`).
export function shownSix(): readonly CardTypeDef[] {
  if (scope) return sixHere()
  const six = [...shown.values()].reverse()[0]?.six
  return six ? sixHere().filter((t) => six.has(t.id)) : sixHere()
}

// The workspace's own types as stored, in the order made (in a scope, the scope's).
export function ownTypes(): CardTypeDef[] {
  if (scope) return [...scope.values()].filter((t) => !BY_ID.has(t.id))
  const out = new Map<string, CardTypeDef>()
  for (const l of shownLists()) for (const [id, t] of l) if (!out.has(id) && !BY_ID.has(id)) out.set(id, t)
  return [...out.values()]
}
// The flow (phase 5, §4.4): nobody sets it, it's read from the links. A type comes after those it links to, and keeps the
// order it was made in where its links don't say; types that link round in a circle keep that order too. The pack links
// to none of a workspace's own, so it stays first, in its own order (D-045).
export function inFlow(own: readonly CardTypeDef[]): CardTypeDef[] {
  const byId = new Map<string, CardTypeDef>(own.map((t) => [t.id, t]))
  const out: CardTypeDef[] = []
  const seen = new Set<string>()
  const put = (t: CardTypeDef) => {
    if (seen.has(t.id)) return
    seen.add(t.id)
    for (const r of t.relations) if (byId.has(r.to)) put(byId.get(r.to)!)
    out.push(t)
  }
  own.forEach(put)
  return out
}
// The types a card can be made of, in the `+` menu's order (D-499 step 3.1): the pack's (never a package, made from a
// selection), then the workspace's own in the flow's order.
export const addableTypes = (): CardTypeDef[] => [...shownSix().filter((t) => !t.abilities.holds), ...inFlow(ownTypes())]
// The pack's type that holds others (a package): what `package these` and the `+`'s package make, asked by its
// ability, never by its name (check:kit's typeName).
export const holderType = (): CardTypeDef => sixHere().find((t) => t.abilities.holds)!
// That holder while the workspace shows it (D-530): `package these` and the `+`'s package only then.
export const shownHolder = (): CardTypeDef | undefined => shownSix().find((t) => t.abilities.holds)
// Every type here that holds cards (D-531): the package while shown, then the workspace's own with holds on, in the
// flow's order. Each is drawn as a frame, never made as a card.
export const holderTypes = (): CardTypeDef[] => [...shownSix().filter((t) => t.abilities.holds), ...inFlow(ownTypes()).filter((t) => t.abilities.holds)]
// The word a type is said by on the screen: a workspace's own type its name (`Revenue`), never its id; one no longer
// there `unknown type`; the six their id (`customer`), as ever (D-502).
export const typeWord = (id: string): string => ownOf(id)?.name ?? (BY_ID.has(id) ? id : UNKNOWN_WORD)
const anyType = (id: string) => ownOf(id) ?? BY_ID.get(id)

// A card whose type isn't there (deleted while cards were of it, another tab's undo, a crafted write): drawn as a plain
// card that says so, never thrown on; it can be given another type or deleted (the fix plan's decision 1).
export const UNKNOWN_WORD = 'unknown type'
const unknownTypes = new Map<string, CardTypeDef>()
export function unknownType(id: string): CardTypeDef {
  let t = unknownTypes.get(id)
  if (!t) {
    t = {
      id: id as AnyType,
      name: UNKNOWN_WORD,
      plural: `${UNKNOWN_WORD}s`,
      tone: 'var(--fg-dim)',
      icon: 'star',
      letter: '',
      meaning: 'A card whose type is no longer in this workspace: give it another type, or delete it.',
      fixed: false,
      collection: OWN_CARDS,
      titleKey: 'title',
      notesKey: 'body',
      placeholder: 'Which card?',
      notesHint: '',
      fields: [],
      lists: [],
      abilities: { status: false, parts: false, holds: false, plan: false, tags: true },
      face: { rows: [], foot: [] },
      panel: [],
      otherLinks: 'links',
      relations: [],
    }
    unknownTypes.set(id, t)
  }
  return t
}
// Whether a type is one the workspace has (the pack's or its own); a card of any other is an `unknown type` card.
export const isKnownType = (id: string | null | undefined) => !!findType(id)

// A type by an id that may name none (old data, a matrix axis with no type, a type deleted): undefined then.
export const findType = (id: string | null | undefined): CardTypeDef | undefined => (id ? anyType(id) : undefined)

// Asked of a type by what it can do or what it is for, never by its name (D-499): an unknown type can do nothing.
export const typeCan = (id: string | undefined, ability: keyof TypeAbilities) => !!findType(id)?.abilities[ability]
export const hasRole = (id: string | undefined, role: TypeRole) => findType(id)?.role === role
export const hasField = (id: string | undefined, key: string) => !!findType(id)?.fields.some((f) => f.key === key)
// Whether another type's list matches its rows to cards of this one (our feature ≈ a competitor's, D-164).
export const isMatched = (id: string | undefined) => !!id && sixHere().some((t) => t.lists.some((l) => l.matches === id))
// Whether a type has a list scored as a matrix's rows (a feature's must-haves, D-249), so a matrix axis unfolds it.
export const isScored = (id: string | null | undefined) => !!findType(id)?.lists.some((l) => l.scored)
// The type that plays a role (the six have one each).
export const typeOfRole = (role: TypeRole): CardTypeDef | undefined => sixHere().find((t) => t.role === role)
// The workspace's own types that play it, in the flow's order (a person's Segment beside the pack's customer).
const ownOfRole = (role: TypeRole): CardTypeDef[] => [...shownSix(), ...inFlow(ownTypes())].filter((t) => t.role === role)
// The pack's type a workspace's own is like, by the role it was given (D-525: a Complaint like a problem); any other type
// is itself.
const kinOf = (t: CardTypeDef | undefined): CardTypeDef | undefined => (t && t.role ? (typeOfRole(t.role) ?? t) : t)
// Whether a type is `to`, or a workspace's own that is like it.
const isLike = (id: string | undefined, to: AnyType): boolean => id === to || (!!id && kinOf(findType(id))?.id === to)
// A type and the workspace's own that are like it, in the flow's order: what a place that takes one of them takes.
export function andLike(id: AnyType): AnyType[] {
  const t = findType(id)
  return [id, ...(t?.fixed && t.role ? ownOfRole(t.role).flatMap((o) => (o.id === id ? [] : [o.id])) : [])]
}
// How two types link, by their own words first, then by what each is like (an Experiment like an idea `solves` a
// Complaint like a problem, as an idea does a problem).
export function relationOf(from: string, to: string, kind?: string): TypeRelation | undefined {
  const [f, t] = [findType(from), findType(to)]
  const kin = kinOf(t)?.id
  const fits = (r: TypeRelation) => !kind || r.kind === kind
  return f?.relations.find((r) => r.to === to && fits(r)) ?? [...(f?.relations ?? []), ...(kinOf(f)?.relations ?? [])].find((r) => r.to === kin && fits(r))
}
// Whether cards of a type are tagged for a customer, or are who others are for.
export const isTagged = (t: CardTypeDef): boolean => t.role === 'who' || !!kinOf(t)?.relations.some((r) => r.kind === FOR)
// Every type with a plan (priority, impact, effort), the pack's first: what a priorities deck takes.
export const plannedTypes = (): CardTypeDef[] => [...sixHere(), ...inFlow(ownTypes())].filter((t) => t.abilities.plan)
// The list a type shows on its face as it grows under the pointer (a competitor's features).
export const faceList = (id: string | undefined): TypeList | undefined => findType(id)?.lists.find((l) => l.onFace)

// The list whose rows are matched to cards of ours (a competitor's features, D-164; those of a type like one, D-525).
export const matchedList = (id: string | undefined): TypeList | undefined => findType(id)?.lists.find((l) => l.matches)
// Whether a type keeps a list of its own (phase 4.2).
export const hasOwnList = (id: string | undefined) => !!findType(id)?.lists.some((l) => l.key === OWN_LIST)

// A card's type: never throws; one not there is an `unknown type` (above).
export const typeDef = (id: AnyType): CardTypeDef => anyType(id) ?? unknownType(id)

// Every type in the flow's order (D-045: customers → problems → competitors → ideas → features, then packages).
export const typesInOrder = (): readonly CardTypeDef[] => sixHere()

// One thing of every type, by its id: its colour, its plural, its question (what the app kept as a map per type).
// Its keys are the pack's; a workspace's own type is answered too when asked by its id (`map[type]`).
export const typeMap = <V>(pick: (t: CardTypeDef) => V) =>
  new Proxy(Object.fromEntries(sixHere().map((t) => [t.id, pick(t)])) as Record<AnyType, V>, {
    get: (base, k) => {
      if (typeof k !== 'string' || k in base) return Reflect.get(base, k)
      const own = ownOf(k) ?? (isOwnTypeId(k) ? unknownType(k) : undefined)
      return own ? pick(own) : undefined
    },
  })

// Whether it is a workspace's own type that cards are for (`who`), as the pack's customer is.
const ownWho = (t: CardTypeDef | undefined) => !!t && t.role === 'who'

// The kind a link gets when drawn from a card of one type to one of another (§4.4): the relation between them or
// between those they are like; to one
// of a type that cards are for, `for`; else `relates`.
export const linkKindFor = (from: AnyType, to: AnyType): KnownKind =>
  relationOf(from, to)?.kind ?? (ownWho(findType(to)) && !hasRole(from, 'who') ? FOR : 'relates')

// A type's name in a sentence, with its article: `an idea`, `a business case`.
export const aType = (id: AnyType): string => a(inText(typeDef(id).name))

// A type's panel with what the workspace's own types' links add to it (phase 5): a section for each link of its own, and
// one for each own type that links to it, under the name that type gave it. They come before the pack's link sections,
// which would take the same links first (a customer's `tagged for them` takes every `for`). A type like one of the pack's
// has that one's link sections too (D-525), and every section takes the types like those it takes. A link to a type that is
// gone adds nothing. The pack's own links have their sections in its panels already.
export function panelOf(def: CardTypeDef): readonly PanelItem[] {
  const mine = def.relations.filter((r) => isKnownType(r.to))
  const word = (id: AnyType) => inText(typeDef(id).name)
  // Its own link to the same kind of card says what its model's section would.
  const kin = def.role === 'who' ? undefined : kinOf(def)
  const said = (i: LinkSection) => mine.some((r) => r.kind === i.add.kind && i.add.from === 'me' && i.add.types.includes(r.to))
  // The model's link sections as its panel works them out (its own are its links, D-540), never its kin's again.
  // Whom it is for it asks itself (its own links, taggedFor).
  const model = kin && kin !== def ? panelOf(kin).filter((i): i is LinkSection => typeof i !== 'string' && 'links' in i && i.add.kind !== FOR && !said(i)) : []
  const wide = (i: PanelItem): PanelItem => {
    if (typeof i === 'string' || !('links' in i)) return i
    const types = [...new Set(i.add.types.flatMap(andLike))]
    // Whom it's for is asked by a section each (taggedFor).
    return types.length === i.add.types.length || (i.add.kind === FOR && i.add.from === 'me') ? i : { ...i, add: { ...i.add, types } }
  }
  const added: LinkSection[] = [
    ...mine.map((r): LinkSection => ({
      // Two links of one kind say where each goes.
      links: mine.some((x) => x !== r && x.kind === r.kind) ? `${r.here} · ${inText(typeDef(r.to).plural)}` : r.here,
      match: [{ kinds: [r.kind], dir: 'out', other: r.to }],
      add: { label: word(r.to), types: [r.to], kind: r.kind, from: 'me' },
      ...(r.expected ? { needs: aType(r.to) } : {}),
    })),
    ...[...shownSix(), ...inFlow(ownTypes())].flatMap((t) =>
      t.relations.filter((r) => r.to === def.id).map((r): LinkSection => ({
        links: inText(r.there),
        match: [{ kinds: [r.kind], dir: 'in', other: r.from }],
        add: { label: word(r.from), types: [r.from], kind: r.kind, from: 'other' },
        count: true,
      })),
    ),
    ...model,
    ...taggedFor(def),
  ]
  const panel = def.panel.map(wide)
  if (!added.length) return panel
  const at = def.panel.findIndex((i) => typeof i !== 'string' && ('links' in i || 'take' in i))
  const put = added.map(wide)
  return at < 0 ? [...panel, ...put] : [...panel.slice(0, at), ...put, ...panel.slice(at)]
}

// What a type that cards are for adds (§4.5): on its own panel the cards tagged for it, on every other type's a way to tag
// one of it, unless its own links say so already.
function taggedFor(def: CardTypeDef): LinkSection[] {
  if (ownWho(def)) {
    const types = addableTypes().filter((t) => t.role !== 'who').map((t) => t.id)
    return [{ links: 'tagged for them', match: [{ kinds: [FOR], dir: 'in' }], add: { label: 'tag a card', types, kind: FOR, from: 'other' } }]
  }
  if (def.role === 'who') return []
  return ownOfRole('who')
    .filter((w) => !def.relations.some((r) => r.to === w.id))
    .map((w) => ({ links: 'for', match: [{ kinds: [FOR], dir: 'out', other: w.id }], add: { label: inText(w.name), types: [w.id], kind: FOR, from: 'me' } }))
}

// The links a card of one of the pack's types is expected to have (`expected` relations): one with none is unlinked (the agent's gaps).
export const expectedLinks = (): TypeRelation[] => sixHere().flatMap((t) => t.relations.filter((r) => r.expected))
