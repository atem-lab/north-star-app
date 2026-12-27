// A card type as it would be, in the agent's preview (docs/specs/card-types.md §7.2): the real card of it on made-up
// values, and under it each field with its kind (a choice's values), what it links to, what it can hold. Drawn while the
// preview is open, whose own types the app then knows (agent/preview.ts).
import { CARD, CARD_WIDE_W } from '../../../model/cards'
import { aType, typeOfRole, typeWord } from '../../../model/cardTypes'
import { listOf, ownTypeDef, type CardTypeDoc } from '../../../model/ownTypes'
import { FIELD_KIND_SAID, sampleCard } from '../../../model/typeSample'
import { PlaneCard } from './PlaneCard'
import styles from './TypeSample.module.css'

const NONE = new Set<string>()

export function TypeSample({ type }: { type: CardTypeDoc }) {
  const t = ownTypeDef(type)
  const list = listOf(type)
  const rows: [string, string][] = [
    ...t.fields.filter((f) => !f.given).map((f): [string, string] => [f.label, f.kind === 'choice' && f.options?.length ? f.options.join(', ') : FIELD_KIND_SAID[f.kind]]),
    ...t.relations.filter((r) => r.from === t.id).map((r): [string, string] => ['links to', `${typeWord(r.to)}${r.expected ? ', every one needs it' : ''}`]),
    ...(t.abilities.plan ? [['has a plan', 'priority, impact, effort'] as [string, string]] : []),
    ...(t.abilities.status ? [['can be tested', 'a status, evidence for and against'] as [string, string]] : []),
    ...(t.role ? [['what it is like', aType(typeOfRole(t.role)!.id)] as [string, string]] : []),
    ...(list ? [['a list inside', list.many] as [string, string]] : []),
    ...(t.abilities.holds ? [['holds', 'other cards'] as [string, string]] : []),
  ]
  return (
    <div className={styles.sample} aria-label={`A ${t.name} card`} data-type-sample={t.id}>
      <div className={styles.card} style={{ width: t.face.wide ? CARD_WIDE_W : CARD.w, height: CARD.h }}>
        <PlaneCard card={sampleCard(t)} detail="full" editor={false} parts={0} matched={NONE} open={false} className={styles.placed} />
      </div>
      {rows.length > 0 && (
        <dl className={styles.fields}>
          {rows.map(([k, v], i) => (
            <div key={`${k}-${i}`} className={styles.field}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  )
}
