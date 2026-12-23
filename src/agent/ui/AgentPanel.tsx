// What stands beside the agent's orb (D-535, docs/specs/agent-live.md): its panel (the opening, the conversation, the
// field), the one line it says while it works, and its page, the whole window. Fetched when it's first opened
// (agent.parts.ts); where it stands is agentPlace.ts'. Its look is its own, round and near-black in both themes: the kit's
// parts under `data-skin='agent'` (agentSkin.css). It's a dialog to the onboarding: lessons treat it as an obstacle.
import '@fontsource-variable/figtree'
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type RefObject, type UIEvent } from 'react'
import { create } from 'zustand'
import { useSearchParams } from 'react-router-dom'
import { KIND_NAME, kindOfPiece } from '../../model/pieces'
import { plural } from '../../model/words'
import { stopCanvas } from '../../ui/foundation/canvasGuard'
import { useEscapeLayer } from '../../ui/foundation/useEscapeLayer'
import { useHeldKey } from '../../ui/foundation/useHeldKey'
import { useStickToBottom } from '../../ui/foundation/useStickToBottom'
import { Button } from '../../ui/primitives/Button'
import { ButtonGroup } from '../../ui/primitives/ButtonGroup'
import { PromptField } from '../../ui/primitives/PromptField'
import { CloseIcon, GrowIcon, ListIcon, PlusIcon, SendIcon, ShrinkIcon, WriteIcon } from '../../ui/icons/icons'
import { serverAgentOn } from '../../data/agentServer'
import { useWs } from '../../views/workspace/canvas/context'
import { useDocUi } from '../../views/workspace/documents/Documents'
import { ChatsView, NotesView } from './AgentMemory'
import { AgentHome } from './AgentHome'
import { AgentOpening } from './AgentOpening'
import { CardChip } from './CardChip'
import { EntryView, JobPanel, ModelSwitch, PaySwitch, unshort } from './AgentLog'
import { doing } from './AgentCorner'
import { dragPanel } from './agentPlace'
import { closeAgent, remember } from './agentKeys'
import { agentActions, isViewer, splitAbout, stubOn, useAgent, type Entry } from './agentStore'
import { useSkillMenu } from './SkillMenu'
import '../../styles/agentSkin.css'
import styles from './AgentPanel.module.css'

// What's being typed to it, kept as the panel folds to its line and back, or closes. `left`: whether what went had the
// keyboard, so what comes in its place takes it only then (a person who went on to the canvas keeps it there).
const useDraft = create<{ text: string }>(() => ({ text: '' }))
const setText = (text: string) => useDraft.setState({ text })
let left: boolean | null = null
function useKeys(root: RefObject<HTMLElement | null>, input: RefObject<HTMLTextAreaElement | null>) {
  useLayoutEffect(() => {
    if (left !== false) input.current?.focus({ preventScroll: true })
    left = null
    const el = root.current
    return () => void (left = useAgent.getState().mode === 'closed' ? null : !!el?.contains(document.activeElement))
  }, [root, input])
}

const isRunning = (phase: string) => phase === 'running' || phase === 'applying'

// Where the person is, for the field's words.
function useWhere() {
  const ws = useWs()
  const [params] = useSearchParams()
  const focus = params.get('focus')
  const piece = focus ? ws.pieces.find((p) => p.id === focus) : undefined
  return { focus, ask: piece?.name?.trim() || (piece ? KIND_NAME[kindOfPiece(piece)] : '') || ws.workspace.name?.trim() || 'this workspace' }
}

// One step back, as Escape takes it: a document read beside it, a view of its own, the preview, its page, then it closes.
export function stepBack() {
  const { mode, view, chat } = useAgent.getState()
  const doc = useDocUi.getState()
  if (doc.beside && (doc.draft || doc.reading)) useDocUi.setState({ draft: null, reading: null, editing: false, beside: false })
  else if (view !== 'chat') agentActions.show('chat')
  else if (chat.wf.phase === 'previewing') agentActions.discard()
  else if (mode === 'full') agentActions.full(false)
  else closeAgent()
}
const onEscape = (e: ReactKeyboardEvent<HTMLElement>) => {
  if (e.key !== 'Escape' || e.defaultPrevented) return
  e.preventDefault()
  e.stopPropagation()
  stepBack()
}

// ---- The field: what it's about as chips, the words, go

function Write({ input, onSent }: { input: RefObject<HTMLTextAreaElement | null>; onSent?: () => void }) {
  const text = useDraft((s) => s.text)
  const phase = useAgent((s) => s.chat.wf.phase)
  const by = useAgent((s) => s.by)
  const about = useAgent((s) => s.about)
  const job = useAgent((s) => s.chat.job)
  const running = isRunning(phase)
  const skills = useSkillMenu(text, setText)
  const { ask } = useWhere()
  const go = () => {
    if (!text.trim()) return void (phase === 'previewing' && agentActions.accept())
    agentActions.send(text)
    setText('')
    onSent?.()
  }
  const later = () => {
    agentActions.later(text)
    setText('')
  }
  const onKey = (e: ReactKeyboardEvent<HTMLTextAreaElement>) => {
    if (skills.onKey(e)) return
    // Nothing typed, the last chip comes off.
    if (e.key === 'Backspace' && !text && about.length) return agentActions.point(about[about.length - 1])
    if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return
    e.preventDefault()
    go()
  }
  const hint = running ? 'Tell it something while it works' : phase === 'previewing' ? 'Change something' : about.length === 1 ? 'Ask about it' : about.length ? 'Ask about them' : by && 'spot' in by ? 'A card that says…' : `Ask about ${ask}, or press a card to add it`
  return (
    <div className={styles.write}>
      {skills.menu && <div className={styles.skills}>{skills.menu}</div>}
      {about.length > 0 && (
        <div className={styles.chips} aria-label="What it's about">
          {about.map((id) => (
            <CardChip key={id} id={id} onDrop={() => agentActions.point(id)} />
          ))}
        </div>
      )}
      <PromptField ref={input as never} className={styles.field} sign={null} multiline passKeys data={{ 'data-agent-input': true }} value={text} placeholder={hint} label="Ask the agent" onFocus={(e) => remember(e.relatedTarget)} onChange={setText} onSubmit={() => {}} onKeyDown={onKey as never}>
        {running && job && text.trim() && (
          <Button title="a job of its own, once this one is done" onClick={later}>
            After this
          </Button>
        )}
        {running && !text.trim() ? (
          <Button tone="danger" onClick={() => (agentActions.stop(), input.current?.focus())}>
            Stop
          </Button>
        ) : (
          <Button size="md" className={styles.send} data-ready={!!text.trim() || undefined} aria-label="Send" disabled={!text.trim() && phase !== 'previewing'} onClick={go}>
            <SendIcon />
          </Button>
        )}
      </PromptField>
    </div>
  )
}

function Queue() {
  const queue = useAgent((s) => s.queue)
  if (!queue.length) return null
  return (
    <div className={styles.queue}>
      {queue.map((q, i) => (
        <span key={i} className={styles.queued}>
          <span className={styles.queuedText}>Then: {splitAbout(q).words}</span>
          <Button icon label="not after all" onClick={() => agentActions.notLater(i)}>
            <CloseIcon />
          </Button>
        </span>
      ))}
    </div>
  )
}

// What it has put down so far, line by line as it works: the newest few, the whole of it in the preview.
const SOFAR = 5
function SoFar() {
  const lines = useAgent((s) => s.sofar)
  const running = useAgent((s) => s.chat.wf.phase === 'running')
  if (!running || !lines.length) return null
  return (
    <section className={styles.sofar} aria-label="What it has so far">
      <p className={styles.quiet}>{plural(lines.length, 'change')} so far, nothing is kept until you say so</p>
      <ol>
        {lines.slice(-SOFAR).map((l) => (
          <li key={l.id}>{unshort(l.line)}</li>
        ))}
      </ol>
    </section>
  )
}

function Conversation({ log, onScroll }: { log: RefObject<HTMLDivElement | null>; onScroll: (e: UIEvent<HTMLElement>) => void }) {
  const view = useAgent((s) => s.view)
  const entries = useAgent((s) => s.chat.entries)
  return (
    <div className={styles.log} data-agent-log ref={log} onScroll={onScroll}>
      {view === 'notes' ? <NotesView /> : entries.map((e, i) => <EntryView key={e.id} entry={e} last={i === entries.length - 1} />)}
    </div>
  )
}

const Foot = ({ children }: { children: React.ReactNode }) => {
  const chat = useAgent((s) => s.chat)
  const view = useAgent((s) => s.view)
  return (
    <footer className={styles.foot}>
      {isViewer(chat.wid) && <p className={styles.quiet}>You're a viewer here: it reads and answers, it changes nothing.</p>}
      {chat.job && view === 'chat' && !(chat.wf.phase === 'previewing' && chat.job.steps.every((x) => x.state === 'done')) && <JobPanel job={chat.job} phase={chat.wf.phase} />}
      <SoFar />
      <Queue />
      {children}
    </footer>
  )
}

const titleOf = (chat: { saved?: { title: string } | null; entries: Entry[] }) => {
  const first = chat.entries.find((e): e is Extract<Entry, { kind: 'user' }> => e.kind === 'user')
  return chat.saved?.title ?? (first ? splitAbout(first.text).words : 'New chat')
}

// ---- The panel, beside the orb

export function AgentPanel({ orb }: { orb: RefObject<HTMLElement | null> }) {
  const chat = useAgent((s) => s.chat)
  const view = useAgent((s) => s.view)
  const by = useAgent((s) => s.by)
  const running = isRunning(chat.wf.phase)
  const input = useRef<HTMLTextAreaElement>(null)
  const log = useRef<HTMLDivElement>(null)
  const { ask, focus } = useWhere()
  const [through, setThrough] = useState(false)
  useHeldKey('Space', true, setThrough)
  const stick = useStickToBottom(log, [chat.entries])
  const root = useRef<HTMLElement>(null)
  useKeys(root, input)
  // Taken to something else: the keyboard again.
  useEffect(() => void (by && input.current?.focus({ preventScroll: true })), [by])
  const fresh = !chat.entries.length && view === 'chat'
  const tool = (to: 'chats' | 'notes', label: string, icon: React.ReactNode) => (
    <Button icon size="md" pressed={view === to} disabled={running && to === 'chats'} label={label} onClick={() => agentActions.show(view === to ? 'chat' : to)}>
      {icon}
    </Button>
  )
  return (
    <aside
      ref={root}
      className={styles.panel}
      {...stopCanvas}
      role="dialog" // kit-ok: no Window: it stands beside the orb over the canvas, the page round it live (D-535)
      aria-label="The agent"
      data-skin="agent"
      data-agent
      data-side-panel
      data-learn="agent-box"
      data-through={through || undefined}
      data-wide={chat.wf.phase === 'previewing' || !!chat.job || undefined}
      onKeyDown={onEscape}
    >
      <header className={styles.head} onPointerDown={(e: React.PointerEvent<HTMLElement>) => dragPanel(e, orb.current)}>
        <span className={styles.name}>{fresh ? '' : view === 'chat' ? titleOf(chat) : ''}</span>
        <ButtonGroup className={styles.tools}>
          {tool('chats', 'your chats and the shared ones', <ListIcon />)}
          {tool('notes', "its notes: the workspace's memory", <WriteIcon />)}
          {!fresh && (
            <Button icon size="md" onClick={() => (agentActions.newChat(), input.current?.focus())} disabled={running} label="a new chat (this one is kept)">
              <PlusIcon />
            </Button>
          )}
          <Button icon size="md" onClick={() => agentActions.full(true)} label="the whole window">
            <GrowIcon />
          </Button>
          <Button icon size="md" onClick={closeAgent} label="close">
            <CloseIcon />
          </Button>
        </ButtonGroup>
      </header>
      {view === 'chats' ? (
        <div className={styles.log} data-agent-log>
          <ChatsView />
        </div>
      ) : fresh ? (
        <div className={styles.log} data-agent-log>
          <AgentOpening focus={focus} ask={ask} write={(t) => (setText(t), input.current?.focus())} />
        </div>
      ) : (
        <Conversation log={log} onScroll={stick.onScroll} />
      )}
      <Foot>
        <Write input={input} onSent={stick.toBottom} />
        <div className={styles.under}>
          <ModelSwitch />
          {serverAgentOn() && !stubOn() && <PaySwitch />}
        </div>
      </Foot>
    </aside>
  )
}

// ---- While it works: one line, and a word to it

export function AgentSays() {
  const now = useAgent((s) => doing(s.chat.entries))
  const job = useAgent((s) => s.chat.job)
  const [through, setThrough] = useState(false)
  const input = useRef<HTMLTextAreaElement>(null)
  useHeldKey('Space', true, setThrough)
  const root = useRef<HTMLElement>(null)
  useKeys(root, input)
  const steered = useAgent((s) => {
    const last = s.chat.entries[s.chat.entries.length - 1]
    return last?.kind === 'user' && last.steer ? splitAbout(last.text).words : ''
  })
  return (
    <aside
      ref={root}
      className={styles.says}
      {...stopCanvas}
      role="dialog" // kit-ok: no Window: the one line it says beside the orb while it works (D-535)
      aria-label="The agent, working"
      data-skin="agent"
      data-agent
      data-side-panel
      data-learn="agent-box"
      data-through={through || undefined}
      onKeyDown={onEscape}
    >
      <p key={now} className={styles.line} role="status">
        {now}
      </p>
      {steered && <p className={styles.quiet}>Heard: “{steered}”</p>}
      {job && <Queue />}
      <Write input={input} />
      <div className={styles.under}>
        <Button link onClick={() => agentActions.watch(true)}>
          {job ? `See all ${plural(job.steps.length, 'step')}` : 'See what it does'}
        </Button>
      </div>
    </aside>
  )
}

// ---- Its page

export function AgentPage() {
  const chat = useAgent((s) => s.chat)
  const view = useAgent((s) => s.view)
  const root = useRef<HTMLElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const log = useRef<HTMLDivElement>(null)
  const running = isRunning(chat.wf.phase)
  const stick = useStickToBottom(log, [chat.entries])
  useEscapeLayer(stepBack, { on: true, root })
  useKeys(root, input)
  useLayoutEffect(() => {
    document.documentElement.toggleAttribute('data-agent-full', true)
    return () => document.documentElement.removeAttribute('data-agent-full')
  }, [])
  const home = !chat.entries.length && view === 'chat'
  const write = <Write input={input} onSent={stick.toBottom} />
  return (
    <aside
      ref={root}
      className={styles.page}
      data-sheet
      {...stopCanvas}
      role="dialog" // kit-ok: no Window: its page, in the canvas's place, the spine beside it live (D-535)
      aria-label="The agent"
      data-skin="agent"
      data-full
      data-agent
      data-side-panel
      data-learn="agent-box"
      onKeyDown={onEscape}
    >
      <header className={styles.pageHead}>
        <span className={styles.seat} data-agent-seat aria-hidden />
        <span className={styles.name}>{home ? '' : view === 'notes' ? '' : titleOf(chat)}</span>
        <ButtonGroup className={styles.tools}>
          <Button icon size="md" pressed={view === 'notes'} onClick={() => agentActions.show(view === 'notes' ? 'chat' : 'notes')} label="its notes: the workspace's memory">
            <WriteIcon />
          </Button>
          {!home && (
            <Button icon size="md" onClick={() => (agentActions.newChat(), input.current?.focus())} disabled={running} label="a new chat (this one is kept)">
              <PlusIcon />
            </Button>
          )}
          <Button icon size="md" onClick={() => agentActions.full(false)} label="back to the box">
            <ShrinkIcon />
          </Button>
          <Button icon size="md" onClick={closeAgent} label="close">
            <CloseIcon />
          </Button>
        </ButtonGroup>
      </header>
      {home ? (
        <AgentHome field={write} write={(t) => (setText(t), input.current?.focus())} />
      ) : (
        <div className={styles.pageBody}>
          <div className={styles.pageChats}>
            <ChatsView beside />
          </div>
          <div className={styles.pageTalk}>
            <Conversation log={log} onScroll={stick.onScroll} />
            <Foot>
              {write}
              <div className={styles.under}>
                <ModelSwitch />
                {serverAgentOn() && !stubOn() && <PaySwitch />}
              </div>
            </Foot>
          </div>
        </div>
      )}
    </aside>
  )
}

