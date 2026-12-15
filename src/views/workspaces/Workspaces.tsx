// The workspaces page (D-480, replacing D-338's and D-390's looks; docs/specs/workspaces-page.md): for going back to
// work. A greeting that says in two numbers what waits for you and how many workspaces moved while you were away, and
// the one field (find, start, paste a code) at its right. Under it two parts that read apart: your workspaces as tiles
// in each one's own colour on the left (the one you left first and big), and on the right what waits for you, each
// with what you can do about it, then what happened while you were away. A first visit: the same page, the start where
// the tiles go. A .zip dropped anywhere imports.
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type DragEvent } from 'react'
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
import { Hud } from '../../ui/patterns/Hud'
import { Toast } from '../../ui/patterns/Toast'
import { useWork } from '../../state/work'
import { HazardConfirm } from '../../ui/patterns/HazardConfirm'
import type { PromptEntry } from '../../ui/foundation/promptModel'
import { ContextMenu } from '../../ui/patterns/ContextMenu'
import { Dialog } from '../../ui/patterns/Dialog'
import { learn } from '../../onboarding/learn'
import { WORKSPACE_NAME_MAX } from '../../model/limits'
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

type Ask = { kind: 'rename'; w: WithId<Workspace> } | { kind: 'delete' | 'leave'; w: WithId<Workspace> }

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
  // The page takes the whole width only on a first visit once it's known nothing waits on the right (an invite, a
  // request, an address to confirm); with workspaces the right column keeps its place, so nothing jumps when what
  // waits or what moved comes in after the page.
  const wide = none && !invites.isLoading && !requests.isLoading && !invites.data.length && !requests.data.length && user.confirmed !== false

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
  const make = async (name: string) => {
    setBusy(true)
    setNote(null)
    try {
      const id = await createWorkspace(name, user.id)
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
  // A new workspace is named in the field and made from there (no window): what starts one brings you to it.
  const toField = () => prompt.current?.focus()
  // The one field: find, start, paste a code. At the right of `Your workspaces`, a first visit too.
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
      onNew={toField}
      onOpenNoted={go}
      onKeyDown={(e) => {
        if (!rows.length) return
        if (e.key === 'ArrowDown') (e.preventDefault(), setPick((p) => (p + 1) % rows.length))
        if (e.key === 'ArrowUp') (e.preventDefault(), setPick((p) => (p - 1 + rows.length) % rows.length))
        if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) (e.preventDefault(), run(rows[pick], true))
      }}
    />
  )
  return (
    <main className={styles.page} data-wide={wide || undefined} onDragOver={onDragOver} onDragLeave={(e) => !e.relatedTarget && setDragging(false)} onDrop={onDrop}>
      <Hud mark />

      <div className={styles.wrap}>
        <header className={styles.head}>
          <div className={styles.hello}>
            <Appear as="h1" className={styles.title} duration={400}>
              {none ? 'Welcome' : greeting()}
              {user.name ? `, ${first(user.name)}` : ''}
            </Appear>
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
            <section className={styles.left} aria-label="Your workspaces">
              {/* `Your workspaces` and the field at its right, a first visit too. */}
              <div className={styles.tilesHead}>
                <h2 className={styles.h2}>Your workspaces</h2>
                {find}
              </div>
              {none ? (
                <FirstVisit name={rows[pick]?.kind === 'new' ? rows[pick].name : ''} busy={busy} onField={toField} onMake={(name) => !busy && void make(name)} onFile={() => file.current?.click()} />
              ) : (
                <>
                  <div className={styles.tiles}>
                    {sorted.map((w, i) => (
                      <Appear key={w.id} className={i === 0 ? styles.wide : undefined}>
                        <WorkspaceTile w={w} uid={user.id} visit={visits.data[w.id]} glance={glances[w.id]} asking={asking[w.id] ?? 0} hue={hues.get(w.id)} big={i === 0} onOpen={() => go(w.id)} onMenu={openMenu(w)} />
                      </Appear>
                    ))}
                    <Appear>
                      <PieceCard as="button" bare tier="m" onOpen={toField} className={styles.newTile}>
                        <span className={styles.plus} aria-hidden>
                          +
                        </span>
                        <span className={styles.newName}>New workspace</span>
                        <span className={styles.newLine}>Name it in the field above.</span>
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

// ── A first visit ("Ayna", D-481): the big tile is the workspace you're about to make, in the colour a first one takes;
// what's typed in the field is written on it as its name, and its button makes it. Under it, joining a teammate's and
// bringing one in as two tiles (the onboarding's `workspaces-empty` choices draw over them, D-315). ──────────────────
const FIRST_HUE = { '--hue': 'var(--ws-hue-1)' } as CSSProperties
const JOIN_HUE = { '--hue': 'var(--ws-hue-2)' } as CSSProperties
const IMPORT_HUE = { '--hue': 'var(--ws-hue-5)' } as CSSProperties

// `name`: what the field would make, '' while nothing is typed or what's picked there isn't a new one (a code).
function FirstVisit({ name, busy, onField, onMake, onFile }: { name: string; busy: boolean; onField: () => void; onMake: (name: string) => void; onFile: () => void }) {
  return (
    <>
      <Appear>
        <PieceCard tier="l" bare onOpen={onField} className={`${styles.tile} ${styles.firstTile}`} style={FIRST_HUE} data-big>
          <div className={styles.tileTop}>
            <h3 className={`${styles.tileName} ${styles.firstName}`} data-ghost={!name || undefined}>
              {name || 'Your first workspace'}
            </h3>
          </div>
          <p className={styles.tileLine}>{name ? 'It opens on its own canvas, and the welcome shows you round.' : 'Type its name in the field above: it’s written here as you type.'}</p>
          <div className={styles.tilePic} aria-hidden>
            <WorkspacePicture summary={null} sample />
          </div>
          <Button size="lg" tone="primary" className={styles.tileOpen} working={busy} onClick={() => (name ? onMake(name) : onField())}>
            {name ? `create ${name}` : 'start one'}
          </Button>
        </PieceCard>
      </Appear>
      <div className={styles.starts} data-learn="workspaces-empty">
        <Appear>
          <PieceCard tier="m" bare onOpen={onField} className={`${styles.tile} ${styles.firstWay}`} style={JOIN_HUE}>
            <div className={styles.tileTop}>
              <h3 className={styles.tileName}>Join a teammate’s</h3>
            </div>
            <p className={styles.tileLine}>Paste the code they gave you in the field above. An owner lets you in.</p>
            <span className={styles.firstCode} aria-hidden>
              ABCD-EFGH
            </span>
          </PieceCard>
        </Appear>
        <Appear>
          <PieceCard tier="m" bare className={`${styles.tile} ${styles.firstWay}`} style={IMPORT_HUE}>
            <div className={styles.tileTop}>
              <h3 className={styles.tileName}>Bring one in</h3>
            </div>
            <p className={styles.tileLine}>A .zip exported from North Star. Drop it anywhere on this page.</p>
            <Button className={styles.tileOpen} onClick={onFile}>
              choose file
            </Button>
          </PieceCard>
        </Appear>
      </div>
    </>
  )
}

// ── Rename: a name in a window ─────────────────────────────────────────────────────────────────────────────────────
function NameWindow({ title, name, onCancel, onDone }: { title: string; name: string; onCancel: () => void; onDone: (name: string) => void }) {
  const [value, setValue] = useState(name)
  const done = () => value.trim() && onDone(value.trim())
  return (
    <Dialog
      title={title}
      onClose={onCancel}
      foot={
        <>
          <Button onClick={onCancel}>cancel</Button>
          <Button tone="primary" disabled={!value.trim()} onClick={done}>
            rename
          </Button>
        </>
      }
    >
      <Field value={value} onChange={setValue} label="Name" placeholder="e.g. Pet-sitting marketplace" maxLength={NAME_MAX} onEnter={done} autoFocus />
    </Dialog>
  )
}
