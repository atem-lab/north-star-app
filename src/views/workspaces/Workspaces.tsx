// The workspaces page (D-480, replacing D-338's and D-390's looks; docs/specs/workspaces-page.md): for going back to
// work. A greeting that says in two numbers what waits for you and how many workspaces moved while you were away, and
// the one field (find, start, paste a code) at its right. Under it two parts that read apart: your workspaces as tiles
// in each one's own colour on the left (the one you left first and big), and on the right what waits for you, each
// with what you can do about it, then what happened while you were away. A first visit: the same page, the start where
// the tiles go. A .zip dropped anywhere imports.
import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { workspacePath } from '../../app/paths'
import type { AuthUser } from '../../data/auth'
import type { WithId } from '../../data/hooks'
import type { Workspace } from '../../data/model'
import {
  createWorkspace,
  deleteWorkspace,
  JoinError,
  leaveWorkspace,
  renameWorkspace,
  requestToJoin,
  useMyInvites,
  useMyJoinRequests,
  useMyWorkspaces,
  useJoinRequests,
  canEditIn,
  isOwnerOf,
  ownerCount,
  INVITE_CODE_TYPED,
} from '../../data/workspaces'
import { SINCE_MAX, sinceLines, useMyTasks, useNames, useNewTasks, useSince, useVisits, type Visit } from '../../data/glance'
import { useHoldPage } from '../../state/curtain'
import { workspacesPage } from '../../app/app.parts'
import { Appear } from '../../ui/primitives/Appear'
import { Button } from '../../ui/primitives/Button'
import { Field } from '../../ui/primitives/Field'
import { Num } from '../../ui/primitives/Rule'
import { Hud } from '../../ui/patterns/Hud'
import { Toast } from '../../ui/patterns/Toast'
import { useWork } from '../../state/work'
import { HazardConfirm } from '../../ui/patterns/HazardConfirm'
import type { PromptEntry } from '../../ui/foundation/promptModel'
import { ContextMenu } from '../../ui/patterns/ContextMenu'
import { Dialog } from '../../ui/patterns/Dialog'
import { learn } from '../../onboarding/learn'
import { DESCRIPTION_MAX, WORKSPACE_NAME_MAX } from '../../model/limits'
import { WorkspaceTile, type Glance } from './pieces'
import { AwayPanel, WaitingPanel } from './ForYou'
import { WorkspaceFind, type Note, type Row } from './WorkspaceFind'
import { first, workspaceHues } from './glanceWords'
import { PieceCard } from '../../ui/patterns/PieceCard'
import { WorkspacePicture } from './WorkspacePicture'
import styles from './Workspaces.module.css'
import { keysTaken } from '../../ui/foundation/focus'
import { codeText, authorName, cut } from '../../model/words'
import { PartView } from '../../ui/patterns/PartView'
import { coach, importing } from './workspaces.parts'

// An invite code as typed (workspaces.ts): with the dash it reads as a code first; without, a name first (`Pazarlar`).
const CODE = INVITE_CODE_TYPED
const NAME_MAX = WORKSPACE_NAME_MAX

type Ask = { kind: 'new'; name: string } | { kind: 'rename'; w: WithId<Workspace> } | { kind: 'delete' | 'leave'; w: WithId<Workspace> }

export function Workspaces({ user }: { user: AuthUser }) {
  const workspaces = useMyWorkspaces(user.id)
  const navigate = useNavigate()
  const ids = useMemo(() => workspaces.data.map((w) => w.id).sort(), [workspaces.data])
  const visits = useVisits(ids, user.id)
  useHoldPage(workspacesPage, workspaces.isLoading)
  // Your last visit first; never visited, when it was made (D-338).
  const sorted = useMemo(
    () => [...workspaces.data].sort((a, b) => (visits.data[b.id]?.visited ?? b.createdAt) - (visits.data[a.id]?.visited ?? a.createdAt)),
    [workspaces.data, visits.data],
  )
  // An address not confirmed can't read its invites (D-474): none asked for, and NeedsYou says why.
  const invites = useMyInvites(user.confirmed === false ? null : user.email)
  const requests = useMyJoinRequests(user.id)
  // A request's note is over once the request is (let in: the workspace is in the list now).
  const askedFor = requests.data.map((r) => r.workspaceId).join()
  useEffect(() => {
    setNote((n) => (n?.asked && !askedFor.split(',').includes(n.asked) ? null : n))
  }, [askedFor])
  const none = !workspaces.isLoading && sorted.length === 0

  const [typed, setTyped] = useState('')
  const [pick, setPick] = useState(0)
  // `asked`: the workspace a request was sent to; the note goes once that request is gone (let in, denied, withdrawn).
  const [note, setNote] = useState<Note | null>(null)
  const [ask, setAsk] = useState<Ask | null>(null)
  const [menu, setMenu] = useState<{ at: [number, number]; w: WithId<Workspace> } | null>(null)
  const [busy, setBusy] = useState(false)
  const [dragging, setDragging] = useState(false)
  const prompt = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null)
  const file = useRef<HTMLInputElement>(null)
  // What the page knows of each workspace without opening it, read by one GlanceOf each and gathered here.
  const [glances, setGlances] = useState<Record<string, Glance>>({})
  const onGlance = useCallback((wid: string, g: Glance) => setGlances((all) => ({ ...all, [wid]: g })), [])
  // Each workspace its own colour, in the order they were made; invites after.
  const hues = useMemo(() => workspaceHues(sorted, invites.data.map((i) => i.workspaceId)), [sorted, invites.data])
  // People asking to join the ones you own (only owners may read them): said in the list and on each one's card.
  const owned = useMemo(() => sorted.filter((w) => isOwnerOf(w, user.id)), [sorted, user.id])
  const [asking, setAsking] = useState<Record<string, number>>({})
  const onAsking = useCallback((wid: string, n: number) => setAsking((a) => (a[wid] === n ? a : { ...a, [wid]: n })), [])

  const go = (wid: string) => navigate(workspacePath(wid))
  const goNewTab = (wid: string) => window.open(new URL(workspacePath(wid), window.location.href).href, '_blank', 'noopener')

  // ── What's typed: your workspaces that match, then a new one or a code ──
  const q = typed.trim()
  const rows: Row[] = useMemo(() => {
    if (!q) return []
    const isCode = CODE.test(q)
    const low = q.toLowerCase()
    const found: Row[] = sorted.filter((w) => w.name.toLowerCase().includes(low)).map((w) => ({ kind: 'ws', w }))
    // A name you already have can be made again (two ideas may share one): the match stays first, so ↵ opens it.
    const make: Row = { kind: 'new', name: q.slice(0, NAME_MAX), again: sorted.some((w) => w.name.toLowerCase() === low) }
    const code: Row = { kind: 'code', code: q.toUpperCase() }
    // `+ new` is always there; a code is offered beside it, first only when typed with its dash.
    if (isCode) found.push(...(q.includes('-') ? [code, make] : [make, code]))
    else found.push(make)
    return found
  }, [q, sorted])
  useEffect(() => setPick(0), [q])

  const warn = useCallback((text: string) => setNote({ text, tone: 'warn' }), [])
  const make = async (name: string, description?: string) => {
    setBusy(true)
    setNote(null)
    try {
      const id = await createWorkspace(name, user.id, description)
      learn('ws-made')
      go(id)
    } catch (e) {
      setNote({ text: (e as Error).message, tone: 'warn' })
      setBusy(false)
    }
  }
  const join = async (code: string) => {
    setBusy(true)
    setNote(null)
    try {
      const result = await requestToJoin(code, user)
      if (result.status === 'member') return go(result.workspaceId)
      setTyped('')
      setNote({ text: 'Request sent. An owner lets you in from their settings; it waits on the right until then.', tone: 'ok', asked: result.workspaceId })
      learn('join-requested')
    } catch (e) {
      setNote({ text: e instanceof JoinError ? e.message : 'Could not send the request. Check the code and try again.', tone: 'warn' })
    }
    setBusy(false)
  }
  const importFile = async (f: File | undefined) => {
    if (!f) return
    setBusy(true)
    setNote(null)
    // Said at the foot (D-453): it can take a while, and the page stays usable meanwhile.
    const { start, end } = useWork.getState()
    const job = start(`Importing ${cut(f.name, 28)}`)
    try {
      // Reading a file and writing a workspace from it: fetched when someone imports one (D-451).
      const [{ importWorkspace }, { readBundle }] = await importing.load()
      const result = await importWorkspace(await readBundle(f), user.id, authorName(user))
      learn('ws-made')
      end(job, 'well', `${cut(f.name, 28)} is imported`)
      if (!result.skipped) return go(result.workspaceId)
      const n = result.skipped
      setNote({ text: `Imported. ${n} ${n === 1 ? 'thing was' : 'things were'} left out: broken, or pointing at something not in the file.`, tone: 'ok', open: result.workspaceId })
    } catch (e) {
      // Said once, at the foot, where it stays until dismissed.
      end(job, 'ill', `${cut(f.name, 28)} wasn't imported`, (e as Error).message)
    } finally {
      setBusy(false)
      if (file.current) file.current.value = ''
    }
  }
  const run = (r: Row | undefined, newTab = false) => {
    if (!r) return
    if (r.kind === 'ws') return newTab ? goNewTab(r.w.id) : go(r.w.id)
    if (r.kind === 'code') return void join(r.code)
    void make(r.name)
  }
  const submit = () => {
    if (busy) return
    if (!q) return sorted[0] ? go(sorted[0].id) : undefined
    run(rows[pick])
  }

  // Typing anywhere on the page types into the prompt (not while a field, a window or a menu has the keys).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      if (e.metaKey || e.ctrlKey || e.altKey || e.key.length !== 1) return
      if (keysTaken(t, { docked: true }) || ask || menu) return
      // Space on a button or link presses it; it never jumps to the prompt.
      if (e.key === ' ' && t?.closest?.('button, a, [role=button], [role=link], [role=checkbox], [role=tab], [role=option]')) return
      prompt.current?.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [ask, menu])

  // A .zip dropped anywhere imports it.
  const onDragOver = (e: DragEvent) => {
    if (![...e.dataTransfer.types].includes('Files')) return
    e.preventDefault()
    setDragging(true)
  }
  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragging(false)
    void importFile(e.dataTransfer.files[0])
  }

  const menuItems = (w: WithId<Workspace>): PromptEntry[] => {
    const owner = isOwnerOf(w, user.id)
    const items: PromptEntry[] = [
      { key: 'open', label: 'open', letter: 'o', onSelect: () => go(w.id) },
      { key: 'tab', label: 'open in a new tab', letter: 't', onSelect: () => goNewTab(w.id) },
    ]
    if (canEditIn(w, user.id)) items.push({ key: 'rename', label: 'rename…', letter: 'r', onSelect: () => setAsk({ kind: 'rename', w }) })
    if (owner)
      items.push({
        key: 'code',
        label: 'copy invite code',
        letter: 'c',
        hint: codeText(w.inviteCode),
        onSelect: () => {
          void navigator.clipboard?.writeText(codeText(w.inviteCode))
          setNote({ text: `${w.name}'s invite code copied.`, tone: 'ok' })
        },
      })
    items.push({ key: 'rule', heading: '' })
    if (!owner || ownerCount(w) > 1) items.push({ key: 'leave', label: 'leave…', letter: 'l', danger: true, onSelect: () => setAsk({ kind: 'leave', w }) })
    if (owner) items.push({ key: 'delete', label: 'delete…', letter: 'd', danger: true, onSelect: () => setAsk({ kind: 'delete', w }) })
    return items
  }
  const openMenu = (w: WithId<Workspace>) => (at: [number, number]) => setMenu({ at, w })

  const placeholder = none ? 'Name your first workspace, or paste a code' : 'Find, or name a new workspace'
  const newOne = () => setAsk({ kind: 'new', name: q.slice(0, NAME_MAX) })
  // The one field: find, start, paste a code. Beside `Your workspaces`; on a first visit under the greeting.
  const find = (
    <WorkspaceFind
      fieldRef={prompt}
      typed={typed}
      onType={setTyped}
      placeholder={placeholder}
      maxLength={NAME_MAX}
      rows={rows}
      pick={pick}
      visits={visits.data}
      hues={hues}
      busy={busy}
      note={note}
      onPick={setPick}
      onRun={(r) => run(r)}
      onSubmit={submit}
      onNew={newOne}
      onOpenNoted={go}
      onKeyDown={(e) => {
        if (!rows.length) return
        if (e.key === 'ArrowDown') (e.preventDefault(), setPick((p) => (p + 1) % rows.length))
        if (e.key === 'ArrowUp') (e.preventDefault(), setPick((p) => (p - 1 + rows.length) % rows.length))
        if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) (e.preventDefault(), run(rows[pick], true))
        // Tab on `+ new workspace`: name it and say what you're building first.
        const r = rows[pick]
        if (e.key === 'Tab' && !e.shiftKey && r?.kind === 'new') (e.preventDefault(), setAsk({ kind: 'new', name: r.name }))
      }}
    />
  )
  return (
    <main className={styles.page} onDragOver={onDragOver} onDragLeave={(e) => !e.relatedTarget && setDragging(false)} onDrop={onDrop}>
      <Hud mark />

      <div className={styles.wrap}>
        <header className={styles.head}>
          <div className={styles.hello}>
            <Appear as="h1" className={styles.title} duration={400}>
              {none ? 'Welcome' : greeting()}
              {user.name ? `, ${first(user.name)}` : ''}
            </Appear>
            {!workspaces.isLoading && none && <p className={styles.say}>A workspace is one startup idea: its customers, problems, rivals and plan, on a canvas you share.</p>}
            {!workspaces.isLoading && none && find}
          </div>
        </header>

        {workspaces.error && (
          <p className={styles.note} data-tone="warn">
            {workspaces.error.message}
          </p>
        )}

        {sorted.map((w) => (
          <GlanceOf key={w.id} wid={w.id} uid={user.id} visit={visits.data[w.id]} onGlance={onGlance} />
        ))}
        {owned.map((w) => (
          <AskingOf key={w.id} wid={w.id} onCount={onAsking} />
        ))}

        {workspaces.isLoading ? null : (
          <div>
            <section className={styles.left} aria-label={none ? 'Start' : 'Your workspaces'}>
              {none ? (
                <FirstVisit onFile={() => file.current?.click()} onNew={newOne} />
              ) : (
                <>
                  <div className={styles.tilesHead}>
                    <h2 className={styles.h2}>Your workspaces</h2>
                    {find}
                  </div>
                  <div className={styles.tiles}>
                    {sorted.map((w, i) => (
                      <Appear key={w.id} className={i === 0 ? styles.wide : undefined}>
                        <WorkspaceTile w={w} uid={user.id} visit={visits.data[w.id]} glance={glances[w.id]} asking={asking[w.id] ?? 0} hue={hues.get(w.id)} big={i === 0} onOpen={() => go(w.id)} onMenu={openMenu(w)} />
                      </Appear>
                    ))}
                    <Appear>
                      <PieceCard as="button" bare tier="m" onOpen={newOne} className={styles.newTile}>
                        <span className={styles.plus} aria-hidden>
                          +
                        </span>
                        <span className={styles.newName}>New workspace</span>
                        <span className={styles.newLine}>Name it and say what you’re building.</span>
                      </PieceCard>
                    </Appear>
                  </div>
                  <p className={styles.ways}>
                    <Button onClick={() => prompt.current?.focus()}>join with a code</Button>
                    <Button onClick={() => file.current?.click()}>import a .zip</Button>
                  </p>
                </>
              )}
            </section>
            <aside className={styles.side}>
              <WaitingPanel user={user} workspaces={sorted} glances={glances} visits={visits.data} asking={asking} invites={invites.data} requests={requests.data} hues={hues} onOpen={go} onError={warn} />
              {!none && <AwayPanel workspaces={sorted} glances={glances} hues={hues} />}
            </aside>
          </div>
        )}
      </div>

      {/* the hidden file picker `choose file` opens */}
      <input /* kit-ok: the hidden file picker */ ref={file} id="ws-import" type="file" accept=".zip,.json,application/zip,application/json" hidden onChange={(e) => void importFile(e.target.files?.[0])} />

      {dragging && (
        <div className={styles.drop} aria-hidden>
          <span>drop to import as a new workspace</span>
        </div>
      )}

      {menu && (
        <div className={styles.layer}>
          <ContextMenu at={menu.at} items={menuItems(menu.w)} what="workspace" prompt={menu.w.name} onClose={() => setMenu(null)} />
        </div>
      )}

      {ask?.kind === 'new' && <NameWindow title="New workspace" name={ask.name} withAbout onCancel={() => setAsk(null)} onDone={(name, about) => (setAsk(null), void make(name, about))} />}
      {ask?.kind === 'rename' && (
        <NameWindow
          title="Rename"
          name={ask.w.name}
          onCancel={() => setAsk(null)}
          onDone={(name) => {
            const w = ask.w
            setAsk(null)
            if (name && name !== w.name) renameWorkspace(w.id, name).catch((e: Error) => setNote({ text: e.message, tone: 'warn' }))
          }}
        />
      )}
      {(ask?.kind === 'delete' || ask?.kind === 'leave') && (
        <HazardConfirm
          title={ask.kind === 'delete' ? `Delete ${ask.w.name}?` : `Leave ${ask.w.name}?`}
          lines={ask.kind === 'delete' ? ['Everything in it goes, for everyone in it.', 'This cannot be undone.'] : ['An owner has to let you in again.']}
          confirm={ask.kind}
          onCancel={() => setAsk(null)}
          onConfirm={() => {
            const { w, kind } = ask
            setAsk(null)
            if (kind !== 'delete') return void leaveWorkspace(w.id, user.id).catch((e: Error) => setNote({ text: e.message, tone: 'warn' }))
            // Deleting reads and removes everything in it: said at the foot while it goes (D-453).
            const { start, end } = useWork.getState()
            const job = start(`Deleting ${w.name}`)
            deleteWorkspace(w.id, w.inviteCode, user.id).then(
              () => end(job, 'well', `${w.name} is deleted`),
              (e: Error) => end(job, 'ill', `${w.name} wasn't deleted`, e.message),
            )
          }}
        />
      )}

      <Toast />
      {/* The onboarding's coach (D-315), a part of its own: the page shows without it, and goes on without it when
          its code can't be fetched. */}
      <PartView of={coach}>
        {(m) => (
          <>
            <m.Coach />
            <Listed loading={workspaces.isLoading} empty={workspaces.data.length === 0} />
          </>
        )}
      </PartView>
    </main>
  )
}

// The list loaded, said to the coach (D-315). Mounted with it (both wait for its chunk), so it's listening by then.
function Listed({ loading, empty }: { loading: boolean; empty: boolean }) {
  useEffect(() => void (!loading && learn('workspaces-open', { empty })), [loading]) // eslint-disable-line react-hooks/exhaustive-deps
  return null
}

// What the page knows of one workspace without opening it (glance.ts): the tasks given to you, what others did since
// your visit and their names, how many tasks are new for you. Reported up when it changes.
function GlanceOf({ wid, uid, visit, onGlance }: { wid: string; uid: string; visit: Visit | undefined; onGlance: (wid: string, g: Glance) => void }) {
  const tasks = useMyTasks(wid, uid)
  const since = useSince(wid, uid, visit?.visited, SINCE_MAX).data
  const names = useNames(wid, sinceLines(since).map((l) => l.by))
  const newTasks = useNewTasks(wid, uid, visit?.tasks)
  // Its reads give new lists on every draw: what they hold decides whether the page hears of it.
  const key = JSON.stringify([tasks, since, names, newTasks])
  useEffect(() => onGlance(wid, { tasks, since, names, newTasks }), [wid, key, onGlance]) // eslint-disable-line react-hooks/exhaustive-deps
  return null
}

// Good morning, afternoon or evening, by this computer's clock.
const MORNING_ENDS = 12
const AFTERNOON_ENDS = 18
function greeting() {
  const h = new Date().getHours()
  return h < MORNING_ENDS ? 'Good morning' : h < AFTERNOON_ENDS ? 'Good afternoon' : 'Good evening'
}

function AskingOf({ wid, onCount }: { wid: string; onCount: (wid: string, n: number) => void }) {
  const n = useJoinRequests(wid).data.length
  useEffect(() => onCount(wid, n), [wid, n, onCount])
  return null
}

// The import card's words.
const IMPORT_TITLE = 'Bring one in'
const IMPORT_LINE = 'A .zip exported from North Star: drop it anywhere on this page.'

// ── The three ways in (the onboarding's `workspaces-empty` choices draw over them, D-315) ────────────────────────────
function StartRow({ onFile }: { onFile: () => void }) {
  return (
    <div className={styles.starts} data-learn="workspaces-empty">
      <Appear>
        <PieceCard tone="var(--accent-magenta)" name="new" className={styles.info}>
          <span className={styles.needT}>Start one</span>
          <span className={styles.needS}>Name it in the field at the top.</span>
        </PieceCard>
      </Appear>
      <Appear>
        <PieceCard tone="var(--accent-cyan)" name="join" className={styles.info}>
          <span className={styles.needT}>Join a teammate's</span>
          <span className={styles.needS}>Paste the code they gave you in the field at the top. An owner lets you in.</span>
        </PieceCard>
      </Appear>
      <Appear>
        <PieceCard tone="var(--accent-blue)" name="import" className={styles.info}>
          <span className={styles.needT}>{IMPORT_TITLE}</span>
          <span className={styles.needS}>{IMPORT_LINE}</span>
          <span className={styles.acts}>
            <Button onClick={onFile}>choose file</Button>
          </span>
        </PieceCard>
      </Appear>
    </div>
  )
}

// ── A first visit: the same page, the start where the tiles go ─────────────────────────────────────────────────────
function FirstVisit({ onFile, onNew }: { onFile: () => void; onNew: () => void }) {
  return (
    <>
      <Appear>
        <PieceCard tier="l" className={styles.first}>
          <div className={styles.firstSide}>
            <h2 className={styles.firstName}>Your first workspace</h2>
            <ol className={styles.steps}>
              {['Name it, and say in a line what you’re building', 'It opens on its own canvas', 'The welcome shows you round, in about a minute'].map((t, i) => (
                <li key={t}>
                  <Num n={String(i + 1)} className={styles.stepN} /> {t}
                </li>
              ))}
            </ol>
            <Button size="lg" tone="primary" className={styles.firstGo} onClick={onNew}>
              start one
            </Button>
          </div>
          <div className={styles.firstPic} aria-hidden>
            <WorkspacePicture summary={null} sample />
          </div>
        </PieceCard>
      </Appear>
      <StartRow onFile={onFile} />
    </>
  )
}

// ── New workspace / rename: a name (and what you're building) in a window ────────────────────────────────────────
function NameWindow({ title, name, withAbout, onCancel, onDone }: { title: string; name: string; withAbout?: boolean; onCancel: () => void; onDone: (name: string, about?: string) => void }) {
  const [value, setValue] = useState(name)
  const [about, setAbout] = useState('')
  const done = () => value.trim() && onDone(value.trim(), about.trim() || undefined)
  return (
    <Dialog
      title={title}
      onClose={onCancel}
      foot={
        <>
          <Button onClick={onCancel}>cancel</Button>
          <Button tone="primary" disabled={!value.trim()} onClick={done}>
            {withAbout ? 'create' : 'rename'}
          </Button>
        </>
      }
    >
      <Field value={value} onChange={setValue} label="Name" placeholder="e.g. Pet-sitting marketplace" maxLength={NAME_MAX} onEnter={done} autoFocus />
      {withAbout && <Field value={about} onChange={setAbout} label="What are you building?" placeholder="One line: who it's for and what it does (optional)" maxLength={DESCRIPTION_MAX} multiline />}
    </Dialog>
  )
}
