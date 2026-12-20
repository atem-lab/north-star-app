// Settings → workspace → card types (D-499 step 3.1, docs/specs/card-types.md §6): what the workspace is for (D-530,
// `change` opens its page), then every type a card here can be by the bundle it came with, those made here last (D-517's order), each with its sign and how many cards are of it (what it's for is in the window); `open`
// shows it in the card types window over Settings (Escape back here). An owner or editor names a new one from here too.
import { useWs } from '../canvas/context'
import { inFlow, shownSix } from '../../../model/cardTypes'
import { ownTypeDef } from '../../../model/ownTypes'
import type { CardTypeDef } from '../../../model/cardTypes'
import { plural } from '../../../model/words'
import { OWN_TYPES_MAX } from '../../../model/limits'
import { Button } from '../../../ui/primitives/Button'
import { Row, Section } from '../../../ui/patterns/SettingsForm'
import { BRING_TYPES, NEW_TYPE, USES_PAGE, useCanvasView } from '../canvas/viewStore'
import { bundleOf } from '../../../model/packs'
import { USES, usesOf } from '../../../model/uses'
import { TypeMark } from '../cards/TypeMark'
import styles from './CardTypesSettings.module.css'

const open = (id: string) => useCanvasView.setState({ typesOpen: id })

export function CardTypesSettings({ editor }: { editor: boolean }) {
  const { cardTypes, cards, workspace } = useWs()
  const own = inFlow((cardTypes ?? []).map(ownTypeDef))
  // By the bundle each came with (D-530), the ones made here last.
  const brought = [...shownSix(), ...own.filter((t) => t.bundle)]
  const bundles = [...new Set(brought.map(bundleOf))]
  const madeHere = own.filter((t) => !t.bundle)
  const uses = usesOf(workspace)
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
      <Section label="What you do here">
        <Row label={uses.length ? USES.filter((u) => uses.includes(u.id)).map((u) => u.name).join(', ') : 'Nothing ticked'} hint="Each use case brings its card types.">
          <Button size="sm" onClick={() => open(USES_PAGE)}>
            {editor ? 'change' : 'open'}
          </Button>
        </Row>
      </Section>
      {bundles.map((b) => (
        <Section key={b} label={b} count={brought.filter((t) => bundleOf(t) === b).length}>
          {brought.filter((t) => bundleOf(t) === b).map(row)}
        </Section>
      ))}
      <Section
        label="made here"
        count={madeHere.length}
        note={madeHere.length || editor ? undefined : 'None yet. An owner or editor can make one.'}
      >
        {madeHere.map(row)}
        {editor && (
          <Row label="a new type" hint={full ? `A workspace holds at most ${OWN_TYPES_MAX}; delete one to make another.` : "A name, a colour, a sign and fields. It joins every plane's +."}>
            <Button size="sm" disabled={full} onClick={() => open(NEW_TYPE)}>
              + new type
            </Button>
          </Row>
        )}
        {editor && (
          <Row label="types from elsewhere" hint="The ones you kept, or another workspace’s.">
            <Button size="sm" onClick={() => open(BRING_TYPES)}>
              bring types in
            </Button>
          </Row>
        )}
      </Section>
    </>
  )
}
