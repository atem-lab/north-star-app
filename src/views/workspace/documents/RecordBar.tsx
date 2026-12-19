// A recording being made, at the foot (D-519, docs/specs/media.md §8d): its wave as it comes, how long it is, pause,
// stop, throw away (asked first); over it, where it will go and who will hear it. Stopped, it goes up with its name
// ready to be typed over; what couldn't go up stays in this browser and is offered here again.
import { useEffect, useRef, useState } from 'react'
import { authorName, clock } from '../../../model/words'
import { useAuth } from '../../../data/auth'
import { canEditIn } from '../../../data/workspaces'
import { placeShared } from '../../../data/pieces'
import { DocumentError, renameDocument, uploadFile } from '../../../data/documents'
import { moveDocument } from '../../../data/folders'
import { DOC_LIMITS } from '../../../model/shapes'
import { KEY, keepLocal } from '../../../state/local'
import { FootBar } from '../../../ui/patterns/FootBar'
import { HazardConfirm } from '../../../ui/patterns/HazardConfirm'
import { Button } from '../../../ui/primitives/Button'
import { Field } from '../../../ui/primitives/Field'
import { Lamp } from '../../../ui/primitives/Lamp'
import { Wave } from '../../../ui/primitives/Wave'
import { BinIcon, CloseIcon, PiecePauseIcon, PiecePlayIcon } from '../../../ui/primitives/hudIcons'
import { useWs, useWsNow } from '../canvas/context'
import { canvasCenter } from '../canvas/viewStore'
import { shownPieces } from '../canvas/shownBox'
import { endRecording, forget, madeNow, off, pauseOrGoOn, sendWith, start, throwAway, type Made } from './recorder'
import { useRecording } from './recording'
import styles from './RecordBar.module.css'

// One part: what records, and this.
export { leave, offer, start } from './recorder'

const ASK = 'Ask everyone who will be heard first: in many countries recording someone without their yes is a crime.'

export function RecordBar() {
  const { phase, goes, seconds, levels, title, why, first, soon, ended, kept } = useRecording()
  const { wid, workspace } = useWs()
  const { user } = useAuth()
  const now = useWsNow()
  const [asking, setAsking] = useState(false)
  const who = user && { uid: user.id, name: authorName(user) }
  const onCanvas = goes.to === 'canvas' && canEditIn(workspace, user?.id)

  // Up, then to its place; only then is this browser's copy let go.
  const send = async ({ file, facts }: Made) => {
    if (!who) return
    useRecording.setState({ phase: 'sending', why: undefined })
    try {
      const s = useRecording.getState()
      const named = s.title
      const id = s.docId ?? (await uploadFile(wid, who, file, facts, { title: named }))
      useRecording.setState({ docId: id })
      if (onCanvas) {
        const { pieces, cards, listRows } = now()
        await placeShared(wid, [id], canvasCenter(wid), shownPieces(pieces, cards, listRows))
      } else if (goes.to === 'docs' && goes.folder) await moveDocument(wid, id, goes.folder)
      if (s.kept) await forget(s.kept.id)
      // Typed over while it went up.
      const typed = useRecording.getState().title.trim()
      if (typed && typed !== named) void renameDocument(wid, id, typed)
      // Its name still held, it waits for it; else its work is done.
      if (document.activeElement?.closest('[data-foot-bar]')) useRecording.setState({ phase: 'sent' })
      else off()
    } catch (e) {
      useRecording.setState({ phase: 'kept', why: e instanceof DocumentError ? e.message : 'It couldn’t be sent. It is safe in this browser.' })
    }
  }
  const latest = useRef(send)
  latest.current = send
  useEffect(() => sendWith((m) => void latest.current(m)), [])
  useEffect(() => {
    if (phase === 'on') keepLocal(KEY.recordAsked, '1')
  }, [phase])

  // Pressed while it still goes up: it is named, and the bar goes once it's in.
  const endNaming = () => {
    const s = useRecording.getState()
    if (s.phase === 'sending') (document.activeElement as HTMLElement | null)?.blur()
    if (s.phase !== 'sent') return
    if (s.docId && s.title.trim()) void renameDocument(wid, s.docId, s.title)
    off()
  }

  const where = onCanvas ? 'When you stop, it goes on the canvas: everyone in this workspace can hear it.' : 'It goes into Docs: only you can hear it until you share it.'
  const threw = asking && (
    <HazardConfirm
      title="Throw this recording away?"
      context={title}
      lines={[`${clock(seconds)} of sound. It isn’t anywhere else, and this can’t be undone.`]}
      confirm="throw away"
      onCancel={() => setAsking(false)}
      onConfirm={() => (setAsking(false), void throwAway())}
    />
  )
  const bin = (
    <Button icon tone="danger" label="throw away" onClick={() => setAsking(true)}>
      <BinIcon />
    </Button>
  )

  if (phase === 'off') return null
  if (phase === 'asking' || phase === 'refused')
    return (
      <FootBar
        label="Recording"
        note={
          phase === 'refused' && (
            <span role="alert">
              <Lamp /> {why}
            </span>
          )
        }
      >
        <span className={styles.grow} role="status">
          {phase === 'asking' ? 'Your browser is asking for the microphone: allow it.' : 'Nothing is being recorded.'}
        </span>
        {phase === 'refused' && who && (
          <Button tone="main" onClick={() => void start(wid, who, goes)}>
            try again
          </Button>
        )}
        <Button icon label="close" onClick={off}>
          <CloseIcon />
        </Button>
      </FootBar>
    )
  if (phase === 'kept')
    return (
      <FootBar
        label="A recording this browser holds"
        note={
          why ? (
            <span role="alert">
              <Lamp /> {why}
            </span>
          ) : (
            `This one was cut off before it was sent; this browser kept it. ${onCanvas ? 'Kept, it goes on the canvas: everyone in this workspace can hear it.' : 'Kept, it goes into Docs: only you can hear it until you share it.'}`
          )
        }
      >
        <span className={styles.grow}>
          {title} · {clock(seconds)}
        </span>
        <Button tone="primary" title={where} onClick={() => madeNow() && void send(madeNow()!)}>
          {why ? 'try again' : 'keep'}
        </Button>
        {bin}
        {threw}
      </FootBar>
    )
  if (phase === 'sending' || phase === 'sent')
    return (
      <FootBar label="Recording" note={ended}>
        <Field
          className={styles.grow}
          label="The recording’s name"
          value={title}
          maxLength={DOC_LIMITS.title}
          autoFocus
          onFocus={(e) => (e.target as HTMLInputElement).select()}
          onChange={(v) => useRecording.setState({ title: v })}
          onEnter={(_v) => (document.activeElement as HTMLElement | null)?.blur()}
          onEscape={() => (document.activeElement as HTMLElement | null)?.blur()}
          // Not on the way to `done` (Tab, a press): that ends it itself.
          onBlur={(e) => !(e.relatedTarget as Element | null)?.closest('[data-foot-bar]') && useRecording.getState().phase === 'sent' && endNaming()}
        />
        <span className={styles.time}>{clock(seconds)}</span>
        <Button tone="primary" working={phase === 'sending'} onClick={endNaming}>
          done
        </Button>
      </FootBar>
    )
  const on = phase === 'on'
  return (
    <FootBar
      label="Recording"
      note={
        <>
          {first && <strong className={styles.ask}>{ASK} </strong>}
          {soon ? 'Less than ten minutes left: two hours is the longest. ' : ''}
          {where}
        </>
      }
    >
      <i className={styles.dot} data-on={on || undefined} aria-hidden />
      <span className={styles.time} role="timer" aria-label={on ? 'recording' : 'paused'}>
        {clock(seconds)}
      </span>
      <Wave live peaks={levels} className={styles.grow} />
      <Button icon size="md" label={on ? 'pause' : 'go on recording'} onClick={pauseOrGoOn}>
        {on ? <PiecePauseIcon /> : <PiecePlayIcon />}
      </Button>
      <Button tone="primary" disabled={!kept} onClick={() => void endRecording()}>
        stop
      </Button>
      {bin}
      {threw}
    </FootBar>
  )
}
