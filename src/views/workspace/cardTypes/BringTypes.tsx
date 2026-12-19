// Card types brought in (D-522, card-types.md §9 phase 9), a page of the card types window: from a pack, from the
// person's own library, or from another workspace of theirs. One place for all three: pick where from, tick the ones to
// bring, one button. A type whose name is here already says so and can't be ticked. Pure: what it lists and what it does
// are the caller's (BringTypesLive reads them, the gallery makes them up).
import { useEffect, useMemo, useState } from 'react'
import { Button } from '../../../ui/primitives/Button'
import { ButtonGroup } from '../../../ui/primitives/ButtonGroup'
import { Checkbox } from '../../../ui/primitives/Checkbox'
import { Choice } from '../../../ui/primitives/Choice'
import { BinIcon } from '../../../ui/primitives/hudIcons'
import { Soft } from '../../../ui/primitives/Soft'
import { Failed } from '../../../ui/patterns/Failed'
import { Select } from '../../../ui/patterns/Select'
import { Note, Row, Section } from '../../../ui/patterns/SettingsForm'
import { typesInOrder, type CardTypeDef } from '../../../model/cardTypes'
import { OWN_TYPES_MAX } from '../../../model/limits'
import { ownTypeDef, type CardTypeDoc } from '../../../model/ownTypes'
import { PACKS } from '../../../model/packs'
import { PACK_TYPES } from '../../../model/packs/more'
import { plural } from '../../../model/words'
import { sameHere } from '../../../ops/bringTypes'
import { TypeMark } from '../cards/TypeMark'
import styles from './CardTypeWindow.module.css'

// What one place has: its types, null while they come, or why they didn't.
export type Found = readonly CardTypeDoc[] | null | Error
type From = 'a pack' | 'my types' | 'a workspace'
const FROM: readonly From[] = ['a pack', 'my types', 'a workspace']
const PACK_NAMES = PACKS.map((p) => p.name)

type Props = {
  // This workspace's own types.
  here: readonly CardTypeDef[]
  // The library; the person's other workspaces (null while they come), one's types asked for with `look` once picked.
  mine: Found
  workspaces: readonly { id: string; name: string }[] | null | Error
  look: (wid: string) => Promise<readonly CardTypeDoc[]>
  // The ticked ones, and every type of the place (a link to one not brought finds its name here).
  bring: (types: readonly CardTypeDoc[], there: readonly CardTypeDoc[]) => Promise<unknown>
  forget: (id: string) => void
}

export function BringTypes({ here, mine, workspaces, look, bring, forget }: Props) {
  const [from, setFrom] = useState<From>('a pack')
  const [pack, setPack] = useState<(typeof PACK_NAMES)[number]>(PACK_NAMES[0])
  // The one picked, else the first: the list may come after this page is open.
  const [chosen, setWid] = useState<string | null>(null)
  const others = Array.isArray(workspaces) ? (workspaces as readonly { id: string; name: string }[]) : []
  const wid = chosen ?? others[0]?.id
  const [there, setThere] = useState<{ wid?: string; found: Found }>({ found: null })
  const [again, setAgain] = useState(0)
  useEffect(() => {
    if (from !== 'a workspace' || !wid) return
    let on = true
    setThere({ wid, found: null })
    look(wid).then((found) => on && setThere({ wid, found }), (e: Error) => on && setThere({ wid, found: e }))
    return () => void (on = false)
  }, [from, wid, again]) // eslint-disable-line react-hooks/exhaustive-deps
  const picked = PACKS.find((p) => p.name === pack)!
  const found: Found = from === 'a pack' ? PACK_TYPES[picked.id] : from === 'my types' ? mine : workspaces instanceof Error ? workspaces : wid && there.wid === wid ? there.found : null
  return (
    <div className={styles.form}>
      <Section label="bring types in" note="They become this workspace’s own: change them here and nothing changes where they came from.">
        <Row label="from">
          <Choice label="Where from" bare boxed options={FROM} value={from} onChange={setFrom} />
        </Row>
        {from === 'a pack' && (
          <Row label="which pack" hint={picked.line}>
            <Choice label="Which pack" bare boxed options={PACK_NAMES} value={pack} onChange={setPack} />
          </Row>
        )}
        {from === 'a workspace' && wid && (
          <Row label="which workspace">
            <Select ariaLabel="Which workspace" value={wid} options={others.map((w) => ({ value: w.id, label: w.name, words: w.name }))} onChange={setWid} />
          </Row>
        )}
      </Section>
      {from === 'a workspace' && Array.isArray(workspaces) && !others.length ? (
        <Note>You’re in no other workspace.</Note>
      ) : found === null ? (
        <Soft label="Card types coming" />
      ) : found instanceof Error ? (
        <Failed says="These card types couldn’t be read.">{from === 'a workspace' && wid && <Button onClick={() => setAgain((n) => n + 1)}>try again</Button>}</Failed>
      ) : !found.length ? (
        <Note>{from === 'my types' ? 'None kept yet. Open a type of this workspace and press `keep` at its foot.' : 'It has no card types of its own.'}</Note>
      ) : (
        // Another place is another list: nothing ticked in the last one stays.
        <Pick key={`${from} ${from === 'a pack' ? pack : from === 'a workspace' ? wid : ''}`} types={found} here={here} bring={bring} forget={from === 'my types' ? forget : undefined} />
      )}
    </div>
  )
}

// The types there, each ticked to start unless its name is here already, and the button that brings the ticked ones.
function Pick({ types, here, bring, forget }: { types: readonly CardTypeDoc[]; here: readonly CardTypeDef[]; bring: Props['bring']; forget?: (id: string) => void }) {
  const [off, setOff] = useState<ReadonlySet<string>>(new Set())
  const [busy, setBusy] = useState(false)
  const all = useMemo(() => [...typesInOrder(), ...here], [here])
  const rows = types.map((d) => ({ d, def: ownTypeDef(d), same: !!sameHere(d, all) }))
  const go = rows.filter((r) => !r.same && !off.has(r.d.id)).map((r) => r.d)
  const over = here.length + go.length > OWN_TYPES_MAX
  return (
    <Section
      label="types"
      count={types.length}
      note={over ? `A workspace holds at most ${OWN_TYPES_MAX} card types of its own; it has ${here.length}.` : undefined}
    >
      {rows.map(({ d, def, same }) => (
        <div key={d.id} className={styles.bring} data-same={same || undefined}>
          <TypeMark def={def} />
          <div className={styles.bringText}>
            <strong>{def.plural}</strong>
            <p>{same ? 'Already here.' : def.meaning}</p>
          </div>
          <ButtonGroup>
            <Checkbox
              aria-label={`Bring in ${def.plural}`}
              checked={!same && !off.has(d.id)}
              disabled={same}
              onChange={(on) => setOff((was) => new Set(on ? [...was].filter((id) => id !== d.id) : [...was, d.id]))}
            />
            {forget && (
              <Button icon size="sm" tone="danger" label={`Take ${def.plural} out of my types`} onClick={() => forget(d.id)}>
                <BinIcon />
              </Button>
            )}
          </ButtonGroup>
        </div>
      ))}
      <Row label="">
        <Button tone="main" size="sm" working={busy} disabled={!go.length || over} onClick={() => (setBusy(true), void bring(go, types).finally(() => setBusy(false)))}>
          {go.length ? `bring in ${plural(go.length, 'type')}` : 'bring in'}
        </Button>
      </Row>
    </Section>
  )
}
