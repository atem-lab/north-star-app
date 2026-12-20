// What a new workspace starts with (D-530, docs/specs/bundles.md §4), on its tile under its name: `What will you do
// here?`, the use cases as boxes ticked in place (several at once, `Test an idea` to start), the card types they bring
// as small marks in the tile's ink under them, and how many. Fetched with its writes when the tile opens (the `packs`
// part), so the workspaces page doesn't carry the bundles.
import { Options } from '../../ui/patterns/Options'
import { TypeIcon } from '../../ui/icons/types'
import { FOUNDER_PACK } from '../../model/packs/founder'
import { PACK_TYPES } from '../../model/packs/more'
import { USES } from '../../model/uses'
import type { UseId } from '../../model/shapes'
import { plural } from '../../model/words'
import styles from './StartWith.module.css'

// The types a use case brings, as a name and a sign each.
const brings = (u: UseId): readonly { name: string; icon: string }[] => {
  const b = USES.find((x) => x.id === u)!.bundle
  return b === 'founder' ? FOUNDER_PACK.map((t) => ({ name: t.name, icon: t.icon })) : PACK_TYPES[b].map((t) => ({ name: t.name, icon: t.icon ?? 'star' }))
}

export function StartWith({ uses, onChange }: { uses: readonly UseId[]; onChange: (uses: UseId[]) => void }) {
  const got = USES.filter((u) => uses.includes(u.id)).flatMap((u) => brings(u.id))
  return (
    <div className={styles.start}>
      <p className={styles.ask}>What will you do here?</p>
      <Options
        pick="many"
        label="What will you do here"
        values={uses}
        onChange={(to) => onChange(USES.map((u) => u.id).filter((id) => to.includes(id)))}
        options={USES.map((u) => ({ value: u.id, label: u.name, title: u.line }))}
      />
      {got.length > 0 && (
        <ul className={styles.marks} aria-label="The card types it starts with">
          {got.map((t) => (
            <li key={t.name}>
              <TypeIcon name={t.icon} />
              {t.name}
            </li>
          ))}
        </ul>
      )}
      <p className={styles.line}>
        {got.length ? `${plural(got.length, 'card type')} to start.` : 'No card types to start.'} You can add more, or make your own, any time.
      </p>
    </div>
  )
}
