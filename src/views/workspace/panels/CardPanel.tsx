// A plane card's right panel (D-219, D-221): the shell every right panel shares, filled for its type. Every type reads
// in the same order: what it is (a status, a profile, a plan), what backs it (evidence, parts), what it touches (its
// links by meaning, then the rest), tags, notes. A section's add sits at its rule's right end; an empty section is just
// its rule. Everything is edited in place and undoable; viewers only read. A card named in a row goes to it.
import { useSearchParams } from 'react-router-dom'
import { AnimatePresence } from 'motion/react'
import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  addCard,
  CARD,
  ALL_TYPES,
  cardBounds,
  isOnPlane,
  copyCards,
  deleteCard,
  spotRef,
  discardCard,
  updateCards,
  retitleCard,
  TITLE_MAX,
  updateCard,
  updateCardValues,
  addListRow,
  updateListRowValues,
  removeListRow,
  matchListRow,
  VALIDATIONS,
  type AnyType,
  type Card,
  type CardType,
} from '../../../data/cards'
import { Select } from '../../../ui/patterns/Select'
import { cardName } from '../../../model/cardName'
import { CompetitorProfile, CompetitorFeatures, Criteria, hasMatches, holdersOf, MatchedBy, partOfCard, Parts, partsBelow, RestsOn, RowsMatched } from './CardPanelKinds'
import { FieldRows } from './FieldRows'
import { createEdge, linkKindFor, deleteEdge, type Edge, type EdgeKind } from '../../../data/edges'
import { linkWord } from '../../../model/linkWord'
import { addEvidence, EVIDENCE_KINDS, mismatch, removeEvidence, tally, updateEvidence, type Evidence, type EvidenceKind, type Stance } from '../../../data/evidence'
import { glide, planeArea, useCanvasView } from '../canvas/viewStore'
import { useOpenedInMiddle } from '../canvas/openedMiddle'
import type { PromptEntry } from '../../../ui/foundation/promptModel'
import { cardEntry, whereList } from '../plane/cardEntry'
import { InPlaceMenu } from '../../../ui/patterns/InPlaceMenu'
import { PanelAction, PanelAdd, PanelSection, SidePanel } from '../../../ui/patterns/SidePanel'
import { retypeWindow } from '../cardTypes/cardTypes.parts'
import { PartView } from '../../../ui/patterns/PartView'
import { closeOpened } from '../../../ui/foundation/rightColumn'
import { backing, factsOf } from '../plane/cardFacts'
import { byCategory, packageTree } from '../../../model/cardInside'
import { labelBox } from '../text/TextItems'
import { kindOf, labelRef, moveMany, type Label } from '../../../data/labels'
import { copyThese, deleteHere, groupThese, onPlane, setSelection } from '../canvas/selection'
import { bringIn, cardsOn, elsewhere, onPlane as isOn, planeOf, planesOf, takeOff, type Place } from '../../../data/places'
import { planeTitle } from '../../../data/canvases'
import { useGoTo } from '../canvas/goTo'
import { useHistory } from '../../../data/history'
import { GRID } from '../../../data/grid'
import { useWs } from '../canvas/context'
import { TasksSection } from './CardTasks'
import { openThread, startComment, threadOn } from '../threads/Threads'
import styles from './CardPanel.module.css'
import { DUR } from '../../../ui/foundation/motion'
import { CARD_TONE } from '../../../ui/foundation/cardTone'
import { Button } from '../../../ui/primitives/Button'
import { Choice } from '../../../ui/primitives/Choice'
import { CommitField } from '../../../ui/primitives/CommitField'
import { isOwnTypeId, OWN_LIST, rowName, type ListRow } from '../../../model/ownTypes'
import { CHOICE_MAX, CHOICES_MAX, OWN_LIST_ROWS_MAX, PACKAGE_MEMBERS_MAX, VALUE_MAX } from '../../../model/limits'
import { AddField } from '../../../ui/primitives/AddField'
import { ButtonGroup } from '../../../ui/primitives/ButtonGroup'
import { Field } from '../../../ui/primitives/Field'
import { Label as UiLabel } from '../../../ui/primitives/Label'
import { EVIDENCE_TEXT_MAX, LONG_TEXT_MAX, SOURCE_MAX, TAG_MAX, URL_MAX } from '../../../model/limits'
import { CARD_PLACEHOLDER } from '../../../model/cardName'
import { aType, findType, hasField, holderTypes, linkFits, ownTypes, panelOf, typeCan, typeDef, typeMap, typeWord, type PanelItem, type TypeField } from '../../../model/cardTypes'
import { cardBoxOf, cardWidth } from '../../../model/cards'
import { ALIGNS, alignTo, spreadTo } from '../../../model/layout'
import { playFrom } from '../documents/playing'
import { clock, firstName, plural, leadingNumber } from '../../../model/words'
import { currencyNow, siteWord } from '../../../model/values'
import { Options } from '../../../ui/patterns/Options'
import type { CardValue } from '../../../model/cards'
import { ago } from '../../../ui/foundation/ago'
import { cardRefsAsText } from '../../../model/cardRefs'
import { TagList } from './TagList'
import { NotesSection } from './NotesSection'
import { PanelRow } from './PanelRow'
import { usePicker } from './usePicker'
import { useDismiss } from '../../../ui/foundation/useDismiss'
import { CELL_SEL } from '../canvas/gridCursor'
import { CloseIcon } from '../../../ui/icons/icons'
import { STANCES } from '../../../model/shapes'

// Type = the panel's colour, as the card's edge (D-055).
const TONE: Record<AnyType, string> = CARD_TONE

// The faint question an empty card asks (one map, model/cardName.ts, D-358).
export const PLACEHOLDER = CARD_PLACEHOLDER

const NOTES_HINT = typeMap((t) => t.notesHint)

// `selected`: this card's rather than the selection's (a matrix's or a table's cell, LensCardPanel), `onClose` then
// closing only the panel.
type PanelProps = { cards: Card[]; labels?: Label[]; editor: boolean; selected?: string | null; onClose?: () => void }
export function CardPanel({ cards, labels = [], editor, selected, onClose }: PanelProps) {
  const ws = useWs()
  const { wid, threads, edges, places } = ws
  const picked = useCanvasView((s) => s.cardSelected)
  const id = selected === undefined ? picked : selected
  const multi = useCanvasView((s) => s.cardMulti)
  const many = cards.filter((c) => multi.includes(c.id))
  const texts = labels.filter((l) => multi.includes(l.id))
  const count = many.length + texts.length
  // The router's address (the window's in the app; a demo stage's or the gallery's own router there).
  const plane = useSearchParams()[0].get('focus')
  const shared = many.filter((c) => plane && elsewhere(c, places, plane).length)
  const card = cards.find((c) => c.id === id)
  // Enter shut it on a card just made (D-250); the card stays selected.
  const shut = useCanvasView((s) => s.panelShut)
  const retyping = useCanvasView((s) => s.retyping)
  const unRetype = () => useCanvasView.setState({ retyping: null })
  const close = onClose ?? (() => useCanvasView.setState({ cardSelected: null }))
  useOpenedInMiddle(card)
  return (
    <AnimatePresence>
      {count > 1 && (
        <SidePanel
          key="card"
          kind="selection"
          tone="var(--accent-cyan)"
          label={`${count} selected`}
          title={`${count} selected`}
          onClose={() => setSelection([])}
          actions={
            <>
              <PanelAction label="copy" onClick={() => copyThese(many, texts, edges)} />
              {editor && plane && <PanelAction label="duplicate" onClick={() => setSelection(copyCards(wid, plane, many, edges, [2 * GRID, 2 * GRID], texts))} />}
              {editor && plane && (
                <PanelAction
                  label={shared.length ? (shared.length === count ? 'take off this plane' : 'remove') : 'delete'}
                  danger={!shared.length}
                  title="Delete or Backspace"
                  onClick={() => {
                    setSelection([])
                    deleteHere(wid, plane, many, { edges, places, pieces: ws.pieces }, texts)
                  }}
                />
              )}
            </>
          }
        >
          <ManyInside cards={many} texts={texts} editor={editor} />
        </SidePanel>
      )}
      {card && count < 2 && card.id !== shut && (
        <SidePanel
          // One panel while cards change under it: it builds only when it opens.
          key="card"
          kind={typeWord(card.type)}
          tone={TONE[card.type]}
          label={`${typeWord(card.type)} ${card.title}`}
          of={card.id}
          name={card.title}
          reopen={onClose ? undefined : () => openAgain(card)}
          title={<Title card={card} editor={editor} />}
          under={typeDef(card.type).abilities.status && (editor || card.validation) ? <Status card={card} editor={editor} /> : undefined}
          onClose={close}
          actions={
            <>
              <PanelAction
                label="comment"
                onClick={() => {
                  const t = threadOn(threads, card.id)
                  if (t) openThread(t.id)
                  else startComment({ on: 'card', targetId: card.id, planeId: planeOf(card), at: [card.x + cardWidth(card.type), card.y + CARD.h] })
                }}
              />
              {editor && <PanelAction label="change type" onClick={() => useCanvasView.setState({ retyping: card.id })} />}
              {editor &&
                // One also on other planes is deleted from all of them only through the hazard confirm (D-281).
                (elsewhere(card, places, planeOf(card)).length ? (
                  <PanelAction label="delete everywhere" danger onClick={() => useCanvasView.setState({ deleting: { ids: [card.id], plane: planeOf(card) } })} />
                ) : (
                  <PanelAction
                    label="delete"
                    danger
                    title="Delete or Backspace"
                    onClick={() => {
                      closeOpened(card.id, close)
                      void deleteCard(wid, card, edges, places)
                    }}
                  />
                ))}
            </>
          }
        >
          <Inside key={card.id} card={card} cards={cards} editor={editor} />
          {editor && retyping === card.id && (
            <PartView of={retypeWindow}>
              {(m) => (
                <m.RetypeWindow
                  card={card}
                  ws={ws}
                  onClose={unRetype}
                  onGo={(to) => {
                    unRetype()
                    void m.changeType(wid, card, to)
                  }}
                />
              )}
            </PartView>
          )}
        </SidePanel>
      )}
    </AnimatePresence>
  )
}

// A card picked from a matrix's or a table's head (its row, its column): its panel as on its plane, wherever the lens is
// live (its own focus, beside a plane, open on the canvas). A card on the plane in focus has that plane's own panel.
// Open, it stays open on a cell picked next whose row or column, only one of them, is a card: that card's (a table's rows
// are its only cards), so moving down a table's rows follows them. A cell crossing two cards, or none, closes it; closed,
// a cell doesn't open it again (a head does). Its `[×]` there closes only the panel, the cell stays selected.
const NONE: Card[] = []
export function LensCardPanel({ space, editor }: { space: string | null; editor: boolean }) {
  const { cards, places } = useWs()
  const sel = useCanvasView((s) => (s.cardMulti.length ? null : s.cardSelected))
  // The card whose panel is open, as the selection moved on to cells.
  const open = useRef<string | null>(null)
  const [, redraw] = useState(0)
  let shown: string | null = null
  const card = sel ? cards.find((x) => x.id === sel) : undefined
  if (card) {
    open.current = card.id
    // Not on the plane in focus (which opens its own); a card brought there from another is on it too (D-281).
    if (!space || !isOn(card, places, space)) shown = card.id
  } else {
    const m = sel?.match(CELL_SEL)
    const ends = m ? [m[1], m[2]].filter((k) => cards.some((x) => x.id === k)) : []
    open.current = open.current && ends.length === 1 ? ends[0] : null
    shown = open.current
  }
  const close = card ? undefined : () => ((open.current = null), redraw((n) => n + 1))
  // Kept there with nothing to show, so the panel breaks apart as it closes.
  return <CardPanel cards={shown ? cards : NONE} editor={editor} selected={shown} onClose={close} />
}

// Several cards selected (D-227, the old board's "N selected", D-124): what they are, lining them up (six ways), spacing
// them out evenly (three or more), the tags they all have (adding or taking one away does it on all of them).
// Where a type stands among those shown: the pack's, then the workspace's own as made, then any no longer there.
const typeRank = (t: string) => {
  const at = [...ALL_TYPES, ...ownTypes().map((o) => o.id)].indexOf(t as AnyType)
  return at < 0 ? Infinity : at
}
function ManyInside({ cards, texts, editor }: { cards: Card[]; texts: Label[]; editor: boolean }) {
  const { wid } = useWs()
  const packable = cards
  const textKinds = texts.reduce((m, x) => m.set(kindOf(x), (m.get(kindOf(x)) ?? 0) + 1), new Map<string, number>())
  const kinds = [
    // Every type selected, the pack's in its order then the workspace's own (one no longer there last), each said by
    // its own words (D-502): `2 customers · 3 Revenues`.
    ...[...new Set(cards.map((c) => c.type))]
      .sort((x, y) => typeRank(x) - typeRank(y))
      .map((t) => plural(cards.filter((c) => c.type === t).length, typeWord(t), typeDef(t).plural)),
    ...[...textKinds].map(([k, n]) => plural(n, k)),
  ].join(' · ')
  // Everything selected with its box: cards their size, text as it's laid out (D-229). Each one's document only when
  // it's moved (drawn in the onboarding's demo, which has no Firestore, D-315).
  const items = [
    ...cards.map((c) => ({ id: c.id, get ref() { return spotRef(wid, c) }, ...cardBoxOf(c) })),
    ...texts.map((x) => ({ id: x.id, get ref() { return labelRef(wid, x.id) }, ...labelBox(x) })),
  ]
  // Line up and space out: model/layout.ts' maths, the same the agent's ops use (D-361).
  const moveTo = (to: Map<string, { x: number; y: number }>) => {
    const moves = items.map((c) => ({ c, to: to.get(c.id)! })).filter((m) => m.to.x !== m.c.x || m.to.y !== m.c.y)
    if (moves.length) void moveMany(`line up ${items.length} things`, moves.map((m) => ({ ref: m.c.ref, from: { x: m.c.x, y: m.c.y }, to: m.to })))
  }
  const all = cards[0]?.tags?.filter((tag) => cards.every((c) => c.tags?.includes(tag))) ?? []
  const [adding, setAdding] = useState<string | null>(null)
  const retag = (tag: string, on: boolean) =>
    void updateCards(
      wid,
      cards.map((c) => {
        const tags = on ? [...new Set([...(c.tags ?? []), tag])] : (c.tags ?? []).filter((x) => x !== tag)
        return { card: c, fields: { tags: tags.length ? tags : undefined } }
      }),
      on ? `tag ${cards.length} cards` : `untag ${cards.length} cards`,
    )
  return (
    <>
      <div className={styles.under}>{kinds}</div>
      <PanelSection name="line up">
        <ButtonGroup>
          {ALIGNS.map((how) => (
            <Button key={how} disabled={!editor} onClick={() => moveTo(alignTo(items, how))}>
              {how.slice('align-'.length)}
            </Button>
          ))}
        </ButtonGroup>
      </PanelSection>
      <PanelSection name="space out">
        <ButtonGroup>
          <Button disabled={!editor || items.length < 3} onClick={() => moveTo(spreadTo(items, 'x'))}>
            ↔ across
          </Button>
          <Button disabled={!editor || items.length < 3} onClick={() => moveTo(spreadTo(items, 'y'))}>
            ↕ down
          </Button>
        </ButtonGroup>
      </PanelSection>
      <PanelSection
       
        name="tags"
        count={all.length ? `on all ${cards.length} cards` : undefined}
        add={editor && cards.length && adding === null ? { label: 'tag', onClick: () => setAdding('') } : undefined}
        empty={!all.length && adding === null}
      >
        <TagList items={all} editor={editor} word="tag" max={TAG_MAX} removeLabel="Take it off all of them" draft={adding} onDraft={setAdding} onAdd={(t) => retag(t, true)} onRemove={(t) => retag(t, false)} />
      </PanelSection>
      {/* Grouped in any type that holds cards (D-531). */}
      {editor && packable.length > 0 && holderTypes().length > 0 && (
        <PanelSection name="group as">
          <ButtonGroup>
            {holderTypes().map((t) => (
              <Button key={t.id} onClick={() => setSelection([groupThese(wid, t.id, packable)])} title={`one ${typeWord(t.id).toLowerCase()} holding these ${packable.length} cards`}>
                {typeWord(t.id).toLowerCase()}
              </Button>
            ))}
          </ButtonGroup>
        </PanelSection>
      )}
    </>
  )
}

// What the panel shows of a card (D-516): only what it holds, in plain words. Its type's own sections in their order
// (D-499), then everything it's tied to, what's to do, what was said, where else it is, its tags and notes.
function Inside({ card, cards, editor }: { card: Card; cards: Card[]; editor: boolean }) {
  const { evidence, competitorFeatures, edges } = useWs()
  // How sure what it holds makes it (D-243).
  const sure = useMemo(() => (typeCan(card.type, 'holds') ? factsOf(cards, { evidence, competitorFeatures, edges }).get(card.id)?.sure : undefined), [cards, evidence, competitorFeatures, edges, card.id, card.type])
  const p = { card, cards, editor }
  const def = typeDef(card.type)
  const sections: ReactNode[] = []
  const links: LinkItem[] = []
  for (const item of panelOf(def)) {
    if (typeof item === 'string') {
      const View = item.startsWith('list:') ? LIST_VIEWS[item.slice(5)] : ITEM_VIEWS[item as keyof typeof ITEM_VIEWS]
      if (View) sections.push(<View key={item} {...p} />)
    } else if ('section' in item) sections.push(<FieldsSection key={`fields:${item.section}`} name={item.section} fields={item.fields} {...p} />)
    else links.push(item)
  }
  return (
    <>
      {sure && <div className={styles.under}>{sure}</div>}
      {sections}
      <Tied {...p} items={links} backed={panelOf(def).includes('restsOn')} />
      <TasksSection card={card} editor={editor} />
      <CardTalk {...p} />
      <PlanesSection {...p} />
      <TagsSection {...p} />
      <CardNotes {...p} />
    </>
  )
}

// What a package holds (D-239): each a row in its type's colour that goes to it, `×` takes it out (the card stays);
// a member's parts come with it, under it (taken out with it); `+ card` adds one from its plane.
function Holds({ card, cards, editor }: P) {
  const { wid, edges } = useWs()
  const picker = usePicker()
  const ids = card.memberIds ?? []
  const tree = packageTree(card, cards, edges)
  // Not a package it's inside (no loops).
  const around = new Set(cards.filter((c) => typeDef(c.type).abilities.holds && packageTree(c, cards, edges).some((r) => r.card.id === card.id)).map((c) => c.id))
  const set = (next: string[]) => void updateCard(wid, card, { memberIds: next }, 'contents of')
  return (
    <PanelSection name="holds" count={tree.length || undefined} add={picker.add('card', editor && ids.length < PACKAGE_MEMBERS_MAX)} empty={!tree.length && !picker.picking}>
      {tree.map(({ card: c, depth }) => (
        <PanelRow
          key={c.id}
          depth={depth}
          tone={TONE[c.type]}
          name={c.title || PLACEHOLDER[c.type]}
          onGo={() => goToCard(c)}
          type={c.validation ?? c.priority ?? typeWord(c.type)}
          removeTitle={`Take it out of the ${typeWord(card.type).toLowerCase()}, with its parts (the cards stay)`}
          onRemove={
            editor && depth === 0
              ? () => {
                  // It and what's under it in the tree.
                  const at = tree.findIndex((r) => r.card.id === c.id)
                  const end = tree.findIndex((r, i) => i > at && r.depth <= depth)
                  const out = new Set(tree.slice(at, end < 0 ? undefined : end).map((r) => r.card.id))
                  set(ids.filter((x) => !out.has(x)))
                }
              : undefined
          }
        />
      ))}
      {picker.picking && (
        <CardPicker
          card={card}
          cards={cards.filter((c) => isOnPlane(c, planeOf(card)))}
          types={[...ALL_TYPES, ...ownTypes().map((t) => t.id)]}
          exclude={new Set([card.id, ...around, ...tree.map((r) => r.card.id)])}
          make={false}
          onPick={picker.pick((c: Card) => set([...ids, c.id]))}
          onClose={picker.close}
        />
      )}
    </PanelSection>
  )
}

// A section of the type's own choice fields, a row each (a feature's plan D-138, a package's rating D-239): its values
// from the field, picked or cleared in place.
function FieldsSection({ name, fields, card, editor }: P & { name: string; fields: readonly string[] }) {
  const { wid, cards } = useWs()
  const own = typeDef(card.type).fields
  return (
    <FieldRows
      name={name}
      editor={editor}
      rows={fields.flatMap((key) => {
        const f = own.find((x) => x.key === key)
        if (!f) return []
        const word = f.label.toLowerCase()
        // Every type's the same way (D-540): a choice picked, the rest typed in place. A workspace's own type keeps its
        // values by key in `values` (D-502); Test an idea's six theirs on the card until step 4.2 moves them there.
        const mine = isOwnTypeId(card.type)
        const valueOf = (c: Card) => (mine ? c.values?.[key] : (c as unknown as Record<string, CardValue | undefined>)[key])
        const now = valueOf(card)
        // Several words typed freely (D-538) are offered the words other cards of the type hold.
        const suggest = f.kind === 'choices' && !f.options?.length ? [...new Set(cards.flatMap((c) => { const v = c.type === card.type ? valueOf(c) : undefined; return Array.isArray(v) ? (v as string[]) : [] }))] : undefined
        const save = (v: string | string[]) => (mine ? updateCardValues(wid, card, { [key]: v }, `${f.label} of`) : updateCard(wid, card, { [key]: v === '' ? null : v } as never, `${f.label} of`))
        return [{ key, word, has: now !== undefined && now !== '' && !(Array.isArray(now) && !now.length), value: (fresh: boolean) => <OwnValue f={f} now={now} editor={editor} fresh={fresh} suggest={suggest} onSave={save} /> }]
      })}
    />
  )
}

// One value of a workspace's own type's field, a card's or a list row's (D-502, phase 4.2): a choice picked, the rest
// typed in place; '' clears it. `onSave` gives back its write: a value refused (not a number) goes back to what is kept.
// Several values (D-538): ticked among the type's given values, else words added and taken off as tags are; an address
// typed, and opened in a new tab from beside it (a viewer: its site's name, opening it).
function OwnValue({ f, now, editor, fresh, suggest, onSave }: { f: TypeField; now: CardValue | undefined; editor: boolean; fresh?: boolean; suggest?: string[]; onSave: (v: string | string[]) => unknown }) {
  const [draft, setDraft] = useState<string | null>(null)
  // A choice whose values aren't given yet: nothing to pick until its type has some.
  if (f.kind === 'choice' && !f.options?.length) return <span className={styles.noValues}>no values yet: give them in its type</span>
  if (f.kind === 'choices') {
    const held = Array.isArray(now) ? now : typeof now === 'string' && now ? [now] : []
    if (f.options?.length) return <Options pick="many" label={f.label} options={f.options.map((o) => ({ value: o, label: o, disabled: !editor }))} values={held.filter((h) => f.options!.includes(h))} onChange={(next) => onSave(f.options!.filter((o) => next.includes(o)))} />
    return <TagList items={held} editor={editor} word={f.label.toLowerCase()} hash={false} max={CHOICE_MAX} room={CHOICES_MAX} suggest={suggest?.filter((s) => !held.includes(s))} inlineAdd draft={draft} onDraft={setDraft} onAdd={(w) => onSave([...held, w])} onRemove={(w) => onSave(held.filter((x) => x !== w))} />
  }
  if (f.kind === 'link') {
    const href = typeof now === 'string' && now ? now : undefined
    if (!editor) return href ? <Button link href={href} away>{siteWord(href)}</Button> : <span className={styles.noValues}>—</span>
    return (
      <span className={styles.linkValue}>
        <CommitField quiet size="sm" className={styles.field} autoFocus={fresh} line value={href ?? ''} onSave={onSave} label={f.label} maxLength={URL_MAX} placeholder="an address, as acme.com" />
        {href && <Button href={href} away>open</Button>}
      </span>
    )
  }
  if (Array.isArray(now)) return <span className={styles.noValues}>{now.join(', ')}</span>
  if (f.options?.length) return <Choice bare clearable options={[...f.options]} value={now === undefined ? undefined : String(now)} disabled={!editor} label={f.label} onChange={(v) => onSave(v ?? '')} />
  // Long text keeps its line breaks and grows with them, up to what the op keeps (LONG_TEXT_MAX).
  if (f.kind === 'long') return <CommitField quiet size="sm" className={styles.field} autoFocus={fresh} enter="shift" rows={2} value={now === undefined ? '' : String(now)} onSave={onSave} label={f.label} readOnly={!editor} maxLength={LONG_TEXT_MAX} />
  return <CommitField quiet size="sm" className={styles.field} autoFocus={fresh} line value={now === undefined ? '' : String(now)} onSave={onSave} label={f.label} readOnly={!editor} maxLength={VALUE_MAX} inputMode={f.kind === 'number' || f.kind === 'money' ? 'decimal' : undefined} placeholder={f.kind === 'date' ? 'a day, as 2027-03-15' : f.kind === 'money' ? `an amount in ${currencyNow()}` : undefined} />
}

// The list inside a workspace's own type's card (D-499 phase 4.2): its rows under the list's name, grouped by its
// choice field (in the order of its values, the ones with none first), each a row that opens to its name and fields
// typed in place; `+ <one>` names a new one where it will stand.
function OwnList({ card, cards, editor }: P) {
  const { wid, listRows } = useWs()
  const list = typeDef(card.type).lists.find((l) => l.key === OWN_LIST)
  // One open at a time; a row pressed on the card's face opens here, as a competitor's feature does (D-225).
  const open = useCanvasView((s) => s.cfOpen)
  const setOpen = (id: string | null) => useCanvasView.setState({ cfOpen: id })
  const [adding, setAdding] = useState(false)
  const [draft, setDraft] = useState('')
  if (!list) return null
  const rows = (listRows ?? []).filter((r) => r.cardId === card.id).sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0))
  const fields = list.fields ?? []
  const group = fields.find((f) => f.key === list.groupBy)
  const full = rows.length >= OWN_LIST_ROWS_MAX
  // Grouped as the card's face is, a value that is no choice any more under its own word: every row counted is drawn.
  const groups = byCategory(rows.map((r) => ({ id: r.id, name: rowName(r), category: group && String(r.values[group.key] ?? ''), createdAt: r.createdAt ?? 0, r })), group?.options)
  const tone = CARD_TONE[card.type]
  // What a closed row says after its name: its fields' values but the one it is grouped under.
  const after = (r: ListRow) => fields.filter((f) => f.key !== group?.key && r.values[f.key] !== undefined && r.values[f.key] !== '').map((f) => String(r.values[f.key])).join(' · ')
  // Compared with a type (D-538): each row ≈ one card of it, picked among those on the card's plane, brought ones too.
  const to = list.compares && findType(list.compares) ? list.compares : undefined
  const choices = to ? cards.filter((c) => c.type === to && isOnPlane(c, planeOf(card))) : []
  const oursOf = (r: ListRow) => (r.ours ? cards.find((c) => c.id === r.ours) : undefined)
  const said = (r: ListRow) => [after(r), oursOf(r) && `≈ ${cardName(oursOf(r)!)}`].filter(Boolean).join(' · ')
  return (
    <PanelSection name={list.many.toLowerCase()} count={rows.length || undefined} add={editor && !full ? { label: list.one.toLowerCase(), onClick: () => setAdding(true) } : undefined} empty={!rows.length && !adding}>
      {groups.map(({ cat: g, items }) => (
        <div key={g || '-'}>
          {g && <UiLabel as="div" face="control" className={styles.cat}>{g}</UiLabel>}
          {items.map(({ r }) =>
            open === r.id ? (
              <div key={r.id} className={styles.cfOpen}>
                <div className={styles.cfHead}>
                  <CommitField quiet size="sm" className={styles.field} line value={rowName(r)} empty="undo" onSave={(v) => updateListRowValues(wid, r.id, { name: v })} label={`${list.one}'s name`} readOnly={!editor} maxLength={TITLE_MAX} />
                  <Button onClick={() => setOpen(null)}>close</Button>
                </div>
                {fields.length > 0 && (
                  <div className={styles.details}>
                    {fields.map((f) => (
                      <Fragment key={f.key}>
                        <span className={styles.word}>{f.label.toLowerCase()}</span>
                        <OwnValue f={f} now={r.values[f.key]} editor={editor} onSave={(v) => updateListRowValues(wid, r.id, { values: { [f.key]: Array.isArray(v) ? v.join(', ') : v } })} />
                      </Fragment>
                    ))}
                  </div>
                )}
                {to && (
                  <div className={styles.details}>
                    <span className={styles.word}>≈ {typeWord(to).toLowerCase()}</span>
                    {editor ? (
                      <Select value={r.ours ?? ''} ariaLabel={`The ${typeWord(to).toLowerCase()} ${rowName(r)} matches`} options={[{ value: '', label: 'none' }, ...choices.map((c) => ({ value: c.id, label: cardName(c) }))]} onChange={(v) => void matchListRow(wid, r.id, v || null)} />
                    ) : (
                      <span className={styles.noValues}>{oursOf(r) ? cardName(oursOf(r)!) : '—'}</span>
                    )}
                  </div>
                )}
                {editor && (
                  <div className={styles.formActions}>
                    <Button
                      tone="danger"
                      onClick={() => {
                        setOpen(null)
                        void removeListRow(wid, r.id)
                      }}
                    >
                      delete
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <PanelRow key={r.id} tone={tone} name={rowName(r)} onGo={() => setOpen(r.id)} goTitle={`Open ${rowName(r)}`} type={said(r)} onRemove={editor ? () => void removeListRow(wid, r.id) : undefined} removeTitle={`Remove ${rowName(r)}`} />
            ),
          )}
        </div>
      ))}
      {adding && !full && (
        <AddField
          value={draft}
          onChange={setDraft}
          label={`A new ${list.one.toLowerCase()}'s name`}
          placeholder={`a ${list.one.toLowerCase()}'s name`}
          maxLength={TITLE_MAX}
          onAdd={(name) => {
            setDraft('')
            void addListRow(wid, card, name)
          }}
          onClose={() => {
            setDraft('')
            setAdding(false)
          }}
        />
      )}
    </PanelSection>
  )
}

// The sections a type names by word (D-499): what the app already draws for that ability or list.
// Its status isn't one: it's on top, under the title (Status).
const ITEM_VIEWS = { status: undefined, evidence: EvidenceSection, parts: Parts, profile: CompetitorProfile, restsOn: RestsOn, holds: Holds }
const LIST_VIEWS: Record<string, (p: P) => ReactNode> = { features: CompetitorFeatures, criteria: Criteria, [OWN_LIST]: OwnList }

// The title, typed in place: Enter or leaving keeps it, Escape puts it back. The card itself isn't typed on any more
// (the user, once the panel came): a new card opens its panel with this field ready (`cardEditing`).
// A card just made (`fresh`, D-250): Enter makes it (one undo step with its making) and shuts the panel, the card still
// selected; Tab makes it and starts the next of its type beside it; Escape, or Enter or leaving with nothing typed,
// takes it away as if never made.
function Title({ card, editor }: { card: Card; editor: boolean }) {
  const { wid, cards, places, edges, pieces } = useWs()
  const same = useRef<HTMLDivElement>(null)
  const [typing, setTyping] = useState(false)
  const opening = useCanvasView((s) => s.cardEditing === card.id)
  const fresh = useCanvasView((s) => s.fresh === card.id)
  useEffect(() => {
    if (!opening) return
    setTyping(true)
    useCanvasView.setState({ cardEditing: null })
  }, [opening])
  const [draft, setDraft] = useState(card.title)
  const field = useRef<HTMLTextAreaElement>(null)
  useEffect(() => setDraft(card.title), [card.title, card.id])
  // Once per time typing: Escape or Enter ends it before the field's blur would.
  const over = useRef(false)
  useEffect(() => {
    over.current = false
    if (typing) field.current?.select()
  }, [typing])
  if (!typing || !editor)
    return (
      <span className={styles.title} data-empty={!card.title || undefined} onClick={editor ? () => setTyping(true) : undefined}>
        {card.title || PLACEHOLDER[card.type]}
      </span>
    )
  // Naming a new card (D-250): cards of its type on other planes whose title holds what's typed (D-281), to bring here
  // instead of making a second one.
  const q = draft.trim().toLowerCase()
  const plane = planeOf(card)
  const alike =
    fresh && q.length >= 2 ? cards.filter((c) => c.type === card.type && c.id !== card.id && c.title.toLowerCase().includes(q) && !isOn(c, places, plane)).slice(0, 3) : []
  const nameOf = (id: string) => (pieces.find((p) => p.id === id)?.name?.trim() || 'plane').toUpperCase()
  // That one comes here where the new card was, and the new card goes as if never made: one undo step, the bringing.
  const useThat = (c: Card) => {
    if (over.current) return
    over.current = true
    setTyping(false)
    useCanvasView.setState({ fresh: null })
    void discardCard(wid, card)
    bringIn(wid, plane, [c], { cards: cards.filter((x) => x.id !== card.id), places, edges }, [card.x + cardWidth(card.type) / 2, card.y + CARD.h / 2])
    useCanvasView.setState({ cardSelected: c.id, cardMulti: [] })
  }
  const done = (keep: boolean, then?: 'shut' | 'next') => {
    if (over.current) return
    over.current = true
    const t = draft.trim()
    setTyping(false)
    if (fresh) {
      useCanvasView.setState({ fresh: null })
      if (!keep || !t) {
        useCanvasView.setState({ cardSelected: null })
        return void discardCard(wid, card)
      }
    }
    if (keep && t !== card.title) void retitleCard(wid, card, t, fresh)
    else setDraft(card.title)
    if (then === 'shut') useCanvasView.setState({ panelShut: card.id })
    if (then === 'next' && !typeDef(card.type).abilities.holds) void makeNext(wid, card, cards, places)
  }
  return (
    <>
      <Field
        ref={field}
        multiline
        className={`${styles.title} ${styles.titleField}`}
        value={draft}
        rows={1}
        maxLength={TITLE_MAX}
        placeholder={PLACEHOLDER[card.type]}
        label="Title"
        autoFocus
        onChange={setDraft}
        // Going down to `use that one` isn't leaving.
        onBlur={(e) => !same.current?.contains(e.relatedTarget) && done(true)}
        onKeyDown={(e) => {
          e.stopPropagation()
          if (e.key === 'Enter' && !e.shiftKey) (e.preventDefault(), done(true, fresh ? 'shut' : undefined))
          if (e.key === 'Tab' && fresh && !e.shiftKey) (e.preventDefault(), draft.trim() && done(true, 'next'))
          // Escape (D-508): a card just made keeps what's typed (nothing typed, it goes); a title changed goes back.
          if (e.key === 'Escape') done(fresh)
          if (e.key === 'ArrowDown' && alike.length) (e.preventDefault(), same.current?.querySelector('button')?.focus())
        }}
      />
      {alike.length > 0 && (
        <div ref={same} className={styles.same} aria-label="The same card on another plane">
          {alike.map((c) => (
            <div key={c.id} className={styles.sameRow}>
              <span className={styles.sameMark} aria-hidden>
                ≈
              </span>
              <span className={styles.sameTitle}>{c.title}</span>
              <span className={styles.type}>{planesOf(c, places).map(nameOf).join(', ')}</span>
              <Button
                tone="primary"
                className={styles.sameUse}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => useThat(c)}
                onBlur={(e) => !same.current?.contains(e.relatedTarget) && e.relatedTarget !== field.current && done(true)}
                onKeyDown={(e) => {
                  e.stopPropagation()
                  if (e.key === 'Escape' || (e.key === 'ArrowUp' && e.currentTarget === same.current?.querySelector('button'))) (e.preventDefault(), field.current?.focus())
                  else if (e.key === 'ArrowUp') (e.preventDefault(), (e.currentTarget.parentElement?.previousElementSibling?.querySelector('button') as HTMLElement | null)?.focus())
                  else if (e.key === 'ArrowDown') (e.preventDefault(), (e.currentTarget.parentElement?.nextElementSibling?.querySelector('button') as HTMLElement | null)?.focus())
                }}
              >
                use that one
              </Button>
            </div>
          ))}
        </div>
      )}
    </>
  )
}

// The next card of its type, a grid step right of this one (or the first clear spot past it), its title ready.
async function makeNext(wid: string, card: Card, cards: Card[], places: Place[]) {
  const at: [number, number] = [card.x + cardWidth(card.type) + GRID + CARD.w / 2, card.y + CARD.h / 2]
  const id = await addCard(wid, planeOf(card), card.type as CardType, at, cardsOn(cards, places, planeOf(card)))
  useCanvasView.setState({ cardSelected: id, cardEditing: id, fresh: id, cardMulti: [] })
}

export type P = { card: Card; cards: Card[]; editor: boolean }

// What's known of it so far, under the title: a click picks, a click on the picked one clears.
function Status({ card, editor }: { card: Card; editor: boolean }) {
  const { wid, evidence } = useWs()
  const warn = mismatch(card.validation, evidence.filter((e) => e.nodeId === card.id))
  return (
    <div data-learn="panel-status">
      <Choice bare clearable options={VALIDATIONS} value={card.validation} disabled={!editor} label="Status" onChange={(v) => void updateCard(wid, card, { validation: v }, 'status of')} />
      {warn && <p className={styles.warn}>! {warn}</p>}
    </div>
  )
}

// What was learned (D-137): filled cell = supports, outlined = against (a click turns it round); `+ evidence` opens a
// small form: the text, for or against, its kind, where it came from, when.
function EvidenceSection({ card, editor }: P) {
  const { wid, evidence } = useWs()
  const list = evidence.filter((e) => e.nodeId === card.id).sort((a, b) => a.createdAt - b.createdAt)
  const [adding, setAdding] = useState(false)
  const t = tally(list)
  return (
    <PanelSection
     
      name="what backs it"
      count={list.length ? `${t.supports} for · ${t.contradicts} against` : undefined}
      add={editor ? { label: 'evidence', onClick: () => setAdding(true) } : undefined}
      empty={!list.length && !adding}
    >
      {list.map((e) => (
        <EvidenceRow key={e.id} e={e} editor={editor} />
      ))}
      {adding && (
        <EvidenceForm
          onDone={(fields) => {
            setAdding(false)
            if (fields) void addEvidence(wid, { ...fields, nodeId: card.id, nodeType: card.type })
          }}
        />
      )}
    </PanelSection>
  )
}

function EvidenceRow({ e, editor }: { e: Evidence; editor: boolean }) {
  const { wid, documents } = useWs()
  // The recording it's from, when this person can hear it (D-521).
  const heard = e.docId ? documents.find((d) => d.id === e.docId && d.kind === 'audio') : undefined
  const [editing, setEditing] = useState(false)
  const src = [e.kind, e.source, e.date].filter(Boolean).join(' · ')
  if (editing)
    return (
      <EvidenceForm
        start={e}
        onDone={(fields) => {
          setEditing(false)
          if (fields) void updateEvidence(wid, e.id, fields)
        }}
      />
    )
  return (
    <div className={styles.ev}>
      {/* kit-ok: the drawn square that is the evidence's stance, filled or empty, not a [verb] */}<button
        className={styles.cell}
        data-filled={e.stance === 'supports' || undefined}
        disabled={!editor}
        title={e.stance === 'supports' ? 'Supports it (click: against)' : 'Against it (click: supports)'}
        onClick={() => void updateEvidence(wid, e.id, { stance: e.stance === 'supports' ? 'contradicts' : 'supports' })}
      />
      <span className={styles.evText} onClick={editor ? () => setEditing(true) : undefined}>
        {e.text}
      </span>
      {editor && (
        <Button icon tone="danger" className={styles.x} title="Remove" onClick={() => void removeEvidence(wid, e.id)}>
          <CloseIcon />
        </Button>
      )}
      {(src || e.url || heard) && (
        <span className={styles.src}>
          {src}
          {heard && (
            <>
              {src && ' · '}
              <Button link title={`play ${heard.title} from there`} onClick={() => playFrom(heard, e.t ?? 0)}>
                {clock(e.t ?? 0)}
              </Button>
            </>
          )}
          {e.url && (
            <a href={e.url} target="_blank" rel="noreferrer">
              {' '}
              ↗
            </a>
          )}
        </span>
      )}
    </div>
  )
}

export type EvidenceFields = { text: string; stance: Stance; kind: EvidenceKind; source?: string; date?: string; url?: string }

export function EvidenceForm({ start, onDone }: { start?: Partial<Evidence>; onDone: (fields: EvidenceFields | null) => void }) {
  const [f, setF] = useState<EvidenceFields>({ text: start?.text ?? '', stance: start?.stance ?? 'supports', kind: start?.kind ?? 'interview', source: start?.source, date: start?.date, url: start?.url })
  const save = () => onDone(f.text.trim() ? { ...f, text: f.text.trim() } : null)
  const keys = (e: React.KeyboardEvent) => {
    e.stopPropagation()
    if (e.key === 'Enter' && !e.shiftKey) (e.preventDefault(), save())
    // Escape (D-508): new evidence keeps what's typed; a change to what's there goes back.
    if (e.key === 'Escape') (start ? onDone(null) : save())
  }
  return (
    <div className={styles.form}>
      <Field multiline size="sm" rows={1} label="What was learned" autoFocus placeholder="What was learned, in a sentence or a quote" value={f.text} maxLength={EVIDENCE_TEXT_MAX} onChange={(v) => setF({ ...f, text: v })} onKeyDown={keys} />
      <Choice bare clearable options={STANCES} value={f.stance} label="For or against" onChange={(v) => setF({ ...f, stance: v ?? f.stance })} />
      <Choice bare clearable options={EVIDENCE_KINDS} value={f.kind} label="Kind" onChange={(v) => setF({ ...f, kind: v ?? f.kind })} />
      <div className={styles.formRow}>
        <Field size="sm" label="From" placeholder="from (who, where)" value={f.source ?? ''} maxLength={SOURCE_MAX} onChange={(v) => setF({ ...f, source: v })} onKeyDown={keys} />
        <Field size="sm" type="date" label="When" value={f.date ?? ''} onChange={(v) => setF({ ...f, date: v || undefined })} onKeyDown={keys} />
      </div>
      <Field size="sm" label="Link" placeholder="link (optional)" value={f.url ?? ''} maxLength={URL_MAX} onChange={(v) => setF({ ...f, url: v })} onKeyDown={keys} />
      <div className={styles.formActions}>
        <ButtonGroup>
          <Button tone="primary" onClick={save}>
            {start?.id ? 'save' : 'add'}
          </Button>
          <Button onClick={() => onDone(null)}>
            cancel
          </Button>
        </ButtonGroup>
      </div>
    </div>
  )
}

// What a section's add links: cards of these types (null: any), with this kind (null: the old default), from this card
// or to it.
export type LinkAdd = { label: string; types: AnyType[] | null; kind: EdgeKind | null; from: 'me' | 'other' }

// Everything it's tied to (D-516), one list: what it's a part of, what holds it, then its links grouped by what they mean
// (the word once, on the first of them), then what it's matched by. A row goes to that card, `×` unlinks. What could tie
// it to more is in the Add row, one for each thing its type links to; a link its type needs and lacks is said here.
type LinkItem = Extract<PanelItem, { links: string } | { take: unknown }>
type Picking = LinkAdd & { exclude?: Set<string> }
const ANY_LINK: LinkAdd = { label: 'link', types: null, kind: null, from: 'me' }

function Tied({ card, cards, editor, items, backed }: P & { items: LinkItem[]; backed?: boolean }) {
  const { wid, edges, competitorFeatures, listRows } = useWs()
  const [adding, setAdding] = useState<Picking | null>(null)
  const byId = new Map(cards.map((c) => [c.id, c]))
  const otherOf = (e: Edge) => (e.fromId === card.id ? e.toId : e.fromId)
  const mine = edges.filter((e) => (e.fromId === card.id || e.toId === card.id) && byId.has(otherOf(e)))
  // Links shown by a section of their own (its parts, what a feature rests on) aren't said twice.
  // What backs a planned card is said in its own section (D-538 step 1.6), whatever links it.
  const elsewhere = items.flatMap((i) => ('take' in i ? i.take : []))
  const backs = backed ? new Set(backing(card, cards, edges).map((b) => b.edge.id)) : null
  const links = mine.filter((e) => !elsewhere.some((m) => linkFits(e, card.id, m)) && !backs?.has(e.id))
  const groups = new Map<string, Edge[]>()
  for (const item of items) if ('links' in item) for (const e of links) if (item.match.some((m) => linkFits(e, card.id, m))) add(e)
  for (const e of links) add(e)
  function add(e: Edge) {
    const w = linkWord(e, card.id)
    const list = groups.get(w) ?? []
    if (!list.includes(e)) groups.set(w, [...list, e])
  }
  const needs = editor ? items.flatMap((i) => ('links' in i && i.needs && !links.some((e) => i.match.some((m) => linkFits(e, card.id, m))) ? [i.needs] : [])) : []
  const canPart = typeCan(card.type, 'parts')
  const up = canPart ? partOfCard(card, cards, edges) : null
  const holders = holdersOf(card, cards, edges)
  // A competitor's features matched to it (any type a competitor's list matches; D-538 phase 4 step 4.4).
  const matched = hasMatches(card, competitorFeatures)
  // Rows of other cards' lists compared with this one's type and matched to it (D-538).
  const rowsMatched = (listRows ?? []).some((r) => r.ours === card.id)
  const pick = (to: Card) => {
    if (!adding) return
    setAdding(null)
    const [a, b] = adding.from === 'me' ? [card, to] : [to, card]
    const id = createEdge(wid, a, b, adding.kind ?? linkKindFor(a.type, b.type))
    // A plain link opens with its label ready, as one drawn on the plane does (D-154).
    if (!adding.kind) useCanvasView.setState({ linkSelected: id, linkLabelling: true, cardSelected: null })
  }
  // What backs it is added in its own section (RestsOn): its expected link isn't offered twice.
  const backsTo = backed ? typeDef(card.type).relations.find((r) => r.expected) : undefined
  const adds: Picking[] = [
    ...items.flatMap((i) => ('links' in i && !(backsTo && i.add.from === 'me' && i.add.kind === backsTo.kind && i.add.types.includes(backsTo.to)) ? [i.add as LinkAdd] : [])),
    ...(canPart && !up ? [{ label: `part of ${aType(card.type)}`, types: [card.type as AnyType], kind: 'part-of', from: 'me' as const, exclude: partsBelow(card, edges) }] : []),
    ANY_LINK,
  ]
  const section = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (adding) section.current?.scrollIntoView({ block: 'nearest' })
  }, [adding])
  return (
    <>
      <PanelSection name="tied to" empty={!links.length && !up && !holders.length && !matched && !rowsMatched && !needs.length && !adding} data-learn="panel-for">
        {needs.map((w) => (
          <p key={w} className={styles.needs}>
            needs {w}
          </p>
        ))}
        {up && <PanelRow kind="part of" tone={TONE[up.parent.type]} name={up.parent.title || PLACEHOLDER[up.parent.type]} onGo={() => goToCard(up.parent)} onRemove={editor ? () => void deleteEdge(wid, up.e.id) : undefined} removeTitle="Detach" />}
        {holders.map((h, i) => (
          <PanelRow key={h.id} kind={i && holders[i - 1].type === h.type ? '' : `in ${typeWord(h.type).toLowerCase()}`} tone={TONE[h.type]} name={h.title || PLACEHOLDER[h.type]} onGo={() => goToCard(h)} />
        ))}
        {[...groups].map(([word, list]) =>
          list.map((e, i) => {
            const other = byId.get(otherOf(e))!
            return (
              <PanelRow
                key={e.id}
                kind={i ? '' : word}
                tone={TONE[other.type]}
                name={other.title || PLACEHOLDER[other.type]}
                onGo={() => goToCard(other)}
                goTitle={[typeWord(other.type).toLowerCase(), e.label && `"${e.label}"`].filter(Boolean).join(' · ')}
                type={hasField(other.type, 'priority') ? [other.priority, other.status].filter(Boolean).join(' · ') : other.validation}
                onRemove={editor ? () => void deleteEdge(wid, e.id) : undefined}
                removeTitle="Unlink"
              />
            )
          }),
        )}
        {matched && <MatchedBy card={card} cards={cards} editor={editor} />}
        {rowsMatched && <RowsMatched card={card} cards={cards} editor={editor} />}
        {adding && (
          <div ref={section}>
            <CardPicker
              key={adding.label}
              card={card}
              cards={cards}
              types={adding.types}
              exclude={new Set([card.id, ...(adding.exclude ?? []), ...links.filter((e) => !adding.kind || e.kind === adding.kind).map(otherOf)])}
              onPick={pick}
              onClose={() => setAdding(null)}
            />
          </div>
        )}
      </PanelSection>
      {editor && adds.map((x, i) => <PanelAdd key={`${i} ${x.label}`} label={x.label} onClick={() => setAdding(x)} />)}
    </>
  )
}

// Choosing a card (D-299): the prompt (D-222) in place, every card it may be, scrolling. Before anything is typed, a few
// `suggested` first (given, or the nearest on this card's plane), then a section per type in the chain's order, each
// row with the planes it's on (a package with how much it holds); typed, it narrows by title, type, tags and plane.
// With types given, what's typed can make a new card of the first type (placed under this one, clear of the panel).
export function CardPicker({
  card,
  cards,
  types,
  exclude,
  onPick,
  onClose,
  make: makes = true,
  suggest,
  orTyped,
  prompt,
}: {
  card: Card
  cards: Card[]
  types: AnyType[] | null
  exclude: Set<string>
  onPick: (c: Card) => void
  onClose: () => void
  // Whether what's typed can make a new card of the first type.
  make?: boolean
  // Shown first, with why (the task picker's: what this kanban's tasks are for…); else the nearest on this card's plane.
  suggest?: { id: string; why: string }[]
  // What's typed can be, last, instead of a card (a timeline's new task with no card, D-300).
  orTyped?: (typed: string) => PromptEntry
  // Its prompt's words.
  prompt?: string
}) {
  const { wid, cards: all, places, pieces, edges, canvases, canvas } = useWs()
  const root = useRef<HTMLDivElement>(null)
  // A press outside closes it (the field keeps its focus while the list is scrolled).
  useDismiss(root, onClose)
  // A type that holds cards (a package) is never made from here, only from a selection (D-239).
  const makeType = !makes || !types?.[0] || typeDef(types[0]).abilities.holds ? undefined : (types[0] as CardType)
  const make = async (title: string) => {
    if (!makeType || !title) return
    // On the plane it's looked at on, under its spot there (D-281).
    const id = await addCard(wid, planeOf(card), makeType, [card.x + cardWidth(card.type) / 2, card.y + CARD.h * 2], cards)
    // Refused (said at the foot): nothing to pick.
    if (!id) return
    const made: Card = { id, type: makeType, pieceId: planeOf(card), title, x: 0, y: 0 }
    await retitleCard(wid, made, title, true)
    onPick(made)
  }
  const items = useMemo((): PromptEntry[] => {
    const open = cards.filter((c) => !exclude.has(c.id) && (!types || types.includes(c.type)))
    const byId = new Map(open.map((c) => [c.id, c]))
    // On another canvas, with its name first (D-302's session 4).
    const name = (id: string) => planeTitle(id, { pieces, canvases, canvas })
    const row = (c: Card, key: string, hint: string, browse?: boolean): PromptEntry => {
      const on = planesOf(c, places).map(name)
      const held = typeDef(c.type).abilities.holds ? packageTree(c, all, edges).length : 0
      return cardEntry(c, () => onPick(c), {
        key,
        hint: (hint || [held ? `${held} inside` : '', whereList(on)].filter(Boolean).join(' · ')).toUpperCase(),
        words: [typeWord(c.type), ...(c.tags ?? []), ...on].join(' '),
        browse,
      })
    }
    // Given, or the four nearest on this card's plane, where they are there.
    const plane = card.id ? planeOf(card) : ''
    const near = suggest ?? (plane ? cardsOn(all, places, plane).filter((c) => byId.has(c.id)).map((c) => ({ id: c.id, why: 'nearby', d: Math.hypot(c.x - card.x, c.y - card.y) })).sort((x, y) => x.d - y.d).slice(0, 4) : [])
    const firsts = near.filter((x) => byId.has(x.id)).slice(0, 5)
    const out: PromptEntry[] = []
    if (firsts.length) {
      out.push({ key: '#suggested', heading: 'suggested' })
      for (const x of firsts) out.push(row(byId.get(x.id)!, `s:${x.id}`, x.why, true))
    }
    // The six, then the workspace's own types: every card offered is found by its name, not only the ones suggested.
    for (const type of new Set<AnyType>([...ALL_TYPES, ...ownTypes().map((t) => t.id), ...open.map((c) => c.type)])) {
      const list = open.filter((c) => c.type === type).sort((a, b) => (a.title || '~').localeCompare(b.title || '~'))
      if (!list.length) continue
      out.push({ key: `#${type}`, heading: `${typeDef(type).plural.toLowerCase()} · ${list.length}` })
      for (const c of list) out.push(row(c, c.id, ''))
    }
    return out
    // `onPick` is read when picked.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cards, all, edges, exclude, types, places, pieces, suggest, card.id, card.x, card.y])
  const more = makeType ? (typed: string): PromptEntry[] => [{ key: '+new', label: `“${typed}”`, glyph: '+', tone: TONE[makeType], hint: `NEW ${makeType.toUpperCase()}`, onSelect: () => void make(typed) }] : orTyped ? (typed: string) => [orTyped(typed)] : undefined
  return (
    <InPlaceMenu
      ref={root}
      className={styles.picker}
      items={items}
      ariaLabel={types ? `Pick a ${types.map((t) => typeWord(t)).join(' or ')}` : 'Pick a card'}
      prompt={prompt ?? (types && types.length < 3 ? `find ${types.map((t) => typeDef(t).plural).join(', ')}…` : 'find a card…')}
      empty={types ? `No ${types.map((t) => typeDef(t).plural).join(' or ')} to pick yet` : 'No cards to pick yet'}
      more={more}
      onClose={onClose}
    />
  )
}

// From its tab (D-516): its panel again, the view going to it where it's drawn here.
function openAgain(c: Card) {
  if (onPlane.boxes().some((x) => x.id === c.id)) goToCard(c)
  else useCanvasView.setState({ cardSelected: c.id, labelSelected: null, linkSelected: null })
}

// Selects a card on the plane and brings it into view, clear of the panel.
export function goToCard(c: Card) {
  useCanvasView.setState({ cardSelected: c.id, labelSelected: null, linkSelected: null })
  const v = useCanvasView.getState().planeCam
  if (!v) return
  // Where it's drawn (an unfolded package is its frame).
  const b = onPlane.boxes().find((x) => x.id === c.id)?.box ?? cardBoxOf(c)
  const a = planeArea()
  const [sx0, sy0] = [v.ox + b.x * v.zoom, v.oy + b.y * v.zoom]
  const [sx1, sy1] = [sx0 + b.w * v.zoom, sy0 + b.h * v.zoom]
  if (sx0 >= a.x + 48 && sx1 <= a.x + a.w - 48 && sy0 >= 56 && sy1 <= a.h - 56) return
  const cx = a.x + a.w / 2
  glide(v, { ...v, ox: cx - (b.x + b.w / 2) * v.zoom, oy: a.h / 2 - (b.y + b.h / 2) * v.zoom }, DUR.glide, (to) => useCanvasView.setState({ planeCam: to }))
}

// A piece's name with its leading number apart, magenta (D-266, D-276): `01 Pazar`.
function PlaneName({ name }: { name: string }) {
  const m = leadingNumber(name)
  if (!m) return <>{name}</>
  return (
    <>
      <span className={styles.planeNum}>{m.num}</span> {m.rest}
    </>
  )
}

// The planes it's on (D-281): the same card on each. A name goes there (into its focus, gliding to the card), `here`
// marks the one in focus, `×` takes it off one (while it's on another); `+ place on` brings it to another plane, right of
// what's there, with its parts or members.
function PlanesSection({ card, editor }: P) {
  const { wid, cards, places, pieces, edges, canvases, canvas } = useWs()
  const picker = usePicker()
  const focus = useSearchParams()[0].get('focus')
  const on = planesOf(card, places)
  // On another canvas, with its name first (D-302's session 4).
  const name = (id: string) => planeTitle(id, { pieces, canvases, canvas })
  const others = pieces.filter((p) => p.kind === 'plane' && !on.includes(p.id))
  const go = (plane: string) => {
    const there = cardsOn(cards, places, plane).find((c) => c.id === card.id)
    if (!there) return
    if (plane === focus) return goToCard(there)
    useGoTo.setState({ asked: { id: card.id, space: plane, label: card.title, glyph: '', box: cardBoxOf(there), whole: true } })
  }
  const off = (plane: string) => {
    if (plane === focus) useCanvasView.setState({ cardSelected: null })
    void takeOff(wid, plane, [card], places)
  }
  const placeOn = (plane: string) => {
    picker.close()
    const b = cardBounds(cardsOn(cards, places, plane))
    const at: [number, number] = b ? [b.x + b.w + GRID + CARD.w / 2, b.y + CARD.h / 2] : [CARD.w / 2, CARD.h / 2]
    const base = cards.find((c) => c.id === card.id) ?? card
    if (bringIn(wid, plane, [base], { cards, places, edges }, at).ids.length) useHistory.getState().say(`Brought "${card.title || `this ${typeWord(card.type)}`}" to ${name(plane)}`)
  }
  return (
    <PanelSection name="on planes" count={on.length > 1 ? on.length : undefined} add={editor && others.length ? { label: 'plane', onClick: picker.toggle } : undefined} empty={on.length === 1 && on[0] === focus && !picker.picking}>
      {on.map((id) => (
        <PanelRow
          key={id}
          name={<PlaneName name={name(id)} />}
          onGo={() => go(id)}
          goTitle={id === focus ? 'Show it' : 'Go there'}
          type={id === focus ? 'here' : undefined}
          onRemove={editor && on.length > 1 ? () => off(id) : undefined}
          removeTitle="Take it off this plane (it stays on the others)"
        />
      ))}
      {picker.picking &&
        others.map((p) => (
          <div key={p.id} className={styles.link}>
            <Button onClick={() => placeOn(p.id)}>
              <span className={styles.plus}>+</span> <PlaneName name={name(p.id)} />
            </Button>
          </div>
        ))}
    </PanelSection>
  )
}

// Tags (D-056): chips, `×` on hover; `+ tag` types one (Enter adds, a leading `#` dropped).
function TagsSection({ card, editor }: P) {
  const { wid } = useWs()
  const tags = card.tags ?? []
  const [draft, setDraft] = useState<string | null>(null)
  const set = (next: string[]) => void updateCard(wid, card, { tags: next.length ? next : undefined }, 'tag')
  return (
    <PanelSection name="tags" add={editor && draft === null ? { label: 'tag', onClick: () => setDraft('') } : undefined} empty={!tags.length && draft === null}>
      <TagList items={tags} editor={editor} word="tag" max={TAG_MAX} draft={draft} onDraft={setDraft} onAdd={(t) => set([...tags, t])} onRemove={(t) => set(tags.filter((x) => x !== t))} />
    </PanelSection>
  )
}

// What was last said about it (D-435): who and what; a press opens its conversation in Talk. Nothing said: no section
// (the foot's `comment` starts it).
function CardTalk({ card }: P) {
  const t = threadOn(useWs().threads, card.id)
  if (!t) return null
  return (
    <PanelSection name="said about it" count={t.count}>
      <PanelRow kind={firstName(t.lastName ?? t.name)} name={cardRefsAsText(t.lastText ?? '')} goTitle="open its conversation" type={ago(t.lastAt)} onGo={() => openThread(t.id)} />
    </PanelSection>
  )
}

// Notes: the panel's NotesSection, with the type's hint.
function CardNotes({ card, editor }: P) {
  const { wid } = useWs()
  return <NotesSection value={card.notes} placeholder={NOTES_HINT[card.type]} max={LONG_TEXT_MAX} editor={editor} onSave={(v) => void updateCard(wid, card, { notes: v }, 'notes of')} />
}
