// The agent (S14, D-312; docs/specs/agent.md §4.6, docs/specs/panels.md): a box, no side of its own (D-516). Its orb is
// always in the bottom-right corner (AgentCorner.tsx); a press on it, ⌘J, or `/` when nothing has the keyboard opens the
// box at the middle of the foot of what's seen of the canvas. A long conversation stops at about half the window and
// scrolls inside. Dragged by its head it sticks to the canvas's left or right edge, or stays where it's let go
// (boxPlace.ts); pressing the canvas leaves it open; space held sees through it. `full` grows it to the whole window, the
// saved chats on its left; Escape goes back to the box, then closes it, the chat kept. `notes` opens the agent notes
// (AgentMemory.tsx).
//
// The box is a dialog to the onboarding: lessons treat it as an obstacle.
// Everything it shows is DOM text, never under the ASCII effect; colours are tokens (light under [data-theme='light']);
// every animation reads useMotion().reduced (Appear and the spinner do).
import { AnimatePresence } from 'motion/react'
import { DUR } from '../../ui/foundation/motionTokens'
import { useStickToBottom } from '../../ui/foundation/useStickToBottom'
import { Fragment, memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, type RefObject } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useAuth } from '../../data/auth'
import { KIND_NAME, kindOfPiece } from '../../model/pieces'
import { Appear } from '../../ui/primitives/Appear'
import { Select } from '../../ui/patterns/Select'
import { TypeSample } from '../../views/workspace/cards/TypeSample'
import { onAskAgent } from '../../state/askAgent'
import { openSettingsAt } from '../../ui/patterns/SettingsButton'
import { useWs } from '../../views/workspace/canvas/context'
import { documentsOf, listed, useDocUi } from '../../views/workspace/documents/Documents'
import { addPiece } from '../../data/pieces'
import { canvasHere, piecesOn } from '../../data/canvases'
import { canvasCenter } from '../../views/workspace/canvas/viewStore'
import { shownPieces } from '../../views/workspace/canvas/shownBox'
import { isTyping, keysTaken } from '../../ui/foundation/focus'
import { useRightColumn } from '../../ui/foundation/rightColumn'
import { stopCanvas } from '../../ui/foundation/canvasGuard'
import { useHeldKey } from '../../ui/foundation/useHeldKey'
import { agentActions, byWhereLines, canRun, chatModel, isViewer, namedOfShort, seeCanvas, stubOn, useAgent, type ChangeLine, type Entry, type StepLine } from './agentStore'
import { pickerRows } from '../models'
import { previewOf, type Job, type JobStep } from '../job'
import { siteOf } from '../web'
import type { Source } from '../contract'
import { plainCites } from '../read/names'
import { pickable, suggested, useAgentSettings, type Pay } from './settings'
import { serverAgentOn } from '../../data/agentServer'
import { firstAsks } from './suggest'
import { agentUi } from '../ui'
import { AgentGhost } from './AgentGhost'
import { AgentCorner } from './AgentCorner'
import { isPhone } from '../../ui/foundation/phone'
import { useEscapeLayer } from '../../ui/foundation/useEscapeLayer'
import { onControl, dockBox, dragBox, grow, shrink, useBoxPlace, useBoxPlaced } from './boxPlace'
import { PreviewMarks } from './PreviewMarks'
import { ChatsView, NotesDiff, NotesView } from './AgentMemory'
import styles from './Agent.module.css'
import { skillChip, useSkillMenu } from './SkillMenu'
import { SKILLS } from '../skills'
import { Checkbox } from '../../ui/primitives/Checkbox'
import { Button } from '../../ui/primitives/Button'
import { ButtonGroup } from '../../ui/primitives/ButtonGroup'
import { Loading } from '../../ui/primitives/Loading'
import { Light } from '../../ui/primitives/Light'
import { Spinner } from '../../ui/primitives/Spinner'
import { PromptField } from '../../ui/primitives/PromptField'
import { CheckIcon, CloseIcon, EditIcon, FoldIcon, GrowIcon, ListIcon, MinusIcon, NextIcon, PlusIcon, PrevIcon, ShrinkIcon, TurnLeftIcon, WriteIcon } from '../../ui/primitives/hudIcons'
import { plural } from '../../model/words'

// The agent in the address (D-437): `?agent=open` while its box is up, `?agent=full` as the whole window, so a reload or
// a link brings it back. Read once on arriving (after the chat is attached, which closes it); then the store leads and
// the address follows, in place, put back when something else writes the address (a focus, another canvas).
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
    // address the store's to write: before, the closed box would take its key away unread.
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

// The agent's draft read beside the box (D-381, D-382) lasts while its preview does: discarded, revised past it, or
// unticked, the page closes (an apply goes on to the document made, agentStore's accept).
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

export function Agent() {
  const { user } = useAuth()
  const ws = useWs()
  const wid = ws.wid
  const mode = useAgent((s) => s.mode)
  useDraftFollows()

  useEffect(() => {
    agentActions.attach(wid, user ? { uid: user.id, ...(user.name || user.email ? { name: (user.name || user.email)! } : {}) } : null)
  }, [wid, user])
  // After the attach (it closes the agent), so what the address says opens it.
  useAgentAddress(wid, user?.id)
  useEffect(() => () => agentActions.detach(), [])
  // Something said to it from elsewhere in the app (the card types window's `describe it`).
  useEffect(() => onAskAgent((text) => agentActions.send(text)), [])

  // A thing opened from the whole window (a card named in an answer, a document read) is seen on the canvas: the box again.
  const front = useRightColumn((s) => s.front)
  useEffect(() => void (front && useAgent.getState().mode === 'full' && agentActions.full(false)), [front])

  const box = useRef<HTMLElement>(null)
  const orb = useRef<HTMLDivElement>(null)
  useBoxPlaced(box, orb, mode)
  // The box growing into the window and back, from where it stood.
  const stood = useRef<{ mode: typeof mode; at: DOMRect | null }>({ mode: 'closed', at: null })
  // Read as the mode changes, before React draws it: after, the box is the window already.
  useLayoutEffect(() => useAgent.subscribe((s, was) => void (s.mode === 'full' && was.mode === 'box' && (stood.current.at = box.current?.getBoundingClientRect() ?? null))), [])
  useLayoutEffect(() => {
    const el = box.current
    const was = stood.current
    if (el && mode === 'full' && was.mode === 'box') grow(el, was.at)
    if (el && mode === 'box' && was.mode === 'full') shrink(el)
    stood.current = { mode, at: null }
    document.documentElement.toggleAttribute('data-agent-full', mode === 'full')
    return () => document.documentElement.removeAttribute('data-agent-full')
  }, [mode])

  // ⌘J opens or folds it from anywhere; `/` opens it when nothing has the keyboard. On Windows and Linux it's Ctrl+J,
  // which inside a workspace takes over the browser's own Ctrl+J (Downloads); Settings → the agent says so.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey
      if (mod && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'j') {
        e.preventDefault()
        if (useAgent.getState().mode === 'closed') openAndFocus()
        else closeAgent()
        return
      }
      // Not while a list, menu or right-click menu is open (it may take `/` itself), nor when someone handled it.
      const listOpen = !!document.querySelector('[role="listbox"], [role="menu"]')
      if (e.key === '/' && !mod && !e.altKey && !e.defaultPrevented && !listOpen && !keysTaken(e.target) && useAgent.getState().mode === 'closed') {
        e.preventDefault()
        openAndFocus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  if (!user) return null
  return (
    <>
      <AnimatePresence>{mode !== 'closed' && <Box key="box" elRef={box} full={mode === 'full'} />}</AnimatePresence>
      <Landing />
      <AgentCorner elRef={orb} onPress={() => (mode === 'closed' ? openFromOrb() : closeAgent())} />
      <AgentGhost />
      <MarksBehind />
    </>
  )
}

// What had the keyboard before the agent took it: given back when the agent folds (⌘J, Esc, [×]).
let before: HTMLElement | null = null
const inAgent = (el: Element | null) => !!el?.closest('[data-agent]')
function remember(el: EventTarget | Element | null) {
  if (el instanceof HTMLElement && el !== document.body && !inAgent(el)) before = el
}

function openAndFocus() {
  remember(document.activeElement)
  agentActions.open()
  requestAnimationFrame(() => document.querySelector<HTMLTextAreaElement>('[data-agent-input]')?.focus())
}

// Opened from the orb (D-408), closing gives the keyboard back to it: it is inside the agent, so `remember` skips it.
let fromOrb = false
function openFromOrb() {
  fromOrb = true
  openAndFocus()
}

function closeAgent() {
  agentActions.close()
  const back = before ?? (fromOrb ? document.querySelector<HTMLElement>('[data-learn=agent-orb]') : null)
  before = null
  fromOrb = false
  requestAnimationFrame(() => {
    const a = document.activeElement
    if (back?.isConnected) back.focus({ preventScroll: true })
    else if (a instanceof HTMLElement && inAgent(a)) a.blur()
  })
}

// ---- Where the person is, for the placeholder and the scope line

function useWhere() {
  const ws = useWs()
  const [params] = useSearchParams()
  const focus = params.get('focus')
  const piece = focus ? ws.pieces.find((p) => p.id === focus) : undefined
  const canvas = ws.canvases.find((c) => c.id === ws.canvas)
  const name = piece?.name?.trim() || (piece ? KIND_NAME[kindOfPiece(piece)] : '') || ''
  const workspace = ws.workspace.name?.trim() || 'this workspace'
  // `ask about Pazar…` on a canvas, `ask about Segments…` in a plane's focus; the scope line names the canvas too.
  return { focus, here: name || (ws.canvases.length > 1 && canvas?.name ? `${workspace} · ${canvas.name}` : ''), ask: name || workspace }
}

// ---- The box

// Where the box would stick, shown while it's dragged there.
function Landing() {
  const over = useBoxPlace((s) => s.over)
  if (!over) return null
  return <div className={styles.landing} style={{ left: over.left, width: over.width, bottom: over.bottom, ...(over.top === null ? {} : { top: over.top }) }} aria-hidden />
}

function Box({ elRef, full }: { elRef: RefObject<HTMLElement | null>; full: boolean }) {
  const chat = useAgent((s) => s.chat)
  const view = useAgent((s) => s.view)
  const phase = chat.wf.phase
  const running = phase === 'running' || phase === 'applying'
  const { here, ask, focus } = useWhere()
  const [text, setText] = useState('')
  const input = useRef<HTMLTextAreaElement>(null)
  const log = useRef<HTMLDivElement>(null)
  const skills = useSkillMenu(text, setText)
  const viewer = isViewer(chat.wid)
  const dock = useBoxPlace((s) => s.dock)
  useLayoutEffect(() => {
    document.documentElement.dataset.agentDock = full ? 'full' : isPhone() ? 'home' : dock
    return () => void delete document.documentElement.dataset.agentDock
  }, [full, dock])

  // Space held, when nothing has the keyboard: what's behind it is seen (D-516).
  const [through, setThrough] = useState(false)
  useHeldKey('Space', !full, setThrough)

  // Kept at the bottom while new things come in (unless the person scrolled up to read).
  const stick = useStickToBottom(log, [chat.entries])
  useEffect(() => input.current?.focus({ preventScroll: true }), [])

  const stepBack = () => {
    // A document read beside the box (D-382) closes first: never the preview under it.
    const doc = useDocUi.getState()
    if (doc.beside && (doc.draft || doc.reading)) useDocUi.setState({ draft: null, reading: null, editing: false, beside: false })
    else if (view !== 'chat') agentActions.show('chat')
    else if (phase === 'previewing') agentActions.discard()
    // The whole window goes back to the box before the box closes.
    else if (full) agentActions.full(false)
    else closeAgent()
  }
  const onKey = (e: ReactKeyboardEvent<HTMLElement>) => {
    if (e.key !== 'Escape' || e.defaultPrevented) return
    e.preventDefault()
    e.stopPropagation()
    stepBack()
  }
  // As the whole window Escape is its own wherever the keyboard is (pressing an answer's words takes it off the box).
  useEscapeLayer(stepBack, { on: full, root: elRef })
  const onInputKey = (e: ReactKeyboardEvent<HTMLTextAreaElement>) => {
    if (skills.onKey(e)) return
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      if (!text.trim()) {
        if (phase === 'previewing') agentActions.accept()
        return
      }
      // While it works the words steer it: they reach the model at its next step (D-328).
      agentActions.send(text)
      setText('')
      stick.toBottom()
    }
  }
  const title = chat.saved?.title ?? chat.entries.find((e): e is Extract<Entry, { kind: 'user' }> => e.kind === 'user')?.text ?? 'New chat'

  return (
    <Appear
      as="aside"
      elRef={elRef}
      className={styles.box}
      {...stopCanvas}
      role="dialog" // kit-ok: no Window: it stands over the canvas, moved by its head, the page beside it live (D-516)
      aria-label="The agent"
      data-full={full || undefined}
      data-through={through || undefined}
      data-agent
      data-side-panel
      data-learn="agent-box"
      onKeyDown={onKey}
    >
      <header className={styles.head} onPointerDown={(e: React.PointerEvent<HTMLElement>) => !full && elRef.current && dragBox(e, elRef.current)} onDoubleClick={(e: React.MouseEvent<HTMLElement>) => !full && elRef.current && !onControl(e.target) && dockBox(elRef.current, 'home')}>
        {!full && <span className={styles.grip} aria-hidden />}
        <span className={styles.title} title={title}>
          {title}
        </span>
        <ModelSwitch />
        <ButtonGroup className={styles.tools}>
          {!full && (
            <Button icon pressed={view === 'chats'} onClick={() => agentActions.show(view === 'chats' ? 'chat' : 'chats')} disabled={running} label="your chats and the shared ones">
              <ListIcon />
            </Button>
          )}
          <Button icon pressed={view === 'notes'} onClick={() => agentActions.show(view === 'notes' ? 'chat' : 'notes')} label="its notes: the workspace's memory">
            <WriteIcon />
          </Button>
          <Button icon onClick={() => (agentActions.newChat(), input.current?.focus())} disabled={running} label="a new chat (this one is kept)">
            <PlusIcon />
          </Button>
          <Button icon onClick={() => (agentActions.full(!full), input.current?.focus({ preventScroll: true }))} label={full ? 'back to the box' : 'the whole window'}>
            {full ? <ShrinkIcon /> : <GrowIcon />}
          </Button>
          <Button icon onClick={closeAgent} label="close">
            <CloseIcon />
          </Button>
        </ButtonGroup>
      </header>
      <div className={styles.page}>
        {full && (
          <div className={styles.pageChats}>
            <ChatsView beside />
          </div>
        )}
        <div className={styles.pageTalk}>
          <div className={styles.log} data-agent-log ref={log} onScroll={stick.onScroll}>
            {view === 'chats' && !full ? <ChatsView /> : view === 'notes' ? <NotesView /> : chat.entries.length === 0 ? <Empty focus={focus} ask={ask} /> : chat.entries.map((e) => <EntryView key={e.id} entry={e} />)}
          </div>
          <footer className={styles.foot}>
            {viewer && <p className={styles.viewer}>you're a viewer here: the agent reads and answers, it changes nothing</p>}
            {chat.job && view === 'chat' && <JobPanel job={chat.job} phase={phase} />}
            <div className={styles.skillAnchor}>{skills.menu}</div>
            {/* The kit's typed line (PromptField, D-326) with no sign before it (D-516): the agent's own keys decide (the /
                menu, Enter), so its submit does nothing. */}
            <PromptField
              ref={input as never}
              className={styles.prompt}
              sign={null}
              multiline
              passKeys
              data={{ 'data-agent-input': true }}
              value={text}
              placeholder={running ? 'Tell it something while it works' : phase === 'previewing' ? 'Change something' : `Ask about ${ask}, or / for a skill`}
              label="Ask the agent"
              onFocus={(e) => remember(e.relatedTarget)}
              onChange={setText}
              onSubmit={() => {}}
              onKeyDown={onInputKey as never}
            >
              {running && (
                <Button
                  tone="danger"
                  onClick={() => {
                    agentActions.stop()
                    input.current?.focus()
                  }}
                >
                  stop
                </Button>
              )}
            </PromptField>
            {full && (
              <p className={styles.scope}>
                It sees the whole workspace{here && <> · you're in <span className={styles.scopeHere}>{here}</span></>}
              </p>
            )}
            {serverAgentOn() && !stubOn() && <PaySwitch />}
          </footer>
        </div>
      </div>
      <Light state={running ? 'work' : 'off'} wide />
    </Appear>
  )
}

// The model for this chat (agent.md §4.2): the person's pick in Settings, switchable here for this chat only.
function ModelSwitch() {
  const model = useAgent((s) => s.chat.model)
  const saved = useAgentSettings((s) => s.model)
  const models = useAgentSettings((s) => s.models)
  const claudeModels = useAgentSettings((s) => s.claudeModels)
  const hasKey = useAgentSettings((s) => s.hasKey)
  const hasClaudeKey = useAgentSettings((s) => s.hasClaudeKey)
  const rows = useMemo(() => {
    const keys = { hasKey, hasClaudeKey, models, claudeModels }
    return pickerRows(pickable(keys), model || saved || undefined, suggested(keys))
  }, [models, claudeModels, hasKey, hasClaudeKey, model, saved])
  // `import.meta.env.DEV &&` here, so the build drops the badge (stubOn is false there, but a call isn't folded away).
  if (import.meta.env.DEV && stubOn()) return <span className={styles.model} title="Dev only: ?agentStub=1 plays scripted answers on the real tools, no key">dev stub</span>
  const current = chatModel()
  return (
    <Select
      ariaLabel="Model for this chat"
      value={current}
      options={rows.map((r) => ({ value: r.id, label: r.id }))}
      onChange={(v) => agentActions.setModel(v)}
    />
  )
}

// Who pays for this chat (D-434), a row of its own under the model: its pick, and what's left of North Star's key when it
// may pay. The pick is this chat's; `auto` follows Settings (your own key, else the workspace's, else North Star's).
const PAY_WORDS: Record<Pay, string> = { auto: 'auto', own: 'your key', workspace: "the workspace's key", lab: "North Star's key" }
function PaySwitch() {
  const chatPay = useAgent((s) => s.chat.pay)
  const pay = useAgentSettings((s) => s.pay)
  const lab = useAgentSettings((s) => s.lab)
  const current = chatPay ?? pay
  const open = lab?.state === 'open'
  const options = (Object.keys(PAY_WORDS) as Pay[]).filter((p) => p !== 'lab' || open || current === 'lab')
  const left = open && (current === 'lab' || current === 'auto') ? `North Star: €${(Math.max(0, lab.limitCents - lab.usedCents) / 100).toFixed(2)} left` : ''
  return (
    <div className={styles.scopeRow}>
      <p className={styles.scope} title={open ? `€${(lab.usedCents / 100).toFixed(2)} of €${(lab.limitCents / 100).toFixed(2)} this month; it starts again on ${lab.resets}` : undefined}>
        <span className={styles.scopeLabel}>Paid by</span>
        {left}
      </p>
      <Select ariaLabel="Who pays for this chat" value={current} options={options.map((p) => ({ value: p, label: PAY_WORDS[p] }))} onChange={(v) => agentActions.setPay(v as Pay)} />
    </div>
  )
}

// ---- The empty chat

function Empty({ focus, ask }: { focus: string | null; ask: string }) {
  return (
    <div className={styles.empty}>
      <p className={styles.emptyLead}>What would you like to know about {ask}?</p>
      <FirstAsks focus={focus} onAsk={(t) => agentActions.send(t)} />
      <FirstSkills />
      {canRun() ? <p className={styles.note}>It shows every change before it's made.</p> : <KeyNeeded />}
    </div>
  )
}

// The person's message, a skill named at its start shown as a chip (`/gaps`), the rest in their words.
function YouText({ text }: { text: string }) {
  const chip = skillChip(text)
  if (!chip) return <>{text}</>
  return (
    <>
      <span className={styles.skillChip} data-skill={chip.name}>
        /{chip.name}
      </span>
      {chip.rest ? ` ${chip.rest}` : ''}
    </>
  )
}

// The empty chat's skills: four that need nothing after them (one click runs them), and how to see the rest.
const FIRST_SKILLS = ['gaps', 'next', 'digest', 'swot']
function FirstSkills() {
  const list = FIRST_SKILLS.map((n) => SKILLS.find((s) => s.name === n)!).filter(Boolean)
  return (
    <div className={styles.skills}>
      {list.map((s) => (
        <Button key={s.name} data-skill-ask title={s.summary} onClick={() => agentActions.send(`/${s.name}`)}>
          /{s.name}
        </Button>
      ))}
      <span className={styles.skillMore}>type / for all {SKILLS.length}</span>
    </div>
  )
}

function KeyNeeded() {
  return (
    <p className={styles.note} data-tone="error">
      add your key first (OpenAI or Anthropic): it stays in this browser.{' '}
      <Button tone="primary" onClick={() => openSettingsAt('agent')}>
        settings → the agent
      </Button>
    </p>
  )
}

function FirstAsks({ focus, onAsk }: { focus: string | null; onAsk: (t: string) => void }) {
  const ws = useWs()
  const asks = useMemo(() => firstAsks(ws, focus), [ws, focus])
  if (!asks.length) return null
  return (
    <div className={styles.asks}>
      {asks.map((a) => (
        <button /* kit-ok: a first question's whole row that asks it */ key={a} className={styles.ask} onClick={() => onAsk(a)}>
          {a[0].toUpperCase() + a.slice(1)}
        </button>
      ))}
    </div>
  )
}

// The preview's marks on the canvas: not while the agent is the whole window, which they would be drawn over.
function MarksBehind() {
  return useAgent((x) => x.mode === 'full') ? null : <PreviewMarks />
}

// ---- One entry

// The job's checklist (D-328): the plan as state, live; what it has used against its budget; the person's controls.
// A step's sign: its number until it starts, then the light while it works, a tick, or a line when skipped.
function JobSign({ step }: { step: JobStep }) {
  return (
    <span className={styles.jobSign} role="img" aria-label={`${step.n}, ${step.state}`}>
      {step.state === 'doing' ? <Spinner /> : step.state === 'done' ? <CheckIcon /> : step.state === 'skipped' ? <MinusIcon /> : step.n}
    </span>
  )
}
const kTok = (n: number) => (n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : `${Math.round(n / 1000)}k`)

function JobPanel({ job, phase }: { job: Job; phase: string }) {
  const running = phase === 'running' || phase === 'applying'
  const done = job.steps.filter((x) => x.state === 'done' || x.state === 'skipped').length
  const over = job.tokens >= job.budget
  return (
    <section className={styles.job} aria-label="The job" data-status={job.status}>
      <header className={styles.jobHead}>
        <span className={styles.jobTitle}>{job.title}</span>
        <span className={styles.jobCount}>
          {done} of {plural(job.steps.length, 'step')}
        </span>
      </header>
      <ol className={styles.jobSteps}>
        {job.steps.map((x) => (
          <li key={x.n} className={styles.jobStep} data-state={x.state}>
            <JobSign step={x} />
            <span className={styles.jobText}>
              {x.title}
              {x.why && <span className={styles.jobWhy}>{x.why}</span>}
            </span>
          </li>
        ))}
      </ol>
      <footer className={styles.jobFoot}>
        <span className={styles.jobUsed} data-over={over || undefined} title={`${kTok(job.tokens)} of at most ${kTok(job.budget)} tokens used`}>
          {job.status === 'paused' ? `Paused${job.paused ? `: ${job.paused}` : ''}` : job.status === 'planned' ? 'Waits for your go' : job.status === 'done' ? 'Done' : job.stopAfter ? 'Stops after this step' : previewOf(job) === 'all' ? 'One preview at the end' : 'Step by step'}
        </span>
        <ButtonGroup className={styles.jobTools} label="the job">
          {job.status === 'running' && !job.stopAfter && (
            <Button onClick={() => agentActions.jobStopAfter()}>
              stop after this step
            </Button>
          )}
          {job.status === 'running' && job.stopAfter && (
            <Button onClick={() => agentActions.jobStopAfter(false)}>
              keep going
            </Button>
          )}
          {/* A planned job: go, with the preview the person picks (D-328); the agent's suggestion is the primary one. */}
          {job.status === 'planned' &&
            !running &&
            phase !== 'previewing' &&
            (['all', 'each'] as const).map((p) => (
              <Button key={p} tone={(job.suggest ?? 'each') === p ? 'primary' : undefined} onClick={() => agentActions.jobGo(p)} title={p === 'all' ? 'every step, then one preview to accept' : 'a preview after each step; the next starts once you accept'}>
                {p === 'all' ? 'go · one preview' : 'go · step by step'}
              </Button>
            ))}
          {job.status === 'paused' && !running && phase !== 'previewing' && (
            <Button tone="primary" onClick={() => agentActions.jobGoOn(over)}>
              {over ? 'raise budget and go on' : 'go on'}
            </Button>
          )}
          {!running && (
            <Button onClick={() => agentActions.jobDrop()}>
              drop
            </Button>
          )}
        </ButtonGroup>
      </footer>
    </section>
  )
}

const EntryView = memo(function EntryView({ entry }: { entry: Entry }) {
  switch (entry.kind) {
    case 'user':
      // The app's own go-on to a job's next step: a quiet line, not the person's words.
      if (entry.auto)
        return (
          <p className={styles.goOn}>{entry.text}</p>
        )
      if (entry.steer)
        return (
          <div className={styles.you} data-steer>
            <span className={styles.steerTag}>While it worked</span>
            <span className={styles.youText}>
              <YouText text={entry.text} />
            </span>
          </div>
        )
      return (
        <div className={styles.you}>
          <span className={styles.youText}>
            <YouText text={entry.text} />
          </span>
        </div>
      )
    case 'agent':
      return <AgentAnswer entry={entry} />
    case 'changes':
      return <Changes entry={entry} />
    case 'report':
      return <ReportLine entry={entry} />
    case 'note':
      return (
        <p className={styles.note} data-tone={entry.tone}>
          {entry.text}
          {entry.settings && (
            <>
              {' '}
              <Button tone="primary" onClick={() => openSettingsAt('agent')}>
                open settings
              </Button>
            </>
          )}
        </p>
      )
  }
})

const k = (n: number) => (n >= 10_000 ? `${Math.round(n / 1000)}k` : n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n))
const secs = (ms: number) => (ms >= 1000 ? `${(ms / 1000).toFixed(1)}s` : `${Math.round(ms)}ms`)

function AgentAnswer({ entry }: { entry: Extract<Entry, { kind: 'agent' }> }) {
  const [unfold, setUnfold] = useState(false)
  const tools = entry.steps.filter((s) => !s.say)
  const used = entry.usage.input > 0 || entry.usage.output > 0
  const folded = !entry.running && !unfold
  return (
    <div className={styles.answer}>
      {(tools.length > 0 || used) && !entry.running && (
        <button /* kit-ok: a fold line (how many steps, how long) that opens the steps and what they used, not a verb */ className={styles.fold} onClick={() => setUnfold((u) => !u)} aria-expanded={!folded}>
          {[...(tools.length ? [plural(tools.length, 'step')] : []), ...(entry.ms !== undefined ? [secs(entry.ms)] : [])].join(', ') || 'How it answered'}
          <span className={styles.foldMark} aria-hidden>
            <FoldIcon />
          </span>
        </button>
      )}
      {!folded && entry.steps.length > 0 && (
        <ol className={styles.steps}>
          {entry.steps.map((s) => (
            <Step key={s.id} s={s} />
          ))}
        </ol>
      )}
      {!folded && !entry.running && used && (
        // Counts, never prices (agent.md §4.8).
        <p className={styles.meta}>
          {[entry.model, `${k(entry.usage.input)} tokens read${entry.usage.cached ? `, ${k(entry.usage.cached)} of them kept from before` : ''}`, `${k(entry.usage.output)} written`].filter(Boolean).join(' · ')}
        </p>
      )}
      {entry.running && !entry.live && !entry.steps.some((s) => s.running) && (
        <Loading label="thinking" className={styles.thinking} />
      )}
      {(entry.text || entry.live) && (
        <div className={styles.answerText}>
          <Answer text={entry.text || entry.live} />
          {entry.running && <span className={styles.caret} aria-hidden />}
        </div>
      )}
      {!entry.running && entry.sources?.length ? <Sources sources={entry.sources} /> : null}
      {entry.end === 'stopped' && <p className={styles.meta}>Stopped</p>}
      {entry.end === 'budget' && <p className={styles.meta}>It ran out of steps for this turn: ask it to go on</p>}
      {entry.error && (
        <p className={styles.note} data-tone="error">
          {entry.error}
          {entry.errorSettings && (
            <>
              {' '}
              <Button tone="primary" onClick={() => openSettingsAt('agent')}>
                open settings
              </Button>
            </>
          )}
        </p>
      )}
    </div>
  )
}

// The pages the answer's searches read (D-360): the cited ones first, each its site and title, opening in a new tab;
// past SOURCES_SHOWN the rest folded.
const SOURCES_SHOWN = 6
function Sources({ sources }: { sources: Source[] }) {
  const [all, setAll] = useState(false)
  const shown = all ? sources : sources.slice(0, SOURCES_SHOWN)
  return (
    <div className={styles.sources}>
      <p className={styles.sourcesHead}>Sources</p>
      <ol className={styles.sourceList}>
        {shown.map((src, i) => (
          <li key={src.url} className={styles.source} data-cited={src.cited ? 'yes' : undefined}>
            <span className={styles.sourceNum}>{i + 1}</span>
            <WebLink href={src.url}>
              {src.title || siteOf(src.url)}
            </WebLink>
            {src.title ? <span className={styles.sourceSite}>{siteOf(src.url)}</span> : null}
          </li>
        ))}
      </ol>
      {sources.length > SOURCES_SHOWN && (
        <Button link onClick={() => setAll((a) => !a)}>
          {all ? 'fewer' : `${sources.length - SOURCES_SHOWN} more`}
        </Button>
      )}
    </div>
  )
}

function Step({ s }: { s: StepLine }) {
  if (s.say) return <li className={styles.say}>{s.say}</li>
  return (
    <li className={styles.step} data-ok={s.ok === false ? 'no' : undefined}>
      <span className={styles.stepMark} aria-hidden>
        {s.running ? <Spinner /> : s.ok === false ? <CloseIcon /> : <CheckIcon />}
      </span>
      <span className={styles.stepLabel}>{s.label || '…'}</span>
      {!s.running && s.ms !== undefined && <span className={styles.stepMs}>{secs(s.ms)}</span>}
    </li>
  )
}

// The answer in light Markdown (paragraphs, `- ` bullets, **bold**, `code`), with cited things as links: `c12 "title"`
// goes there (the UI facade's goTo). A short id is the model's own word for a thing and is never shown: its name stands
// in its place (agent-bugs 2), a link when there is somewhere to go (a document or a person has nowhere).
// A web page (D-360): `[title](https://…)` or a bare `https://…` is a link that opens in a new tab.
const CITE = /\[[^\]\n]{1,200}\]\(https?:\/\/[^\s)]+\)|https?:\/\/[^\s<>()]*[^\s<>().,;:!?'"]|\*\*[^*]+\*\*|`[^`]+`|\b[cptxkevfdmu]\d+\b(?:\s+"[^"\n]{1,90}")?/g
const MD_LINK = /^\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)$/

// A link to a page outside the app: a new tab, no referrer, nothing of ours passed on.
const WebLink = ({ href, children }: { href: string; children: ReactNode }) => (
  <a className={styles.web} href={href} target="_blank" rel="noopener noreferrer nofollow" title={href}>
    {children}
  </a>
)

// A thing named in an answer, on the canvas: the box again, if it was the whole window.
function goSee(id: string) {
  void seeCanvas()
    .then(() => agentUi.goTo(id))
    .catch(() => {})
}

// A name as it is read, without the quotes it is given in (a link's two names keep theirs).
const bare = (name: string) => name.trim().replace(/^"([^"]*)"$/, '$1')

function inline(line: string): ReactNode[] {
  const out: ReactNode[] = []
  let at = 0
  for (const m of line.matchAll(CITE)) {
    const t = m[0]
    const i = m.index!
    // Inside a name already taken with the id before it.
    if (i < at) continue
    let end = i + t.length
    if (i > at) out.push(line.slice(at, i))
    const md = t.startsWith('[') ? MD_LINK.exec(t) : null
    if (md)
      out.push(
        <WebLink key={i} href={md[2]}>
          {md[1]}
        </WebLink>,
      )
    else if (/^https?:\/\//.test(t))
      out.push(
        <WebLink key={i} href={t}>
          {siteOf(t)}
        </WebLink>,
      )
    else if (t.startsWith('**')) out.push(<strong key={i}>{t.slice(2, -2)}</strong>)
    else if (t.startsWith('`')) out.push(<code key={i}>{t.slice(1, -1)}</code>)
    else {
      const short = /^[a-z]\d+/.exec(t)![0]
      const named = namedOfShort(short)
      const real = named?.go
      // The model's own title when it gave one, else the name; a name written after the id anyway is taken with it.
      const name = bare(t.length > short.length ? t.slice(short.length) : (named?.name ?? ''))
      const after = line.slice(end)
      if (name && t === short && after.trimStart().toLowerCase().startsWith(name.toLowerCase())) end += after.length - after.trimStart().length + name.length
      out.push(
        !name ? (
          t
        ) : real ? (
          // A span, not a button: a button is inline-block, so a wrapped title's underline ran to the edge.
          <span
            key={i}
            role="link"
            tabIndex={0}
            className={styles.cite}
            onClick={() => goSee(real)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return
              e.preventDefault()
              goSee(real)
            }}
            title="go there"
          >
            {name}
          </span>
        ) : (
          name
        ),
      )
    }
    at = end
  }
  if (at < line.length) out.push(line.slice(at))
  return out
}

function Answer({ text }: { text: string }) {
  const blocks = plainCites(text).split(/\n{2,}/)
  return (
    <>
      {blocks.map((b, bi) => {
        const lines = b.split('\n')
        return (
          <div key={bi} className={styles.para}>
            {lines.map((l, li) => {
              const bullet = /^\s*[-*]\s+/.exec(l)
              const num = /^\s*(\d+)[.)]\s+/.exec(l)
              if (bullet || num)
                return (
                  <span key={li} className={styles.bullet}>
                    <span className={num ? styles.num : styles.dash} aria-hidden={!num}>
                      {num ? num[1] : '–'}
                    </span>
                    <span>{inline(l.slice((bullet ?? num)![0].length))}</span>
                  </span>
                )
              return (
                <Fragment key={li}>
                  {li > 0 && <br />}
                  {inline(l)}
                </Fragment>
              )
            })}
          </div>
        )
      })}
    </>
  )
}

// ---- The preview (S15, agent.md §4.5): `7 changes`, grouped by where (`Segments · plane`, `4 new cards, 3 links`),
// each change a row with its tick (off takes what needs it off too, with a short note), deletes struck with the agent's
// reason, the stepper `‹ 3 of 9 ›` (←/→ or j/k while the preview has the keyboard) gliding to each change, and the foot
// `apply`, `discard`; the box's prompt below it changes them.

const NOUN: Record<string, string> = { card: 'card', link: 'link', text: 'text', task: 'task', piece: 'piece', canvas: 'canvas', place: 'place', evidence: 'evidence', feature: 'feature', package: 'package', lens: 'cell', matrix: 'matrix', table: 'table', deck: 'deck', timeline: 'timeline' } // kit-ok: the nouns of what a change touches, words for the preview, not a type test
const verbOf = (i: ChangeLine) => (i.sign === '−' ? 'deleted' : i.sign === '+' ? 'new' : 'changed')
// `4 new cards, 3 new links, 1 changed task`, in the order first met.
function counted(items: ChangeLine[]): string {
  const n = new Map<string, number>()
  for (const i of items) {
    const noun = i.op === 'axis_add' || i.op === 'axis_remove' ? 'head' : i.op === 'update_cell' ? 'cell' : i.op === 'move_task' ? 'task' : (NOUN[i.kind] ?? 'change')
    const k = i.op === 'update_notes' ? 'change to the notes' : i.op === 'merge_cards' ? 'merge' : i.op === 'create_document' ? 'new document' : i.op === 'create_card_type' ? 'new card type' : i.op === 'arrange' ? 'move' : i.op === 'delete' ? 'deletion' : i.op === 'resize' ? 'resize' : i.op === 'rename' ? 'rename' : `${verbOf(i)} ${noun}`
    n.set(k, (n.get(k) ?? 0) + 1)
  }
  return [...n].map(([k, c]) => (c === 1 ? `1 ${k}` : `${c} ${k.replace(/(?<!s)$/, k.endsWith('evidence') ? '' : 's')}`)).join(', ')
}

function Changes({ entry }: { entry: Extract<Entry, { kind: 'changes' }> }) {
  const live = entry.state === 'pending'
  const items = live ? entry.items : entry.items.filter((i) => i.on)
  const groups = byWhereLines(items)
  const on = useMemo(() => entry.items.filter((i) => i.on), [entry.items])
  const [at, setAt] = useState(-1)
  // Button takes no ref: the apply button is found in its box.
  const apply = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (live) apply.current?.querySelector('button')?.focus({ preventScroll: true })
  }, [live])
  // An item unticked under the stepper: it stays on the same number (or the last one).
  useEffect(() => {
    if (at >= on.length) setAt(on.length - 1)
  }, [on.length, at])
  // Back in the box to see one on the canvas, the arrows and `apply` stay in sight.
  const full = useAgent((s) => s.mode === 'full')
  const foot = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (full || at < 0) return
    const log = foot.current?.closest('[data-agent-log]')
    if (!log) return
    // The box narrows as it settles and its lines wrap anew: kept in sight until it stands, or the person scrolls.
    const sized = new ResizeObserver(() => foot.current?.scrollIntoView({ block: 'nearest' }))
    const stop = () => sized.disconnect()
    sized.observe(log)
    const once = window.setTimeout(stop, DUR.slow + DUR.fast)
    log.addEventListener('wheel', stop, { once: true, passive: true })
    log.addEventListener('pointerdown', stop, { once: true })
    return () => {
      stop()
      window.clearTimeout(once)
      log.removeEventListener('wheel', stop)
      log.removeEventListener('pointerdown', stop)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [full])
  const go = (k: number) => {
    if (!on.length) return
    const n = (k + on.length) % on.length
    setAt(n)
    agentActions.goToItem(on[n].id)
  }
  const onKey = (e: ReactKeyboardEvent<HTMLElement>) => {
    if (!live || isTyping(e.target)) return
    if (e.key === 'ArrowRight' || e.key === 'j') (e.preventDefault(), go(at + 1))
    else if (e.key === 'ArrowLeft' || e.key === 'k') (e.preventDefault(), go(at < 0 ? on.length - 1 : at - 1))
  }
  const current = live && at >= 0 ? on[at]?.id : undefined
  const deletes = on.filter((i) => i.delete).length
  return (
    <section className={styles.changes} data-state={entry.state} onKeyDown={onKey} aria-label="The changes">
      <h3 className={styles.changesHead}>
        {live && on.length !== entry.items.length ? `${on.length} of ${plural(entry.items.length, 'change')}` : plural(on.length, 'change')}
        {/* Applied, undone, discarded: said by the line under it. */}
        {!SETTLED.includes(entry.state) && <span className={styles.changesState}>{STATE_WORDS[entry.state]}</span>}
      </h3>
      {groups.map(([where, list]) => (
        <div key={where} className={styles.where}>
          <div className={styles.whereName}>
            {where}
            <span className={styles.whereCount}>{counted(list.filter((i) => i.on))}</span>
          </div>
          <ul className={styles.items}>
            {list.map((i) => (
              <ChangeRow key={i.id} i={i} live={live} current={i.id === current} onGo={() => go(on.findIndex((x) => x.id === i.id))} />
            ))}
          </ul>
        </div>
      ))}
      {entry.note && <p className={styles.changesNote}>{entry.note}</p>}
      {entry.warnings.length > 0 && (
        <ul className={styles.warnings}>
          {entry.warnings.map((w, j) => (
            <li key={j}>{unshort(w)}</li>
          ))}
        </ul>
      )}
      {entry.said && <p className={styles.note} data-tone="error">{entry.said}</p>}
      {live && (
        <>
          <div className={styles.stepper}>
            <ButtonGroup label="each change">
              <Button icon onClick={() => go(at < 0 ? on.length - 1 : at - 1)} disabled={!on.length} aria-label="The change before">
                <PrevIcon />
              </Button>
              <span className={styles.stepAt} aria-live="polite">
                {at >= 0 ? `${at + 1} of ${on.length}` : on.length}
              </span>
              <Button icon onClick={() => go(at + 1)} disabled={!on.length} aria-label="The next change">
                <NextIcon />
              </Button>
            </ButtonGroup>
            <span className={styles.changesHint}>{at >= 0 && on[at] ? on[at].where : 'see each one on the canvas'}</span>
          </div>
          <div ref={foot} className={styles.changesFoot}>
            {/* The deletes it holds named on the button (agent-bugs 17, D-333): accepting is the yes to them, so none goes
                unseen in a long list. */}
            <ButtonGroup>
            <span ref={apply} className={styles.applyBox}>
              <Button tone="primary" onClick={() => agentActions.accept()}>
                {on.length === 1 && on[0].op === 'create_document' ? 'create' : 'apply'}{deletes > 0 && <span className={styles.applyDeletes}> · {plural(deletes, 'delete')}</span>}
              </Button>
            </span>
            <Button tone="danger" onClick={() => agentActions.discard()}>
              discard
            </Button>
            </ButtonGroup>
            <span className={styles.changesHint}>{on.length ? 'One undo takes it all back' : 'Nothing ticked: apply closes it'}</span>
          </div>
        </>
      )}
    </section>
  )
}

// A change's words without the model's short ids: gone before the name they come with, else the name in their place. What
// is in quotes is someone's own words, left as written.
const unshort = (text: string) =>
  text
    .split(/("[^"]*")/)
    .map((part, i, all) => (i % 2 ? part : part.replace(/\b[cptxkevfdmu]\d+\b(\s*$)?/g, (id, end?: string) => (end !== undefined && all[i + 1] ? '' : (namedOfShort(id.trim())?.name ?? id)))))
    .join('')

// A removed item: only its verb struck (`delete a card`), what it names left readable.
function ItemText({ line, struck, strike }: { line: string; struck: boolean; strike?: string }) {
  // A merge (S17): only the merged card's name struck.
  const at0 = strike ? line.indexOf(strike) : -1
  if (strike && at0 >= 0)
    return (
      <span className={styles.itemText}>
        {line.slice(0, at0)}
        <span data-struck>{strike}</span>
        {line.slice(at0 + strike.length)}
      </span>
    )
  if (!struck) return <span className={styles.itemText}>{line}</span>
  const at = line.indexOf(': ')
  if (at < 0) return <span className={styles.itemText} data-struck>{line}</span>
  return (
    <span className={styles.itemText}>
      <span data-struck>{line.slice(0, at)}</span>
      {line.slice(at)}
    </span>
  )
}

const STATE_WORDS: Record<Extract<Entry, { kind: 'changes' }>['state'], string> = {
  pending: 'nothing written yet',
  applying: 'applying…',
  applied: 'applied',
  undone: 'undone',
  discarded: 'discarded',
  revising: 'being revised…',
  unapplied: 'not applied',
}

const SETTLED = ['applied', 'undone', 'discarded']

// A new document (D-381): its name, how long, its first words, never its text here; `read` opens it beside the column
// (D-382), and the preview's `create` makes it.
const docText = (i: ChangeLine) => (i.diff ?? []).map((l) => l.text).join('\n')
function docLine(i: ChangeLine) {
  const n = (i.diff ?? []).filter((l) => l.text.trim()).length
  return `new document "${i.doc!.title}" · ${plural(n, 'line')}, ${i.doc!.shared ? 'shared with everyone here' : 'private to you'}`
}
// Its first line of prose (past the title and headings), cut short.
function docStart(i: ChangeLine) {
  const line = (i.diff ?? []).map((l) => l.text.trim()).find((t) => t && !t.startsWith('#'))
  if (!line) return ''
  const words = line.replace(/^[-*>]\s+/, '')
  return words.length > 90 ? `${words.slice(0, 90).trimEnd()}…` : words
}

// What a change does, as a sign: a new thing, one taken away, one changed.
const Sign = ({ sign }: { sign: ChangeLine['sign'] }) => (
  <span className={styles.itemMark} data-sign={sign === '+' ? 'add' : sign === '−' ? 'remove' : 'change'} aria-hidden>
    {sign === '+' ? <PlusIcon /> : sign === '−' ? <MinusIcon /> : <EditIcon />}
  </span>
)

function ChangeRow({ i, live, current, onGo }: { i: ChangeLine; live: boolean; current: boolean; onGo: () => void }) {
  const draft = useDocUi((s) => s.draft)
  if (i.op === 'create_document' && i.doc) {
    const viewing = draft?.item === i.id
    return (
      <li className={styles.item} data-off={!i.on || undefined} data-current={current || viewing || undefined}>
        {live && <Checkbox className={styles.itemTick} checked={i.on} aria-label={`${i.on ? 'untick' : 'tick'}: ${docLine(i)}`} onChange={(on) => agentActions.tick(i.id, on)} disabled={!i.on && !!i.needs} />}
        <Sign sign={i.sign} />
        <span className={styles.itemLine}>
          <ItemText line={docLine(i)} struck={false} />
          {docStart(i) && <span className={styles.docStart}>“{docStart(i)}”</span>}
          {i.why && <span className={styles.why}>{i.why}</span>}
        </span>
        {live && i.on && (
          <Button
            className={styles.docView}
            pressed={viewing}
            title={viewing ? 'close the page' : 'read it beside the chat, as the document it would be'}
            onClick={() =>
              useDocUi.setState(
                viewing
                  ? { draft: null, beside: false }
                  : { reading: null, editing: false, beside: true, draft: { item: i.id, title: i.doc!.title, text: docText(i), shared: i.doc!.shared } },
              )
            }
          >
            {viewing ? 'reading' : 'read'}
          </Button>
        )}
      </li>
    )
  }
  const line = unshort(i.line)
  return (
    <li className={styles.item} data-diff={i.diff || i.type ? '' : undefined} data-delete={i.delete || undefined} data-off={!i.on || undefined} data-current={current || undefined}>
      {live && (
        <Checkbox
          className={styles.itemTick}
          checked={i.on}
          aria-label={`${i.on ? 'untick' : 'tick'}: ${line}`}
          title={i.needs ? `off: it needs ${unshort(i.needs.join(', '))}` : i.on ? 'untick: leave this change out' : 'tick: put it back'}
          onChange={(on) => agentActions.tick(i.id, on)}
          disabled={!i.on && !!i.needs}
        />
      )}
      <Sign sign={i.sign} />
      <span className={styles.itemLine} onClick={live && i.on ? onGo : undefined} data-go={(live && i.on) || undefined}>
        <ItemText line={line} struck={i.delete} strike={i.strike && unshort(i.strike)} />
        {i.why && <span className={styles.why}>{i.why}</span>}
        {i.needs && <span className={styles.needs}>Off: it needs {unshort((i.needsWords ?? i.needs).join('; '))}</span>}
      </span>
      {i.diff && <NotesDiff lines={i.diff} />}
      {live && i.on && i.type && <TypeSample type={i.type} />}
    </li>
  )
}

// After an accept: a tick, `Applied`, what and where, `undo`; undone, `Undone`; a discard, its own words.
function ReportLine({ entry }: { entry: Extract<Entry, { kind: 'report' }> }) {
  const r = entry.report
  const wf = useAgent((s) => s.chat.wf)
  // Only the last applied step can be undone from here (browser.ts' undoAgentStep checks it's still the last).
  const current = wf.phase === 'applied' && wf.report?.step?.key && wf.report.step.key === r.step?.key
  const shown = current ? wf.report! : r
  // What it wrote and is still there (undone, or deleted since: nothing to open).
  const { documents } = useWs()
  const docs = shown.undone ? [] : (r.docs ?? []).flatMap((id) => documents.filter((d) => d.id === id))
  if (!r.step) {
    return (
      <p className={styles.status}>
        <span className={styles.statusText}>{r.text}</span>
      </p>
    )
  }
  const what = [`${plural(entry.count, 'change')}`, ...entry.wheres.slice(0, 3), ...(r.notDone.length ? [`${r.notDone.length} left out`] : [])]
  return (
    <div className={styles.status} data-undone={shown.undone || undefined}>
      <span className={styles.statusMark} aria-hidden>
        {shown.undone ? <TurnLeftIcon /> : <CheckIcon />}
      </span>
      <span className={styles.statusWord}>{shown.undone ? 'Undone' : 'Applied'}</span>
      <span className={styles.statusText}>{what.join(' · ')}</span>
      {(docs.length > 0 || (current && !shown.undone)) && (
        <ButtonGroup className={styles.undo}>
          {docs.map((d, i) => (
            <Button key={d.id} title={`read "${d.title}"`} onClick={() => useDocUi.setState({ reading: d.id, editing: false, beside: true, draft: null })}>
              {docs.length > 1 ? `open ${i + 1}` : 'open'}
            </Button>
          ))}
          {current && !shown.undone && (
            <Button onClick={() => agentActions.undo()} disabled={shown.undoing}>
              {shown.undoing ? 'undoing…' : 'undo'}
            </Button>
          )}
        </ButtonGroup>
      )}
      {!shown.undone && <NoList docs={docs} />}
      {current && wf.error && <span className={styles.reportError}>{wf.error}</span>}
    </div>
  )
}

// What it wrote is saved to the documents (D-383): a documents list shows it (it shows every document you can see).
// With none on this canvas it shows nowhere, so the report says so and offers one, never made unasked (a shared canvas).
function NoList({ docs }: { docs: { id: string }[] }) {
  const { wid, workspace, pieces, spots, cards, listRows, documents } = useWs()
  const { user } = useAuth()
  if (!docs.length || !user) return null
  const role = workspace.roles[user.id]
  if (role !== 'owner' && role !== 'editor') return null
  const here = piecesOn(canvasHere(), pieces, spots)
  const lists = here.filter((p) => kindOfPiece(p) === 'documents')
  const shown = new Set(lists.flatMap((p) => listed(documents, documentsOf(p), user.id).map((d) => d.id)))
  if (docs.every((d) => shown.has(d.id))) return null
  const add = () => {
    // The page beside the column would cover where it lands.
    useDocUi.setState({ reading: null, draft: null, editing: false, beside: false })
    void addPiece(wid, 'documents', canvasCenter(wid), shownPieces(here, cards, listRows))
  }
  return (
    <span className={styles.noList}>
      <span>{lists.length ? 'not in this canvas\'s documents list' : 'no documents list on this canvas'}</span>
      {!lists.length && (
        <Button title="put a documents list where you're looking: it shows this and every document you can see" onClick={add}>
          + add a list
        </Button>
      )}
    </span>
  )
}
