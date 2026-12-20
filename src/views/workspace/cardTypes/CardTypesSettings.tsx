// Settings → workspace → card types (D-499 step 3.1, docs/specs/card-types.md §6): every type a card here can be, the
// Founder pack's six then the workspace's own after those they link to (D-517), each with its sign and how many cards are of it (what it's for is in the window); `open`
// shows it in the card types window over Settings (Escape back here). An owner or editor names a new one from here too.
import { useWs } from '../canvas/context'
import { inFlow, shownSix } from '../../../model/cardTypes'
import { ownTypeDef } from '../../../model/ownTypes'
import type { CardTypeDef } from '../../../model/cardTypes'
import { plural } from '../../../model/words'
import { OWN_TYPES_MAX } from '../../../model/limits'
import { Button } from '../../../ui/primitives/Button'
import { Row, Section } from '../../../ui/patterns/SettingsForm'
import { BRING_TYPES, NEW_TYPE, useCanvasView } from '../canvas/viewStore'
import { TypeMark } from '../cards/TypeMark'
import styles from './CardTypesSettings.module.css'

const open = (id: string) => useCanvasView.setState({ typesOpen: id })

export function CardTypesSettings({ editor }: { editor: boolean }) {
  const { cardTypes, cards } = useWs()
  const own = inFlow((cardTypes ?? []).map(ownTypeDef))
  // As many as a workspace may hold of its own: the op would refuse one more, so it isn't offered.
  const full = own.length >= OWN_TYPES_MAX
  const count = (id: string) => cards.filter((c) => c.type === id).length
  const row = (t: CardTypeDef) => (
    <Row
      key={t.id}
      label={
        <span className={styles.name}>
          <TypeMark type={t.id} />
          {t.plural}
        </span>
      }
      hint={plural(count(t.id), 'card')}
    >
      <Button size="sm" onClick={() => open(t.id)}>
        {editor && !t.fixed ? 'edit' : 'open'}
      </Button>
    </Row>
  )
  return (
    <>
      {shownSix().length > 0 && <Section label="Founder">{shownSix().map(row)}</Section>}
      <Section
        label="made here"
        count={own.length}
        note={own.length || editor ? undefined : 'None yet. An owner or editor can make one.'}
      >
        {own.map(row)}
        {editor && (
          <Row label="a new type" hint={full ? `A workspace holds at most ${OWN_TYPES_MAX}; delete one to make another.` : "A name, a colour, a sign and fields. It joins every plane's +."}>
            <Button size="sm" disabled={full} onClick={() => open(NEW_TYPE)}>
              + new type
            </Button>
          </Row>
        )}
        {editor && (
          <Row label="types from elsewhere" hint="A ready pack, the ones you kept, or another workspace of yours.">
            <Button size="sm" onClick={() => open(BRING_TYPES)}>
              bring types in
            </Button>
          </Row>
        )}
      </Section>
    </>
  )
}
