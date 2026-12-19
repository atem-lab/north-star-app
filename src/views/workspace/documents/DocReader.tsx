// A document read in a window over whatever's open: the way to one that nothing on a canvas shows (the agent's `open`,
// the finder's match in a document no list takes). A list or a piece stays where a document is worked with (D-232);
// this reads it, with what takes it further: placing it on the canvas, downloading it, and writing a .md (D-373):
// `edit` turns the page into the editor in place (DocEditor, loaded then), `done` back. Written together (D-374): the
// editor is the shared text (liveTransport.ts), others' carets come through presence, and the head shows who's writing.
// Beside the agent (D-382): what the agent wrote is read docked on the right, the whole height, no shade, its box beside it (D-516),
// so the chat and its one `create` stay where they are. Its draft (D-381) is read there before it's made; the
// preview's `create` makes it and the same page goes on to the document made, nothing more to press.
import { useEffect, useMemo, type ReactNode } from 'react'
import { useIsPresent } from 'motion/react'
import type { WithId } from '../../../data/hooks'
import { downloadDocument, renameDocument, useDocBody, writeDocumentText, type Doc, type DocBody } from '../../../data/documents'
import { useAuth } from '../../../data/auth'
import { caretsIn, onCarets, presenceColor, setPresenceDoc, usePresence, type Peer } from '../../../data/presence'
import { rtdbLive } from '../../../data/liveTransport'
import { themeAccent } from '../../../state/theme'
import { Avatar } from '../../../ui/primitives/Avatar'
import type { LiveSetup } from './DocEditor'
import { DOC_LIMITS } from '../../../model/shapes'
import { Button } from '../../../ui/primitives/Button'
import { ButtonGroup } from '../../../ui/primitives/ButtonGroup'
import { CommitField } from '../../../ui/primitives/CommitField'
import { Window } from '../../../ui/patterns/Window'
import { EdgeColumn } from '../../../ui/patterns/EdgeColumn'
import { PanelHead } from '../../../ui/patterns/PanelHead'
import { RightTabs } from '../../../ui/patterns/RightTabs'
import { closeOpened, useBehind, useOpened } from '../../../ui/foundation/rightColumn'
import { useWs } from '../canvas/context'
import { DocContent, splitTitle } from './DocContent'
import { useDocActions, useDocUi, type DocAct, type DocDraft } from './Documents'
import { wordsOf } from '../../../model/notes'
import styles from './DocReader.module.css'
import { PartView } from '../../../ui/patterns/PartView'
import { Soft, SoftBox, SoftValue } from '../../../ui/primitives/Soft'
import { docEditor } from './documents.parts'
import { authorName } from '../../../model/words'


type ViewProps = {
  d: WithId<Doc>
  body: DocBody | null
  loading?: boolean
  failed?: boolean
  me?: string
  onClose: () => void
  onDownload: () => void
  // Left out for who can't change the canvas.
  onPlace?: () => void
  // Writing it (D-373): left out for who may not.
  editing?: boolean
  onEdit?: (editing: boolean) => void
  onSave?: (text: string) => void
  // Its author renames it there.
  onRename?: (title: string) => void
  // What else this person may do with it, as in its row and beside its list (useDocActions, D-392): share or unshare
  // (its author), delete (its author, an owner a shared one; asks first).
  share?: DocAct
  remove?: DocAct
  // Written together (D-374): the shared text while editing, and who else is writing in it now.
  live?: LiveSetup
  writers?: Peer[]
  // The agent's draft (D-381): not made yet, made from the agent's preview.
  draft?: boolean
  // Docked on the right while the agent's box is there (D-382, D-516), not a window.
  docked?: boolean
}

// A document's page while it's written (D-373): the field its title becomes and the editor in its text's place, for
// whatever draws the page (this window, Docs as the page). Only on its own text, once it's read: what the page opens
// with seeds the shared text (D-374).
// The editor while its code comes (D-466): soft in its own shape, its tools' row over paragraphs and a heading.
function EditorShape() {
  return (
    <div className={styles.editorShape}>
      <div className={styles.shapeTools}>
        <SoftBox className={styles.shapeStyle} />
        {Array.from({ length: 7 }, (_, i) => (
          <SoftBox key={i} className={styles.shapeTool} />
        ))}
      </div>
      <Soft lines={3} />
      <SoftValue ch={18} />
      <Soft lines={[1, 0.7]} />
    </div>
  )
}

// Enter in the title goes on to the text under it, at its start.
// While that is still opening the keyboard stays, and
// the text takes it once it's here (DocEditor).
function toText(title: HTMLElement) {
  const text = title.closest('article')?.querySelector<HTMLElement>('[role=textbox][contenteditable]')
  text?.focus()
  return !!text
}

type WriteWith = { onSave?: (text: string) => void; onRename?: (title: string) => void; live?: LiveSetup }
function writeParts(d: WithId<Doc>, body: DocBody | null, editing: boolean, { onSave, onRename, live }: WriteWith) {
  const writing = editing && !!onSave && !!body
  const { head, rest } = splitTitle(body?.text ?? '', d.title)
  // Just written (`untitled`, nothing in it yet): the keys start in its name, picked, so a name typed replaces it.
  const fresh = writing && d.title === 'untitled' && !rest.trim()
  const editor = writing ? (
    <PartView of={docEditor} shape={<EditorShape />}>
      {({ default: DocEditor }) => (
        <DocEditor
          // A page per document: another one opened while writing gets its own (never the first one's text).
          key={d.id}
          text={rest}
          label={`${d.title}: text`}
          autoFocus={!fresh}
          live={live}
          // The title's heading stays in front, as it came (renamed: the new title).
          onSave={(t) => onSave?.((head ? `# ${d.title}\n\n` : '') + t)}
        />
      )}
    </PartView>
  ) : undefined
  const title =
    writing && onRename ? (
      <CommitField className={styles.titleField} value={d.title} onSave={(v) => v.trim() && onRename(v)} label="Document title" empty="undo" maxLength={DOC_LIMITS.title} autoFocus={fresh} select={fresh} onNext={toText} />
    ) : undefined
  return { writing, editor, title }
}

export function DocReaderView({ d, body, loading, failed, me, onClose, onDownload, onPlace, editing = false, onEdit, onSave, onRename, share, remove, live, writers = [], draft = false, docked = false }: ViewProps) {
  const { writing, editor, title } = writeParts(d, body, editing, { onSave, onRename, live })
  const page = (
    <div className={styles.page} data-scrolls>
      <DocContent d={d} body={body} loading={loading} failed={failed} me={me} links title={title} editor={editor} people={people(writers)} />
    </div>
  )
  const foot = draft ? (
    <p className={styles.draftNote}>not made yet · create it in the agent&apos;s preview →</p>
  ) : (
    <ButtonGroup className={styles.foot}>
      {writing ? (
        <Button tone="primary" title="back to reading it (it's saved as you type)" onClick={() => onEdit?.(false)}>
          done
        </Button>
      ) : (
        <>
          {onSave && onEdit && (
            <Button title="write in it, on the page as it reads" onClick={() => onEdit(true)}>
              edit
            </Button>
          )}
          {onPlace && (
            <Button title={d.shared ? 'put it on the canvas on its own' : 'put it on the canvas on its own (shares it; asks first)'} onClick={onPlace}>
              place on the canvas
            </Button>
          )}
          {d.url ? (
            <Button href={d.url} away title="open it in a new tab">
              open
            </Button>
          ) : (
            <Button title={d.path ? 'save the file as it was uploaded' : 'save it as a .md file'} onClick={onDownload}>
              download
            </Button>
          )}
          {share && (
            <Button title={share.title} onClick={share.run}>
              {share.label}
            </Button>
          )}
          {remove && (
            <Button tone="danger" title={remove.title} onClick={remove.run}>
              {remove.label}
            </Button>
          )}
        </>
      )}
    </ButtonGroup>
  )
  if (docked)
    return (
      <Docked id={d.id} title={d.title} draft={draft} working={!!loading && !body} onClose={onClose}>
        {page}
        {foot}
      </Docked>
    )
  return (
    <Window title={d.title} context={draft ? "the agent's draft" : 'document'} onClose={onClose} flush className={styles.reader}>
      {page}
      {foot}
    </Window>
  )
}

// Read beside the agent's box: one of the right column's opened things (D-516), by its tabs with a card's panel.
function Docked({ id, title, draft, working, onClose, children }: { id: string; title: string; draft: boolean; working: boolean; onClose: () => void; children: ReactNode }) {
  const present = useIsPresent()
  const kind = draft ? "the agent's draft" : 'document'
  useOpened({ id, kind, name: title }, present)
  return (
    <EdgeColumn label={title} onClose={onClose} behind={useBehind(id)} width="var(--doc-beside-w)" className={styles.beside} working={working} data-sheet data-doc-beside>
      <RightTabs />
      <PanelHead className={styles.besideHead} kind={kind} tone={draft ? 'var(--accent-cyan)' : undefined} onClose={() => closeOpened(id, onClose)} />
      {children}
    </EdgeColumn>
  )
}

// Who's writing in it now (D-374): their squares, as people here draws them, a name on hover.
function people(writers: Peer[]) {
  if (!writers.length) return undefined
  return (
    <span className={styles.writers} title={`writing in it: ${writers.map((p) => p.name).join(', ')}`} aria-label={`${writers.length} writing in it`}>
      {writers.map((p) => (
        <Avatar key={p.uid} name={p.name} color={themeAccent(p.color)} photo={p.photo} size="sm" away={p.away} />
      ))}
    </span>
  )
}

export function DocReader() {
  const reading = useDocUi((s) => s.reading)
  const draft = useDocUi((s) => s.draft)
  const beside = useDocUi((s) => s.beside)
  const { documents } = useWs()
  const d = documents.find((x) => x.id === reading) ?? null
  if (!d && draft) return <DraftReader draft={draft} />
  // One reader per document: its body is read afresh (a listener moved to another path still holds the last one's
  // text for a moment, and writing would open on it, D-374).
  return d ? <Reading key={d.id} d={d} docked={beside} /> : null
}

// The agent's draft read as the document it would be (D-381), beside its column (D-382): yours, now, its words counted;
// nothing fetched or written.
function DraftReader({ draft }: { draft: DocDraft }) {
  const { user } = useAuth()
  const me = user?.id ?? ''
  const now = Date.now()
  const d: WithId<Doc> = { id: `draft-${draft.item}`, kind: 'markdown', title: draft.title, origin: 'assistant', uid: me, name: user?.name ?? '', shared: draft.shared, contentType: 'text/markdown', size: draft.text.length, words: wordsOf(draft.text), createdAt: now, updatedAt: now }
  return (
    <DocReaderView
      d={d}
      body={{ text: draft.text }}
      me={me}
      onClose={() => useDocUi.setState({ draft: null, beside: false })}
      onDownload={() => {}}
      draft
      docked
    />
  )
}

// Writing a document (D-373, D-374), wherever its page is drawn: its text read, what this person may do with it (the
// one rule, D-392), the shared text and the carets made once per document opened for writing, who else writes in it
// now, and this person shown as writing in it while `editing`.
function useDocWriting(d: WithId<Doc>, editing: boolean) {
  const { wid } = useWs()
  const { user } = useAuth()
  const body = useDocBody(wid, d)
  const peers = usePresence((s) => s.peers)
  const myColor = usePresence((s) => s.myColor)
  const id = d.id
  const uid = user?.id
  const acts = useDocActions(d)
  const writes = !!acts.write
  const writing = !!uid && editing && writes
  const name = authorName(user)
  const live = useMemo<LiveSetup | undefined>(() => {
    if (!writing || !id || !uid) return undefined
    return {
      transport: () => rtdbLive(wid, id, uid, { uid: d.uid, shared: !!d.shared, kind: d.kind }),
      user: { name, color: themeAccent(myColor ?? presenceColor(uid)) },
      carets: {
        list: () => caretsIn(id).map((c) => ({ ...c, color: themeAccent(c.color) })),
        listen: onCarets,
        here: (c) => setPresenceDoc({ id, ...(c ?? {}) }),
        gone: () => setPresenceDoc(null),
      },
    }
    // The colour is read when it opens (it's settled by then); a new one would reopen the shared text.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [writing, id, uid, wid, name])
  useEffect(() => {
    if (!writing || !id) return
    setPresenceDoc({ id })
    return () => setPresenceDoc(null)
  }, [writing, id])
  return {
    wid,
    me: uid,
    body,
    acts,
    writes,
    live,
    writers: peers.filter((p) => p.doc?.id === id),
    onSave: writes ? (text: string) => void writeDocumentText(wid, id, text) : undefined,
    onRename: acts.rename ? (title: string) => void renameDocument(wid, id, title) : undefined,
  }
}

// A document written where it's read, with no window round it (Docs as the page, D-460): its title a field, its text
// the editor, who else writes in it at the end of its head line. For who may write it; whoever holds it gives the scroll.
export function DocWrite({ d }: { d: WithId<Doc> }) {
  const w = useDocWriting(d, true)
  const { editor, title } = writeParts(d, w.body.data, w.writes, w)
  return <DocContent d={d} body={w.body.data} loading={w.body.isLoading} failed={!!w.body.error} me={w.me} links title={title} editor={editor} people={people(w.writers)} />
}

function Reading({ d, docked }: { d: WithId<Doc>; docked: boolean }) {
  const editing = useDocUi((s) => s.editing)
  const w = useDocWriting(d, editing)
  const { wid, body, acts, writes } = w
  return (
    <DocReaderView
      d={d}
      body={body.data}
      loading={body.isLoading}
      failed={!!body.error}
      me={w.me}
      onClose={() => useDocUi.setState({ reading: null, editing: false, beside: false })}
      onDownload={() => void downloadDocument(wid, d)}
      // Placing it closes the window first: it's asked on the canvas.
      onPlace={acts.place ? () => (useDocUi.setState({ reading: null, editing: false, beside: false }), acts.place!.run()) : undefined}
      editing={writes && editing}
      onEdit={writes ? (on) => useDocUi.setState({ editing: on }) : undefined}
      onSave={w.onSave}
      onRename={w.onRename}
      share={acts.share}
      remove={acts.remove}
      live={w.live}
      writers={w.writers}
      docked={docked}
    />
  )
}
