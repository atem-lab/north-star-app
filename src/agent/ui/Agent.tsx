// The agent (S14, D-312; D-535, docs/specs/agent-live.md): an orb that lives on the page and, beside it, never round it, its
// panel. Reached by pressing the orb, ⌘J, `/` when nothing has the keyboard, dropping the orb on a card or on the cards
// picked together, a double-click on an empty spot, and its page from the spine. While it works the panel folds to the
// one line it says; the answer brings it back. This file is what is always there: the orb, the ways in, the address and
// the marks; the panel and the page come when first opened (agent.parts.ts). Where things stand is agentPlace.ts'.
import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useAuth } from '../../data/auth'
import { setPresenceAgent } from '../../data/presence'
import { whenWhole } from '../../state/whole'
import { onAskAgent } from '../../state/askAgent'
import { DUR } from '../../ui/foundation/motionTokens'
import { DRAG_PX } from '../../ui/foundation/feel'
import { keysTaken } from '../../ui/foundation/focus'
import { useRightColumn } from '../../ui/foundation/rightColumn'
import { useCanvasView } from '../../views/workspace/canvas/viewStore'
import { useWs } from '../../views/workspace/canvas/context'
import { useDocUi } from '../../views/workspace/documents/Documents'
import { usePlace } from '../../views/workspace/places/placeStore'
import { agentPanel } from '../agent.parts'
import { numbered } from '../answer'
import { agentActions, namedOfShort, useAgent, type Entry } from './agentStore'
import { AgentCorner } from './AgentCorner'
import { CardEyes } from './CardEyes'
import { AgentGhost } from './AgentGhost'
import { closeAgent, openAgent } from './agentKeys'
import { useAgentPlace, useAgentPlaced } from './agentPlace'
import { PreviewMarks } from './PreviewMarks'
import styles from './AgentLayer.module.css'

// The agent in the address (D-437): `?agent=open` while its panel is up, `?agent=full` as its page, so a reload or a link
// brings it back. Read once on arriving (after the chat is attached, which closes it); then the store leads and the
// address follows, in place, put back when something else writes the address (a focus, another canvas).
function useAgentAddress(wid: string, uid: string | undefined) {
  const [params, setParams] = useSearchParams()
  const mode = useAgent((s) => s.mode)
  const arrived = useRef<string | null>(null)
  useEffect(() => {
    // Once the person is known: the chat is attached again then, which would close it. Again on a remount (the attach
    // that comes with it closes it too).
    if (!uid) return
    const a = new URLSearchParams(window.location.search).get('agent')
    if (a !== 'open' && a !== 'full') return void (arrived.current = wid)
    // On the next frame: after every effect of this mount (the attach and the page's own ends) has run. Only then is the
    // address the store's to write: before, the closed panel would take its key away unread.
    const raf = requestAnimationFrame(() => {
      arrived.current = wid
      agentActions.full(a === 'full')
    })
    return () => cancelAnimationFrame(raf)
  }, [wid, uid])
  useEffect(() => {
    if (arrived.current !== wid) return
    const want = mode === 'closed' ? null : mode === 'full' ? 'full' : 'open'
    // From the router's address, which is the window's in the app; the demo's stage has a router of its own (a flow's
    // focus was lost when this read the window's, D-455).
    const q = new URLSearchParams(params)
    if (q.get('agent') === want) return
    if (want) q.set('agent', want)
    else q.delete('agent')
    setParams(q, { replace: true })
  }, [wid, mode, params, setParams])
}

// The agent's draft read beside it (D-381, D-382) lasts while its preview does: discarded, revised past it, or unticked,
// the page closes (an apply goes on to the document made, agentStore's accept).
function useDraftFollows() {
  const entries = useAgent((s) => s.chat.entries)
  const draft = useDocUi((s) => s.draft)
  useEffect(() => {
    if (!draft) return
    const live = [...entries].reverse().find((e): e is Extract<Entry, { kind: 'changes' }> => e.kind === 'changes' && (e.state === 'pending' || e.state === 'applying'))
    const item = live?.items.find((i) => i.id === draft.item && i.on)
    if (!item) useDocUi.setState({ draft: null, beside: false })
  }, [entries, draft])
}

// A card pressed while the person writes to the agent: it's what they mean, so it joins what the words are about, and
// neither opens its panel nor takes the keyboard. With the keyboard anywhere else a press is the card's, as ever.
function usePointing(on: boolean) {
  useEffect(() => {
    if (!on) return
    let from: { id: string; x: number; y: number } | null = null
    let off = () => {}
    const down = (e: PointerEvent) => {
      off()
      const card = (e.target as Element | null)?.closest?.('[data-target^="card:"]')
      const writing = !!document.activeElement?.closest('[data-agent-input]')
      if (!card || !writing || e.button !== 0 || e.shiftKey || card.closest('[data-agent]')) return void (from = null)
      from = { id: card.getAttribute('data-target')!.slice(5), x: e.clientX, y: e.clientY }
      const was = useCanvasView.getState()
      // Selected by the press, before anything is drawn: put back as it was.
      off = useCanvasView.subscribe((s) => {
        if (s.cardSelected === was.cardSelected && s.cardMulti === was.cardMulti) return
        useCanvasView.setState({ cardSelected: was.cardSelected, cardMulti: was.cardMulti })
      })
    }
    const up = (e: PointerEvent) => {
      const f = from
      from = null
      // After the click that follows, which may select it too.
      setTimeout(() => off(), 0)
      if (!f || Math.hypot(e.clientX - f.x, e.clientY - f.y) >= DRAG_PX) return
      agentActions.point(f.id)
      requestAnimationFrame(() => document.querySelector<HTMLElement>('[data-agent-input]')?.focus({ preventScroll: true }))
    }
    document.addEventListener('pointerdown', down, true) // kit-ok: heard before the card's own press, to know the agent had the keyboard
    document.addEventListener('pointerup', up, true) // kit-ok: the same press let go
    return () => {
      off()
      document.removeEventListener('pointerdown', down, true)
      document.removeEventListener('pointerup', up, true)
    }
  }, [on])
}

export function Agent() {
  const { user } = useAuth()
  const wid = useWs().wid
  const mode = useAgent((s) => s.mode)
  useDraftFollows()

  useEffect(() => {
    agentActions.attach(wid, user ? { uid: user.id, ...(user.name || user.email ? { name: (user.name || user.email)! } : {}) } : null)
  }, [wid, user])
  // After the attach (it closes the agent), so what the address says opens it.
  useAgentAddress(wid, user?.id)
  useEffect(() => () => agentActions.detach(), [])
  useEffect(
    () =>
      onAskAgent((a) => {
        if ('text' in a) return agentActions.send(a.text)
        if ('talk' in a) return agentActions.askInTalk(a.talk)
        agentActions.askAt(a.spot)
      }),
    [],
  )
  // Its panel's code asked for once the workspace is whole.
  useEffect(() => void whenWhole().then(agentPanel.ahead), [])

  // A thing opened from its page (a card named in an answer, a document read) is seen on the canvas: beside it again.
  const front = useRightColumn((s) => s.front)
  useEffect(() => void (front && useAgent.getState().mode === 'full' && agentActions.full(false)), [front])

  // Talk, Tasks or Docs opened: its page gives them the room.
  const open = usePlace((s) => s.open)
  const was = useRef(open)
  useEffect(() => {
    if (open && open !== was.current && useAgent.getState().mode === 'full') agentActions.close()
    was.current = open
  }, [open])

  // ⌘J opens or closes it from anywhere; `/` opens it when nothing has the keyboard. On Windows and Linux it's Ctrl+J,
  // which inside a workspace takes over the browser's own Ctrl+J (Downloads); Settings → the agent says so.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey
      if (mod && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'j') {
        e.preventDefault()
        if (useAgent.getState().mode === 'closed') openAgent()
        else closeAgent()
        return
      }
      // Not while a list, menu or right-click menu is open (it may take `/` itself), nor when someone handled it.
      const listOpen = !!document.querySelector('[role="listbox"], [role="menu"]')
      if (e.key === '/' && !mod && !e.altKey && !e.defaultPrevented && !listOpen && !keysTaken(e.target) && useAgent.getState().mode === 'closed') {
        e.preventDefault()
        openAgent()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  usePointing(mode === 'box')

  // The others see on which card it is at work for this person (D-535).
  const at = useAgent((s) => (s.chat.wf.phase !== 'running' ? null : s.touch && s.touch.kind !== 'ui' ? s.touch.id : s.by && 'cards' in s.by ? s.by.cards[0] : '-'))
  const cards = useWs().cards
  const card = at && at !== '-' && !cards.some((c) => c.id === at) ? '-' : at
  useEffect(() => setPresenceAgent(card ?? null), [card])

  // Another job was queued: it starts once nothing runs, waits for a yes or is left halfway.
  const free = useAgent((s) => s.queue.length > 0 && ['idle', 'applied', 'discarded'].includes(s.chat.wf.phase) && (!s.chat.job || s.chat.job.status === 'done'))
  useEffect(() => {
    if (!free) return
    const t = setTimeout(agentActions.nextInLine, DUR.slow)
    return () => clearTimeout(t)
  }, [free])

  if (!user) return null
  return <Stand />
}

// The panel's code, once it's asked for; a fetch that failed is tried again on the next press.
function usePanel(open: boolean) {
  const [code, setCode] = useState(() => agentPanel.now())
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (!open || code) return
    let on = true
    setFailed(false)
    agentPanel.load().then(
      (m) => on && setCode(() => m),
      () => on && setFailed(true),
    )
    return () => void (on = false)
  }, [open, code])
  return { code, failed }
}

function Stand() {
  const mode = useAgent((s) => s.mode)
  const working = useAgent((s) => s.chat.wf.phase === 'running')
  const watch = useAgent((s) => s.watch)
  const layer = useRef<HTMLDivElement>(null)
  const orb = useRef<HTMLDivElement>(null)
  const beside = useRef<HTMLDivElement>(null)
  useAgentPlaced({ layer, orb, beside })
  const { code, failed } = usePanel(mode !== 'closed')
  // Its panel folds to the line it says while it works, until the whole of it is asked for.
  const line = working && !watch
  const press = () => {
    if (mode === 'closed') return openAgent(true)
    if (failed) return (agentActions.close(), openAgent(true))
    if (mode === 'box' && line) return agentActions.watch(true)
    closeAgent()
  }
  return (
    <>
      {mode === 'full' && code && <code.AgentPage />}
      <div ref={layer} className={styles.layer} data-skin="agent" data-agent-layer data-over={mode === 'full' || undefined}>
        <Spot />
        <CardEyes />
        <Numbers />
        <div ref={beside} className={styles.beside}>
          {mode === 'box' && code && (line ? <code.AgentSays key="says" /> : <code.AgentPanel key="panel" orb={orb} />)}
        </div>
        <Held />
        <AgentCorner elRef={orb} failed={failed} onPress={press} />
      </div>
      <AgentGhost />
      {/* Not on its page, which they would be drawn over. */}
      {mode !== 'full' && <PreviewMarks />}
    </>
  )
}

// The empty spot it was asked about.
function Spot() {
  const on = useAgent((s) => s.mode === 'box' && !!s.by && 'spot' in s.by)
  return on ? <span className={styles.spot} data-spot aria-hidden /> : null
}

// The findings of its newest answer, their numbers on the cards they name (D-535). Pressed, one is gone to.
function Numbers() {
  const text = useAgent((s) => {
    const last = s.chat.entries[s.chat.entries.length - 1]
    return s.mode === 'box' && last?.kind === 'agent' && !last.running ? last.text : ''
  })
  const pins = useMemo(() => numbered(text).flatMap((x) => ({ ...x, id: namedOfShort(x.short)?.go })), [text])
  if (pins.length < 2) return null
  return pins.map(
    (x) =>
      x.id && (
        <span key={x.n} className={styles.pin} data-pin={x.id}>
          <span className={styles.num} aria-hidden>
            {x.n}
          </span>
        </span>
      ),
  )
}

// The cards it would be asked about, if let go now.
function Held() {
  const over = useAgentPlace((s) => s.over)
  return over.map((id) => <Lit key={id} id={id} />)
}
function Lit({ id }: { id: string }) {
  const el = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const all = document.querySelectorAll(`[data-app] [data-target="card:${CSS.escape(id)}"]`)
    const r = all[all.length - 1]?.getBoundingClientRect()
    if (!r || !el.current) return
    Object.assign(el.current.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` })
  }, [id])
  return <span ref={el} className={styles.lit} aria-hidden />
}
