// The card types window (D-499 phase 3, step 3.2; docs/specs/card-types.md §6, direction A "Workshop", picked in phase
// 0): the workspace's types on the paper side (the Founder pack's six, then its own), the type picked as aligned rows in
// the middle, a live card of it on the right. To look at only in this step: making and changing a type is step 3.3.
// Everything is read from the type's definition (cardTypes.ts), never its name.
import { useMemo } from 'react'
import { Window } from '../../../ui/patterns/Window'
import { SideList } from '../../../ui/patterns/SideList'
import { Note, Row, Section } from '../../../ui/patterns/SettingsForm'
import { typeWord, type CardTypeDef, type TypeField } from '../../../model/cardTypes'
import type { Card } from '../../../model/cards'
import { PlaneCard } from '../cards/PlaneCard'
import { CARD } from '../../../model/cards'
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

type Props = {
  // The Founder pack's six, then the workspace's own, in the flow's order.
  pack: readonly CardTypeDef[]
  own: readonly CardTypeDef[]
  current: string
  onPick: (id: string) => void
  onClose: () => void
  workspaceName?: string
}

export function CardTypeWindow({ pack, own, current, onPick, onClose, workspaceName }: Props) {
  const t = [...pack, ...own].find((x) => x.id === current) ?? pack[0]
  const card = useMemo(() => sample(t), [t])
  const made = t.relations.filter((r) => r.from === t.id)
  return (
    <Window
      title="Card types"
      head="side"
      nav={
        <SideList<string>
          label="Card types"
          on="paper"
          current={t.id}
          onPick={onPick}
          groups={[
            { name: 'founder pack', items: pack.map((x) => ({ id: x.id, label: x.plural })) },
            ...(own.length ? [{ name: workspaceName ?? 'this workspace', items: own.map((x) => ({ id: x.id, label: x.plural })) }] : []),
          ]}
        />
      }
      onClose={onClose}
      flush
      focus={false}
      className={styles.window}
    >
      <div className={styles.body}>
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
        <div className={styles.live} aria-label={`A ${t.name.toLowerCase()} as it shows on a plane`}>
          {(['full', 'compact', 'far'] as const).map((detail) => (
            <div key={detail} className={styles.card} style={{ width: CARD.w, height: CARD.h }}>
              <PlaneCard card={card} detail={detail} editor={false} parts={0} matched={NONE} open={false} className={styles.placed} />
            </div>
          ))}
        </div>
      </div>
    </Window>
  )
}
