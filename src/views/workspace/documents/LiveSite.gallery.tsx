import { example } from '../../../gallery/example'
import { onCanvas, PAZAR } from '../../../gallery/canvas'
import type { Doc } from '../../../data/documents'
import { keepLive, letGo, putInUse } from './live'

const AT = PAZAR.workspace.createdAt + 9 * 24 * 3600 * 1000
// example.com lets itself be framed and never changes; with no network the frame stays empty under its band.
const SITE: Doc = { kind: 'link', origin: 'link', size: 0, url: 'https://example.com/', title: 'Example Domain', excerpt: 'For use in illustrative examples in documents.', frameable: true, lookedAt: AT, uid: 'u-alice', name: 'Alice', shared: true, createdAt: AT, updatedAt: AT }
const ID = 'p-doc-site'
const site = (ws: typeof PAZAR) => ({
  ...ws,
  documents: [...ws.documents, { ...SITE, id: 'doc-site' }],
  pieces: [...ws.pieces, { id: ID, kind: 'media' as const, docId: 'doc-site', x: 0, y: 0, w: 800, h: 500, createdAt: AT, updatedAt: AT }],
})

export default example({
  name: 'Live site',
  place: 'canvas/pieces',
  file: 'src/views/workspace/documents/LiveSite.tsx',
  note: 'a link used where it is (D-518): its site in its piece under a band, in focus the whole page',
  states: {
    'in use': onCanvas({ only: [ID], change: site, then: () => putInUse(ID), note: 'the pointer and the keys are the site’s; a press outside or `done` gives them back' }),
    'live, not in use': onCanvas({ only: [ID], change: site, then: () => (putInUse(ID), letGo(ID)), note: 'still drawn; the piece drags and the canvas pans through it' }),
    'kept live': onCanvas({ only: [ID], change: site, then: () => (keepLive(ID, true), letGo(ID)), note: 'live whenever it’s on the screen, in this browser (D-532): `keep live` lit; `still` lets it go' }),
    'in focus': onCanvas({ only: [ID], change: site, focus: ID }),
  },
})
