// Comment threads (D-159, D-165–D-171; on the canvas and in planes, D-192; on components only, D-193). A thread is on a
// plane, a card or a piece of text, started from its right-click menu; its chip sits under the component's bottom-right
// corner like a plane's console, at the screen's own size: the comment mark and a count (D-167), magenta when someone
// wrote in it since you last read it, `@` when they mentioned you (D-166). Clicking it opens the conversation in Talk
// (ThreadInbox.tsx), nothing on the canvas itself (D-199). Enter sends, shift+Enter a new line, `@` suggests the
// workspace's people; resolve or reopen. Only a message's writer edits or deletes it. Resolved threads leave the canvas.
// Anyone in the workspace comments, viewers too. A `NEW` line stands over the first message you hadn't read when it
// opened; across days, each day's name and the clock instead of how long ago.
import { Fragment, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react'
import type { WithId } from '../../../data/hooks'
import { firebase } from '../../../data/firebase'
import { TALK_BEFORE_MAX } from '../../../model/limits'
import { askAgentInTalk } from '../../../state/askAgent'
import { MESSAGE_MAX, type Member, type Thread, type ThreadMessage } from '../../../data/model'
import {
  deleteMessage,
  deleteThread,
  editMessage,
  markSeen,
  reply,
  setResolved,
  startThread,
  useMessages,
  useReads,
  type NewThread,
} from '../../../data/threads'
import { isNew } from '../../../model/talk'
import { useHistory } from '../../../data/history'
import { useWorkspaceMembers } from '../../../data/workspaces'
import { useWs, WorkspaceContext } from '../canvas/context'
import { isOnPlane, type Card } from '../../../data/cards'
import { ago } from '../../../ui/foundation/ago'
import { useEscapeLayer } from '../../../ui/foundation/useEscapeLayer'
import { usePromptPick } from '../../../ui/foundation/usePromptPick'
import { useStickToBottom } from '../../../ui/foundation/useStickToBottom'
import { STICK_PX } from '../../../ui/foundation/feel'
import { Button } from '../../../ui/primitives/Button'
import { ButtonGroup } from '../../../ui/primitives/ButtonGroup'
import { CARD_TONE } from '../../../ui/foundation/cardTone'
import { cardRefsForEditing, withCardRefs } from '../../../model/cardRefs'
import { HazardConfirm } from '../../../ui/patterns/HazardConfirm'
import { Field } from '../../../ui/primitives/Field'
import { Soft } from '../../../ui/primitives/Soft'
import { PromptList } from '../../../ui/patterns/PromptList'
import { PromptField } from '../../../ui/primitives/PromptField'
import styles from './Threads.module.css'
import { CheckIcon, CommentIcon, DeleteIcon, EditIcon, ListIcon, SendIcon, TargetIcon } from '../../../ui/icons/icons'
import { nameLetters, plural } from '../../../model/words'
import { Avatar } from '../../../ui/primitives/Avatar'
import { Label } from '../../../ui/primitives/Label'
import { Rule } from '../../../ui/primitives/Rule'
import { presenceColor, usePresence } from '../../../data/presence'
import { useThemeAccent } from '../../../state/theme'
import { CardFace } from '../cards/CardFace'
import { TypeBadge } from '../cards/TypeBadge'
import { typeWord } from '../../../model/cardTypes'
import { PartView } from '../../../ui/patterns/PartView'
import { pinsPart } from '../documents/documents.parts'

// Talk's own store (which thread is open, the list, the pins) lives in threadView.ts, apart from this big file, so the
// places' store can read it without an import cycle (D-422).
import { closeThread, openThread, startComment, toggleInbox, toggleThreadPins, useThreadView } from './threadView'
export { closeThread, openThread, startComment, toggleInbox, toggleThreadPins, useThreadView }

// Without Firebase (the onboarding's demo realm) the scene's made-up you, else nobody.
export const myUid = () => firebase?.auth.currentUser?.uid ?? ''

// What a thread is on, apart (D-398): its kind (`feature`, `plane`, `task`), its name, its colour (a card's or a
// piece's; none: quiet), and whether it's gone.
export type ThreadThing = { kind: string; name: string; tone?: string; gone?: boolean }

// A person's colour in the threads (D-398): the one they have here now (D-067), else their own (as the workspaces page
// names them, D-390), in the theme's shade.
export function usePersonColor() {
  const peers = usePresence((s) => s.peers)
  const mine = usePresence((s) => s.myColor)
  const accent = useThemeAccent()
  const me = myUid()
  return (uid: string) => accent((uid === me ? mine : peers.find((p) => p.uid === uid)?.color) ?? presenceColor(uid))
}

// What's said of a conversation whose thing isn't there: a pin's item may only be taken back by its author (D-521).
export const goneWords = (t: Pick<Thread, 'on'> | null | undefined) => (t?.on === 'media' ? 'what it was on was deleted, or isn’t shared now' : 'what it was on was deleted')

// What a conversation is on, as a glyph (D-435): its name's first letters in its kind's colour; a channel's in a circle.
export function ThreadGlyph({ thing, channel }: { thing: ThreadThing; channel?: boolean }) {
  return (
    <span className={styles.glyph} data-channel={channel || undefined} style={thing.tone ? ({ '--tone': thing.tone } as CSSProperties) : undefined} title={channel ? undefined : thing.kind} aria-hidden>
      {nameLetters(thing.name || thing.kind)}
    </span>
  )
}


// Whether a thread is inside a plane: made there, or on a card that's on it, brought from another plane too (D-281).
export const threadIn = (t: Pick<Thread, 'planeId' | 'on' | 'targetId'>, plane: string, cards: Pick<Card, 'id' | 'pieceId' | 'planes'>[]) => {
  if (t.planeId === plane) return true
  const c = t.on === 'card' ? cards.find((x) => x.id === t.targetId) : undefined
  return !!c && isOnPlane(c, plane)
}

// The conversation on a component (D-193): its newest unresolved thread. One at a time: commenting again opens it.
// Looked up in a map made once per threads list, not a filter and sort over every thread per item per draw.
const openByTarget = new WeakMap<readonly WithId<Thread>[], Map<string, WithId<Thread>>>()
function threadsByTarget(threads: readonly WithId<Thread>[]) {
  let m = openByTarget.get(threads)
  if (!m) {
    m = new Map()
    for (const t of threads) {
      // Pins (D-521) are many to one item: their own list (model/pins.ts).
      if (t.resolved || t.on === 'channel' || t.on === 'media') continue
      const had = m.get(t.targetId)
      if (!had || t.lastAt > had.lastAt) m.set(t.targetId, t)
    }
    openByTarget.set(threads, m)
  }
  return m
}
export const threadOn = (threads: readonly WithId<Thread>[], id: string) => threadsByTarget(threads).get(id) ?? null

// A component's own thread, read so the component draws again only when that thread changes, not on every message
// anywhere in the workspace (D-287); null while `id` is null (not live).
export function useThreadOn(id: string | null): WithId<Thread> | null {
  const store = useContext(WorkspaceContext)
  if (!store) throw new Error('useThreadOn() outside a workspace route')
  const get = useCallback(() => (id ? threadOn(store.get().threads, id) : null), [store, id])
  return useSyncExternalStore(store.subscribe, get, get)
}

// A component's comments (D-193): under its bottom-right corner, set like a plane's console, at the screen's size: the
// comment mark and how many messages, magenta when someone wrote since you last read it, `@` when they mentioned you.
// A click opens its thread in the threads panel (D-199). `c` hides them.
export function ThreadChip({ wid, thread, zoom }: { wid: string; thread: WithId<Thread> | null; zoom: number }) {
  const show = useThreadView((s) => s.show)
  // Only a component with a thread reads what you've seen: a read mark draws its chips, not every card's.
  return thread && show ? <ChipOf wid={wid} thread={thread} zoom={zoom} /> : null
}

function ChipOf({ wid, thread, zoom }: { wid: string; thread: WithId<Thread>; zoom: number }) {
  const openId = useThreadView((s) => s.openId)
  const me = myUid()
  const seen = useReads(wid, me || null).data?.seen
  const fresh = isNew(thread, seen, thread.id, me)
  const mentioned = fresh && !!thread.mentions?.includes(me)
  return (
    <span className={styles.chipAt} data-screen-sized style={{ transform: `scale(${1 / zoom})` }}>
      <button /* kit-ok: a thread's chip on the canvas, under its component's corner (D-192) */
        className={styles.chip}
        data-open={thread.id === openId || undefined}
        data-new={fresh || undefined}
        title={`${plural(thread.count, 'message')}${fresh ? ', new for you' : ''}`}
        aria-label={`Comments, ${thread.count}${fresh ? ', new' : ''}`}
        onPointerDown={(e) => e.stopPropagation()}
        onDoubleClick={(e) => e.stopPropagation()}
        onClick={() => (thread.id === openId ? closeThread() : openThread(thread.id))}
      >
        {mentioned ? <span className={styles.mark}>@</span> : <span className={styles.icon}><CommentIcon /></span>}
        {thread.count}
      </button>
    </span>
  )
}

// `@` in a field (D-166): the word being typed after it, if the caret is right after it.
const MENTION_AT = /(^|\s)@([\p{L}\p{N}._ -]{0,30})$/u
// Your agent, among the people `@` offers (D-535): it is asked in your browser and never written down as mentioned.
const AGENT = { id: 'agent', name: 'agent', email: 'yours: answers you first' } as WithId<Member>
const AGENT_AT = /(^|\s)@agent\b/i
// `#` in a field (D-436): a card's name being typed after it.
// A message split round its cards: text, id, name, text… (CARD_REF's two groups).
const CARD_SPLIT = /\[\[([A-Za-z0-9_-]{1,40})\|([^\]\n]{0,200})\]\]/
const CARD_AT = /(^|\s)#([^\n#@]{0,40})$/u
const pickedIn = (text: string, picked: Map<string, string>) => [...picked].filter(([, name]) => text.includes(`@${name}`)).map(([uid]) => uid)

// A day's name over its messages (D-405): today, yesterday, else the month and the weekday (the day's number is the
// rule's own, magenta); the clock for a message's time once a thread runs over days.
const DAY_MS = 24 * 60 * 60 * 1000
const dayStart = (t: number) => new Date(t).setHours(0, 0, 0, 0)
function dayName(t: number) {
  const gone = Math.round((dayStart(Date.now()) - dayStart(t)) / DAY_MS)
  if (gone === 0) return 'TODAY'
  if (gone === 1) return 'YESTERDAY'
  const d = new Date(t)
  return `${d.toLocaleDateString('en-GB', { month: 'short' })} · ${d.toLocaleDateString('en-GB', { weekday: 'short' })}`.toUpperCase()
}
// An older day's number, which leads its rule; today and yesterday have none.
const dayNumber = (t: number) => (Math.round((dayStart(Date.now()) - dayStart(t)) / DAY_MS) > 1 ? new Date(t).getDate() : undefined)
const clock = (t: number) => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

type PanelProps = {
  wid: string
  thread: WithId<Thread> | null
  draft: NewThread | null
  title: string
  thing: ThreadThing
  isOwner: boolean
  // Where it is (its plane), and what shows it there (into its plane if need be).
  where?: string
  onShow?: () => void
  // Talk as the page (D-435, D-457): the conversation is the page's one reading column. Its head, its lines and its
  // prompt stand on one grid (a mark, then words): the thing's glyph, the writers' circles, the prompt's `>`.
  wide?: boolean
  // On a narrow page the list has no room beside it: a way back to it, in the head.
  onList?: () => void
  // A card named in a message pressed (D-436): shown where it is.
  onCard?: (id: string) => void
}

// A conversation (D-435): its head the thing it's on (its kind a badge, its name, where; a press goes there) with its
// tools at the right; its messages lines down the left, who, when, what, a run of one writer's under one name; the prompt
// a round well at its foot.
export function ThreadPanel({ wid, thread, draft, title, thing, isOwner, where, onShow, wide = false, onCard, onList }: PanelProps) {
  const channel = (thread?.on ?? draft?.on) === 'channel'
  const pin = (thread ?? draft)?.pin
  const messages = useMessages(wid, thread?.id ?? null)
  const members = useWorkspaceMembers(wid, useWs().workspace.memberIds)
  const reads = useReads(wid, myUid() || null).data
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  // Deleting a conversation isn't the workspace's undo's: it asks first.
  const [deleting, setDeleting] = useState(false)
  const [editing, setEditing] = useState<{ id: string; text: string } | null>(null)
  // People picked from `@` while typing: uid → name.
  const picked = useRef(new Map<string, string>())
  // What's being picked after the caret: a person (`@`) or a card (`#`, D-436).
  const [suggest, setSuggest] = useState<{ q: string; at: number; card?: boolean } | null>(null)
  // Cards picked while typing: id → name, `#Name` in the field until it's sent.
  const pickedCards = useRef(new Map<string, string>())
  const field = useRef<HTMLTextAreaElement>(null)
  const list = useRef<HTMLOListElement>(null)
  const me = myUid()
  const colorOf = usePersonColor()

  // The reply field takes the keys as it opens.
  useEffect(() => {
    let frames = 10
    const go = () => {
      if (field.current?.isConnected) field.current.focus({ preventScroll: true })
      else if (frames-- > 0) requestAnimationFrame(go)
    }
    go()
  }, [thread?.id])
  // What you had read when it opened: the first message someone else wrote after it has the `NEW` line over it (D-405).
  const seenAtOpen = useRef<{ id: string; at: number } | null>(null)
  if (thread && reads && seenAtOpen.current?.id !== thread.id) seenAtOpen.current = { id: thread.id, at: reads.seen?.[thread.id] ?? 0 }
  const seenAt = thread && seenAtOpen.current?.id === thread.id ? seenAtOpen.current.at : null
  const firstNew = seenAt ? messages.data.find((m) => m.createdAt > seenAt && m.uid !== me)?.id : undefined
  // Over more than one day: each day's rule, and the clock (D-405).
  const days = messages.data.length > 0 && dayStart(messages.data[0].createdAt) !== dayStart(messages.data[messages.data.length - 1].createdAt)
  // The newest message in view, unless you scrolled up to read (then a new one doesn't pull you down); another thread
  // opens at its newest.
  const stick = useStickToBottom(list, [messages.data.length], thread?.id)
  // The lines stand on the prompt: when their box changes (the window, the prompt growing a line, a font arriving)
  // the newest stays in view, unless you had scrolled up.
  const atFoot = useRef(true)
  useEffect(() => {
    const node = list.current
    if (!node) return
    const seen = new ResizeObserver(() => atFoot.current && (node.scrollTop = node.scrollHeight))
    seen.observe(node)
    return () => seen.disconnect()
  }, [thread?.id])
  // Open is read: what's in it now counts as seen (D-166).
  useEffect(() => {
    if (thread && (reads?.seen?.[thread.id] ?? 0) < thread.lastAt) void markSeen(wid, thread.id, thread.lastAt)
  }, [wid, thread, reads])
  // Escape closes it (the suggestions first, in the field): the one Escape stack (D-359); the list, if open, stays (D-199).
  const box = useRef<HTMLDivElement>(null)
  useEscapeLayer(closeThread, { on: !suggest, root: box })

  const names = useMemo(() => members.map((m) => m.name).filter(Boolean), [members])
  const matches = useMemo(() => {
    if (!suggest || suggest.card) return []
    const q = suggest.q.trim().toLowerCase()
    const agent = 'agent'.startsWith(q) ? [AGENT] : []
    return [...agent, ...members].filter((m) => m.id !== me && (!q || m.name.toLowerCase().split(/\s+/).some((w) => w.startsWith(q)) || m.name.toLowerCase().startsWith(q))).slice(0, 6)
  }, [suggest, members, me])
  // The workspace's cards whose name has what's typed after `#` (D-436), the ones starting with it first.
  const { cards, pieces, documents } = useWs()
  const cardMatches = useMemo(() => {
    if (!suggest?.card) return []
    const q = suggest.q.trim().toLowerCase()
    const named = cards.filter((c) => c.title.trim() && c.title.toLowerCase().includes(q))
    return [...named.filter((c) => c.title.toLowerCase().startsWith(q)), ...named.filter((c) => !c.title.toLowerCase().startsWith(q))].slice(0, 8)
  }, [suggest, cards])

  const fail = (e: unknown) => useHistory.getState().say(`Couldn't save the comment: ${(e as Error).message}`)
  const send = async () => {
    const body = text.trim()
    if (!body || busy) return
    setBusy(true)
    try {
      const mentions = pickedIn(body, picked.current)
      const said = withCardRefs(body, pickedCards.current)
      const before = messages.data.map((m) => `${m.name}: ${m.text}`).join('\n').slice(-TALK_BEFORE_MAX)
      const at = thread ? (await reply(wid, thread.id, said, mentions), thread.id) : draft ? await startThread(wid, draft, said, mentions) : null
      if (!thread && at) openThread(at)
      // `@agent` (D-535): your own agent answers you, and you send its answer here or not.
      const asked = AGENT_AT.test(body) && said.replace(AGENT_AT, ' ').trim()
      if (asked && at) askAgentInTalk({ thread: at, name: channel ? `#${thing.name.replace(/^#\s*/, '')}` : thing.name || 'this conversation', text: asked, before, ...((thread ?? draft)!.on === 'card' ? { card: (thread ?? draft)!.targetId } : {}) })
      setText('')
      stick.toBottom()
      picked.current.clear()
      pickedCards.current.clear()
      if (field.current) field.current.style.height = ''
    } catch (e) {
      fail(e)
    } finally {
      setBusy(false)
    }
  }
  const saveEdit = () => {
    if (!thread || !editing) return
    const body = editing.text.trim()
    const old = messages.data.find((m) => m.id === editing.id)
    // Mentions kept as long as their `@Name` is still there.
    const kept = (old?.mentions ?? []).filter((uid) => {
      const name = members.find((m) => m.id === uid)?.name
      return name && body.includes(`@${name}`)
    })
    if (body) editMessage(wid, thread.id, editing.id, withCardRefs(body, pickedCards.current), [...kept, ...pickedIn(body, picked.current)]).catch(fail)
    setEditing(null)
  }

  // Typing: is the caret right after an `@word`?
  const onType = (value: string, caret: number) => {
    setText(value)
    const before = value.slice(0, caret)
    const m = MENTION_AT.exec(before)
    const c = !m && CARD_AT.exec(before)
    setSuggest(m ? { q: m[2], at: caret - m[2].length - 1 } : c ? { q: c[2], at: caret - c[2].length - 1, card: true } : null)
  }
  // An edit starts with the caret after the words, where more is added.
  const caretToEnd = () =>
    requestAnimationFrame(() => {
      const f = box.current?.querySelector<HTMLTextAreaElement>(`.${CSS.escape(styles.editField)} textarea, textarea.${CSS.escape(styles.editField)}`)
      f?.setSelectionRange(f.value.length, f.value.length)
    })
  const pickCard = (c: Card) => {
    if (!suggest) return
    const caret = field.current?.selectionStart ?? text.length
    const name = c.title.trim()
    pickedCards.current.set(c.id, name)
    setText(`${text.slice(0, suggest.at)}#${name} ${text.slice(caret)}`)
    setSuggest(null)
    requestAnimationFrame(() => {
      const at = suggest.at + name.length + 2
      field.current?.focus()
      field.current?.setSelectionRange(at, at)
    })
  }
  const pick = (m: WithId<Member>) => {
    if (!suggest) return
    const caret = field.current?.selectionStart ?? text.length
    const next = `${text.slice(0, suggest.at)}@${m.name} ${text.slice(caret)}`
    if (m !== AGENT) picked.current.set(m.id, m.name)
    setText(next)
    setSuggest(null)
    requestAnimationFrame(() => {
      const at = suggest.at + m.name.length + 2
      field.current?.focus()
      field.current?.setSelectionRange(at, at)
    })
  }
  // The `@` list's keys (usePromptPick): its first row again as each key is typed.
  const mention = usePromptPick(matches, !!suggest && !suggest.card, { pick, close: () => setSuggest(null), reset: suggest })
  const cardPick = usePromptPick(cardMatches, !!suggest?.card, { pick: pickCard, close: () => setSuggest(null), reset: suggest })
  const pinnedOn = pin && documents.find((d) => d.id === (thread ?? draft)!.targetId)
  const toIt = where === 'Docs' ? 'show it in Docs' : 'show it on the canvas'
  const planeName = (c: Card) => pieces.find((p) => p.id === c.pieceId)?.name || 'a plane'

  const resolved = !!thread?.resolved
  // Owners, or whoever wrote the one message left (D-166; firestore.rules says the same).
  const mayDeleteThread = !!thread && (isOwner || (thread.count <= 1 && (thread.uid === me || thread.lastUid === me)))

  // A message's words: people named (`@`), cards named as their badge and name (D-436), a press showing the card; a card
  // that's gone, its old name struck.
  const said = (text: string) =>
    text.split(CARD_SPLIT).map((part, i) => {
      if (i % 3 === 1) {
        const c = cards.find((x) => x.id === part)
        const was = text.split(CARD_SPLIT)[i + 1]
        return c ? (
          <button /* kit-ok: a card named in a message, which shows it on the canvas */ key={i} type="button" className={styles.cardRef} style={{ '--tone': CARD_TONE[c.type] } as CSSProperties} title={`${typeWord(c.type)} on ${planeName(c)} · show it on the canvas`} onClick={() => onCard?.(c.id)}>
            <TypeBadge type={c.type} className={styles.badge} />
            {c.title || was}
          </button>
        ) : (
          <s key={i} className={styles.cardGone} title="this card was deleted">{was}</s>
        )
      }
      if (i % 3 === 2) return null
      return <Fragment key={i}>{withMentions(part, names)}</Fragment>
    })

  const writers = wide ? [...new Map(messages.data.map((m) => [m.uid, m.name]))] : []

  return (
    <div
      ref={box}
      className={styles.panel}
      data-wide={wide || undefined}
      role="dialog" /* kit-ok: a conversation in Talk, docked or in its page, not a Window */
      aria-label={`Thread on ${title}`}
      data-learn="thread"
      data-viewer-ok
      onPointerDown={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
      onContextMenu={(e) => e.stopPropagation()}
    >
      <header className={styles.head} style={wide && thing.tone ? ({ '--tone': thing.tone } as CSSProperties) : undefined}>
        {wide && onList && (
          <Button icon className={styles.back} aria-label="all conversations" title="all conversations" onClick={onList}>
            <ListIcon />
          </Button>
        )}
        {wide && <ThreadGlyph thing={thing} channel={channel} />}
        {/* The thing itself (D-405), its kind a badge (D-414); a press goes there (D-220). A channel (D-416) is on nothing. */}
        <CardFace
          tone={thing.tone}
          tint={!!thing.tone && !wide}
          bare
          flat={wide || channel || !thing.tone}
          button={onShow ? true : undefined}
          label={onShow ? `Go to ${title}` : undefined}
          title={onShow ? toIt : undefined}
          className={styles.thing}
          data-goes={onShow ? true : undefined}
          onClick={onShow}
          onKeyDown={(e) => onShow && (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onShow())}
        >
          <h3 className={styles.title} data-gone={thing.gone || undefined}>
            {resolved ? '✓ ' : ''}
            {thing.gone ? goneWords(thread ?? draft) : thing.name || thing.kind}
          </h3>
          <span className={styles.where}>
            {!channel && (thing.tone && !thing.gone ? <TypeBadge kind={thing.kind} tone={thing.tone} className={styles.badge} /> : <Label>{thing.kind}</Label>)}
            {wide ? (
              // On the page a system line, as a panel's kind is: mono caps.
              <Label className={styles.whereText}>{channel ? (thread ? 'channel · everyone in the workspace' : 'new channel · everyone in the workspace') : where ? `on ${where}` : thread ? '' : 'new conversation'}</Label>
            ) : (
              <span className={styles.whereText}>{channel ? 'everyone in the workspace' : where ? `on ${where}` : thread ? '' : 'new conversation'}</span>
            )}
          </span>
        </CardFace>
        <div className={styles.actions}>
          {/* Who's in it: only while the page has no room to say it beside the conversation (ThreadAside). */}
          {writers.length > 0 && (
            <span className={styles.faces}>
              {writers.slice(0, 5).map(([uid, name]) => (
                <Avatar key={uid} size="sm" name={name} color={colorOf(uid)} />
              ))}
            </span>
          )}
          <ButtonGroup>
            {onShow && (
              <Button icon aria-label={toIt} title={toIt} onClick={onShow}>
                <TargetIcon />
              </Button>
            )}
            {/* A channel is never done: no resolve. */}
            {thread && !channel && (
              <Button icon pressed={resolved} aria-label={resolved ? 'reopen' : 'resolve'} title={resolved ? 'reopen it' : 'resolve it: off the canvas, kept in Talk'} onClick={() => setResolved(wid, thread.id, !resolved).catch(fail)}>
                <CheckIcon />
              </Button>
            )}
            {mayDeleteThread && (
              <Button icon aria-label="delete" title="delete the conversation" onClick={() => setDeleting(true)}>
                <DeleteIcon />
              </Button>
            )}
          </ButtonGroup>
        </div>
      </header>
      {/* A pin (D-521): the picture round its spot, or the moment to play from. */}
      {pin && pinnedOn && <PartView of={pinsPart}>{(m) => <m.PinAbout d={pinnedOn} pin={pin} />}</PartView>}
      {deleting && thread && (
        <HazardConfirm
          title={`delete the conversation on ${title}?`}
          lines={[`${plural(thread.count, 'message')} ${thread.count === 1 ? 'goes' : 'go'}, for everyone.`, "It can't be undone."]}
          confirm="delete"
          onCancel={() => setDeleting(false)}
          onConfirm={() => (setDeleting(false), void deleteThread(wid, thread.id).then(closeThread, fail))}
        />
      )}
      <ol ref={list} className={styles.log} onScroll={(e) => ((atFoot.current = e.currentTarget.scrollHeight - e.currentTarget.scrollTop - e.currentTarget.clientHeight < STICK_PX), stick.onScroll(e))}>
        {!thread && (
          <li className={styles.lead}>
            {draft?.on === 'channel'
              ? `Your first message starts #${draft.targetId}. Everyone in the workspace sees it, viewers too. @ mentions someone.`
              : 'Start a thread here: everyone in the workspace sees it, viewers too. @ mentions someone.'}
          </li>
        )}
        {thread && messages.isLoading && (
          <li>
            <Soft label="loading the thread" lines={[0.3, 0.82, 0.36, 0.6]} />
          </li>
        )}
        {messages.data.map((m: WithId<ThreadMessage>, i) => {
          // One writer's messages in a row are one run: their circle and name once, on top; a new day or the `NEW` line
          // starts another.
          const before = messages.data[i - 1]
          const newDay = days && (!before || dayStart(before.createdAt) !== dayStart(m.createdAt))
          const follows = before?.uid === m.uid && !newDay && m.id !== firstNew
          return (
            <Fragment key={m.id}>
              {/* On the page the house's rule (a name, then its line; an older day's number leads it, magenta). */}
              {newDay && (wide ? <li className={styles.rule}><Rule as="div" n={dayNumber(m.createdAt)} name={dayName(m.createdAt)} /></li> : <li className={styles.day}><Label>{dayName(m.createdAt)}</Label></li>)}
              {m.id === firstNew &&
                (wide ? (
                  <li className={styles.rule}>
                    <Rule as="div" className={styles.fresh} name="NEW" />
                  </li>
                ) : (
                  <li className={styles.newLine}>
                    <Label>new</Label>
                  </li>
                ))}
              <li className={styles.msg} data-mine={m.uid === me || undefined} data-follows={follows || undefined}>
                {follows ? (
                  <span className={styles.gutter} aria-hidden>
                    {clock(m.createdAt)}
                  </span>
                ) : (
                  <Avatar size="hud" name={m.name} color={colorOf(m.uid)} className={styles.face} />
                )}
                <div className={styles.said}>
                  {!follows && (
                    <div className={styles.who}>
                      <span className={styles.name} style={{ color: colorOf(m.uid) }}>
                        {m.uid === me ? 'You' : m.name}
                      </span>
                      <span className={styles.when} title={new Date(m.createdAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}>
                        {days ? clock(m.createdAt) : ago(m.createdAt)}
                        {m.editedAt && ' · edited'}
                      </span>
                    </div>
                  )}
                  {editing?.id === m.id ? (
                    <Field
                      multiline
                      rows={1}
                      className={styles.editField}
                      value={editing.text}
                      maxLength={MESSAGE_MAX}
                      autoFocus
                      label="Edit your message"
                      onChange={(v) => setEditing({ id: m.id, text: v })}
                      onBlur={saveEdit}
                      onKeyDown={(e) => {
                        e.stopPropagation()
                        if (e.key === 'Enter' && !e.shiftKey) (e.preventDefault(), saveEdit())
                        if (e.key === 'Escape') setEditing(null)
                      }}
                    />
                  ) : (
                    <div className={styles.text}>{said(m.text)}</div>
                  )}
                </div>
                {/* Only its writer edits or deletes a message (D-166): over its line's end while pointed at. */}
                {m.uid === me && editing?.id !== m.id && (
                  <ButtonGroup className={styles.tools}>
                    <Button icon aria-label="edit" title="edit" onClick={() => { const r = cardRefsForEditing(m.text); r.picked.forEach((n, id) => pickedCards.current.set(id, n)); setEditing({ id: m.id, text: r.text }); caretToEnd() }}>
                      <EditIcon />
                    </Button>
                    <Button
                      icon
                      tone="danger"
                      aria-label="delete this message"
                      title="delete"
                      onClick={() => thread && deleteMessage(wid, thread.id, m.id, messages.data.length === 1).then(() => messages.data.length === 1 && closeThread(), fail)}
                    >
                      <DeleteIcon />
                    </Button>
                  </ButtonGroup>
                )}
              </li>
            </Fragment>
          )
        })}
      </ol>
      {!resolved && (
        <form
          className={styles.composer}
          onSubmit={(e) => {
            e.preventDefault()
            void send()
          }}
        >
          {/* `@` suggests the workspace's people (D-166). */}
          {suggest?.card && (
            <div className={styles.suggest} onPointerDown={(e) => e.preventDefault()}>
              <PromptList
                role="listbox"
                label="Name a card"
                entries={cardMatches.map((c) => ({ key: c.id, label: <span className={styles.cardPick}><TypeBadge type={c.type} className={styles.badge} />{c.title}</span>, words: c.title, hint: planeName(c), onSelect: () => pickCard(c) }))}
                picked={cardMatches[cardPick.at]?.id ?? null}
                q=""
                empty={suggest.q.trim() ? 'no card by that name' : 'type a card’s name'}
                onPick={(i) => i.onSelect({ shift: false, alt: false })}
                onPoint={(k) => cardPick.setAt(Math.max(0, cardMatches.findIndex((c) => c.id === k)))}
                idOf={(k) => `card-${k}`}
              />
            </div>
          )}
          {suggest && matches.length > 0 && (
            <div className={styles.suggest} onPointerDown={(e) => e.preventDefault()}>
              <PromptList
                role="listbox"
                label="Mention someone"
                entries={matches.map((m) => ({ key: m.id, label: `@${m.name}`, hint: m.email || undefined, onSelect: () => pick(m) }))}
                picked={matches[mention.at]?.id ?? null}
                q=""
                onPick={(i) => i.onSelect({ shift: false, alt: false })}
                onPoint={(k) => mention.setAt(Math.max(0, matches.findIndex((m) => m.id === k)))}
                idOf={(k) => `mention-${k}`}
              />
            </div>
          )}
          {/* A round well with `send` in it (D-398). */}
          <PromptField
            ref={field}
            className={styles.well}
            multiline
            value={text}
            maxLength={MESSAGE_MAX}
            sign={wide ? <span className={styles.sign}>&gt;</span> : undefined}
            placeholder={thread && !channel ? 'reply' : 'say something'}
            label={thread ? 'Reply' : 'First message'}
            onChange={(v) => onType(v, field.current?.selectionStart ?? v.length)}
            // Enter sends, unless it's picking a mention (the keys below take it).
            onSubmit={() => !(suggest && (suggest.card ? cardMatches.length : matches.length)) && void send()}
            onKeyDown={(e) => {
              if (suggest?.card ? cardPick.onKey(e) : mention.onKey(e)) return
              if (e.key === 'Escape') closeThread()
            }}
          >
            <Button icon type="submit" tone="primary" className={styles.send} disabled={!text.trim()} working={busy} aria-label="send" title="send (↵)">
              <SendIcon />
            </Button>
          </PromptField>
        </form>
      )}
      {/* Resolved: nothing more is said in it until it's reopened. On the page that's said where the prompt would be. */}
      {resolved && wide && thread && (
        <p className={styles.closed}>
          <Label>resolved</Label>
          <span>Off the canvas, kept here. Reopen it to say more.</span>
          <Button onClick={() => setResolved(wid, thread.id, false).catch(fail)}>reopen</Button>
        </p>
      )}
    </div>
  )
}

// `@Full Name` of someone in the workspace, or any `@word`, stands out (D-166).
function withMentions(text: string, names: string[]) {
  const known = [...names].sort((a, b) => b.length - a.length).map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  const re = new RegExp(`(${known.map((n) => `@${n}`).concat('@[\\p{L}\\p{N}_.-]+').join('|')})`, 'u')
  return text.split(re).map((part, i) =>
    i % 2 === 1 ? (
      <span key={i} className={styles.at}>
        {part}
      </span>
    ) : (
      part
    ),
  )
}
