// Where Docs is, for what reads it without Docs being open (the address, the spine's tools): apart from DocsPlace, whose
// code comes when Docs is opened (D-458).
import { create } from 'zustand'
import type { Doc } from '../../../data/documents'
import { KEY, keepLocal, readLocal } from '../../../state/local'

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
export const setView = (view: 'list' | 'shelf') => (useDocsAt.setState({ view }), keepLocal(VIEW_KEY, view))

// A folder renamed in the tree, not in the list: `renaming` says which of the two.
export const inTree = (id: string) => `tree:${id}`
