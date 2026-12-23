// The agent's orb (its mascot, D-407), always there and never inside or under anything (D-535; agentPlace.ts moves it).
// Pressed, or ⌘J, it opens and closes; picked up, it goes where it's put, or is asked about the card it's let go on. A
// long job is a ring round it with how far it is; it says a word of its own only when something waits for you.
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react'
import { useDisplay } from '../../state/display'
import { tokenPx } from '../../styles/cssToken'
import { AgentOrb, type OrbCue, type OrbMood } from './AgentOrb'
import { pickUpOrb, useAgentPlace, useStroll } from './agentPlace'
import { agentActions, useAgent, type Entry } from './agentStore'
import { agentUi } from '../ui'
import { usePresence } from '../../data/presence'
import { Button } from '../../ui/primitives/Button'
import { firstName, inWords } from '../../model/words'
import { hush, morningRead, useMorning, useObjection } from './unprompted'
import '../../styles/agentSkin.css'
import styles from './AgentCorner.module.css'

// `ring`: how much of a job is done, 0 to 1; `low`: it waits (no credit, paused). `pill`: over it; `tag`: whom it works for, said there too.
type Props = {
  open: boolean
  mood: OrbMood
  label: string
  says?: string
  // What can be answered to it, under its words.
  acts?: { label: string; onPress: () => void }[]
  pill?: string
  tag?: string
  ring?: number
  low?: boolean
  held?: boolean
  peek?: 'top'
  cue?: OrbCue
  onPress?: () => void
  onPick?: (e: ReactPointerEvent<HTMLElement>) => void
  elRef?: RefObject<HTMLDivElement | null>
}

// Pure: what it shows is given (the gallery's).
export function CornerOrb({ open, mood, label, says, acts, pill, tag, ring, low, held, peek, cue, onPress, onPick, elRef }: Props) {
  const [hover, setHover] = useState(false)
  const [focused, setFocused] = useState(false)
  const lit = (hover || focused) && mood === 'idle'
  // Drawn again when the interface's size changes (D-417): the orb's canvas is sized in px.
  useDisplay((s) => s.size)
  return (
    <div ref={elRef} className={styles.orbit} data-agent data-skin="agent" data-ground data-held={held || undefined}>
      <span className={styles.floor} aria-hidden />
      <div className={styles.ball}>
        {ring !== undefined && <span className={styles.ring} data-low={low || undefined} style={{ ['--done' as string]: ring }} aria-hidden />}
        <div
          className={styles.orb}
          data-learn="agent-orb"
          role="button"
          tabIndex={0}
          aria-label={label}
          aria-expanded={open}
          onPointerEnter={() => setHover(true)}
          onPointerLeave={() => setHover(false)}
          onPointerDown={onPick}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onClick={onPress}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' && e.key !== ' ') return
            e.preventDefault()
            onPress?.()
          }}
        >
          <AgentOrb size={tokenPx('--orb')} mood={lit ? 'hover' : mood} cue={cue} peek={peek} ground />
        </div>
      </div>
      {(pill || tag) && <span className={styles.pill}>{[pill, tag].filter(Boolean).join(' · ')}</span>}
      <p className={styles.says} data-on={!!says || undefined} role="status">
        {says}
        {says && acts && (
          <span className={styles.acts}>
            {acts.map((a, i) => (
              <Button key={a.label} tone={i ? undefined : 'primary'} onClick={a.onPress}>
                {a.label}
              </Button>
            ))}
          </span>
        )}
      </p>
    </div>
  )
}

// What it is doing, from the step under way, as one sentence.
export function doing(entries: Entry[]): string {
  const now = [...entries].reverse().find((e): e is Extract<Entry, { kind: 'agent' }> => e.kind === 'agent' && e.running)
  if (!now) return 'Reading what you have…' // kit-ok: the orb's own words (D-516), its light is the orb's
  const step = [...now.steps].reverse().find((s) => s.running && s.label)
  const words = step ? `${step.label}…` : now.live ? 'Writing it down…' : 'Thinking it over…' // kit-ok: the orb's own words (D-516), its light is the orb's
  return words[0].toUpperCase() + words.slice(1)
}

export function AgentCorner({ elRef, failed, onPress }: { elRef: RefObject<HTMLDivElement | null>; failed?: boolean; onPress: () => void }) {
  const open = useAgent((s) => s.mode !== 'closed')
  const working = useAgent((s) => s.chat.wf.phase === 'running' || s.chat.wf.phase === 'applying')
  const waiting = useAgent((s) => s.chat.wf.phase === 'previewing')
  const job = useAgent((s) => s.chat.job)
  const queue = useAgent((s) => s.queue.length)
  const held = useAgentPlace((s) => !!s.held)
  const over = useAgentPlace((s) => s.over.length)
  // It finished with its panel closed: said until it's opened.
  const [ready, setReady] = useState(false)
  const worked = useRef(false)
  useEffect(() => {
    if (open) setReady(false)
    else if (worked.current && !working) setReady(true)
    worked.current = working
  }, [working, open])
  // Opening startles it; let go of, it pulls itself together at once rather than being sad (1.0's cues, D-095).
  const [cue, setCue] = useState<OrbCue>()
  const n = useRef(0)
  useEffect(() => {
    if (open) return setCue({ kind: 'startled', n: ++n.current })
    if (!n.current) return
    const t = setTimeout(() => setCue({ kind: 'free', n: ++n.current }), 90) // tokens-ok: just after its mood changes, or the cue is lost
    return () => clearTimeout(t)
  }, [open])
  // What it says without being asked: only with nothing else going on.
  const quiet = !open && !working && !waiting && !ready && !held
  const objection = useObjection()
  const morning = useMorning()
  const own = !quiet
    ? null
    : objection
      ? { says: objection.says, acts: [{ label: 'Plan a test', onPress: () => (hush(objection.id), agentActions.askThis(objection)) }, { label: 'Keep it', onPress: () => hush(objection.id) }] }
      : morning
        ? {
            says: morning.says,
            acts: [
              { label: 'Show me', onPress: () => (morningRead(), morning.cards[0] ? void agentUi.goTo(morning.cards[0]).then(() => agentActions.askAbout(morning.cards)).catch(() => {}) : agentActions.open()) },
              { label: 'Later', onPress: morningRead },
            ],
          }
        : null
  useStroll(quiet && !own)
  // Whom it works for, when it isn't only you (D-535).
  const others = usePresence((s) => inWords(s.peers.flatMap((p) => (p.agent ? [firstName(p.name)] : []))))
  const live = job && job.status !== 'done' && job.status !== 'planned' ? job : null
  const done = live ? live.steps.filter((x) => x.state === 'done' || x.state === 'skipped').length : 0
  const says = held ? (over ? (over > 1 ? `Ask about these ${over}` : 'Ask about this') : undefined) : open ? (failed ? "I couldn't come. Press me again." : undefined) : waiting ? 'Changes to look at' : ready ? 'Your answer is here' : own?.says
  return (
    <CornerOrb
      elRef={elRef}
      open={open}
      mood={working ? 'thinking' : waiting ? 'talking' : open || held ? 'open' : 'idle'}
      cue={cue}
      held={held}
      says={says}
      acts={own?.acts}
      tag={others ? `${working ? 'for you and ' : 'for '}${others}` : undefined}
      {...(live ? { ring: done / live.steps.length, low: live.status === 'paused', pill: [live.status === 'paused' ? `Waiting at ${done} of ${live.steps.length}` : `${done} of ${live.steps.length}`, ...(queue ? [`${queue} next`] : [])].join(' · ') } : {})}
      label={open ? 'Close the agent' : working ? 'The agent, working' : waiting ? 'The agent, changes waiting' : 'Ask the agent'}
      onPress={onPress}
      onPick={pickUpOrb}
    />
  )
}
