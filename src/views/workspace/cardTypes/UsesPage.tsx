// What a workspace is for (D-530, docs/specs/bundles.md §4), a page of the card types window, first under its side
// head: the use cases as boxes ticked in place, several at once, each showing the signs of the bundle it brings; under
// them what the workspace has now, by bundle, changing as they are ticked. Unticked, a bundle's types with no cards go
// and those with cards stay, said here. A viewer reads it. Pure: what it shows and does are the caller's (UsesLive).
import type { ReactNode } from 'react'
import { Options } from '../../../ui/patterns/Options'
import { Note, Row, Section } from '../../../ui/patterns/SettingsForm'
import { TypeIcon } from '../../../ui/icons/types'
import type { CardTypeDef } from '../../../model/cardTypes'
import { FOUNDER_PACK } from '../../../model/packs/founder'
import { PACK_TYPES } from '../../../model/packs/more'
import { bundleOf } from '../../../model/packs'
import { USES } from '../../../model/uses'
import type { UseId } from '../../../model/shapes'
import { ownTypeDef } from '../../../model/ownTypes'
import { plural } from '../../../model/words'
import { TypeMark } from '../cards/TypeMark'
import styles from './CardTypeWindow.module.css'

// The types a use case brings, as their signs in their colours.
const brings = (u: (typeof USES)[number]): readonly CardTypeDef[] => (u.bundle === 'founder' ? FOUNDER_PACK : PACK_TYPES[u.bundle].map(ownTypeDef))
const signs = (types: readonly CardTypeDef[]): ReactNode => (
  <span className={styles.signs}>
    {types.map((t) => (
      <span key={t.id} style={{ color: t.tone }}>
        <TypeIcon name={t.icon} />
      </span>
    ))}
  </span>
)

type Props = {
  uses: readonly UseId[]
  // Every type the workspace shows now: the six it shows, then its own.
  types: readonly CardTypeDef[]
  // How many cards each type has, by id.
  cards: ReadonlyMap<string, number>
  // What stayed of the last bundle unticked (its types with cards).
  stays?: readonly { name: string; cards: number }[]
  // Left out for a viewer.
  change?: (to: UseId[]) => void
}

export function UsesPage({ uses, types, cards, stays, change }: Props) {
  const groups = [...new Set(types.map(bundleOf))].map((name) => ({ name, types: types.filter((t) => bundleOf(t) === name) }))
  return (
    <div className={styles.form}>
      <Section label="What you do here" note="Tick all that fit. Each brings its card types; you can make your own too.">
        <Options
          pick="many"
          cards
          label="What you do here"
          values={uses}
          onChange={(to) => change?.(USES.map((u) => u.id).filter((id) => to.includes(id)))}
          options={USES.map((u) => ({ value: u.id, label: u.name, line: u.line, sample: signs(brings(u)), disabled: !change }))}
        />
        {stays && stays.length > 0 && (
          <Note>
            {stays.map((s) => `${s.name} stays: ${plural(s.cards, 'card')}`).join('. ')}. Delete them, or give them another type, and it goes too.
          </Note>
        )}
      </Section>
      {groups.length ? (
        groups.map((g) => (
          <Section key={g.name} label={g.name} count={g.types.length}>
            {g.types.map((t) => (
              <Row key={t.id} label={<span className={styles.typeName}><TypeMark def={t} /> {t.plural}</span>}>
                <span className={styles.value}>{cards.get(t.id) ? plural(cards.get(t.id)!, 'card') : 'no cards'}</span>
              </Row>
            ))}
          </Section>
        ))
      ) : (
        <Section label="No card types yet">
          <Note>Tick what you do here, or make a type of your own.</Note>
        </Section>
      )}
    </div>
  )
}
