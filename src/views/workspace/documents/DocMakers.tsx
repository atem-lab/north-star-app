// What makes things in Docs (D-419): its head's words beside the canvas (DocsHeadTools) and the spine's tools while Docs is
// the page or a phone's screen (DocsTools). Here with the workspace, not in DocsPlace's part (D-458): they are there the
// moment Docs is opened, before its list's code is.
import { useRef } from 'react'
import { useAuth } from '../../../data/auth'
import { FILES_TAKEN, filesAvailable, newDocument } from '../../../data/documents'
import { makeFolder, moveDocument } from '../../../data/folders'
import { roleOf } from '../../../data/workspaces'
import { authorName } from '../../../model/words'
import { Button } from '../../../ui/primitives/Button'
import { DownloadIcon, FolderIcon, MicIcon, WriteIcon } from '../../../ui/primitives/hudIcons'
import { useWs } from '../canvas/context'
import { usePlace } from '../places/placeStore'
import { inTree, useDocsAt } from './docsAt'
import { readDoc, uploadFiles } from './Documents'
import { record } from './recording'

// What makes things in Docs, for its head, its empty state and the HUD's middle: a document written into the folder
// open (opened to be written: on the page where it will be read, beside the canvas in the reader's window), and for
// owners and editors a folder there (its name typed at once: in the list, or in the tree while a document or what was
// found has the list's place).
export function useDocMakers() {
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

// A document made while a folder is open goes into it.
const placeNew = async (wid: string, id: string) => {
  const folder = useDocsAt.getState().folder
  if (folder) await moveDocument(wid, id, folder)
}

const RECORD_HINT = 'record what is said here (only you hear it until you share it)'
export const UPLOAD_HINT = filesAvailable ? 'add .md files, images, PDFs and recordings' : 'add .md files (the rest comes with Storage)'
// Uploading: what opens the file picker, and the picker itself (never drawn), to put beside the button.
export function useUpload() {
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
      style={{ display: 'none' }}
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
