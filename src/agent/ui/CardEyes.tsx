// Two eyes on a card (D-535, docs/specs/agent-live.md §6): the one mark the agent leaves on the canvas. Open and light,
// it has something to say (it noticed something, or it finished while you were away); half closed and dark, you talked
// about this card before. Pressed, that opens beside the card. A teammate's agent at work on a card is said by its name.
import { useMemo } from 'react'
import { usePresence } from '../../data/presence'
import { firstName } from '../../model/words'
import { useWs } from '../../views/workspace/canvas/context'
import { agentActions, useAgent } from './agentStore'
import { useNoticed } from './unprompted'
import styles from './AgentLayer.module.css'

// At most so many of each at once: a mark, never wallpaper.
const SAYS = 2
const PAST = 12

type Mark = { card: string; look: 'open' | 'past'; title: string; press: () => void }

function Eyes({ look }: { look: 'open' | 'past' }) {
  return (
    <span className={styles.eyes} data-look={look} aria-hidden>
      <i />
      <i />
    </span>
  )
}

export function CardEyes() {
  const ws = useWs()
  const own = useAgent((s) => s.own)
  const now = useAgent((s) => (s.mode === 'closed' ? '' : s.chat.id))
  const by = useAgent((s) => s.by)
  const noticed = useNoticed()
  const peers = usePresence((s) => s.peers)
  const marks = useMemo(() => {
    const at = new Map<string, Mark>()
    const has = new Set(ws.cards.map((c) => c.id))
    const beside = by && 'cards' in by ? by.cards : []
    const put = (m: Mark) => has.has(m.card) && !at.has(m.card) && !beside.includes(m.card) && at.set(m.card, m)
    for (const c of own ?? []) if (c.told && c.about?.[0]) put({ card: c.about.find((x) => has.has(x)) ?? '', look: 'open', title: c.told, press: () => void agentActions.openTold(c.id) })
    for (const n of noticed.filter((x) => x.cards.length === 1).slice(0, SAYS)) put({ card: n.cards[0], look: 'open', title: n.says, press: () => agentActions.askAbout(n.cards) })
    let past = 0
    for (const c of own ?? [])
      if (!c.told && c.id !== now)
        for (const card of (c.about ?? []).slice(0, 3)) if (past < PAST && put({ card, look: 'past', title: `We talked about this: ${c.made ?? c.title}`, press: () => void agentActions.openBy(c.id, card) })) past++ // tokens-ok: a chat's first cards are what it was about
    return [...at.values()]
  }, [ws.cards, own, now, by, noticed])
  return (
    <>
      {marks.map((m) => (
        <span key={m.card} className={styles.pin} data-pin={m.card} data-pin-at="end" data-pin-seen>
          <button /* kit-ok: the agent's two eyes on a card, a mark that opens what they mean */ type="button" className={styles.eye} data-look={m.look} title={m.title} aria-label={m.title} onClick={m.press}>
            <Eyes look={m.look} />
          </button>
        </span>
      ))}
      {peers.map(
        (p) =>
          p.agent &&
          p.agent !== '-' && (
            <span key={p.uid} className={styles.pin} data-pin={p.agent} data-pin-at="end" data-pin-seen>
              <span className={styles.helper}>
                <Eyes look="open" /> for {firstName(p.name)}
              </span>
            </span>
          ),
      )}
    </>
  )
}
