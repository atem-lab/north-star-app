// What is said in a recording (D-521, docs/specs/media.md §8e): asked for once, saying what it costs, who pays and
// where the sound goes; the lines come in as they're written. The one being said is lit, a press on a line plays from
// there, ticked lines become evidence on a card with their moment. A part (`wordsPart`), in the recording's page.
import { Fragment, useEffect, useMemo, useState } from 'react'
import type { WithId } from '../../../data/hooks'
import type { Doc, DocBody } from '../../../data/documents'
import { addEvidence, type Stance } from '../../../data/evidence'
import { roleOf } from '../../../data/workspaces'
import { askWriteOut, usePayers } from '../../../data/writeOut'
import type { PaidBy } from '../../../data/agentServer'
import { readKey } from '../../../agent/ui/settings'
import { eurText, microToCents, USD_PER_EUR } from '../../../agent/money'
import { CARD_TYPES, type AnyType, type Card } from '../../../model/cards'
import { inFlow, ownTypes, typesInOrder } from '../../../model/cardTypes'
import { cardName } from '../../../model/cardName'
import { EVIDENCE_TEXT_MAX, SOURCE_MAX } from '../../../model/limits'
import { clock, cut, norm, plural } from '../../../model/words'
import { isWorking, wordsIn, WRITE_OUT_MAX_S, WRITE_OUT_STALE_MS, writeOutMicro, type SpokenLine } from '../../../model/writeOut'
import { Failed } from '../../../ui/patterns/Failed'
import { openSettingsAt } from '../../../ui/patterns/SettingsButton'
import { Button } from '../../../ui/primitives/Button'
import { ButtonGroup } from '../../../ui/primitives/ButtonGroup'
import { Checkbox } from '../../../ui/primitives/Checkbox'
import { Choice } from '../../../ui/primitives/Choice'
import { Field } from '../../../ui/primitives/Field'
import { Lamp } from '../../../ui/primitives/Lamp'
import { Spinner } from '../../../ui/primitives/Spinner'
import { useHistory } from '../../../data/history'
import { useWs } from '../canvas/context'
import { CardPicker } from '../panels/CardPanel'
import { playFrom, useSound } from './playing'
import styles from './Words.module.css'

// What can be tested with evidence: the types with a status (D-137), the workspace's own among them (D-525).
const tested = (): AnyType[] => [...typesInOrder(), ...inFlow(ownTypes())].filter((t) => t.abilities.status).map((t) => t.id)
const PAID: Record<PaidBy, string> = { own: 'your key', workspace: 'the workspace’s key', lab: 'North Star’s key' }
// Lines enough to look for one.
const FIND_LINES = 8 // tokens-ok: how many lines before there is a field to find in
const priceOf = (seconds: number) => {
  const cents = microToCents(writeOutMicro(seconds), USD_PER_EUR)
  return cents < 1 ? 'less than €0.01' : `about ${eurText(cents)}`
}

export function Words({ d, body, me }: { d: WithId<Doc>; body: DocBody | null; me?: string }) {
  const { workspace, documents } = useWs()
  const role = roleOf(workspace, me)
  const may = documents.some((x) => x.id === d.id) && (d.uid === me || (d.shared && role !== null && role !== 'viewer'))
  const lines = body?.lines ?? []
  const w = body?.writing
  const working = isWorking(w, Date.now())
  // Its server gone without a word: said once it has been quiet too long, with nothing else to tell us.
  const [, look] = useState(0)
  useEffect(() => {
    if (!working || !w) return
    const t = setTimeout(() => look((n) => n + 1), w.updatedAt + WRITE_OUT_STALE_MS - Date.now() + 1000)
    return () => clearTimeout(t)
  }, [working, w])
  const died = w?.state === 'working' && !working
  const [asking, setAsking] = useState(false)
  useEffect(() => {
    if (working) setAsking(false)
  }, [working])
  const why = died ? 'It stopped before its end.' : w?.state === 'failed' ? (w.why ?? 'It couldn’t be written out.') : null
  if (!lines.length && !may && !working && !why) return null
  return (
    <section className={styles.words} aria-label="what is said in it">
      <div className={styles.head}>
        <h2 className={styles.name}>What is said</h2>
        {working && w ? (
          <span className={styles.count} role="status">
            <Spinner /> {w.total ? `${w.done} of ${w.total} parts written` : 'listening for the pauses'}
          </span>
        ) : lines.length ? (
          <span className={styles.count}>{plural(wordsIn(lines), 'word')}</span>
        ) : null}
        {may && lines.length > 0 && !working && !asking && !why && <Button onClick={() => setAsking(true)}>write it again</Button>}
      </div>
      {w?.state === 'done' && !lines.length && !asking && <p className={styles.note}>{w.why ?? 'Nothing is said in it.'}</p>}
      {why && !asking && <Failed says={why}>{may && <Button onClick={() => setAsking(true)}>try again</Button>}</Failed>}
      {may && !working && (asking ? <Ask d={d} me={me} again={lines.length > 0} onDone={() => setAsking(false)} /> : !lines.length && !why && w?.state !== 'done' && <Offer d={d} onAsk={() => setAsking(true)} />)}
      {lines.length > 0 && <Lines d={d} lines={lines} editor={role !== null && role !== 'viewer'} />}
    </section>
  )
}

function Offer({ d, onAsk }: { d: Doc; onAsk: () => void }) {
  const long = (d.duration ?? 0) > WRITE_OUT_MAX_S
  return (
    <div className={styles.offer}>
      <p className={styles.note}>{long ? 'A recording longer than four hours can’t be written out.' : 'Have it written out, to read it, find in it and use its lines as evidence.'}</p>
      {!long && <Button tone="main" onClick={onAsk}>write it out</Button>}
    </div>
  )
}

// The yes: what it costs, who pays and that the sound goes to OpenAI, said before anything is sent.
function Ask({ d, me, again, onDone }: { d: WithId<Doc>; me?: string; again: boolean; onDone: () => void }) {
  const { wid, workspace } = useWs()
  const payers = usePayers(wid, me, roleOf(workspace, me), !!readKey())
  const [picked, setPicked] = useState<PaidBy | null>(null)
  const [state, setState] = useState<'still' | 'sent' | { why: string }>('still')
  const pay = picked && payers.may.includes(picked) ? picked : payers.may[0]
  const go = async () => {
    if (!pay) return
    setState('sent')
    try {
      const key = pay === 'own' ? readKey() : ''
      await askWriteOut(wid, d.id, { paidBy: pay, ...(key && { key }) })
      onDone()
    } catch (e) {
      setState({ why: (e as Error).message })
    }
  }
  return (
    <div className={styles.ask}>
      <p className={styles.note}>
        The sound goes to OpenAI and comes back as text: {d.duration ? `${clock(d.duration)} of it, ${priceOf(d.duration)}` : 'paid by the minute'}.{again && ' What is here now is replaced.'}
      </p>
      {!payers.known ? (
        <p className={styles.note}>
          <Spinner /> who can pay for it
        </p>
      ) : payers.may.length > 1 ? (
        <Choice label="who pays" bare options={payers.may.map((p) => PAID[p])} value={pay && PAID[pay]} onChange={(w: string) => setPicked(payers.may.find((p) => PAID[p] === w) ?? null)} />
      ) : (
        <p className={styles.note}>
          {pay
            ? `Paid by ${PAID[pay]}.`
            : payers.untick
              ? 'Nobody can pay for it yet: an owner ticks `recordings written out` in Settings → workspace → agent key, or you add your own OpenAI key.'
              : 'Nobody can pay for it yet: add your own OpenAI key, or ask an owner for the workspace’s.'}
        </p>
      )}
      {typeof state === 'object' && (
        <p className={styles.note} role="alert">
          <Lamp /> {state.why}
        </p>
      )}
      <ButtonGroup>
        {payers.known && !pay ? (
          <Button tone="main" onClick={() => openSettingsAt('agent')}>
            add a key
          </Button>
        ) : (
          <Button tone="main" disabled={!pay} working={state === 'sent'} ended={typeof state === 'object' ? 'ill' : undefined} onClick={() => void go()}>
            write it out
          </Button>
        )}
        <Button onClick={onDone}>not now</Button>
      </ButtonGroup>
    </div>
  )
}

// The line at `at`: the last one begun by then.
const lineAt = (lines: readonly SpokenLine[], at: number) => lines.reduce((n, l, i) => (l.t <= at ? i : n), -1)

function Lines({ d, lines, editor }: { d: WithId<Doc>; lines: SpokenLine[]; editor: boolean }) {
  const now = useSound((s) => {
    const at = s.d?.id === d.id ? s.at : (s.left[d.id] ?? 0)
    return at > 0 ? lineAt(lines, at) : -1
  })
  const [find, setFind] = useState('')
  const [ticked, setTicked] = useState<ReadonlySet<number>>(new Set())
  const said = norm(find)
  const shown = lines.map((l, i) => ({ l, i })).filter(({ l }) => !said || norm(l.text).includes(said))
  const picked = useMemo(() => lines.filter((l) => ticked.has(l.t) && l.text), [lines, ticked])
  // Under the line ticked last, where the hand is; that one not shown by the find, under them all.
  const last = [...ticked].at(-1)
  const asEvidence = picked.length > 0 && <AsEvidence d={d} picked={picked} onDone={() => setTicked(new Set())} />
  return (
    <>
      {lines.length > FIND_LINES && <Field className={styles.find} label="find in what is said" placeholder="find in it" value={find} onChange={setFind} onKeyDown={(e) => e.key === 'Escape' && find && (e.stopPropagation(), setFind(''))} />}
      {said && !shown.length && <p className={styles.note}>Nobody says that in it.</p>}
      <ol className={styles.lines}>
        {shown.map(({ l, i }) => (
          <Fragment key={l.t}>
            <li className={styles.line} data-now={i === now || undefined} data-ticked={ticked.has(l.t) || undefined}>
              <Button link className={styles.at} title={`play from ${clock(l.t)}`} onClick={() => playFrom(d, l.t)}>
                {clock(l.t)}
              </Button>
              {l.failed ? (
                <p className={styles.missing}>
                  <Lamp /> This part couldn’t be written: press its time to hear it.
                </p>
              ) : (
                // Words selected to be copied aren't a press.
                <p className={styles.text} onClick={() => !window.getSelection()?.toString() && playFrom(d, l.t)}>
                  {l.text}
                </p>
              )}
              {editor && !l.failed && (
                <Checkbox
                  className={styles.tick}
                  aria-label={`the line at ${clock(l.t)}, for evidence`}
                  checked={ticked.has(l.t)}
                  onChange={(on) => setTicked((was) => new Set(on ? [...was, l.t] : [...was].filter((t) => t !== l.t)))}
                />
              )}
            </li>
            {l.t === last && asEvidence && <li>{asEvidence}</li>}
          </Fragment>
        ))}
      </ol>
      {!shown.some(({ l }) => l.t === last) && asEvidence}
    </>
  )
}

const NOWHERE: Card = { id: '', type: CARD_TYPES[0], pieceId: '', title: '', x: 0, y: 0 }

// Ticked lines as evidence (D-137) on a card, for it or against it, with the recording and the moment they're from.
function AsEvidence({ d, picked, onDone }: { d: WithId<Doc>; picked: SpokenLine[]; onDone: () => void }) {
  const { wid, cards } = useWs()
  const [stance, setStance] = useState<Stance | null>(null)
  const add = (c: Card) => {
    if (!stance) return
    const text = cut(picked.map((l) => l.text).join(' '), EVIDENCE_TEXT_MAX)
    void addEvidence(wid, { nodeId: c.id, nodeType: c.type, kind: 'interview', text, stance, source: cut(d.title, SOURCE_MAX), docId: d.id, t: picked[0].t })
    useHistory.getState().say(`${stance === 'supports' ? 'For' : 'Against'} ${cardName(c)}, from ${clock(picked[0].t)}`)
    onDone()
  }
  return (
    <div className={styles.evidence}>
      <div className={styles.row}>
        <span className={styles.count}>{plural(picked.length, 'line')}, as evidence</span>
        <ButtonGroup>
          <Button pressed={stance === 'supports'} onClick={() => setStance('supports')}>
            for a card
          </Button>
          <Button pressed={stance === 'contradicts'} onClick={() => setStance('contradicts')}>
            against a card
          </Button>
          <Button onClick={onDone}>clear</Button>
        </ButtonGroup>
      </div>
      {!d.shared && <p className={styles.note}>Only you have this recording: everyone here will read these words, only you can play them.</p>}
      {stance && <CardPicker card={NOWHERE} cards={cards} types={tested()} exclude={NONE} make={false} onPick={add} onClose={() => setStance(null)} />}
    </div>
  )
}
const NONE = new Set<string>()
