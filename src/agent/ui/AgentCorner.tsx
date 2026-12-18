// The agent's orb, always on its own in the bottom-right corner of what's seen of the canvas (D-516; its mascot D-407):
// with the box closed, open or the whole window. A press (or Enter) opens and closes the box, as ⌘J does. While the
// agent works the orb says what it is doing; the answer comes in the box. Closed, it goes on saying it, and then that
// there's something to read. It says nothing that wasn't asked for.
import { useEffect, useRef, useState, type RefObject } from 'react'
import { useDisplay } from '../../state/display'
import { usePhone } from '../../ui/foundation/phone'
import { usePlace } from '../../views/workspace/places/placeStore'
import { tokenPx } from '../../styles/cssToken'
import { AgentOrb, type OrbCue, type OrbMood } from './AgentOrb'
import { useAgent, type Entry } from './agentStore'
import styles from './AgentCorner.module.css'

type Props = { open: boolean; mood: OrbMood; says?: string; label: string; cue?: OrbCue; ground?: boolean; onPress?: () => void; elRef?: RefObject<HTMLDivElement | null> }

// Pure: what it shows is given (the gallery's). `ground`: it stands on the ground, not on the canvas.
export function CornerOrb({ open, mood, says, label, cue, ground, onPress, elRef }: Props) {
  const [hover, setHover] = useState(false)
  const [focused, setFocused] = useState(false)
  const lit = (hover || focused) && mood === 'idle'
  // Drawn again when the interface's size changes (D-417): the orb's canvas is sized in px.
  useDisplay((s) => s.size)
  return (
    <div ref={elRef} className={styles.corner} data-agent data-sheet data-ground={ground || undefined}>
      <p className={styles.says} data-on={!!says || undefined} data-narrow={open || undefined} role="status">
        {says}
      </p>
      <div
        className={styles.orb}
        data-learn="agent-orb"
        role="button"
        tabIndex={0}
        aria-label={label}
        aria-expanded={open}
        onPointerEnter={() => setHover(true)}
        onPointerLeave={() => setHover(false)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onClick={onPress}
        onKeyDown={(e) => {
          if (e.key !== 'Enter' && e.key !== ' ') return
          e.preventDefault()
          onPress?.()
        }}
      >
        <AgentOrb size={tokenPx('--orb')} mood={lit ? 'hover' : mood} cue={cue} ground={ground} />
      </div>
    </div>
  )
}

// What it is doing, from the step under way.
function doing(entries: Entry[]): string {
  const now = [...entries].reverse().find((e): e is Extract<Entry, { kind: 'agent' }> => e.kind === 'agent' && e.running)
  if (!now) return ''
  const step = [...now.steps].reverse().find((s) => s.running && s.label)
  return step ? `${step.label}…` : now.live ? 'writing…' : 'thinking…' // kit-ok: the orb's own words (D-516), its light is the orb's and the box's
}

export function AgentCorner({ elRef, onPress }: { elRef: RefObject<HTMLDivElement | null>; onPress: () => void }) {
  const open = useAgent((s) => s.mode !== 'closed')
  const working = useAgent((s) => s.chat.wf.phase === 'running' || s.chat.wf.phase === 'applying')
  const waiting = useAgent((s) => s.chat.wf.phase === 'previewing')
  const now = useAgent((s) => doing(s.chat.entries))
  // It finished with the box closed: said until it's opened.
  const [ready, setReady] = useState(false)
  const worked = useRef(false)
  useEffect(() => {
    if (open) setReady(false)
    else if (worked.current && !working) setReady(true)
    worked.current = working
  }, [working, open])
  // The box opening startles it (1.0's cue, D-095).
  const [rose, setRose] = useState(0)
  useEffect(() => void (open && setRose((n) => n + 1)), [open])
  // On a phone a place open is the whole screen, the ground under the orb.
  const phone = usePhone()
  const placed = usePlace((s) => !!s.open)
  const says = working ? now || 'working…' : open ? undefined : waiting ? 'changes to look at' : ready ? 'your answer is here' : undefined
  return (
    <CornerOrb
      elRef={elRef}
      open={open}
      mood={working ? 'thinking' : waiting ? 'talking' : open ? 'open' : 'idle'}
      cue={rose ? { kind: 'startled', n: rose } : undefined}
      says={says}
      label={open ? 'Close the agent' : working ? 'The agent, working' : waiting ? 'The agent, changes waiting' : 'Ask the agent'}
      ground={phone && placed}
      onPress={onPress}
    />
  )
}
