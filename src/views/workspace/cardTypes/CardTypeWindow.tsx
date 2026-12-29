// The card types window (D-499 phase 3, step 3.2; docs/specs/card-types.md §6, direction A "Workshop", picked in phase
// 0): the workspace's types on the paper side (the Founder pack's six, then its own), the type picked as aligned rows in
// the middle, a live card of it on the right. A workspace's own type is changed where it's shown (step 3.3): its name,
// colour, meaning and fields (added, renamed, moved, on the face or in the panel), each change one undo step, the card
// on the right changing at once; `+ new type` names one first. Taking things away (step 3.4): a field or a choice's
// value deleted asks when cards hold it, a field's kind turns only safely, a type with no cards deleted after asking.
// The six stay as they are. How the types link is a page of its own, a map of them all (D-517, TypeMap.tsx).
// Types are brought in from a pack, the person's own library or another workspace on a page the caller gives (`bring`,
// D-522), and one is kept in that library from its own page's foot. Everything is read from the type's definition (cardTypes.ts), never its name; writing is the caller's (`edit`).
import { useMemo, useState, type ReactNode } from 'react'
import { Window } from '../../../ui/patterns/Window'
import { SideList } from '../../../ui/patterns/SideList'
import { Note, Row, Section } from '../../../ui/patterns/SettingsForm'
import { aType, inFlow, ownTypes, typeOfRole, typesInOrder, typeWord, type CardTypeDef } from '../../../model/cardTypes'
import { looksFor, type FaceLook } from '../../../model/faceLooks'
import { FIELD_KIND_SAID, sampleCard } from '../../../model/typeSample'
import { PlaneCard } from '../cards/PlaneCard'
import { factsOf } from '../../../model/cardFacts'
import { CARD, CARD_WIDE_W } from '../../../model/cards'
import { FIELD_PLACES, ROW_FIELD_KINDS, fieldsMax, listOf, OWN_FIELD_KINDS, OWN_ROLES, OWN_TONES, TESTED_ROLES, matchedListOf, ownTypeDef, givenFields, PLAN_KEYS, SAFE_TURNS, TYPE_ICONS, typeUse, type CardTypeDoc, type FieldPlace, type OwnFieldKind } from '../../../model/ownTypes'
import { TypeIcon } from '../../../ui/icons/types'
import { TypeMark } from '../cards/TypeMark'
import { TypeMap } from './TypeMap'
import { TYPE_MAP } from './typeMapLayout'
import { COUNT_WORDS_MAX, OWN_COUNTS_MAX, OWN_FACE_FOOT_MAX, OWN_FACE_ROWS_MAX, OWN_LIST_FIELDS_MAX, OWN_TYPE_MEANING_MAX, OWN_TYPE_NAME_MAX, OWN_TYPES_MAX } from '../../../model/limits'
import { CommitField } from '../../../ui/primitives/CommitField'
import { Choice } from '../../../ui/primitives/Choice'
import { Field } from '../../../ui/primitives/Field'
import { Button } from '../../../ui/primitives/Button'
import { Checkbox } from '../../../ui/primitives/Checkbox'
import { ButtonGroup } from '../../../ui/primitives/ButtonGroup'
import { DeleteIcon, FoldIcon, PlusIcon, UpIcon } from '../../../ui/icons/icons'
import { HazardConfirm } from '../../../ui/patterns/HazardConfirm'
import { Select } from '../../../ui/patterns/Select'
import styles from './CardTypeWindow.module.css'
import { norm } from '../../../model/words'
import { BRING_TYPES, NEW_TYPE, USES_PAGE } from '../canvas/viewStore'
import { FOUNDER_PACK } from '../../../model/packs/founder'
import type { UpdateCardTypeArgs } from '../../../ops/cardTypes'
import { MEANINGS, MEANING_WORDS, type Meaning, type Stage } from '../../../model/stage'
import { COUNT_OVER, COUNT_WHAT, countsOf, countWords, type CountOver, type CountSpec, type CountWhat } from '../../../model/counts'
import { LINK_KINDS } from '../../../model/edges'

// Where a field shows: on the card's face (its head, a row, its foot) or only in its panel.
function whereShown(t: CardTypeDef, key: string): string {
  if (t.face.head === key) return 'on the face, at the top'
  if (t.face.rows.includes(key)) return 'on the face'
  if (t.face.foot.includes(key)) return 'on the face, at the foot'
  return 'in the panel'
}

// What it can do, in words.
function abilities(t: CardTypeDef): string[] {
  return [
    t.abilities.status && 'a status, tested with evidence',
    ...t.lists.map((l) => `a list of ${l.many} inside`),
    t.abilities.parts && 'parts of its own kind',
    t.abilities.holds && 'holds other cards',
    t.abilities.plan && 'a plan it is rated on',
    t.role === 'who' && 'other cards can be for it',
    t.abilities.tags && 'tags',
  ].filter((w): w is string => !!w)
}

const NONE = new Set<string>()

// A field as the window shows it: read through the type's cleaner (ownTypeDef), so a stored one that isn't a field (a
// crafted write, a choice whose values aren't a list) is left out or read safely, never drawn as it lies.
type FieldShown = { key: string; label: string; kind: OwnFieldKind; options?: readonly string[]; show: FieldPlace; look?: FaceLook }
// Where a field shows and how it looks there, in words (D-538 step 1.5, card-types.md §4.2).
const PLACE_SAID: Record<FieldPlace, string> = { head: 'by the badge', face: 'on the face', foot: 'at the foot', panel: 'in the panel' }
const LOOK_SAID: Record<FaceLook, string> = { row: 'label and value', word: 'value alone', chip: 'in a box', lamp: 'with a lamp', text: 'two lines', bar: 'as a bar' }
// What the window changes: the type's words, and its fields by steps naming each by its key (ops/cardTypes.ts), so
// only a field or value it drops loses what cards hold.
// A live card's facts read from nothing else: no evidence, features or links.
const NO_DATA = { evidence: [], competitorFeatures: [], edges: [] }

export type TypeChange = Omit<UpdateCardTypeArgs, 'type'>

// Writing a workspace's own type (step 3.3): the caller's (the app's ops, the gallery's made-up store). `create` gives
// the new type's id, or null when it was refused (said by the caller).
export type TypeEdit = {
  create: (name: string) => string | null
  change: (id: string, change: TypeChange) => void
  remove: (id: string) => void
  // `describe it` (phase 7): the agent makes the type from these words, in its preview.
  describe?: (words: string) => void
  // Kept in the person's own library (D-522), to bring into any workspace of theirs.
  keep?: (doc: CardTypeDoc) => Promise<void>
  // The page that brings types in.
  bring?: ReactNode
}

// The workspace's cards of its own types, to say what deleting holds (`34 cards have a value`).
type OwnCards = readonly { id?: string; type: string; values?: Record<string, unknown>; memberIds?: readonly string[]; criteria?: readonly unknown[] }[]
// The rows of its cards' lists (phase 4.2), to say what switching a list off or dropping a field of it takes.
type OwnRows = readonly { cardId: string; values: Record<string, unknown>; ours?: string }[]

type Props = {
  // The Founder bundle's six the workspace shows (D-530; none, when it doesn't test an idea and has none of their cards).
  pack: readonly CardTypeDef[]
  own: readonly CardTypeDef[]
  // What the workspace is for (D-530, UsesLive): its page, first, for an editor and a viewer alike.
  uses?: ReactNode
  // The workspace's own as stored (their names as typed, where each field shows), to change them; with `edit`.
  stored?: readonly CardTypeDoc[]
  edit?: TypeEdit
  cards?: OwnCards
  rows?: OwnRows
  // The cards that have evidence, to say what no longer testing a type takes.
  backed?: ReadonlySet<string>
  // Those that list features, to say what no longer being like a competitor takes.
  featured?: ReadonlySet<string>
  current: string
  onPick: (id: string) => void
  onClose: () => void
  workspaceName?: string
}

const NEW = NEW_TYPE
const KIND_OPTIONS: readonly OwnFieldKind[] = OWN_FIELD_KINDS
const TONE_OF = Object.fromEntries(OWN_TONES.map((t) => [t, `var(--type-${t})`])) as Record<(typeof OWN_TONES)[number], string>

export function CardTypeWindow({ pack, own, uses, stored, edit, cards = [], rows = [], backed = NONE, featured = NONE, current, onPick, onClose, workspaceName }: Props) {
  const naming = !!edit && current === NEW
  const mapped = current === TYPE_MAP
  const bringing = !!edit?.bring && current === BRING_TYPES
  // The workspace's own after those they link to (D-517).
  const flow = useMemo(() => inFlow(own), [own])
  const all = useMemo(() => [...pack, ...flow], [pack, flow])
  // As many of its own as a workspace may hold (the op refuses one more): `+ new type` says so instead of asking a name.
  const full = own.length >= OWN_TYPES_MAX
  const found = [...pack, ...own].find((x) => x.id === current) ?? pack[0] ?? own[0]
  // What the workspace is for: asked for, or nothing else to show (no type at all yet).
  const using = !!uses && (current === USES_PAGE || (!found && !naming && !mapped && !bringing))
  // With no type at all, one to work the sample from (never drawn: the page is what the workspace is for).
  const t = found ?? FOUNDER_PACK[0]
  const doc = edit && !t.fixed ? stored?.find((d) => d.id === t.id) : undefined
  return (
    <Window
      title="Card types"
      head="side"
      nav={
        <SideList<string>
          label="Card types"
          on="paper"
          current={naming ? NEW : mapped ? TYPE_MAP : bringing ? BRING_TYPES : using ? USES_PAGE : t.id}
          onPick={onPick}
          groups={[
            { name: 'together', items: [...(uses ? [{ id: USES_PAGE, label: 'what you do here' }] : []), { id: TYPE_MAP, label: 'how they link' }] },
            ...(pack.length ? [{ name: 'founder', items: pack.map((x) => ({ id: x.id, label: x.plural })) }] : []),
            ...(own.length || edit ? [{ name: workspaceName ?? 'this workspace', items: [...flow.map((x) => ({ id: x.id, label: x.plural })), ...(edit ? [{ id: NEW, label: '+ new type', ...(full ? { note: `at most ${OWN_TYPES_MAX}` } : {}) }, ...(edit.bring ? [{ id: BRING_TYPES, label: '+ bring types in' }] : [])] : [])] }] : []),
          ]}
        />
      }
      onClose={onClose}
      flush
      className={styles.window}
    >
      {/* Each change here is one of the workspace's undo steps: ⌘Z takes it back without closing (useEditKeys). */}
      <div className={styles.body} data-whole={mapped || bringing || using || undefined} data-undo={edit ? true : undefined}>
        {using ? (
          uses
        ) : mapped ? (
          <div className={styles.form}>
            <TypeMap types={all} change={edit && ((id, links) => edit.change(id, { links }))} />
          </div>
        ) : bringing ? (
          edit!.bring
        ) : naming ? (
          <NewType
            full={full}
            describe={edit!.describe}
            onMade={(name) => {
              const id = edit!.create(name)
              if (id) onPick(id)
            }}
          />
        ) : (
          <TypeBody
            t={t}
            doc={doc}
            cards={cards}
            rows={rows}
            backed={backed}
            featured={featured}
            change={doc && ((c) => edit!.change(doc.id, c))}
            keep={doc && edit!.keep && (() => edit!.keep!(doc))}
            remove={
              doc &&
              (() => {
                edit!.remove(doc.id)
                onPick(own.find((x) => x.id !== doc.id)?.id ?? pack[0].id)
              })
            }
          />
        )}
      </div>
    </Window>
  )
}

// A type shown (D-538 step 3: here and in Bundles' place, BundlesPlace.tsx's type pane): read, or, given its stored doc
// and `change`, changed in place, one undo step each; a live card of it beside (under it when `stacked`).
export function TypeBody({
  t,
  doc,
  cards = [],
  rows = [],
  backed = NONE,
  featured = NONE,
  change,
  keep,
  remove,
  stacked,
}: {
  t: CardTypeDef
  doc?: CardTypeDoc
  cards?: OwnCards
  rows?: OwnRows
  backed?: ReadonlySet<string>
  featured?: ReadonlySet<string>
  change?: (c: TypeChange) => void
  keep?: () => Promise<void>
  remove?: () => void
  stacked?: boolean
}) {
  const card = useMemo(() => sampleCard(t), [t])
  // What its face says beside the badge and on its facts line, as on a plane (D-536: its stage there), with nothing linked.
  const facts = useMemo(() => factsOf([card], NO_DATA).get(card.id), [card])
  // How wide its cards are drawn (D-538 step 1.5).
  const cardW = t.face.wide ? CARD_WIDE_W : CARD.w
  const made = t.relations.filter((r) => r.from === t.id)
  const body = (
    <>
      {doc && change ? (
        <OwnTypeForm
          // A type picked next is a new form: nothing asked or typed about the last one stays.
          key={doc.id}
          doc={doc}
          backed={backed}
          featured={featured}
          cards={cards}
          rows={rows}
          change={change}
          keep={keep}
          remove={remove!}
        />
      ) : (
        <div className={styles.form}>
          <Section label={t.name}>
            <Row wide label="what it means" hint="Shown in the + menu and read by the agent.">
              <span className={styles.value}>{t.meaning}</span>
            </Row>
            <Row label="name" hint="One, then many.">
              <span className={styles.value}>
                {t.name} · {t.plural}
              </span>
            </Row>
            <Row label="colour">
              <span className={styles.swatch} style={{ background: t.tone }} aria-hidden />
            </Row>
            <Row label="sign" hint="On its small card in the + menu.">
              <TypeMark type={t.id} />
            </Row>
          </Section>
          <Section label="fields" count={t.fields.length}>
            {t.fields.length ? (
              t.fields.map((f) => (
                <Row key={f.key} label={f.label} hint={whereShown(t, f.key)}>
                  <span className={styles.value}>{FIELD_KIND_SAID[f.kind]}</span>
                </Row>
              ))
            ) : (
              <Note>A title and notes, nothing more.</Note>
            )}
          </Section>
          <Section label="what it can do">
            <Row label="can">
              <span className={styles.value}>{abilities(t).join(', ') || 'a title, notes and links'}</span>
            </Row>
            {made.map((r) => (
              <Row key={`${r.kind}-${r.to}`} label={r.here} hint={r.expected ? 'Expected: the agent notices one without it.' : undefined}>
                <span className={styles.value}>{typeWord(r.to)}</span>
              </Row>
            ))}
          </Section>
          {t.fixed && <Note>The Founder pack’s six stay as they are for now.</Note>}
        </div>
      )}
      <div className={styles.live} aria-label={`A ${t.name.toLowerCase()} as it shows on a plane`}>
        {(['full', 'compact', 'far'] as const).map((detail) => (
          // A wide one (D-538 step 1.5) drawn at its width and shown at a card's, so the column keeps its room.
          <div key={detail} className={styles.card} style={{ width: CARD.w, height: CARD.h * (CARD.w / cardW) }}>
            <PlaneCard
              card={card}
              facts={facts}
              detail={detail}
              editor={false}
              parts={0}
              matched={NONE}
              open={false}
              className={styles.placed}
              style={
                cardW === CARD.w
                  ? undefined
                  : { right: 'auto', bottom: 'auto', width: cardW, height: CARD.h, transform: `scale(${CARD.w / cardW})`, transformOrigin: 'top left' }
              }
            />
          </div>
        ))}
      </div>
    </>
  )
  return stacked ? (
    <div className={styles.body} data-stacked>
      {body}
    </div>
  ) : (
    body
  )
}

// `+ new type`: its name first, made as typed (Enter or leaving); what it means after, in its rows.
// Past OWN_TYPES_MAX it says so: one has to go first.
function NewType({ full, onMade, describe }: { full: boolean; onMade: (name: string) => void; describe?: (words: string) => void }) {
  const [words, setWords] = useState('')
  const said = words.trim()
  const go = () => said && describe?.(said)
  return (
    <div className={styles.form}>
      <Section label="a new card type">
        {full ? (
          <Note>{`A workspace holds at most ${OWN_TYPES_MAX} card types of its own. Delete one to make another.`}</Note>
        ) : (
          <Row wide label="name" hint="What one card is called, a word or two.">
            <CommitField line autoFocus empty="undo" label="The new type's name" placeholder="Partner" maxLength={OWN_TYPE_NAME_MAX} value="" onSave={(v) => v.trim() && onMade(v.trim())} />
          </Row>
        )}
      </Section>
      {describe && !full && (
        <Section label="or describe it" note="The agent makes it from your words and shows it first. Nothing is made until you apply it.">
          <Row wide label="what you want to keep" hint="What one is, and what you compare them by.">
            <span className={styles.describe}>
              <Field multiline rows={3} label="What the new type is for" placeholder="The farms we buy from: their price per box, and how many boxes a week." maxLength={OWN_TYPE_MEANING_MAX} value={words} onChange={setWords} onEnter={go} />
              <Button size="sm" tone="main" disabled={!said} onClick={go}>
                describe it
              </Button>
            </span>
          </Row>
        </Section>
      )}
    </div>
  )
}

// A workspace's own type, changed where it's shown: each row saves as it ends (CommitField), one undo step each.
// What deleting asks first: its question, the line under it, and the change once it's confirmed.
type Ask = { title: string; line: string; confirm: string; go: () => void }

// What each choice of `what it is like` does with its cards (D-525).
const LIKE_SAID: Record<string, string> = {
  none: 'Like one of these, it links, counts and compares as that one does.',
  who: 'Other cards can be for one of them, and a plane’s filter shows only those.',
  pain: 'Ideas solve it, competitors compete for it, and its card counts both.',
  rival: 'It competes for problems and ideas, and lists features, each matched to one of yours.',
  bet: 'It solves problems, and features rest on it.',
}

const cardsWord = (n: number) => `${n} card${n === 1 ? '' : 's'}`

// A choice's values typed anew, against what they were: added, taken away, and the ones written only differently
// (`high` → `High`), renamed in place so what holds them follows.
function valuesTyped(was: readonly string[], typed: string) {
  const next = typed.split(',').map((o) => o.trim()).filter(Boolean)
  const rename = was.flatMap((o) => {
    const to = next.find((x) => x !== o && norm(x) === norm(o))
    return to && !next.includes(o) ? [{ from: o, to }] : []
  })
  const lost = was.filter((o) => !next.includes(o) && !rename.some((r) => r.from === o))
  const added = next.filter((o) => !was.includes(o) && !rename.some((r) => r.to === o))
  return { rename, lost, added }
}

function OwnTypeForm({ doc, cards, rows, backed, featured, change, keep, remove }: { doc: CardTypeDoc; cards: OwnCards; rows: OwnRows; backed: ReadonlySet<string>; featured: ReadonlySet<string>; change: (c: TypeChange) => void; keep?: () => Promise<void>; remove: () => void }) {
  const [ask, setAsk] = useState<Ask | null>(null)
  const use = typeUse(cards, doc.id)
  const def = ownTypeDef(doc)
  // What it is given (a plan's three, a status) comes with its ticks (below), not among the ones it names.
  // One said to stand by the badge (D-538 step 1.5) is there; a stage standing there by itself is on the face.
  const saidHead = (Array.isArray(doc.fields) ? doc.fields : []).find((x) => x?.show === 'head' && x.key === def.face.head)?.key
  const placeOf = (key: string): FieldPlace => (key === saidHead ? 'head' : def.face.rows.includes(key) || (def.stage?.key === key && def.face.head === key) ? 'face' : def.face.foot.includes(key) ? 'foot' : 'panel')
  const fields: FieldShown[] = def.fields.filter((f) => !f.given).map((f) => ({ key: f.key, label: f.label, kind: f.kind as OwnFieldKind, show: placeOf(f.key), ...(def.face.looks?.[f.key] ? { look: def.face.looks[f.key] } : {}), ...(f.kind === 'choice' || f.kind === 'choices' ? { options: f.options ?? [] } : {}) }))
  // What's typed in it as stored, read safely (a crafted write may hold anything).
  const plural = typeof doc.plural === 'string' ? doc.plural : ''
  const tone = (OWN_TONES as readonly string[]).includes(doc.tone) ? (doc.tone as (typeof OWN_TONES)[number]) : undefined
  // A field deleted: at once when no card holds a value in it (undo brings it back), else asked first.
  const drop = (i: number) => {
    const f = fields[i]
    const go = () => change({ drop: [f.key] })
    const n = use.values[f.key] ?? 0
    if (!n) return go()
    setAsk({ title: `Delete ${f.label}?`, line: `${cardsWord(n)} ${n === 1 ? 'has' : 'have'} a value in it; the values go with it.`, confirm: 'delete the field', go })
  }
  // A choice's values typed anew: one written only differently (`high` → `High`) is renamed in place, its cards
  // following; one taken away that cards hold is asked about first.
  const values = (i: number, typed: string) => {
    const f = fields[i]
    const { rename, lost, added } = valuesTyped(f.options ?? [], typed)
    const go = () => change({ choices: [{ key: f.key, add: added, drop: lost, ...(rename.length ? { rename } : {}) }] })
    const n = cards.filter((c) => c.type === doc.id && lost.includes(String(c.values?.[f.key] ?? ''))).length
    if (!n) return go()
    setAsk({ title: `Take ${lost.join(', ')} away?`, line: `${cardsWord(n)} ${n === 1 ? 'has' : 'have'} it as ${f.label}; ${n === 1 ? 'it goes' : 'those go'} with it.`, confirm: 'take it away', go })
  }
  const most = fieldsMax(doc)
  // Why it can't be given a plan or a status now, if so (the op refuses it): a field of its own by one of their names, or
  // no room.
  const why = (is: boolean, add: { plan?: true; tested?: true }): string | null => {
    if (is) return null
    const taken = fields.find((f) => givenFields(add).some((p) => p.key === f.key || norm(p.label) === norm(f.label)))
    const room = fieldsMax({ plan: doc.plan, tested: doc.tested, ...add })
    return taken ? `Its field ${taken.label} stands where this would. Delete that field first.` : fields.length > room ? `With this it holds at most ${room} fields. Delete some first.` : null
  }
  const noPlan = why(def.abilities.plan, { plan: true })
  const noTest = why(def.abilities.status, { tested: true })
  // What it is like (D-525): like a problem or an idea it is tested too, when it can be. No longer like a competitor, the
  // features its cards list go, asked first when any does.
  const like = (to: string) => {
    const role = to === 'none' ? null : to
    const go = () => change({ role, ...(TESTED_ROLES.includes(to) && noTest ? { tested: false } : {}) })
    const n = matchedListOf(def.role) && !matchedListOf(role) ? cards.filter((c) => c.type === doc.id && featured.has(c.id ?? '')).length : 0
    if (!n) return go()
    setAsk({ title: `Take the features off ${def.plural}?`, line: `${cardsWord(n)} ${n === 1 ? 'lists' : 'list'} features; those go with it.`, confirm: 'take them off', go })
  }
  // A stage by the badge (D-536) takes no row on the face.
  const onFace = fields.filter((f) => f.show === 'face' && !(def.stage?.key === f.key && def.face.head === f.key)).length
  // Where a field may go now (D-538 step 1.5): by the badge when nothing it is given stands there and its kind can, a
  // row or the foot while there is room; where it is, always.
  const atFoot = fields.filter((f) => f.show === 'foot').length
  const footRoom = OWN_FACE_FOOT_MAX - (def.abilities.plan ? (def.abilities.status ? 3 : 2) : 0)
  const placesFor = (f: FieldShown): FieldPlace[] =>
    FIELD_PLACES.filter((p) => p === f.show || p === 'panel' || (p === 'head' ? !def.abilities.plan && !def.abilities.status && !saidHead && looksFor(f.kind, 'head').length > 0 : p === 'face' ? onFace < OWN_FACE_ROWS_MAX : atFoot < footRoom))
  const move = (i: number, by: number) => {
    const next = fields.map((f) => f.key)
    const [k] = next.splice(i, 1)
    next.splice(i + by, 0, k)
    change({ order: next })
  }
  return (
    <div className={styles.form}>
      <Section label={def.name}>
        <Row wide label="what it means" hint="Shown in the + menu and read by the agent.">
          <CommitField label="What it means" placeholder="What one is, and when to make one." rows={2} maxLength={OWN_TYPE_MEANING_MAX} value={def.meaning} onSave={(v) => change({ meaning: v })} />
        </Row>
        <Row wide label="name" hint="One card.">
          <CommitField line empty="undo" label="Its name" maxLength={OWN_TYPE_NAME_MAX} value={def.name} onSave={(v) => change({ name: v })} />
        </Row>
        <Row wide label="many" hint="Left empty: a plural made from the name.">
          <CommitField line label="Its name for many" placeholder={def.plural} maxLength={OWN_TYPE_NAME_MAX} value={plural} onSave={(v) => change({ plural: v })} />
        </Row>
        <Row label="colour">
          <Choice label="Its colour" bare boxed options={OWN_TONES} tones={TONE_OF} value={tone} onChange={(tone) => change({ tone })} />
        </Row>
        <Row wide label="sign" hint="On its small card in the + menu, nowhere else.">
          <span className={styles.icons} role="group" aria-label="Its sign">
            {TYPE_ICONS.map((k) => (
              <Button key={k} icon size="sm" label={k} pressed={def.icon === k} onClick={() => change({ icon: k })}>
                <TypeIcon name={k} />
              </Button>
            ))}
          </span>
        </Row>
        <Row label="wide cards" hint={`Each ${def.name.toLowerCase()} half as wide again on a plane: room for longer values.`}>
          <Checkbox aria-label={`${def.name} cards wide`} checked={!!def.face.wide} onChange={(on) => change({ wide: on })} />
        </Row>
      </Section>
      <Section label="fields" count={fields.length} note={`On the face: one by the badge, ${OWN_FACE_ROWS_MAX} rows, ${footRoom} at the foot. Every one shows in its panel.`}>
        {fields.map((f, i) => {
          const kind = f.kind
          return (
            <div key={f.key} className={styles.field}>
              <Row
                wide
                label={
                  <span className={styles.fieldName}>
                    <CommitField line look="bare" empty="undo" label={`The field ${f.label}`} maxLength={OWN_TYPE_NAME_MAX} value={f.label} onSave={(v) => change({ rename: [{ key: f.key, label: v }] })} />
                    <ButtonGroup>
                      <Button icon size="sm" label={`Move ${f.label} up`} disabled={i === 0} onClick={() => move(i, -1)}>
                        <UpIcon />
                      </Button>
                      <Button icon size="sm" label={`Move ${f.label} down`} disabled={i === fields.length - 1} onClick={() => move(i, 1)}>
                        <FoldIcon />
                      </Button>
                      <Button icon size="sm" tone="danger" label={`Delete ${f.label}`} onClick={() => drop(i)}>
                        <DeleteIcon />
                      </Button>
                    </ButtonGroup>
                  </span>
                }
                hint={
                  SAFE_TURNS[kind]?.length ? (
                    <Select<OwnFieldKind> ariaLabel={`${f.label}'s kind`} value={kind} options={[kind, ...SAFE_TURNS[kind]].map((k) => ({ value: k, label: FIELD_KIND_SAID[k] }))} onChange={(k) => change({ turn: [{ key: f.key, kind: k }] })} />
                  ) : (
                    FIELD_KIND_SAID[kind]
                  )
                }
              >
                <span className={styles.placeLook}>
                  <Select<FieldPlace> ariaLabel={`Where ${f.label} shows`} value={f.show} options={placesFor(f).map((p) => ({ value: p, label: PLACE_SAID[p] }))} onChange={(show) => change({ place: [{ key: f.key, show }] })} />
                  {looksFor(kind, f.show).length > 1 && (
                    <Select<FaceLook> ariaLabel={`How ${f.label} looks`} value={f.look ?? looksFor(kind, f.show)[0]} options={looksFor(kind, f.show).map((l) => ({ value: l, label: LOOK_SAID[l] }))} onChange={(look) => change({ place: [{ key: f.key, look }] })} />
                  )}
                </span>
              </Row>
              {(kind === 'choice' || (kind === 'choices' && !!f.options?.length)) && (
                <Row wide label="its values" hint={kind === 'choices' ? 'Commas between them; a card ticks any of them.' : 'Commas between them.'}>
                  <CommitField line label={`${f.label}'s values`} value={(f.options ?? []).join(', ')} onSave={(v) => values(i, v)} />
                </Row>
              )}
              {kind === 'choices' && !f.options?.length && <Note>Its words are typed on each card, as tags are; the plane's filter lists the ones in use.</Note>}
              {kind === 'choice' && <StageRows name={def.plural} field={f} stage={def.stage?.key === f.key ? def.stage : undefined} change={change} />}
            </div>
          )
        })}
        {/* As many as a type may hold (the op refuses one more): it says so instead of a row to add one. */}
        {fields.length >= most ? (
          <Note>{`It holds at most ${most} fields${def.abilities.plan || def.abilities.status ? ' with what it can do' : ''}. Delete one to add another.`}</Note>
        ) : (
          <AddRow onAdd={(label, kind, options) => change({ add: [{ label, kind, ...(options.length ? { options } : {}), show: onFace < OWN_FACE_ROWS_MAX ? 'face' : 'panel' }] })} />
        )}
      </Section>
      <ListForm doc={doc} cards={cards} rows={rows} change={change} ask={setAsk} />
      <CountsForm doc={doc} change={change} />
      <Section label="what it can do">
        <Row label="what it is like" hint={LIKE_SAID[def.role ?? 'none'] ?? LIKE_SAID.none}>
          <Select ariaLabel={`What ${def.name} is like`} value={def.role ?? 'none'} options={[{ value: 'none', label: 'nothing' }, ...OWN_ROLES.map((r) => ({ value: r as string, label: aType(typeOfRole(r)!.id) }))]} onChange={like} />
        </Row>
        <Row label="has parts" hint={`A ${def.name.toLowerCase()} made of smaller ${def.plural.toLowerCase()}, by part of links: folded inside it as a tree, its progress from theirs.`}>
          <Checkbox aria-label={`${def.name} has parts`} checked={def.abilities.parts} onChange={(on) => change({ parts: on })} />
        </Row>
        <Row label="judged on" hint={`Each ${def.name.toLowerCase()} lists up to eight must-haves; a matrix unfolds them into rows to score, its cell reading from them.`}>
          <Checkbox
            aria-label={`${def.name} judged on must-haves`}
            checked={def.lists.some((l) => l.scored)}
            onChange={(on) => {
              if (on) return change({ judged: true })
              // Switched off: every card's must-haves go with their scores, asked first when any has some.
              const n = cards.filter((c) => c.type === doc.id && c.criteria?.length).length
              const go = () => change({ judged: false })
              if (!n) return go()
              setAsk({ title: `Stop judging ${def.plural}?`, line: `${cardsWord(n)} ${n === 1 ? 'lists' : 'list'} what ${n === 1 ? 'it is' : 'they are'} judged on; those go, with their scores in matrices.`, confirm: 'stop judging', go })
            }}
          />
        </Row>
        <Row label="holds cards" hint="Picks cards as members, folded into it or laid out round it on the plane, as a package.">
          <Checkbox
            aria-label={`${def.name} holds cards`}
            checked={def.abilities.holds}
            onChange={(on) => {
              if (on) return change({ holds: true })
              // Switched off: what its cards hold lets go (the cards stay), asked first when any holds something.
              const n = cards.filter((c) => c.type === doc.id && c.memberIds?.length).length
              const go = () => change({ holds: false })
              if (!n) return go()
              setAsk({ title: `Stop ${def.plural} holding cards?`, line: `${cardsWord(n)} ${n === 1 ? 'holds' : 'hold'} other cards; they let go of them, the cards stay where they are.`, confirm: 'stop holding', go })
            }}
          />
        </Row>
        <Row label="has a plan" hint={noPlan ?? 'Priority, impact and effort on each card, so a priorities deck can rank them.'}>
          <Checkbox
            aria-label={`${def.name} has a plan`}
            checked={def.abilities.plan}
            disabled={!!noPlan}
            onChange={(on) => {
              if (on) return change({ plan: true })
              // Switched off: what its cards are rated goes, asked first when any is.
              const n = cards.filter((c) => c.type === doc.id && PLAN_KEYS.some((k) => c.values?.[k] !== undefined)).length
              const go = () => change({ plan: false })
              if (!n) return go()
              setAsk({ title: `Take the plan off ${def.plural}?`, line: `${cardsWord(n)} ${n === 1 ? 'has' : 'have'} a priority, impact or effort; those go with it.`, confirm: 'take the plan off', go })
            }}
          />
        </Row>
        <Row label="can be tested" hint={noTest ?? 'A status, from hypothesis to validated, and evidence for and against, as a problem has.'}>
          <Checkbox
            aria-label={`${def.name} can be tested`}
            checked={def.abilities.status}
            disabled={!!noTest}
            onChange={(on) => {
              if (on) return change({ tested: true })
              // Switched off: their statuses and what was learned go, asked first when any has some.
              const n = cards.filter((c) => c.type === doc.id && (c.values?.validation !== undefined || backed.has(c.id ?? ''))).length
              const go = () => change({ tested: false })
              if (!n) return go()
              setAsk({ title: `Stop testing ${def.plural}?`, line: `${cardsWord(n)} ${n === 1 ? 'has' : 'have'} a status or evidence; those go with it.`, confirm: 'take them off', go })
            }}
          />
        </Row>
      </Section>
      {keep && <Keep name={def.plural} keep={keep} />}
      <Section label="delete">
        <Row label={`delete ${def.name}`} hint={use.cards ? `${cardsWord(use.cards)} ${use.cards === 1 ? 'is' : 'are'} ${def.name}: delete ${use.cards === 1 ? 'it' : 'them'} first.` : 'No card is of it.'}>
          <Button tone="danger" size="sm" disabled={use.cards > 0} onClick={() => setAsk({ title: `Delete ${def.name}?`, line: 'The type goes from the + menu and the agent’s list.', confirm: 'delete the type', go: remove })}>
            delete
          </Button>
        </Row>
      </Section>
      {ask && (
        <HazardConfirm
          title={ask.title}
          context={def.name}
          lines={[ask.line]}
          confirm={ask.confirm}
          onCancel={() => setAsk(null)}
          onConfirm={() => {
            setAsk(null)
            ask.go()
          }}
        />
      )}
    </div>
  )
}

// A choice field as the type's stage (D-536): ticked, it is where a card is, shown by the badge with how long it has stood
// there; each value then says what it means, so counts and the agent read any bundle's words alike.
function StageRows({ name, field, stage, change }: { name: string; field: FieldShown; stage?: Stage; change: (c: TypeChange) => void }) {
  const set = (value: string, means: Meaning) => change({ stage: { key: field.key, means: Object.fromEntries(stage!.values.map((v) => [v.value, v.value === value ? means : v.means])) } })
  return (
    <>
      <Row label="its stage" hint={`Where ${name.toLowerCase()} are: shown by the badge with how long each has been there. One field at most.`}>
        <Checkbox aria-label={`${field.label} is where ${name.toLowerCase()} are`} checked={!!stage} onChange={(on) => change({ stage: on ? { key: field.key } : null })} />
      </Row>
      {stage?.values.map((v) => (
        <Row key={v.value} label={v.value} hint="What it means, whatever it is called.">
          <Select<Meaning> ariaLabel={`What ${v.value} means`} value={v.means} options={MEANINGS.map((m) => ({ value: m, label: MEANING_WORDS[m] }))} onChange={(m) => set(v.value, m)} />
        </Row>
      ))}
    </>
  )
}

// What its cards count (D-536, counts.ts): at most three sentences picked from menus, never a formula; each sent whole.
// The live card beside answers each. A sum asks for the type it adds up and one of its number or money fields.
const WHAT_SAID: Record<CountWhat, string> = { count: 'how many', sum: 'the sum of a field', done: 'how many are done of all' }
const OVER_SAID: Record<CountOver, string> = { linked: 'the cards linked to it', members: 'the cards it holds', parts: 'its parts', rows: 'its list’s rows' }
const ANY = ''
function CountsForm({ doc, change }: { doc: CardTypeDoc; change: (c: TypeChange) => void }) {
  const counts = countsOf(doc.counts)
  const def = ownTypeDef(doc)
  const types = [...typesInOrder(), ...ownTypes()]
  const set = (i: number, patch: Partial<CountSpec>) => change({ counts: counts.map((c, j) => (j === i ? (countsOf([{ ...c, ...patch }])[0] ?? c) : c)) })
  const overs = COUNT_OVER.filter((o) => (o !== 'members' || doc.holds) && (o !== 'rows' || doc.list))
  return (
    <Section label="what it counts" count={counts.length || undefined} note={`Worked out from other cards, never typed in; on the card’s foot, each a press that lists them. At most ${OWN_COUNTS_MAX}.`}>
      {counts.map((c, i) => {
        const counted = c.of ? types.find((t) => t.id === c.of) : undefined
        const sums = c.over === 'rows' ? (listOf(doc)?.fields ?? []) : (counted?.fields ?? [])
        const numbers = sums.filter((f) => f.kind === 'number' || f.kind === 'money')
        return (
          <div key={i} className={styles.field}>
            <Row
              wide
              label={
                <span className={styles.fieldName}>
                  <CommitField line look="bare" empty="undo" label={`What count ${i + 1} says`} placeholder={countWords({ ...c, words: undefined }, def)} maxLength={COUNT_WORDS_MAX} value={c.words ?? ''} onSave={(v) => set(i, { words: v.trim() || undefined })} />
                  <Button icon size="sm" tone="danger" label={`Delete count ${i + 1}`} onClick={() => change({ counts: counts.filter((_, j) => j !== i) })}>
                    <DeleteIcon />
                  </Button>
                </span>
              }
            >
              <Select<CountWhat> ariaLabel={`What count ${i + 1} works out`} value={c.what} options={COUNT_WHAT.filter((w) => w !== 'done' || c.over !== 'rows').map((w) => ({ value: w, label: WHAT_SAID[w] }))} onChange={(what) => set(i, { what, field: what === 'sum' ? (numbers[0]?.key ?? c.field) : undefined })} />
            </Row>
            <Row label="over">
              <Select<CountOver> ariaLabel={`What count ${i + 1} is over`} value={c.over} options={overs.map((o) => ({ value: o, label: OVER_SAID[o] }))} onChange={(over) => set(i, { over, kind: undefined, ...(over === 'rows' ? { of: undefined, open: undefined } : {}) })} />
            </Row>
            {c.over === 'linked' && (
              <Row label="by the link">
                <Select<string> ariaLabel={`The link count ${i + 1} follows`} value={c.kind ?? ANY} options={[{ value: ANY, label: 'any link' }, ...LINK_KINDS.map((k) => ({ value: k.kind, label: k.label }))]} onChange={(kind) => set(i, { kind: (kind || undefined) as CountSpec['kind'] })} />
              </Row>
            )}
            {c.over !== 'rows' && (
              <Row label="of the type">
                <Select<string> ariaLabel={`The type count ${i + 1} counts`} value={c.of ?? ANY} options={[{ value: ANY, label: 'any type' }, ...types.filter((t) => t.id !== doc.id || c.over === 'parts').map((t) => ({ value: t.id, label: t.plural }))]} onChange={(of) => set(i, { of: of || undefined, field: undefined, ...(c.what === 'sum' ? { what: 'count' as const } : {}) })} />
              </Row>
            )}
            {c.what === 'sum' && (
              <Row label="adds up" hint={numbers.length ? undefined : c.over === 'rows' ? 'Its list has no number or money field.' : 'Pick a type with a number or money field.'}>
                {numbers.length > 0 && <Select<string> ariaLabel={`The field count ${i + 1} adds up`} value={c.field ?? numbers[0].key} options={numbers.map((f) => ({ value: f.key, label: f.label }))} onChange={(field) => set(i, { field })} />}
              </Row>
            )}
            {c.over !== 'rows' && (
              <Row label="only open ones" hint="Leaves out those done or stopped, by their stage.">
                <Checkbox aria-label={`Count ${i + 1} only open ones`} checked={!!c.open} onChange={(open) => set(i, { open: open || undefined })} />
              </Row>
            )}
          </div>
        )
      })}
      {counts.length < OWN_COUNTS_MAX && (
        <Row label="a new count" hint="How many cards are linked to it, held or listed in it, or the sum of their numbers.">
          <Button size="sm" data-count-add onClick={() => change({ counts: [...counts, { what: 'count', over: doc.holds ? 'members' : 'linked' }] })}>
            add
          </Button>
        </Row>
      )}
    </Section>
  )
}

// Kept in the person's own library (D-522): the button's light says it is, or why it isn't. Kept again, the new copy takes
// the older one's place.
function Keep({ name, keep }: { name: string; keep: () => Promise<void> }) {
  const [state, setState] = useState<'working' | 'well' | 'ill' | null>(null)
  return (
    <Section label="my types">
      <Row
        label={`keep ${name}`}
        hint={state === 'ill' ? 'It couldn’t be kept. Try again.' : state === 'well' ? 'Kept. Bring it into another workspace from its card types.' : 'A copy of your own, to bring into any workspace of yours. Later changes here don’t reach it.'}
      >
        <Button size="sm" working={state === 'working'} ended={state === 'well' || state === 'ill' ? state : undefined} onClick={() => (setState('working'), void keep().then(() => setState('well'), () => setState('ill')))}>
          keep
        </Button>
      </Row>
    </Section>
  )
}

// Its list inside (phase 4.2, card-types.md §3.3): switched on with what a row is called, its fields (a name, a kind, a
// choice's values; at most OWN_LIST_FIELDS_MAX), the choice its rows are grouped by. What takes rows' values away, or
// every row, is asked first.
function ListForm({ doc, cards, rows, change, ask }: { doc: CardTypeDoc; cards: OwnCards; rows: OwnRows; change: (c: TypeChange) => void; ask: (a: Ask) => void }) {
  const list = listOf(doc)
  const name = ownTypeDef(doc).name
  const ofType = new Set(cards.filter((c) => c.type === doc.id && c.id).map((c) => c.id!))
  const mine = rows.filter((r) => ofType.has(r.cardId))
  const rowsWord = (n: number, one = list?.one ?? 'row', many = list?.many ?? 'rows') => `${n} ${(n === 1 ? one : many).toLowerCase()}`
  const fields = list?.fields ?? []
  const choices = fields.filter((f) => f.kind === 'choice')
  const many = typeof doc.list?.many === 'string' ? doc.list.many : ''
  const drop = (key: string, label: string) => {
    const go = () => change({ listFields: { drop: [key] } })
    const n = mine.filter((r) => r.values[key] !== undefined && r.values[key] !== '').length
    if (!n) return go()
    ask({ title: `Delete ${label}?`, line: `${rowsWord(n)} ${n === 1 ? 'has' : 'have'} a value in it; the values go with it.`, confirm: 'delete the field', go })
  }
  const values = (key: string, label: string, was: readonly string[], typed: string) => {
    const { rename, lost, added } = valuesTyped(was, typed)
    const go = () => change({ listFields: { choices: [{ key, add: added, drop: lost, ...(rename.length ? { rename } : {}) }] } })
    const n = mine.filter((r) => lost.includes(String(r.values[key] ?? ''))).length
    if (!n) return go()
    ask({ title: `Take ${lost.join(', ')} away?`, line: `${rowsWord(n)} ${n === 1 ? 'has' : 'have'} it as ${label}; ${n === 1 ? 'it goes' : 'those go'} with it.`, confirm: 'take it away', go })
  }
  return (
    <Section label="list inside" count={list ? fields.length : undefined} note={list ? `Each ${list.one.toLowerCase()} has a name and at most ${OWN_LIST_FIELDS_MAX} fields, shown in the card's panel${matchedListOf(doc.role) ? '' : ' and on its face as it grows'}.` : undefined}>
      <Row label="a list inside" hint={`Rows that live only in a ${name} card: products, people, steps.`}>
        <Checkbox
          aria-label={`${name} has a list inside`}
          checked={!!list}
          onChange={(on) => {
            if (on) return change({ list: { one: 'item' } })
            const go = () => change({ list: null })
            if (!mine.length) return go()
            ask({ title: `Take ${name}'s list away?`, line: `${rowsWord(mine.length)} ${mine.length === 1 ? 'goes' : 'go'} with it, from every ${name} card.`, confirm: 'take the list away', go })
          }}
        />
      </Row>
      {list && (
        <>
          <Row wide label="one row" hint="What one row is called.">
            <CommitField line empty="undo" label="What one row is called" maxLength={OWN_TYPE_NAME_MAX} value={list.one} onSave={(v) => change({ list: { one: v } })} />
          </Row>
          <Row wide label="many" hint="Left empty: a plural made from it. Its section's name.">
            <CommitField line label="What many rows are called" placeholder={list.many} maxLength={OWN_TYPE_NAME_MAX} value={many} onSave={(v) => change({ list: { many: v } })} />
          </Row>
          {fields.map((f) => (
            <div key={f.key} className={styles.field}>
              <Row
                wide
                label={
                  <span className={styles.fieldName}>
                    <CommitField line look="bare" empty="undo" label={`The list's field ${f.label}`} maxLength={OWN_TYPE_NAME_MAX} value={f.label} onSave={(v) => change({ listFields: { rename: [{ key: f.key, label: v }] } })} />
                    <Button icon size="sm" tone="danger" label={`Delete ${f.label} from the list`} onClick={() => drop(f.key, f.label)}>
                      <DeleteIcon />
                    </Button>
                  </span>
                }
              >
                <span className={styles.kindWord}>{FIELD_KIND_SAID[f.kind as OwnFieldKind]}</span>
              </Row>
              {f.kind === 'choice' && (
                <Row wide label="its values" hint="Commas between them.">
                  <CommitField line label={`The list's ${f.label} values`} value={(f.options ?? []).join(', ')} onSave={(v) => values(f.key, f.label, f.options ?? [], v)} />
                </Row>
              )}
            </div>
          ))}
          {fields.length >= OWN_LIST_FIELDS_MAX ? (
            <Note>{`A row holds at most ${OWN_LIST_FIELDS_MAX} fields. Delete one to add another.`}</Note>
          ) : (
            <AddRow what="the list" onAdd={(label, kind, options) => change({ listFields: { add: [{ label, kind, ...(options.length ? { options } : {}) }] } })} />
          )}
          <Row label="compared with" hint={`Each ${list.one.toLowerCase()} matched to one card of this type, as a competitor's features to ours; that card lists the rows matched to it.`}>
            <Select<string>
              ariaLabel={`What ${name}'s ${list.many.toLowerCase()} are compared with`}
              value={list.compares ?? ''}
              options={[{ value: '', label: 'nothing' }, ...[...typesInOrder(), ...ownTypes()].filter((t) => t.id !== doc.id).map((t) => ({ value: t.id as string, label: t.plural }))]}
              onChange={(to) => {
                const go = () => change({ list: { compares: to || null } })
                const n = mine.filter((r) => r.ours).length
                if (!n) return go()
                ask({ title: to ? 'Compare with another type?' : 'Compare with nothing?', line: `${rowsWord(n)} ${n === 1 ? 'is' : 'are'} matched to a card; ${n === 1 ? 'that match goes' : 'those matches go'}.`, confirm: 'change it', go })
              }}
            />
          </Row>
          {choices.length > 0 && (
            <Row label="grouped by" hint="Its rows under each of the choice's values.">
              <Select<string> ariaLabel="What the rows are grouped by" value={list.groupBy ?? ''} options={[{ value: '', label: 'nothing' }, ...choices.map((f) => ({ value: f.key, label: f.label }))]} onChange={(k) => change({ list: { groupBy: k || null } })} />
            </Row>
          )}
        </>
      )}
    </Section>
  )
}

// A new field: its name and its kind (which stays: a field's kind changes later, step 3.4); a choice its values too,
// so it never stands with nothing to pick; several values may have some (D-538), else their words are typed on each
// card. A list's row holds one value a field, so never several.
function AddRow({ what = 'the type', onAdd }: { what?: string; onAdd: (label: string, kind: OwnFieldKind, options: string[]) => void }) {
  const kinds = what === 'the type' ? KIND_OPTIONS : ROW_FIELD_KINDS
  const [label, setLabel] = useState('')
  const [kind, setKind] = useState<OwnFieldKind>('text')
  const [values, setValues] = useState('')
  const options = values.split(',').map((o) => o.trim()).filter(Boolean)
  const ready = !!label.trim() && (kind !== 'choice' || options.length > 0)
  const add = () => {
    if (!ready) return
    onAdd(label.trim(), kind, kind === 'choice' || kind === 'choices' ? options : [])
    setLabel('')
    setValues('')
  }
  return (
    <>
      <Row
        wide
        label={
          <span className={styles.fieldName}>
            <Field look="bare" label={what === 'the type' ? "A new field's name" : `A new field's name for ${what}`} placeholder="a new field" value={label} maxLength={OWN_TYPE_NAME_MAX} onChange={setLabel} onEnter={add} />
            <Button icon size="sm" label={what === 'the type' ? 'Add the field' : `Add the field to ${what}`} disabled={!ready} onClick={add}>
              <PlusIcon />
            </Button>
          </span>
        }
        hint={FIELD_KIND_SAID[kind]}
      >
        <Choice label={what === 'the type' ? "The new field's kind" : `The new field's kind for ${what}`} bare boxed options={kinds} value={kind} onChange={setKind} />
      </Row>
      {(kind === 'choice' || kind === 'choices') && (
        <Row wide label="its values" hint={kind === 'choices' ? 'Commas between them; left empty, words are typed on each card.' : 'Commas between them.'}>
          <Field look="bare" label={what === 'the type' ? "The new field's values" : `The new field's values for ${what}`} placeholder={kind === 'choices' ? 'email, phone, events' : 'low, medium, high'} value={values} onChange={setValues} onEnter={add} />
        </Row>
      )}
    </>
  )
}
