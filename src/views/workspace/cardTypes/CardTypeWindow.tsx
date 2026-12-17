// The card types window (D-499 phase 3, step 3.2; docs/specs/card-types.md §6, direction A "Workshop", picked in phase
// 0): the workspace's types on the paper side (the Founder pack's six, then its own), the type picked as aligned rows in
// the middle, a live card of it on the right. A workspace's own type is changed where it's shown (step 3.3): its name,
// colour, meaning and fields (added, renamed, moved, on the face or in the panel), each change one undo step, the card
// on the right changing at once; `+ new type` names one first. The six stay as they are. Everything is read from the
// type's definition (cardTypes.ts), never its name; writing is the caller's (`edit`).
import { useMemo, useState } from 'react'
import { Window } from '../../../ui/patterns/Window'
import { SideList } from '../../../ui/patterns/SideList'
import { Note, Row, Section } from '../../../ui/patterns/SettingsForm'
import { typeWord, type CardTypeDef, type TypeField } from '../../../model/cardTypes'
import type { Card } from '../../../model/cards'
import { PlaneCard } from '../cards/PlaneCard'
import { CARD } from '../../../model/cards'
import { faceRows, FIELD_PLACES, OWN_FIELD_KINDS, OWN_TONES, type CardTypeDoc, type FieldPlace, type OwnFieldKind } from '../../../model/ownTypes'
import { OWN_FACE_ROWS_MAX, OWN_TYPE_MEANING_MAX, OWN_TYPE_NAME_MAX } from '../../../model/limits'
import { CommitField } from '../../../ui/primitives/CommitField'
import { Choice } from '../../../ui/primitives/Choice'
import { Field } from '../../../ui/primitives/Field'
import { Button } from '../../../ui/primitives/Button'
import { ButtonGroup } from '../../../ui/primitives/ButtonGroup'
import { FoldIcon, PlusIcon, UpIcon } from '../../../ui/primitives/hudIcons'
import styles from './CardTypeWindow.module.css'

const KIND: Record<TypeField['kind'], string> = {
  text: 'text',
  long: 'long text',
  number: 'a number',
  choice: 'one of a few',
  choices: 'several words',
  scale: 'a scale',
  date: 'a date',
  link: 'a link',
  check: 'yes or no',
  person: 'a person',
}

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
    t.abilities.tags && 'tags',
  ].filter((w): w is string => !!w)
}

const NONE = new Set<string>()

// A card of the type on made-up values, as the plane draws it.
function sample(t: CardTypeDef): Card {
  const values = Object.fromEntries(t.fields.filter((f) => f.kind !== 'choices').map((f) => [f.key, f.options?.[0] ?? 'example'])) as Card['values']
  return { id: `sample-${t.id}`, type: t.id as Card['type'], pieceId: 'p', title: t.placeholder || `A ${t.name.toLowerCase()}`, x: 0, y: 0, ...(t.fixed ? {} : { values }) }
}

// A field as the window changes it: one there by its key, a new one without (the op's `fields`, ops/cardTypes.ts).
export type FieldChange = { key?: string; label: string; kind?: OwnFieldKind; options?: string[]; show?: FieldPlace }
export type TypeChange = { name?: string; plural?: string; tone?: string; meaning?: string; fields?: FieldChange[] }

// Writing a workspace's own type (step 3.3): the caller's (the app's ops, the gallery's made-up store). `create` gives
// the new type's id, or null when it was refused (said by the caller).
export type TypeEdit = {
  create: (name: string) => string | null
  change: (id: string, change: TypeChange) => void
}

type Props = {
  // The Founder pack's six, then the workspace's own, in the flow's order.
  pack: readonly CardTypeDef[]
  own: readonly CardTypeDef[]
  // The workspace's own as stored (their names as typed, where each field shows), to change them; with `edit`.
  stored?: readonly CardTypeDoc[]
  edit?: TypeEdit
  current: string
  onPick: (id: string) => void
  onClose: () => void
  workspaceName?: string
}

const NEW = '+new'
const KIND_OPTIONS: readonly OwnFieldKind[] = OWN_FIELD_KINDS
const TONE_OF = Object.fromEntries(OWN_TONES.map((t) => [t, `var(--type-${t})`])) as Record<(typeof OWN_TONES)[number], string>

export function CardTypeWindow({ pack, own, stored, edit, current, onPick, onClose, workspaceName }: Props) {
  const naming = !!edit && current === NEW
  const t = [...pack, ...own].find((x) => x.id === current) ?? pack[0]
  const card = useMemo(() => sample(t), [t])
  const made = t.relations.filter((r) => r.from === t.id)
  const doc = edit && !t.fixed ? stored?.find((d) => d.id === t.id) : undefined
  return (
    <Window
      title="Card types"
      head="side"
      nav={
        <SideList<string>
          label="Card types"
          on="paper"
          current={naming ? NEW : t.id}
          onPick={onPick}
          groups={[
            { name: 'founder pack', items: pack.map((x) => ({ id: x.id, label: x.plural })) },
            ...(own.length || edit ? [{ name: workspaceName ?? 'this workspace', items: [...own.map((x) => ({ id: x.id, label: x.plural })), ...(edit ? [{ id: NEW, label: '+ new type' }] : [])] }] : []),
          ]}
        />
      }
      onClose={onClose}
      flush
      focus={false}
      className={styles.window}
    >
      <div className={styles.body}>
        {naming ? (
          <NewType onMade={(name) => {
            const id = edit!.create(name)
            if (id) onPick(id)
          }} />
        ) : doc ? (
          <OwnTypeForm doc={doc} change={(c) => edit!.change(doc.id, c)} />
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
          </Section>
          <Section label="fields" count={t.fields.length}>
            {t.fields.length ? (
              t.fields.map((f) => (
                <Row key={f.key} label={f.label} hint={whereShown(t, f.key)}>
                  <span className={styles.value}>{KIND[f.kind]}</span>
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
        {!naming && <div className={styles.live} aria-label={`A ${t.name.toLowerCase()} as it shows on a plane`}>
          {(['full', 'compact', 'far'] as const).map((detail) => (
            <div key={detail} className={styles.card} style={{ width: CARD.w, height: CARD.h }}>
              <PlaneCard card={card} detail={detail} editor={false} parts={0} matched={NONE} open={false} className={styles.placed} />
            </div>
          ))}
        </div>}
      </div>
    </Window>
  )
}

// `+ new type`: its name first, made as typed (Enter or leaving); what it means after, in its rows.
function NewType({ onMade }: { onMade: (name: string) => void }) {
  return (
    <div className={styles.form}>
      <Section label="a new card type">
        <Row wide label="name" hint="What one card is called, a word or two.">
          <CommitField line autoFocus empty="undo" label="The new type's name" placeholder="Partner" maxLength={OWN_TYPE_NAME_MAX} value="" onSave={(v) => v.trim() && onMade(v.trim())} />
        </Row>
      </Section>
    </div>
  )
}

// A workspace's own type, changed where it's shown: each row saves as it ends (CommitField), one undo step each.
function OwnTypeForm({ doc, change }: { doc: CardTypeDoc; change: (c: TypeChange) => void }) {
  const face = faceRows(doc)
  const fields: FieldChange[] = (doc.fields ?? []).map((f) => ({ key: f.key, label: f.label, show: face.includes(f.key) ? 'face' : 'panel', ...(f.kind === 'choice' ? { options: f.options ?? [] } : {}) }))
  const onFace = fields.filter((f) => f.show === 'face').length
  const setFields = (next: FieldChange[]) => change({ fields: next })
  const at = (i: number, f: Partial<FieldChange>) => setFields(fields.map((x, j) => (j === i ? { ...x, ...f } : x)))
  const move = (i: number, by: number) => {
    const next = [...fields]
    const [f] = next.splice(i, 1)
    next.splice(i + by, 0, f)
    setFields(next)
  }
  return (
    <div className={styles.form}>
      <Section label={doc.name}>
        <Row wide label="what it means" hint="Shown in the + menu and read by the agent.">
          <CommitField label="What it means" placeholder="What one is, and when to make one." rows={2} maxLength={OWN_TYPE_MEANING_MAX} value={doc.meaning ?? ''} onSave={(v) => change({ meaning: v })} />
        </Row>
        <Row wide label="name" hint="One card.">
          <CommitField line empty="undo" label="Its name" maxLength={OWN_TYPE_NAME_MAX} value={doc.name} onSave={(v) => change({ name: v })} />
        </Row>
        <Row wide label="many" hint="Left empty: the name and an s.">
          <CommitField line label="Its name for many" placeholder={`${doc.name}s`} maxLength={OWN_TYPE_NAME_MAX} value={doc.plural ?? ''} onSave={(v) => change({ plural: v })} />
        </Row>
        <Row label="colour">
          <Choice label="Its colour" bare boxed options={OWN_TONES} tones={TONE_OF} value={doc.tone as (typeof OWN_TONES)[number]} onChange={(tone) => change({ tone })} />
        </Row>
      </Section>
      <Section label="fields" count={fields.length} note={`At most ${OWN_FACE_ROWS_MAX} show on the card's face; every one shows in its panel.`}>
        {fields.map((f, i) => {
          const kind = doc.fields?.[i]?.kind as OwnFieldKind
          return (
            <div key={f.key} className={styles.field}>
              <Row
                wide
                label={
                  <span className={styles.fieldName}>
                    <CommitField line look="bare" empty="undo" label={`The field ${f.label}`} maxLength={OWN_TYPE_NAME_MAX} value={f.label} onSave={(v) => at(i, { label: v })} />
                    <ButtonGroup>
                      <Button icon size="sm" label={`Move ${f.label} up`} disabled={i === 0} onClick={() => move(i, -1)}>
                        <UpIcon />
                      </Button>
                      <Button icon size="sm" label={`Move ${f.label} down`} disabled={i === fields.length - 1} onClick={() => move(i, 1)}>
                        <FoldIcon />
                      </Button>
                    </ButtonGroup>
                  </span>
                }
                hint={KIND[kind]}
              >
                <Choice label={`Where ${f.label} shows`} bare boxed options={FIELD_PLACES} value={f.show} onChange={(show) => at(i, { show })} disabled={f.show === 'panel' && onFace >= OWN_FACE_ROWS_MAX} />
              </Row>
              {kind === 'choice' && (
                <Row wide label="its values" hint="Commas between them; one there can't be taken away yet.">
                  <CommitField line label={`${f.label}'s values`} value={(f.options ?? []).join(', ')} onSave={(v) => at(i, { options: v.split(',').map((o) => o.trim()).filter(Boolean) })} />
                </Row>
              )}
            </div>
          )
        })}
        <AddRow onAdd={(label, kind) => setFields([...fields, { label, kind, show: onFace < OWN_FACE_ROWS_MAX ? 'face' : 'panel' }])} />
      </Section>
    </div>
  )
}

// A new field: its name and its kind (which stays: a field's kind changes later, step 3.4).
function AddRow({ onAdd }: { onAdd: (label: string, kind: OwnFieldKind) => void }) {
  const [label, setLabel] = useState('')
  const [kind, setKind] = useState<OwnFieldKind>('text')
  const add = () => {
    const l = label.trim()
    if (!l) return
    onAdd(l, kind)
    setLabel('')
  }
  return (
    <Row
      wide
      label={
        <span className={styles.fieldName}>
          <Field look="bare" label="A new field's name" placeholder="a new field" value={label} maxLength={OWN_TYPE_NAME_MAX} onChange={setLabel} onEnter={add} />
          <Button icon size="sm" label="Add the field" disabled={!label.trim()} onClick={add}>
            <PlusIcon />
          </Button>
        </span>
      }
      hint={KIND[kind]}
    >
      <Choice label="The new field's kind" bare boxed options={KIND_OPTIONS} value={kind} onChange={setKind} />
    </Row>
  )
}
