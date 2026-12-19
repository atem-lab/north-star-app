// Docs as a place (D-412, D-415, docs/specs/shell.md): every document you may see (the shared ones and your own,
// D-232), in folders. Beside the canvas, rows (a folder's, a document's: its kind, its title, who, how long), a path
// over them, one find; a row opens the document in the list's place (`‹ docs` back). As the page (D-457) it is a file
// explorer (the folders' tree, the path, the list): see DocsPage below. Writing in one: on the page where it's read
// (D-460); beside the canvas the reader window's (`edit`, D-371, D-373).
// DocsTools: what makes things, in the HUD's middle while Docs is the page: a folder, a document written, an upload.
import { useEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode, type RefObject } from 'react'
import { create } from 'zustand'
import { learn } from '../../../onboarding/events'
import type { WithId } from '../../../data/hooks'
import { DOC_LIMITS, FILES_TAKEN, filesAvailable, linkHost, newDocument, renameDocument, useDocBody, useFileUrl, type Doc } from '../../../data/documents'
import { deleteFolder, makeFolder, moveDocument, renameFolder, type Folder } from '../../../data/folders'
import { roleOf } from '../../../data/workspaces'
import { NOTES_ID } from '../../../model/notes'
import { FOLDER_NAME_MAX } from '../../../model/limits'
import { plural } from '../../../model/words'
import { KEY, keepLocal, readLocal } from '../../../state/local'
import { isReducedMotion } from '../../../state/motion'
import { CommitField } from '../../../ui/primitives/CommitField'
import { Select } from '../../../ui/patterns/Select'
import { Console } from '../../../ui/patterns/Console'
import { useAuth } from '../../../data/auth'
import { authorName } from '../../../model/words'
import { useWs } from '../canvas/context'
import { ago } from '../../../ui/foundation/ago'
import { stopCanvas } from '../../../ui/foundation/canvasGuard'
import { useEscapeLayer } from '../../../ui/foundation/useEscapeLayer'
import { Button } from '../../../ui/primitives/Button'
import { ButtonGroup } from '../../../ui/primitives/ButtonGroup'
import { Choice } from '../../../ui/primitives/Choice'
import { Label } from '../../../ui/primitives/Label'
import { Empty } from '../../../ui/primitives/Empty'
import { BinIcon, DownloadIcon, EditIcon, FolderIcon, MicIcon, WriteIcon } from '../../../ui/primitives/hudIcons'
import { CardRow } from '../cards/CardRow'
import { PlaceFind, PlaceHead, PlaceSpread } from '../places/Places'
import { setPage, usePlace } from '../places/placeStore'
import { DocContent, KindMark, lengthOf } from './DocContent'
import { DocRead } from './DocumentPiece'
import { DocWrite } from './DocReader'
import { readDoc, uploadFiles, useDocActions, type DocAct } from './Documents'
import { record } from './recording'
import styles from './DocsPlace.module.css'
import { isMedia } from '../../../model/pieces'
import { carry, folderPath, useCarried, type Carried } from './folderDrag'
import { DUR } from '../../../ui/foundation/motion'

const KIND_WORD: Record<Doc['kind'], string> = { markdown: 'md', report: 'report', image: 'image', pdf: 'pdf', link: 'link', audio: 'recording' }

function Reading({ d }: { d: WithId<Doc> }) {
  const { wid } = useWs()
  const { user } = useAuth()
  const body = useDocBody(wid, d)
  return <DocContent d={d} body={body.data} loading={body.isLoading} failed={!!body.error} me={user?.id} links />
}

// May this person move a document between folders (firestore.rules: its author, or an owner or editor once it's shared).
const mayMoveDoc = (d: Pick<Doc, 'uid' | 'shared'> & { id: string }, me: string | undefined, role: string | undefined) =>
  d.id !== NOTES_ID && ((!!me && d.uid === me) || (d.shared && (role === 'owner' || role === 'editor')))

// Where Docs is: the folder open (null: the top) and the document read. Kept while Docs is closed and opened again.
// `q`: what's being found; `kind`: only that kind shown; `view`: the page's documents as lines or as sheets (kept in
// this browser); `writing`: the document being written on the page (D-460), written only while it's the one read.
const VIEW_KEY = KEY.docsView
export const useDocsAt = create<{ folder: string | null; open: string | null; renaming: string | null; writing: string | null; q: string; kind: Doc['kind'] | null; view: 'list' | 'shelf' }>(() => ({
  folder: null,
  open: null,
  renaming: null,
  writing: null,
  q: '',
  kind: null,
  view: readLocal(VIEW_KEY) === 'shelf' ? 'shelf' : 'list',
}))
const setView = (view: 'list' | 'shelf') => (useDocsAt.setState({ view }), keepLocal(VIEW_KEY, view))

// How many documents are in a folder, its folders' too.
const countIn = (id: string, folders: WithId<Folder>[], docs: WithId<Doc>[]): number =>
  docs.filter((d) => d.folderId === id).length + folders.filter((f) => f.parent === id).reduce((n, f) => n + countIn(f.id, folders, docs), 0)
// A document whose folder is gone stands at the top.
const folderOf = (d: WithId<Doc>, folders: WithId<Folder>[]) => (d.folderId && folders.some((f) => f.id === d.folderId) ? d.folderId : null)

// Holding a row to drag it into a folder (folderDrag.ts), on the page and for who may move it.
function useCarry(c: Carried, may: boolean) {
  const { wid, folders } = useWs()
  const held = useCarried((s) => s.held?.id === c.id)
  return may ? { 'data-held': held || undefined, onPointerDown: (e: PointerEvent) => carry(e, wid, c, folders) } : undefined
}
const useCarryDoc = (d: WithId<Doc>) => {
  const { folders, workspace } = useWs()
  const { user } = useAuth()
  return useCarry({ id: d.id, name: d.title || 'untitled', from: folderOf(d, folders) }, mayMoveDoc(d, user?.id, roleOf(workspace, user?.id) ?? undefined))
}
// What takes it (null: the top), lit while it would.
const useTakes = (id: string | null) => ({ 'data-into': id ?? '', 'data-over': useCarried((s) => s.into === id) || undefined })
// A folder renamed in the tree, not in the list: `renaming` says which of the two.
const inTree = (id: string) => `tree:${id}`

function Crumbs({ at, folders }: { at: string | null; folders: WithId<Folder>[] }) {
  return (
    <nav className={styles.crumbs} aria-label="Where in Docs">
      <Button link data-here={at === null || undefined} onClick={() => useDocsAt.setState({ folder: null, open: null })}>
        All files
      </Button>
      {folderPath(at, folders).map((f) => (
        <span key={f.id} className={styles.crumb}>
          <span className={styles.sep}>/</span>
          <Button link data-here={f.id === at || undefined} onClick={() => useDocsAt.setState({ folder: f.id, open: null })}>
            {f.name}
          </Button>
        </span>
      ))}
    </nav>
  )
}

const FolderName = ({ f, look }: { f: WithId<Folder>; look?: 'bare' }) => {
  const { wid } = useWs()
  return <CommitField line autoFocus select look={look} value={f.name} label="Folder name" maxLength={FOLDER_NAME_MAX} empty="undo" onSave={(v) => void renameFolder(wid, f.id, v)} onEnd={() => useDocsAt.setState({ renaming: null })} />
}
const RenameFolder = ({ f, at = f.id }: { f: WithId<Folder>; at?: string }) => (
  <Button icon aria-label={`Rename ${f.name}`} title="rename" onClick={() => useDocsAt.setState({ renaming: at })}>
    <EditIcon />
  </Button>
)

// A folder in the one open: a row beside the canvas; on the page a line of the list, in the documents' columns (when
// it changed, how much is in it). A press opens it; rename and delete over its end while pointed at.
function FolderRow({ f, count, editor, line }: { f: WithId<Folder>; count: number; editor: boolean; line?: boolean }) {
  const { wid, folders, documents } = useWs()
  const { user } = useAuth()
  const role = roleOf(useWs().workspace, user?.id) ?? undefined
  const renaming = useDocsAt((s) => s.renaming === f.id)
  const held = useCarry({ id: f.id, name: f.name, from: f.parent ?? null, folder: true }, editor && !!line)
  const takes = useTakes(f.id)
  if (renaming)
    return (
      <div className={line ? styles.prow : styles.folderEdit} data-edit data-folder>
        <FolderIcon />
        <FolderName f={f} />
      </div>
    )
  const files = <span className={line ? styles.cellNum : styles.meta}>{line && !count ? 'empty' : plural(count, 'file')}</span>
  // Its tools beside the row, not in it: a button holds no button.
  return (
    <div className={styles.toolRow} {...held}>
      <CardRow
        {...takes}
        className={line ? styles.prow : styles.row}
        titleClass={line ? styles.cellName : undefined}
        data-folder
        hint={line ? `open ${f.name}` : undefined}
        title={line ? <span className={styles.name}>{f.name}</span> : f.name}
        lead={<FolderIcon />}
        end={
          line ? (
            <>
              <span className={styles.cell} />
              <span className={styles.cellNum}>{ago(f.updatedAt)}</span>
              {files}
            </>
          ) : (
            files
          )
        }
        onClick={() => useDocsAt.setState({ folder: f.id, open: null, q: '' })}
      />
      {editor && (
        <span className={styles.rowTools}>
          <RenameFolder f={f} />
          <Button
            icon
            tone="danger"
            aria-label={`Delete ${f.name}`}
            title="delete the folder: what's in it goes up a level (undo brings it back)"
            onClick={() => void deleteFolder(wid, f.id, folders, documents, (d) => mayMoveDoc(d, user?.id, role))}
          >
            <BinIcon />
          </Button>
        </span>
      )}
    </div>
  )
}

// A document's row beside the canvas. Its rename and delete beside it while pointed at, as a folder's (the 2026-11-23
// live pass: a document was deleted only from its window); only what this person may do (docRights through
// useDocActions), delete through the canvas's confirm (D-182).
function DocRow({ d, path }: { d: WithId<Doc>; path?: string }) {
  // Shown on a canvas on its own (a document piece, D-234): said, as the threads say where they are.
  const { pieces } = useWs()
  const placed = pieces.some((p) => isMedia(p) && p.docId === d.id)
  const renaming = useDocsAt((s) => s.renaming === d.id)
  if (renaming)
    return (
      <div className={styles.folderEdit}>
        <Label className={styles.kind}>{KIND_WORD[d.kind]}</Label>
        <Rename d={d} />
      </div>
    )
  return (
    <div className={styles.toolRow}>
      <CardRow
        className={styles.row}
        title={d.title || 'untitled'}
        empty={!d.title}
        lead={<Label className={styles.kind}>{KIND_WORD[d.kind]}</Label>}
        end={
          <span className={styles.meta}>
            {placed && <Label className={styles.placed}>on the canvas</Label>}
            {path ? `${path} · ` : ''}
            {d.kind === 'link' ? `${linkHost(d.url)} · ` : ''}
            {d.name} · {ago(d.createdAt)}
            {d.shared ? '' : ' · only you'}
          </span>
        }
        onClick={() => useDocsAt.setState({ open: d.id })}
      />
      <RowTools d={d} />
    </div>
  )
}

// A document's own head beside the canvas: back to its folder, and its window (edit, share, place, download).
function DocHead({ d, back }: { d: WithId<Doc>; back: string }) {
  return (
    <div className={styles.back}>
      <Button onClick={() => useDocsAt.setState({ open: null })}>‹ {back}</Button>
      <Button onClick={() => readDoc(d.id)} title="its window: edit, share, place on the canvas, download">
        open in a window ↗
      </Button>
    </div>
  )
}

// What Docs shows now, for both its forms: the folder open, its folders and documents (found: every folder's documents
// whose title has what's typed, D-419), the document read, and the page's sort and kind.
function useDocsShown() {
  const { documents, folders, workspace } = useWs()
  const { user } = useAuth()
  const role = roleOf(workspace, user?.id)
  const { folder: atRaw, open: openId, q, kind } = useDocsAt()
  const [sort, setSort] = useState<{ by: SortBy; desc: boolean }>({ by: 'changed', desc: true })
  const at = atRaw && folders.some((f) => f.id === atRaw) ? atRaw : null
  const docs = useMemo(() => [...(documents ?? [])].sort((a, b) => b.createdAt - a.createdAt), [documents])
  const k = q.trim().toLowerCase()
  const order = (a: WithId<Doc>, b: WithId<Doc>) => {
    const v = sort.by === 'name' ? (a.title || '').localeCompare(b.title || '') : sort.by === 'by' ? a.name.localeCompare(b.name) : sort.by === 'size' ? (a.words ?? a.size) - (b.words ?? b.size) : a.updatedAt - b.updatedAt
    return sort.desc ? -v : v
  }
  const inPlace = k ? docs.filter((d) => (d.title || '').toLowerCase().includes(k)) : docs.filter((d) => folderOf(d, folders) === at)
  const here = inPlace.filter((d) => !kind || d.kind === kind).sort(order)
  const pathOf = (d: WithId<Doc>) => folderPath(folderOf(d, folders), folders).map((f) => f.name).join(' / ') || 'All files'
  const subs = k ? [] : folders.filter((f) => (f.parent ?? null) === at || (at === null && f.parent && !folders.some((x) => x.id === f.parent))).sort((a, b) => a.name.localeCompare(b.name))
  const open = docs.find((d) => d.id === openId)
  const where = at ? (folders.find((f) => f.id === at)?.name ?? 'All files') : 'All files'
  return { me: user?.id, editor: role === 'owner' || role === 'editor', folders, docs, at, q, k, kind, kinds: [...new Set([...inPlace.map((d) => d.kind), ...(kind ? [kind] : [])])], sort, setSort, here, subs, open, where, pathOf }
}
type Shown = ReturnType<typeof useDocsShown>
type SortBy = 'name' | 'by' | 'changed' | 'size'

export function DocsPlace({ page = false }: { page?: boolean }) {
  const s = useDocsShown()
  const { folders, docs, at, q, k, here, subs, open, where, editor } = s
  // Its lesson (onboarding: `docs`).
  useEffect(() => learn('docs-open'), [])
  // Escape steps back (D-419): a document open goes back to its list before Docs closes.
  useEscapeLayer(() => useDocsAt.setState({ open: null }), { on: !!open })
  if (page) return <DocsPage s={s} />
  if (open)
    return (
      <div className={styles.scroll} data-scrolls>
        <DocHead d={open} back={where} />
        <div className={styles.reading}>
          <Reading d={open} />
        </div>
      </div>
    )
  return (
    <>
      <PlaceFind value={q} onChange={(v) => useDocsAt.setState({ q: v })} label="Find in Docs" />
      {!k && <Crumbs at={at} folders={folders} />}
      <div className={styles.list} data-scrolls>
        {subs.map((f) => (
          <FolderRow key={f.id} f={f} count={countIn(f.id, folders, docs)} editor={editor} />
        ))}
        {here.map((d) => (
          <DocRow key={d.id} d={d} path={k ? s.pathOf(d) : undefined} />
        ))}
        {subs.length === 0 && here.length === 0 && (
          <div className={styles.empty}>
            <Empty>{k ? `No document named “${q.trim()}”.` : at ? 'Nothing in this folder yet.' : 'No documents yet.'}</Empty>
            {/* Empty, its first step is here (D-419): write one into the folder open. */}
            {!k && <FirstDoc />}
          </div>
        )}
      </div>
    </>
  )
}

// ---- Docs as the page (D-457): a file explorer, in this app's hand. On the left the tree, always there: All files,
// every folder under the one it's in, folded and unfolded, the one you're in lit. Beside it the folder open: the path
// to it on top (each part goes up, the last is where you are) with the find at its end, then its contents as a list
// under sortable heads, folders first, or the documents as a shelf of sheets. A document read takes the list's place:
// the tree stays, lights its folder and names that folder's documents under it, the path ends with the document's
// name and a line under it goes back. On the foot a dock, as a piece in focus has: how the list is shown, or what can
// be done with the document read. What makes things (a folder, a document, an upload) is the HUD's middle on the left.

const KIND_NAME: Record<Doc['kind'], string> = { markdown: 'md', report: 'reports', image: 'images', pdf: 'pdfs', link: 'links', audio: 'recordings' }
const ALL_KINDS = 'all'
const VIEWS = ['list', 'shelf'] as const
const TOP = 'All files'

// Going somewhere in Docs: a folder (null: the top) closes the document read and ends the find.
const goFolder = (folder: string | null) => useDocsAt.setState({ folder, open: null, q: '' })

function DocsPage({ s }: { s: Shown }) {
  const { open, here, k, folders } = s
  const view = useDocsAt((x) => x.view)
  // Where the tree and the path say you are: the folder of the document read, else the folder open; nowhere while
  // finding (what's found is from every folder).
  const lit = open ? folderOf(open, folders) : k ? undefined : s.at
  const root = useRef<HTMLDivElement>(null)
  return (
    <div ref={root} className={styles.pageRoot}>
      <Held root={root} />
      <PlaceSpread
        side={
          <>
            <PlaceHead place="docs" />
            {/* Nothing kept yet, nothing to find. */}
            {s.docs.length > 0 && <PlaceFind value={s.q} onChange={(v) => useDocsAt.setState({ q: v, open: null })} label="Find in Docs" />}
            <Tree s={s} lit={lit} />
          </>
        }
        title={<PathBar s={s} lit={lit} />}
        picked={!!open || !!k || !!s.at || !s.docs.length}
      >
        <section className={styles.main} aria-label={open ? open.title || 'untitled' : k ? 'Found' : s.where}>
          {open ? <ReadPage key={open.id} d={open} s={s} /> : <Contents s={s} view={view} />}
        </section>
        {open ? (
          <DocDock d={open} />
        ) : (
          (here.length > 0 || !!s.kind) && (
            <Console at="foot" className={styles.dock} data-reduced={isReducedMotion() || undefined} aria-label="Docs" name="docs" info={k ? `${here.length} found` : plural(here.length, 'document')} {...stopCanvas}>
              <ButtonGroup>
                {(s.kinds.length > 1 || s.kind) && (
                  <Select<string>
                    ariaLabel="Which kinds"
                    value={s.kind ?? ALL_KINDS}
                    options={[{ value: ALL_KINDS, label: 'every kind' }, ...s.kinds.map((x) => ({ value: x as string, label: KIND_NAME[x] }))]}
                    onChange={(v) => useDocsAt.setState({ kind: v === ALL_KINDS ? null : (v as Doc['kind']) })}
                  />
                )}
                <Choice bare label="Show as" options={VIEWS} value={view} onChange={setView} />
              </ButtonGroup>
            </Console>
          )
        )}
      </PlaceSpread>
    </div>
  )
}

// What's held, its name beside the pointer; faint where nothing takes it.
function Held({ root }: { root: RefObject<HTMLDivElement | null> }) {
  const { held, into } = useCarried()
  const r = held && root.current?.getBoundingClientRect()
  return (
    r && (
      <span className={styles.held} data-none={into === undefined || undefined} style={{ left: held.x - r.left, top: held.y - r.top }} aria-hidden>
        {held.name}
      </span>
    )
  )
}

// The tree: every folder under the one it's in. A folder's arrow folds and unfolds it, its name opens it; the way to
// where you are is always unfolded. While a document is read, its folder's documents stand under that folder.
const TREE_DOCS = 7 // tokens-ok: how many of a folder's documents the tree names under it while one is read
function Tree({ s, lit }: { s: Shown; lit: string | null | undefined }) {
  const { folders, docs, open, k } = s
  const [unfolded, setUnfolded] = useState<Set<string>>(() => new Set())
  // The way to where you are opens as you get there, and stays as you left it after.
  useEffect(() => {
    if (!lit) return
    setUnfolded((was) => {
      const way = folderPath(lit, folders).map((f) => f.id).filter((id) => !was.has(id))
      return way.length ? new Set([...was, ...way]) : was
    })
  }, [lit, folders])
  // A folder named in the tree is seen there, whatever was folded; so is one held over a folder for a moment.
  const unfold = (ids: string[]) => setUnfolded((was) => new Set([...was, ...ids]))
  const renaming = useDocsAt((x) => x.renaming)
  useEffect(() => {
    const f = folders.find((x) => inTree(x.id) === renaming)
    if (f?.parent) unfold(folderPath(f.parent, folders).map((x) => x.id))
  }, [renaming, folders])
  const over = useCarried((x) => x.into)
  useEffect(() => {
    if (!over) return
    const t = setTimeout(() => unfold([over]), DUR.slow)
    return () => clearTimeout(t)
  }, [over])
  const top = useTakes(null)
  const kids = (id: string | null) => folders.filter((f) => (f.parent ?? null) === id || (id === null && f.parent && !folders.some((x) => x.id === f.parent))).sort((a, b) => a.name.localeCompare(b.name))
  const flip = (id: string) => setUnfolded((was) => (was.has(id) ? new Set([...was].filter((x) => x !== id)) : new Set([...was, id])))
  // The documents beside the one read, in its folder.
  const beside = (id: string | null) => {
    if (!open || lit !== id) return null
    const all = docs.filter((d) => folderOf(d, folders) === id).sort((a, b) => (a.title || '').localeCompare(b.title || ''))
    const i = Math.max(0, all.findIndex((x) => x.id === open.id))
    const from = Math.max(0, Math.min(i - (TREE_DOCS >> 1), all.length - TREE_DOCS))
    const near = all.slice(from, from + TREE_DOCS)
    return (
      <>
        {near.map((x) => (
          <li key={x.id}>
            <Leaf d={x} selected={x.id === open.id} />
          </li>
        ))}
        {all.length > near.length && <li className={styles.leafMore}>and {all.length - near.length} more</li>}
      </>
    )
  }
  const branch = (id: string | null, depth: number): ReactNode => {
    const list = kids(id)
    const leaves = beside(id)
    if (!list.length && !leaves) return null
    return (
      <ul className={styles.branch} style={{ ['--depth' as string]: depth }}>
        {leaves}
        {list.map((f) => {
          const has = folders.some((x) => x.parent === f.id) || (!!open && lit === f.id)
          const on = unfolded.has(f.id)
          return (
            <li key={f.id}>
              <Twig f={f} editor={s.editor} selected={lit === f.id} count={countIn(f.id, folders, docs)}>
                {has ? (
                  <Button icon size="sm" className={styles.fold} aria-expanded={on} label={on ? `Fold ${f.name}` : `Unfold ${f.name}`} onClick={() => flip(f.id)}>
                    <span aria-hidden>{on ? '▾' : '▸'}</span>
                  </Button>
                ) : (
                  <span className={styles.fold} aria-hidden />
                )}
              </Twig>
              {on && branch(f.id, depth + 1)}
            </li>
          )
        })}
      </ul>
    )
  }
  return (
    <nav className={styles.tree} aria-label="Folders" data-scrolls>
      {k && (
        <div className={styles.node}>
          <CardRow className={styles.twig} data-hits selected={!open} hint="what was found, from every folder" lead={<span aria-hidden>⌕</span>} title={`found “${s.q.trim()}”`} end={<span className={styles.count}>{s.here.length}</span>} onClick={() => useDocsAt.setState({ open: null })} />
        </div>
      )}
      <div className={styles.node}>
        <CardRow {...top} className={styles.twig} data-folder data-top selected={lit === null} lead={<FolderIcon />} title={TOP} end={<span className={styles.count}>{docs.length || ''}</span>} onClick={() => goFolder(null)} />
      </div>
      {branch(null, 1)}
    </nav>
  )
}

// A folder's line in the tree: its arrow (`children`), its name, how much is in it; its rename while pointed at.
function Twig({ f, editor, selected, count, children }: { f: WithId<Folder>; editor: boolean; selected: boolean; count: number; children: ReactNode }) {
  const held = useCarry({ id: f.id, name: f.name, from: f.parent ?? null, folder: true }, editor)
  const takes = useTakes(f.id)
  const renaming = useDocsAt((s) => s.renaming === inTree(f.id))
  return (
    <div className={`${styles.node} ${styles.toolRow}`} {...(renaming ? undefined : held)}>
      {children}
      {/* Typed where it's read: the same line, its icon kept. */}
      {renaming ? (
        <div className={styles.twig} data-edit>
          <FolderIcon />
          <FolderName f={f} look="bare" />
        </div>
      ) : (
        <>
          <CardRow {...takes} className={styles.twig} data-folder selected={selected} hint={f.name} lead={<FolderIcon />} title={f.name} end={<span className={styles.count}>{count || ''}</span>} onClick={() => goFolder(f.id)} />
          {editor && (
            <span className={styles.rowTools}>
              <RenameFolder f={f} at={inTree(f.id)} />
            </span>
          )}
        </>
      )}
    </div>
  )
}

// A document beside the one read, under its folder in the tree.
function Leaf({ d, selected }: { d: WithId<Doc>; selected: boolean }) {
  return (
    <div {...useCarryDoc(d)}>
      <CardRow className={styles.leaf} selected={selected} hint={d.title} empty={!d.title} lead={<KindMark kind={d.kind} />} title={d.title || 'untitled'} onClick={() => useDocsAt.setState({ open: d.id })} />
    </div>
  )
}

// A part of the path, going there.
const PathPart = ({ id, name }: { id: string | null; name: string }) => (
  <Button link {...useTakes(id)} title={`go to ${name}`} onClick={() => goFolder(id)}>
    {name}
  </Button>
)

// Where you are, over the list or the document: All files / a folder / the one open, each part going there, the last
// one where you are (a document read: its name); found, it says so.
function PathBar({ s, lit }: { s: Shown; lit: string | null | undefined }) {
  const { folders, q, k, open, subs, here } = s
  const way = lit === undefined ? [] : [{ id: null as string | null, name: TOP }, ...folderPath(lit, folders)]
  const last = open ? open.title || 'untitled' : k ? `found “${q.trim()}”` : undefined
  const holds = k ? `${here.length || 'nothing'} in docs` : [subs.length ? plural(subs.length, 'folder') : '', here.length ? plural(here.length, 'document') : subs.length ? '' : 'empty'].filter(Boolean).join(' · ')
  return (
          <p className={styles.path} aria-label="Where you are">
        {/* Found, nothing lit: the find is from the top. */}
        {(lit === undefined ? [{ id: null as string | null, name: 'Docs' }] : way).map((f, i, all) =>
          i === all.length - 1 && !last ? (
            <strong key={f.id ?? 'top'} className={styles.here} title={f.name}>
              {f.name}
            </strong>
          ) : (
            <span key={f.id ?? 'top'} className={styles.part}>
              <PathPart id={f.id} name={f.name} />
              <span className={styles.sep} aria-hidden>
                /
              </span>
            </span>
          ),
        )}
        {last && (
          <strong className={styles.here} title={last}>
            {last}
          </strong>
        )}
        {!open && <span className={styles.holds}>{holds}</span>}
      </p>
  )
}

// What's in the folder open: its folders, then its documents, as lines under their heads or the documents as sheets.
function Contents({ s, view }: { s: Shown; view: (typeof VIEWS)[number] }) {
  const { folders, docs, at, k, here, subs, editor, sort, setSort } = s
  const head = (c: SortBy) => (
    <Button key={c} link data-col={c} data-on={sort.by === c || undefined} onClick={() => setSort((x) => ({ by: c, desc: x.by === c ? !x.desc : c === 'changed' }))} title={`sort by ${c}`}>
      <Label>
        {c}
        {sort.by === c ? (sort.desc ? ' ↓' : ' ↑') : ''}
      </Label>
    </Button>
  )
  const rows = subs.map((f) => <FolderRow key={f.id} f={f} count={countIn(f.id, folders, docs)} editor={editor} line />)
  const none = subs.length === 0 && here.length === 0
  return (
    <div className={styles.contents} data-scrolls>
      {!none && (
        <div className={styles.table}>
          <div className={styles.heads}>
            <span />
            {(['name', 'by', 'changed', 'size'] as const).map(head)}
          </div>
          {rows}
          {view === 'list' && here.map((d) => <PageRow key={d.id} d={d} me={s.me} path={k ? s.pathOf(d) : undefined} />)}
        </div>
      )}
      {view === 'shelf' && here.length > 0 && (
        <div className={styles.shelf}>
          {here.map((d) => (
            <Sheet key={d.id} d={d} me={s.me} />
          ))}
        </div>
      )}
      {none && (
        <div className={styles.invite}>
          <Empty>
            {k
              ? 'No document in any folder has that in its name.'
              : s.kind
                ? `No ${KIND_NAME[s.kind]} here.`
                : at
                  ? 'Nothing in this folder yet. What you write or upload now goes into it.'
                  : 'Nothing here yet. Notes, research, pictures and PDFs: what the workspace keeps is read here.'}
          </Empty>
          {!k && !s.kind && <FirstSteps />}
        </div>
      )}
    </div>
  )
}

// What a document's line or sheet says beside its name: on a canvas on its own, whose it is; and whether its name
// is being typed over.
function useDocFacts(d: WithId<Doc>, me: string | undefined) {
  const { pieces } = useWs()
  const renaming = useDocsAt((x) => x.renaming === d.id)
  return { placed: pieces.some((p) => isMedia(p) && p.docId === d.id), by: d.uid === me ? 'you' : d.name, renaming }
}

// Its name typed over where it stands, in its line's or its sheet's box.
const Renaming = ({ d, className }: { d: WithId<Doc>; className: string }) => (
  <div className={className} data-edit>
    <KindMark kind={d.kind} />
    <Rename d={d} />
  </div>
)

const OnlyYou = () => (
  <span className={styles.private} title="only you see this until you share it">
    ◐
  </span>
)

const RowTools = ({ d }: { d: WithId<Doc> }) => {
  const acts = useDocActions(d)
  if (!acts.rename && !acts.remove) return null
  return (
    <span className={styles.rowTools}>
      {acts.rename && (
        <Button icon aria-label={`Rename ${d.title}`} title="rename" onClick={() => useDocsAt.setState({ renaming: d.id })}>
          <EditIcon />
        </Button>
      )}
      {acts.remove && (
        <Button icon tone="danger" aria-label={`Delete ${d.title}`} title={acts.remove.title} onClick={acts.remove.run}>
          <BinIcon />
        </Button>
      )}
    </span>
  )
}

const Rename = ({ d }: { d: WithId<Doc> }) => {
  const { wid } = useWs()
  return <CommitField line autoFocus select value={d.title} label="Document name" maxLength={DOC_LIMITS.title} empty="undo" onSave={(v) => void renameDocument(wid, d.id, v)} onEnd={() => useDocsAt.setState({ renaming: null })} />
}

// A document as a line of the page: its kind, its name over its first words (found: its folder first), who, when it
// changed, how long. A press reads it.
function PageRow({ d, me, path }: { d: WithId<Doc>; me: string | undefined; path?: string }) {
  const { placed, by, renaming } = useDocFacts(d, me)
  const held = useCarryDoc(d)
  if (renaming) return <Renaming d={d} className={styles.prow} />
  const under = path && `in ${path}`
  return (
    <div className={styles.toolRow} {...held}>
      <CardRow
        className={styles.prow}
        titleClass={styles.cellName}
        hint={d.title}
        empty={!d.title}
        lead={<KindMark kind={d.kind} />}
        title={
          <>
            <span className={styles.name}>
              <span className={styles.nameText}>{d.title || 'untitled'}</span>
              {placed && <Label className={styles.placed}>on the canvas</Label>}
            </span>
            {under && <span className={styles.under}>{under}</span>}
          </>
        }
        end={
          <>
            <span className={styles.cell}>
              <span className={styles.cellText}>{by}</span>
              {!d.shared && <OnlyYou />}
            </span>
            <span className={styles.cellNum}>{ago(d.updatedAt)}</span>
            <span className={styles.cellNum}>{lengthOf(d)}</span>
          </>
        }
        onClick={() => useDocsAt.setState({ open: d.id })}
      />
      <RowTools d={d} />
    </div>
  )
}

// A file's picture on its sheet (D-425), under its name.
function SheetPicture({ path }: { path: string }) {
  const url = useFileUrl(path)
  return url ? <img className={styles.sheetPicture} src={url} alt="" draggable={false} /> : <span className={styles.sheetPicture} aria-hidden />
}

// A document as a sheet of the shelf: its kind, its name, its picture or first words, who and when.
function Sheet({ d, me }: { d: WithId<Doc>; me: string | undefined }) {
  const { placed, by, renaming } = useDocFacts(d, me)
  const held = useCarryDoc(d)
  if (renaming) return <Renaming d={d} className={styles.sheet} />
  return (
    <div className={styles.toolRow} {...held}>
      <CardRow
        className={styles.sheet}
        titleClass={styles.sheetName}
        hint={d.title}
        empty={!d.title}
        lead={
          <span className={styles.sheetHead}>
            <KindMark kind={d.kind} />
            {!d.shared && <OnlyYou />}
            {placed && <Label className={styles.placed}>on the canvas</Label>}
          </span>
        }
        title={d.title || 'untitled'}
        end={
          <>
            {d.thumbPath && filesAvailable ? <SheetPicture path={d.thumbPath} /> : d.excerpt ? <span className={styles.sheetText}>{d.excerpt}</span> : <span className={styles.sheetPicture} aria-hidden />}
            <span className={styles.sheetFoot}>
              <span className={styles.cellText}>{by}</span>
              <span>{ago(d.updatedAt)}</span>
            </span>
          </>
        }
        onClick={() => useDocsAt.setState({ open: d.id })}
      />
      <RowTools d={d} />
    </div>
  )
}

// A document read, where the list was: a line going back to where it is (the folder, or what was found), then the
// page itself as a document in focus (DocRead, D-392), "on this page" after it. Written (D-460): the same page, its
// title a field and its text the editor (DocWrite), saved as it's typed; Escape goes back to reading it first.
// Is this document being written on the page: only by who may write it.
const useWritten = (d: WithId<Doc>) => {
  const may = !!useDocActions(d).write
  return useDocsAt((x) => x.writing) === d.id && may
}
const endWriting = () => useDocsAt.setState({ writing: null })

function ReadPage({ d, s }: { d: WithId<Doc>; s: Shown }) {
  const el = useRef<HTMLDivElement>(null)
  const writing = useWritten(d)
  // Typed in its title or its text too, as in the reader's window: the page's fields are the writing's own.
  useEscapeLayer(endWriting, { on: writing, fields: true })
  const { k, folders } = s
  const home = folderOf(d, folders)
  const where = home ? (folders.find((f) => f.id === home)?.name ?? TOP) : TOP
  return (
    <>
      <div className={styles.backRow}>
        <Button link onClick={() => useDocsAt.setState({ open: null })} title={k ? 'back to what was found' : `back to ${where}`}>
          <Label tone="default">‹ back to {k ? `“${s.q.trim()}”` : where}</Label>
        </Button>
        {writing && <Label>saved as you type</Label>}
      </div>
      <div ref={el} className={styles.readScroll} data-scrolls data-writing={writing || undefined}>
        {writing ? (
          <div className={styles.write}>
            <DocWrite d={d} />
          </div>
        ) : (
          <div className={styles.read}>
            <DocRead d={d} links outline={el} />
          </div>
        )}
      </div>
    </>
  )
}

// The dock of a document read on the page, as a document in focus has (DocumentPiece's): the folder it's in (moved by
// who may), then what this person may do with it (useDocActions, D-392), `close` last. `edit` writes it here, on the
// page (D-460); while it's written the dock is the one way back, `done`.
function DocDock({ d }: { d: WithId<Doc> }) {
  const { wid, folders, workspace } = useWs()
  const { user } = useAuth()
  const acts = useDocActions(d)
  const may = mayMoveDoc(d, user?.id, roleOf(workspace, user?.id) ?? undefined)
  const options = [{ value: '', label: 'All files' }, ...folders.map((f) => ({ value: f.id, label: folderPath(f.id, folders).map((x) => x.name).join(' / ') }))]
  const writing = useWritten(d)
  const act = (a: DocAct | undefined, run = a?.run) =>
    a && (
      <Button key={a.label} title={a.title} tone={a.label === 'delete' ? 'danger' : undefined} onClick={run}>
        {a.label}
      </Button>
    )
  return (
    <Console at="foot" className={styles.dock} data-reduced={isReducedMotion() || undefined} aria-label="Document" name={writing ? 'writing' : 'document'} {...stopCanvas}>
      {writing ? (
        <ButtonGroup>
          <Button tone="primary" title="back to reading it (it's saved as you type)" onClick={endWriting}>
            done
          </Button>
        </ButtonGroup>
      ) : (
        <ButtonGroup>
          {may && folders.length > 0 && <Select ariaLabel="The folder it's in" value={folderOf(d, folders) ?? ''} options={options} onChange={(v) => void moveDocument(wid, d.id, v || null)} />}
          {act(acts.share)}
          {act(acts.write, () => useDocsAt.setState({ writing: d.id }))}
          {/* Placed from here, it's asked and seen on the canvas: Docs goes back beside it. */}
          {act(acts.place, () => (setPage(false), acts.place?.run()))}
          {act(acts.open)}
          {act(acts.download)}
          {act(acts.remove)}
          <Button tone="main" title="back to the folder" onClick={() => useDocsAt.setState({ open: null })}>
            close
          </Button>
        </ButtonGroup>
      )}
    </Console>
  )
}

// What makes things in Docs, for its head, its empty state and the HUD's middle: a document written into the folder
// open (opened to be written: on the page where it will be read, beside the canvas in the reader's window), and for
// owners and editors a folder there (its name typed at once: in the list, or in the tree while a document or what was
// found has the list's place).
function useDocMakers() {
  const { wid, workspace } = useWs()
  const { user } = useAuth()
  const role = roleOf(workspace, user?.id)
  return {
    user,
    write: () => user && void newDocument(wid, { uid: user.id, name: authorName(user) }).then(async (id) => (await placeNew(wid, id), usePlace.getState().page ? useDocsAt.setState({ open: id, writing: id, q: '' }) : readDoc(id, true))),
    // A recording made into the folder open (D-519), private as every document made here.
    record: () => user && record(wid, { uid: user.id, name: authorName(user) }, { to: 'docs', folder: useDocsAt.getState().folder }),
    folder: role === 'owner' || role === 'editor' ? () => user && void makeFolder(wid, useDocsAt.getState().folder, 'untitled folder', user.id).then((id) => useDocsAt.setState((s) => ({ renaming: usePlace.getState().page && (s.open || s.q) ? inTree(id) : id }))) : null,
  }
}

// Docs' own tools in its head beside the canvas (D-419; on the page they're the HUD's middle): a new folder, write.
export function DocsHeadTools() {
  const make = useDocMakers()
  if (!make.user) return null
  return (
    <>
      {make.folder && <Button onClick={make.folder}>+ folder</Button>}
      <Button onClick={make.write}>write</Button>
      <Button onClick={make.record} title={RECORD_HINT}>
        record
      </Button>
    </>
  )
}

// An empty folder's (or Docs') first step beside the canvas: write a document into it.
function FirstDoc() {
  const make = useDocMakers()
  if (!make.user) return null
  return (
    <Button tone="main" onClick={make.write}>
      write a document
    </Button>
  )
}

// The same on the page, where there's room for both ways in: write one, or bring files.
function FirstSteps() {
  const make = useDocMakers()
  const [pick, picker] = useUpload()
  if (!make.user) return null
  return (
    <ButtonGroup>
      <Button size="lg" tone="primary" onClick={make.write} title="write a new document (only you see it until you share it)">
        write a document
      </Button>
      <Button size="lg" onClick={pick} title={UPLOAD_HINT}>
        upload files
      </Button>
      {picker}
    </ButtonGroup>
  )
}

// A document made while a folder is open goes into it.
const placeNew = async (wid: string, id: string) => {
  const folder = useDocsAt.getState().folder
  if (folder) await moveDocument(wid, id, folder)
}

const RECORD_HINT = 'record what is said here (only you hear it until you share it)'
const UPLOAD_HINT = filesAvailable ? 'add .md files, images, PDFs and recordings' : 'add .md files (the rest comes with Storage)'
// Uploading: what opens the file picker, and the picker itself (never drawn), to put beside the button.
function useUpload() {
  const { wid } = useWs()
  const { user } = useAuth()
  const input = useRef<HTMLInputElement>(null)
  const picker = (
    <input /* kit-ok: the hidden file picker an upload button opens */
      ref={input}
      type="file"
      multiple
      accept={FILES_TAKEN}
      hidden
      className={styles.picker}
      onChange={(e) => {
        const files = [...(e.target.files ?? [])]
        e.target.value = ''
        if (files.length && user) void uploadFiles(wid, { uid: user.id, name: authorName(user) }, files).then((ids) => ids.forEach((id) => void placeNew(wid, id)))
      }}
    />
  )
  return [() => input.current?.click(), picker] as const
}

// The page's actions (the HUD's middle while Docs is the page): what makes things: a folder here, a document written
// (private until shared), files brought in.
export function DocsTools() {
  const make = useDocMakers()
  const [pick, picker] = useUpload()
  if (!make.user) return null
  return (
    <>
      {make.folder && (
        <Button icon size="md" label="New folder" title="a new folder here" onClick={make.folder}>
          <FolderIcon />
        </Button>
      )}
      <Button icon size="md" label="Write a document" title="write a new document (only you see it until you share it)" onClick={make.write}>
        <WriteIcon />
      </Button>
      <Button icon size="md" label="Upload documents" title={UPLOAD_HINT} onClick={pick}>
        <DownloadIcon />
      </Button>
      <Button icon size="md" label="Record" title={RECORD_HINT} onClick={make.record}>
        <MicIcon />
      </Button>
      {picker}
    </>
  )
}
