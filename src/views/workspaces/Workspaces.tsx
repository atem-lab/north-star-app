// The workspaces page (D-480, replacing D-338's and D-390's looks; docs/specs/workspaces-page.md): for going back to
// work. A greeting that says in two numbers what waits for you and how many workspaces moved while you were away, and
// the one field (find, start, paste a code) at its right. Under it two parts that read apart: your workspaces as tiles
// in each one's own colour on the left (the one you left first and big), and on the right what waits for you, each
// with what you can do about it, then what happened while you were away. A first visit: the same page, the start where
// the tiles go. A .zip dropped anywhere imports.
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type DragEvent, type Ref } from 'react'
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
  canEditIn,
  isOwnerOf,
  ownerCount,
  INVITE_CODE_TYPED,
} from '../../data/workspaces'
import { useGlanceAsk, useGlances, type Visit } from '../../data/glance'
import { useHoldPage } from '../../state/curtain'
import { workspacesPage } from '../../app/app.parts'
import { Appear } from '../../ui/primitives/Appear'
import { Button } from '../../ui/primitives/Button'
import { Window } from '../../ui/patterns/Window'
import { Field } from '../../ui/primitives/Field'
import { Hud } from '../../ui/patterns/Hud'
import { Toast } from '../../ui/patterns/Toast'
import { useWork } from '../../state/work'
import { HazardConfirm } from '../../ui/patterns/HazardConfirm'
import type { PromptEntry } from '../../ui/foundation/promptModel'
import { ContextMenu } from '../../ui/patterns/ContextMenu'
import { MenuHead } from '../../ui/patterns/MenuHead'
import { CodeIcon, DeleteIcon, EditIcon, LeaveIcon, OpenAwayIcon, OpenIcon } from '../../ui/icons/icons'
import { learn } from '../../onboarding/learn'
import { WORKSPACE_NAME_MAX } from '../../model/limits'
import { WorkspaceTile } from './pieces'
import { AwayPanel, WaitingPanel } from './ForYou'
import { WorkspaceFind, type Note, type Row } from './WorkspaceFind'
import { first, hueStyle, nextHue, workspaceHues } from './glanceWords'
import { nextGreeting } from './greetings'
import { PieceCard } from '../../ui/patterns/PieceCard'
import { WorkspacePicture } from './WorkspacePicture'
import styles from './Workspaces.module.css'
import { keysTaken } from '../../ui/foundation/focus'
import { codeText, authorName, cut } from '../../model/words'
import { PartView } from '../../ui/patterns/PartView'
import { coach, importing, packs } from './workspaces.parts'
import { USES } from '../../model/uses'
import type { UseId } from '../../model/shapes'

// An invite code as typed (workspaces.ts): with the dash it reads as a code first; without, a name first (`Pazarlar`).
const CODE = INVITE_CODE_TYPED
const NAME_MAX = WORKSPACE_NAME_MAX

type Ask = { kind: 'rename'; w: WithId<Workspace> } | { kind: 'delete' | 'leave'; w: WithId<Workspace> }

export function Workspaces({ user }: { user: AuthUser }) {
  const workspaces = useMyWorkspaces(user.id)
  const navigate = useNavigate()
  const ids = useMemo(() => workspaces.data.map((w) => w.id).sort(), [workspaces.data])
  // What the server made of each workspace for you (docs/specs/glance.md): one listener for all of them; one not made
  // yet is asked for once.
  const glances = useGlances(user.id, ids)
  const unfetched = useGlanceAsk(glances, ids)
  const visits = useMemo(
    () => Object.fromEntries(Object.entries(glances.data).map(([w, g]) => [w, { visited: g.visited, tasks: g.tasksSeen } as Visit])),
    [glances.data],
  )
  useHoldPage(workspacesPage, workspaces.isLoading)
  // Your last visit first; never visited, when it was made (D-338).
  const sorted = useMemo(
    () => [...workspaces.data].sort((a, b) => (visits[b.id]?.visited ?? b.createdAt) - (visits[a.id]?.visited ?? a.createdAt)),
    [workspaces.data, visits],
  )
  // An address not confirmed can't read its invites (D-474): none asked for, and WaitingPanel says why.
  const invites = useMyInvites(user.confirmed === false ? null : user.email)
  const requests = useMyJoinRequests(user.id)
  // A request's note is over once the request is (let in: the workspace is in the list now).
  const askedFor = requests.data.map((r) => r.workspaceId).join()
  useEffect(() => {
    setNote((n) => (n?.asked && !askedFor.split(',').includes(n.asked) ? null : n))
  }, [askedFor])
  const none = !workspaces.isLoading && sorted.length === 0
  // By the clock, or every third opening in this browser a light line (greetings.ts); picked once as the page opens.
  const [hello] = useState(() => nextGreeting(user.name ? first(user.name) : undefined))
  // The list stands in the middle from its first frame; the margin note at the window's right edge, the page giving way
  // only as much as it needs once it holds something (D-481, D-510, the CSS's `.page:has(.sideIn:not(:empty))`).
  // Moved down, North Star folds to its cursor where the folded spine has it (D-510).
  const [folded, setFolded] = useState(false)

  const [typed, setTyped] = useState('')
  const [pick, setPick] = useState(0)
  // `asked`: the workspace a request was sent to; the note goes once that request is gone (let in, denied, withdrawn).
  const [note, setNote] = useState<Note | null>(null)
  const [ask, setAsk] = useState<Ask | null>(null)
  const [menu, setMenu] = useState<{ at: [number, number]; w: WithId<Workspace> } | null>(null)
  const [busy, setBusy] = useState(false)
  const [dragging, setDragging] = useState(false)
  // A new workspace is a tile at the head of the grid, its name typed on it (`draft`, null while there's none); joining
  // is a window with the code in eight boxes (D-506).
  const [draft, setDraft] = useState<string | null>(null)
  const [joinOpen, setJoinOpen] = useState(false)
  const draftField = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null)
  const prompt = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null)
  const file = useRef<HTMLInputElement>(null)
  // Each workspace its own colour, in the order they were made; invites after.
  const hues = useMemo(() => workspaceHues(sorted, invites.data.map((i) => i.workspaceId)), [sorted, invites.data])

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
  // `uses`: what it is for (D-530), as its tile ticked them; left out (made from the field), testing an idea. Made
  // first, then its bundles' types: if those fail the workspace stands, and the page says where to bring them in.
  const make = async (name: string, uses?: readonly UseId[]) => {
    setBusy(true)
    setNote(null)
    try {
      const id = await createWorkspace(name, user.id, undefined, uses)
      learn('ws-made')
      // Its bundles, Test an idea's too (its six are the app's: only its record is written).
      const bundles = USES.filter((u) => (uses ?? ['idea']).includes(u.id)).map((u) => u.bundle)
      if (bundles.length) {
        try {
          await (await packs.load()).startWith(id, user.id, authorName(user), bundles)
        } catch {
          // Test an idea alone brings no types (its six are the app's): its record missing, it still counts as installed
          // by its use case, so the workspace opens as it is.
          if (bundles.some((b) => b !== 'founder')) {
            setDraft(null)
            setBusy(false)
            return setNote({ text: `${name} is made, but its card types couldn’t be added. Open it and add them from Bundles.`, tone: 'warn' })
          }
        }
      }
      // Into it with Bundles beside the canvas, saying what came in (D-538 phase 2 step 4).
      navigate(`${workspacePath(id)}?place=bundles`)
    } catch (e) {
      setNote({ text: (e as Error).message, tone: 'warn' })
      setBusy(false)
    }
  }
  // What went wrong comes back (the join window says it in place, `quiet`), else it's said under the field.
  const join = async (code: string, quiet = false): Promise<string | null> => {
    setBusy(true)
    setNote(null)
    try {
      const result = await requestToJoin(code, user)
      if (result.status === 'member') return (go(result.workspaceId), null)
      setTyped('')
      // The join window says it itself (`quiet`); asked from the field, the note under it does.
      if (!quiet) setNote({ text: 'Request sent. An owner lets you in from their settings; it waits on the right until then.', tone: 'ok', asked: result.workspaceId })
      learn('join-requested')
      setBusy(false)
      return null
    } catch (e) {
      const text = e instanceof JoinError ? e.message : 'Could not send the request. Check the code and try again.'
      if (!quiet) setNote({ text, tone: 'warn' })
      setBusy(false)
      return text
    }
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
      { key: 'open', label: 'open', letter: 'o', quick: true, icon: <OpenIcon />, onSelect: () => go(w.id) },
      { key: 'tab', label: 'new tab', letter: 't', quick: true, icon: <OpenAwayIcon />, onSelect: () => goNewTab(w.id) },
    ]
    if (canEditIn(w, user.id)) items.push({ key: 'rename', label: 'rename', letter: 'r', quick: true, icon: <EditIcon />, onSelect: () => setAsk({ kind: 'rename', w }) })
    if (owner)
      items.push({
        key: 'code',
        label: 'copy invite code',
        letter: 'c',
        icon: <CodeIcon />,
        hint: codeText(w.inviteCode),
        onSelect: () => {
          void navigator.clipboard?.writeText(codeText(w.inviteCode))
          setNote({ text: `${w.name}'s invite code copied.`, tone: 'ok' })
        },
      })
    if (!owner || ownerCount(w) > 1) items.push({ key: 'leave', label: 'leave…', letter: 'l', danger: true, icon: <LeaveIcon />, onSelect: () => setAsk({ kind: 'leave', w }) })
    if (owner) items.push({ key: 'delete', label: 'delete…', letter: 'd', danger: true, icon: <DeleteIcon />, onSelect: () => setAsk({ kind: 'delete', w }) })
    return items
  }
  const openMenu = (w: WithId<Workspace>) => (at: [number, number]) => setMenu({ at, w })

  const placeholder = 'Find a workspace'
  // `+ new`: the new tile at the head of the grid, its name taking the keys (again, if it's there already). On a first
  // visit that tile is always there, and it is the page's prompt.
  const startNew = () => {
    setDraft((d) => d ?? '')
    setTimeout(() => (none ? prompt : draftField).current?.focus())
  }
  // The one field: find, start, paste a code. At the right of `Your workspaces`, a first visit too.
  const find = (
    <WorkspaceFind
      fieldRef={none ? undefined : prompt}
      typed={typed}
      onType={setTyped}
      placeholder={placeholder}
      maxLength={NAME_MAX}
      rows={rows}
      pick={pick}
      visits={visits}
      hues={hues}
      busy={busy}
      note={note}
      onPick={setPick}
      onRun={(r) => run(r)}
      onSubmit={submit}
      onNew={startNew}
      onJoin={() => setJoinOpen(true)}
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
    <>
    <Hud
      folded={folded}
      onFind={() => {
        const f = prompt.current
        f?.scrollIntoView({ block: 'center' })
        f?.focus()
      }}
      onNew={startNew}
      onJoin={() => setJoinOpen(true)}
      onFile={() => file.current?.click()}
    />
    <main className={styles.page} data-folded={folded || undefined} onScroll={(e) => setFolded(e.currentTarget.scrollTop > 0)} onDragOver={onDragOver} onDragLeave={(e) => !e.relatedTarget && setDragging(false)} onDrop={onDrop}>

      <div className={styles.wrap}>
        <header className={styles.head}>
          <div className={styles.hello}>
            <Appear as="h1" className={styles.title} duration={400}>
              {none ? `Welcome${user.name ? `, ${first(user.name)}` : ''}` : hello}
            </Appear>
          </div>
        </header>

        {workspaces.error && (
          <p className={styles.note} data-tone="warn">
            {workspaces.error.message}
          </p>
        )}

        {workspaces.isLoading ? null : (
          <div className={styles.body}>
            <section className={styles.left} aria-label="Your workspaces">
              {/* `Your workspaces` and the field at its right, a first visit too. */}
              <div className={styles.tilesHead}>
                <h2 className={styles.h2}>Your workspaces</h2>
                {find}
              </div>
              {none ? (
                <FirstVisit name={draft ?? ''} fieldRef={prompt} busy={busy} onType={setDraft} onMake={(name, uses) => !busy && void make(name, uses)} onJoin={() => setJoinOpen(true)} onFile={() => file.current?.click()} />
              ) : (
                <>
                  <div className={styles.tiles}>
                    {/* A new one, named where it will read (D-506). */}
                    {draft !== null && (
                      <Appear key="draft" className={styles.wide}>
                        <DraftTile name={draft} hue={hueStyle(nextHue(sorted.length))} fieldRef={draftField} busy={busy} onType={setDraft} onMake={(name, uses) => !busy && void make(name, uses)} onCancel={() => setDraft(null)} />
                      </Appear>
                    )}
                    {sorted.map((w, i) => (
                      <Appear key={w.id} className={i === 0 && draft === null ? styles.wide : undefined}>
                        <WorkspaceTile w={w} uid={user.id} glance={glances.data[w.id]} unfetched={unfetched.has(w.id)} hue={hues.get(w.id)} big={i === 0 && draft === null} onOpen={() => go(w.id)} onMenu={openMenu(w)} />
                      </Appear>
                    ))}
                    {/* Bringing one in, always last: a tile like theirs (D-506). */}
                    <Appear>
                      <ImportTile quiet onFile={() => file.current?.click()} />
                    </Appear>
                  </div>
                </>
              )}
            </section>
            <aside className={styles.side}>
              <div className={styles.sideIn}>
              <WaitingPanel user={user} workspaces={sorted} glances={glances.data} invites={invites.data} requests={requests.data} hues={hues} onOpen={go} onError={warn} />
              {!none && <AwayPanel workspaces={sorted} glances={glances.data} hues={hues} />}
              </div>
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

      {joinOpen && (
        <JoinWindow
          busy={busy}
          onCancel={() => setJoinOpen(false)}
          onAsk={async (code) => {
            const fault = await join(code, true)
            return fault
          }}
        />
      )}

      {/* Over everything, the right column too: the one positioner (ContextMenu's Popover, D-482). */}
      {menu && (
          <ContextMenu
            at={menu.at}
            items={menuItems(menu.w)}
            what="workspace"
            head={<MenuHead name={menu.w.name} meta={`${menu.w.memberIds.length === 1 ? 'only you' : `${menu.w.memberIds.length} people`} · you ${isOwnerOf(menu.w, user.id) ? 'own it' : canEditIn(menu.w, user.id) ? 'edit it' : 'read it'}`} />}
            onClose={() => setMenu(null)}
          />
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
            // The server deletes everything in it (D2): said at the foot while it goes (D-453).
            const { start, end } = useWork.getState()
            const job = start(`Deleting ${w.name}`)
            deleteWorkspace(w.id).then(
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
    </>
  )
}

// The list loaded, said to the coach (D-315). Mounted with it (both wait for its chunk), so it's listening by then.
function Listed({ loading, empty }: { loading: boolean; empty: boolean }) {
  useEffect(() => void (!loading && learn('workspaces-open', { empty })), [loading]) // eslint-disable-line react-hooks/exhaustive-deps
  return null
}

// ── A first visit ("Ayna", D-481): the big tile is the workspace you're about to make, in the colour a first one takes,
// its name typed on it (it is the page's prompt then: typing anywhere writes there), and its button makes it. Under
// it, joining a teammate's and bringing one in as two tiles (the onboarding's `workspaces-empty` choices draw over
// them, D-315). ──────────────────────────────────────────────────────────────────────────────────────────────────────
const FIRST_HUE = { '--hue': 'var(--ws-hue-1)' } as CSSProperties
const JOIN_HUE = { '--hue': 'var(--ws-hue-2)' } as CSSProperties
const IMPORT_HUE = { '--hue': 'var(--ws-hue-5)' } as CSSProperties

function FirstVisit({ name, fieldRef, busy, onType, onMake, onJoin, onFile }: { name: string; fieldRef: Ref<HTMLInputElement | HTMLTextAreaElement | null>; busy: boolean; onType: (v: string) => void; onMake: (name: string, uses: readonly UseId[]) => void; onJoin: () => void; onFile: () => void }) {
  return (
    <>
      <Appear>
        <DraftTile first name={name} hue={FIRST_HUE} fieldRef={fieldRef} busy={busy} onType={onType} onMake={onMake} />
      </Appear>
      <div className={styles.starts} data-learn="workspaces-empty">
        <Appear>
          <PieceCard tier="m" bare onOpen={onJoin} className={`${styles.tile} ${styles.firstWay}`} style={JOIN_HUE}>
            <div className={styles.tileTop}>
              <h3 className={styles.tileName}>Join a teammate’s</h3>
            </div>
            <p className={styles.tileLine}>Paste the code they gave you. An owner lets you in.</p>
            <span className={styles.firstCode} aria-hidden>
              ABCD-EFGH
            </span>
            <Button className={styles.tileOpen} onClick={onJoin}>
              join
            </Button>
          </PieceCard>
        </Appear>
        <Appear>
          <ImportTile onFile={onFile} />
        </Appear>
      </div>
    </>
  )
}

// A new workspace as a tile (D-506): at the head of the grid from `+ new`, or a first visit's big one; its name typed
// on it where it will read, Enter or its button makes it, Escape drops it (a first visit's only empties it). Under the
// name, what it will be for (D-530): its use cases, several at once, `Test an idea` to start, and the card types they
// bring (StartWith, fetched as the tile opens).

function DraftTile({ first, name, hue, fieldRef, busy, onType, onMake, onCancel }: {
  first?: boolean
  name: string
  hue: CSSProperties
  fieldRef: Ref<HTMLInputElement | HTMLTextAreaElement | null>
  busy: boolean
  onType: (v: string) => void
  onMake: (name: string, uses: readonly UseId[]) => void
  onCancel?: () => void
}) {
  const v = name.trim()
  const [uses, setUses] = useState<UseId[]>(['idea'])
  const go = () => v && onMake(v, uses)
  return (
    <PieceCard tier="l" bare className={`${styles.tile} ${styles.firstTile}`} style={hue} data-big>
      <div className={styles.draftTop}>
        <Field
          ref={fieldRef}
          look="plain"
          className={styles.draftName}
          value={name}
          onChange={onType}
          label="The new workspace’s name"
          placeholder="Name it"
          maxLength={NAME_MAX}
          autoFocus={!first}
          onEnter={go}
          onEscape={onCancel ?? (() => onType(''))}
          data-ws-prompt={first || undefined}
        />
      </div>
      <p className={styles.tileLine}>
        {first ? (v ? 'It opens on its own canvas, and the welcome shows you round.' : 'Your first workspace: type its name here.') : v ? 'It opens on its own canvas.' : 'Type its name here. Enter makes it, Escape drops it.'}
      </p>
      <div className={styles.draftStart}>
        <PartView of={packs}>{(m) => <m.StartWith uses={uses} onChange={setUses} />}</PartView>
      </div>
      <div className={styles.tilePic} aria-hidden>
        <WorkspacePicture summary={null} sample />
      </div>
      <span className={styles.draftFoot}>
        <Button size="lg" tone="primary" working={busy} disabled={!v} onClick={go}>
          {v ? `create ${cut(v, 24)}` : 'create'}
        </Button>
        {onCancel && <Button onClick={onCancel}>cancel</Button>}
      </span>
    </PieceCard>
  )
}

// ── Joining (D-506): a window, the code in eight boxes as it's typed or pasted (ABCD-EFGH); a code that doesn't work is
// said in place and the window stays. What happens next isn't a list of steps (it read as work to do): once asked, the
// same window says it was sent and what comes, the code held in its boxes, and `done` closes it. ─────────────────────

export function JoinWindow({ busy, onCancel, onAsk }: { busy: boolean; onCancel: () => void; onAsk: (code: string) => Promise<string | null> }) {
  const [code, setCode] = useState('')
  const [on, setOn] = useState(false)
  const [fault, setFault] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const input = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null)
  useEffect(() => {
    const t = setTimeout(() => input.current?.focus())
    return () => clearTimeout(t)
  }, [])
  const whole = code.length === 8
  const ask = async () => {
    if (!whole || busy) return
    const f = await onAsk(`${code.slice(0, 4)}-${code.slice(4)}`)
    setFault(f)
    if (!f) setSent(true)
  }
  return (
    <Window
      context="Join"
      title={sent ? 'Asked to join' : 'A teammate’s workspace'}
      onClose={onCancel}
      className={styles.joinWindow}
      foot={
        sent ? (
          <Button tone="primary" onClick={onCancel}>
            done
          </Button>
        ) : (
          <>
            <Button onClick={onCancel}>cancel</Button>
            <Button tone="primary" working={busy} disabled={!whole} onClick={() => void ask()}>
              ask to join
            </Button>
          </>
        )
      }
    >
      <p className={styles.joinLine}>
        {sent
          ? 'An owner of that workspace lets you in. Until then it waits on this page under Waiting for you, and once they do it’s among your workspaces.'
          : 'Paste the invite code they gave you. An owner finds it in the workspace’s settings, under people.'}
      </p>
      <div className={styles.codeBoxes} data-sent={sent || undefined}>
        {code.padEnd(8, ' ').split('').map((c, i) => (
          <span key={i} className={styles.codeBox} data-next={(on && i === Math.min(code.length, 7)) || undefined} data-dash={i === 4 || undefined} data-filled={c !== ' ' || undefined}>
            {c.trim()}
          </span>
        ))}
        {!sent && (
          <Field
            ref={input}
            look="plain"
            className={styles.codeInput}
            value={code}
            onChange={(v) => (setFault(null), setCode(v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)))}
            label="The invite code"
            autoComplete="off"
            onFocus={() => setOn(true)}
            onBlur={() => setOn(false)}
            onEnter={() => void ask()}
            onEscape={onCancel}
            data-ws-code
          />
        )}
      </div>
      {fault && <p className={styles.joinFault}>{fault}</p>}
    </Window>
  )
}

// Bringing a workspace in from a .zip: a first visit's second way, and on a full page the last tile, quiet beside the
// workspaces' own colours (D-506). The whole tile opens the file picker.
function ImportTile({ quiet, onFile }: { quiet?: boolean; onFile: () => void }) {
  return (
    <PieceCard tier="m" bare onOpen={onFile} className={`${styles.tile} ${styles.firstWay}`} style={IMPORT_HUE} data-quiet={quiet || undefined}>
      <div className={styles.tileTop}>
        <h3 className={styles.tileName}>Bring one in</h3>
      </div>
      <p className={styles.tileLine}>A .zip exported from North Star. Drop it anywhere on this page.</p>
      <Button className={styles.tileOpen} onClick={onFile}>
        choose file
      </Button>
    </PieceCard>
  )
}

// ── Rename: a name in a window ─────────────────────────────────────────────────────────────────────────────────────
function NameWindow({ title, name, onCancel, onDone }: { title: string; name: string; onCancel: () => void; onDone: (name: string) => void }) {
  const [value, setValue] = useState(name)
  const done = () => value.trim() && onDone(value.trim())
  return (
    <Window
      title={title}
      onClose={onCancel}
      className={styles.nameWindow}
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
    </Window>
  )
}
