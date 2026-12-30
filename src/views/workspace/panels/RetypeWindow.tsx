// A card given another type (D-499 phase 3, step 3.5; docs/specs/card-types.md §5.3), asked first: the types it can
// become side by side, and for the one picked what carries over, what goes into its notes and where its evidence goes
// (model/retype.ts, the same the op writes by), or why it can't yet and what to do first. Opened from the card's panel
// and its right-click; the go names the type. Fetched when opened (cardTypes.parts.ts' `retypeWindow`). The types it
// offers are the pack's and the workspace's own as `ws` holds them, the same retype() checks against, never a list
// another workspace shown left behind.
import { ownOnly } from '../../../model/packs/founder'
import { useState } from 'react'
import { Window } from '../../../ui/patterns/Window'
import { Tabs } from '../../../ui/primitives/Tabs'
import { Button } from '../../../ui/primitives/Button'
import { shownSix, typeCan, typeWord } from '../../../model/cardTypes'
import { ownTypesFrom, type RawDoc } from '../../../model/fromDocs'
import { retype, type RetypeWs } from '../../../model/retype'
import { a } from '../../../model/words'
import type { Card } from '../../../model/cards'
import styles from './RetypeWindow.module.css'

type Props = {
  card: Card
  ws: RetypeWs
  onGo: (to: string) => void
  onClose: () => void
  // The type picked as it opens (the gallery's states); none: the person picks.
  picked?: string
}

const listed = (labels: string[]) => labels.join(', ')

export function RetypeWindow({ card, ws, onGo, onClose, picked }: Props) {
  // Only types alike in holding cards: a package may become a release, never a feature (model/retype.ts).
  const holds = typeCan(card.type, 'holds')
  const types = [...shownSix(), ...ownOnly(ownTypesFrom((ws.cardTypes ?? []) as unknown as RawDoc[]))].filter((t) => t.abilities.holds === holds && t.id !== card.type)
  const [to, setTo] = useState<string | undefined>(picked)
  const r = to ? retype(ws, card.id, to) : null
  return (
    <Window
      title={`Make ${card.title || 'it'}…`}
      context={a(typeWord(card.type))}
      onClose={onClose}
      className={styles.window}
      foot={
        <>
          <Button size="sm" onClick={onClose}>
            cancel
          </Button>
          <Button size="sm" tone="main" disabled={!r?.ok} onClick={() => r?.ok && onGo(r.to.id)}>
            {r?.ok ? `make it ${a(r.to.name)}` : 'make it'}
          </Button>
        </>
      }
    >
      <div className={styles.body}>
        <Tabs<string> look="segments" boxed edit label="Its new type" value={to} onChange={setTo} options={types.map((t) => ({ value: t.id, label: t.name, tone: t.tone }))} />
        {r && !r.ok && <p className={styles.refused}>{`It can't, as ${r.why}: ${r.fix}.`}</p>}
        {r?.ok && (
          <ul className={styles.lines}>
            <li>{r.carried.length ? `Carried over: ${listed(r.carried)}.` : 'Nothing of its fields carries over.'}</li>
            {r.noted.length > 0 && <li>{`Into its notes: ${listed(r.noted)}.`}</li>}
            {r.evidence.n > 0 && <li>{`Its evidence (${r.evidence.n}) ${r.evidence.into === 'follows' ? 'stays with it' : 'goes into its notes'}.`}</li>}
            <li>Its title, links, places and tasks stay. Undo brings it back.</li>
          </ul>
        )}
      </div>
    </Window>
  )
}
