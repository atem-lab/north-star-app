// What a conversation is about, in the right margin of Talk's page (D-435, D-457): where the thing is (a small picture
// of the card's neighbourhood on its plane, the cards as they read there and the thing lit, or of the canvas for a piece;
// a press shows it there) and who has
// written in it, who of them is here now. Only where the page has room for it (Threads.module.css' container); the
// conversation's head says who's in it until then. A channel is on nothing: its name, how much is said in it and since when, then its people.
import { useMemo, type CSSProperties } from 'react'
import type { WithId } from '../../../data/hooks'
import type { Thread } from '../../../data/model'
import { CARD } from '../../../data/cards'
import { cardsOn } from '../../../data/places'
import { useMessages, type NewThread } from '../../../data/threads'
import { usePresence } from '../../../data/presence'
import { boundsOf } from '../../../model/layout'
import { kindOfPiece } from '../../../model/pieces'
import { CARD_TONE } from '../../../ui/foundation/cardTone'
import { PIECE_TONE } from '../../../ui/foundation/pieceTone'
import { Avatar } from '../../../ui/primitives/Avatar'
import { Button } from '../../../ui/primitives/Button'
import { Rule } from '../../../ui/primitives/Rule'
import { Label } from '../../../ui/primitives/Label'
import { ago } from '../../../ui/foundation/ago'
import { firstName } from '../../../model/words'
import { CardFace } from '../cards/CardFace'
import { useWs } from '../canvas/context'
import { myUid, usePersonColor, type ThreadThing } from './Threads'
import styles from './ThreadAside.module.css'
import { cardBoxOf, cardWidth } from '../../../model/cards'

// How much of the plane the picture of a card's neighbourhood shows, in cards.
const VIEW = { w: 2.3, h: 3.4 }

type Props = { wid: string; thread: WithId<Thread> | null; draft?: NewThread | null; thing: ThreadThing; where?: string; channel: boolean; onShow?: () => void }

export function ThreadAside({ wid, thread, draft, thing, where, channel, onShow }: Props) {
  const { cards, places, pieces } = useWs()
  const messages = useMessages(wid, thread?.id ?? null)
  const peers = usePresence((s) => s.peers)
  const colorOf = usePersonColor()
  const me = myUid()
  // What it's on: a conversation's, or one being started.
  const on = thread ?? draft ?? null
  // A card's neighbourhood on its plane: the card in the middle, as it reads there, what's round it dimmer and cut
  // by the picture's edge. A piece's: the whole canvas as boxes in their kinds' colours.
  const near = useMemo(() => {
    if (on?.on !== 'card') return null
    const here = cardsOn(cards, places, on.planeId)
    const it = here.find((c) => c.id === on.targetId)
    if (!it) return null
    const w = CARD.w * VIEW.w
    const h = CARD.h * VIEW.h
    // Round the card, but never further out than the plane's cards go (by a margin): a card in a corner of its plane
    // has its neighbours beside it, not an empty half.
    const all = boundsOf(here.map((c) => (cardBoxOf(c))))
    const edge = CARD.h / 2
    const within = (at: number, size: number, from: number, len: number) => (len + 2 * edge <= size ? from + len / 2 - size / 2 : Math.min(Math.max(at, from - edge), from + len + edge - size))
    const x = within(it.x + cardWidth(it.type) / 2 - w / 2, w, all.x, all.w)
    const y = within(it.y + CARD.h / 2 - h / 2, h, all.y, all.h)
    return { it, x, y, w, h, cards: here.filter((c) => c.x < x + w && c.x + cardWidth(c.type) > x && c.y < y + h && c.y + CARD.h > y) }
  }, [on, cards, places])
  const boxes = useMemo(() => (on?.on === 'plane' ? pieces.map((p) => ({ id: p.id, x: p.x, y: p.y, w: p.w, h: p.h, tone: PIECE_TONE[kindOfPiece(p)] })) : []), [on, pieces])
  const b = boxes.length ? boundsOf(boxes) : null
  const it = boxes.find((x) => x.id === on?.targetId)
  const people = [...new Map(messages.data.map((m) => [m.uid, m.name]))]
  // Room round the boxes for the ring round the one it's on.
  const pad = b ? Math.max(b.w, b.h) / 40 : 0
  const ring = CARD.h / 16
  const first = messages.data[0]
  const mapProps = { className: styles.map, disabled: !onShow, title: onShow ? 'show it on the canvas' : undefined, 'aria-label': `Show ${thing.name || thing.kind} on the canvas`, onClick: onShow }
  return (
    <aside className={styles.aside} aria-label="What it's about">
      {!channel && (near || (b && it)) && (
        <section>
          <Rule as="div" className={styles.rule} name={where ? where.toUpperCase() : 'WHERE IT IS'} />
          {near ? (
            <button /* kit-ok: a picture of where the thing is that goes there */ {...mapProps} data-near>
              <svg /* kit-ok: a picture, not an icon: what a conversation is about, small */ viewBox={`${near.x} ${near.y} ${near.w} ${near.h}`} style={{ aspectRatio: `${near.w} / ${near.h}` }} aria-hidden>
                {near.cards.map((c) => (
                  <foreignObject key={c.id} x={c.x} y={c.y} width={cardWidth(c.type)} height={CARD.h}>
                    <CardFace tone={CARD_TONE[c.type]} tint bare dim={c !== near.it} className={styles.mini}>
                      {c.title || c.type}
                    </CardFace>
                  </foreignObject>
                ))}
                <rect className={styles.ring} x={near.it.x - ring} y={near.it.y - ring} width={cardWidth(near.it.type) + 2 * ring} height={CARD.h + 2 * ring} rx={2 * ring} style={{ '--tone': CARD_TONE[near.it.type] } as CSSProperties} />
              </svg>
            </button>
          ) : (
            b && it && (
              <button /* kit-ok: a picture of where the thing is that goes there */ {...mapProps}>
                <svg /* kit-ok: a picture, not an icon: what a conversation is about, small */ viewBox={`${b.x - pad} ${b.y - pad} ${Math.max(1, b.w) + 2 * pad} ${Math.max(1, b.h) + 2 * pad}`} style={{ aspectRatio: `${Math.max(1, b.w) + 2 * pad} / ${Math.max(1, b.h) + 2 * pad}` }} preserveAspectRatio="xMidYMid meet" aria-hidden>
                  {boxes.map((x) => (
                    <rect key={x.id} x={x.x} y={x.y} width={x.w} height={x.h} rx={Math.min(x.w, x.h) / 6} style={{ '--tone': x.tone } as CSSProperties} data-it={x === it || undefined} />
                  ))}
                  <rect className={styles.ring} x={it.x - pad} y={it.y - pad} width={it.w + 2 * pad} height={it.h + 2 * pad} rx={Math.min(it.w, it.h) / 6 + pad} style={{ '--tone': it.tone } as CSSProperties} />
                </svg>
              </button>
            )
          )}
          {onShow && (
            <div className={styles.go}>
              <Button onClick={onShow}>show it on the canvas</Button>
            </div>
          )}
        </section>
      )}
      {/* A channel is on nothing: what it is instead, from what's said in it. */}
      {channel && thread && (
        <section>
          <Rule as="div" className={styles.rule} name="CHANNEL" />
          <p className={styles.big}># {thread.targetId}</p>
          <dl className={styles.facts}>
            <Label as="div">messages</Label>
            <dd>{thread.count}</dd>
            {first && (
              <>
                <Label as="div">started</Label>
                <dd>
                  {new Date(first.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} by {first.uid === me ? 'you' : firstName(first.name)}
                </dd>
              </>
            )}
            <Label as="div">last</Label>
            <dd>{ago(thread.lastAt)}</dd>
          </dl>
        </section>
      )}
      {people.length > 0 && (
        <section>
          <Rule as="div" className={styles.rule} name="IN IT" count={people.length} countAt="end" />
          <ul className={styles.people}>
            {people.map(([uid, name]) => {
              const here = uid === me ? 'here' : peers.find((p) => p.uid === uid)
              return (
                <li key={uid} className={styles.person}>
                  <Avatar size="sm" name={name} color={colorOf(uid)} />
                  <span className={styles.name}>{uid === me ? 'You' : name}</span>
                  <span className={styles.here}>{here === 'here' ? 'here' : here ? (here.away ? 'away' : 'here') : ''}</span>
                </li>
              )
            })}
          </ul>
        </section>
      )}
    </aside>
  )
}
