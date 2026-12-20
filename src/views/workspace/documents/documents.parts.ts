// The documents' later code (D-458, docs/specs/loads.md): the editor, and what reads a PDF.
import { part } from '../../../state/part'

// Docs, beside the canvas and as the page (D-458): the first time it's opened, asked for as its button is pointed at.
export const docsPlace = part('docs', 'opened', () => import('./DocsPlace'), {
  waits: { as: 'shaped', says: 'the documents' },
  fails: 'says',
})
// The editor (Tiptap, Yjs): when someone starts writing.
export const docEditor = part('document editor', 'opened', () => import('./DocEditor'), {
  // Soft in the editor's shape (its tools' row, paragraphs and a heading), holding a page's room: the window doesn't
  // shrink to one line while the editor comes (D-466).
  waits: { as: 'shaped', says: 'the editor' },
  fails: 'says',
})
// pdf.js with its worker's address: the first time a PDF is met.
export const pdfjs = part('pdf.js', 'opened', () => Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')]), {
  waits: { as: 'caller', says: 'soft lines where the pages will be; an upload’s line at the foot' },
  fails: { as: 'caller', says: 'the document says the file couldn’t be read; an upload’s line stays and says why' },
})
// Our own reading of a PDF's pages (pdf.ts), and a file's facts before it goes up (fileFacts.ts).
export const pdfReader = part('pdf reader', 'opened', () => import('./pdf'), {
  waits: { as: 'caller', says: 'soft lines where the pages will be' },
  fails: { as: 'caller', says: 'the document says the file couldn’t be read' },
})
export const fileFactsCode = part('file facts', 'opened', () => import('./fileFacts'), {
  waits: { as: 'caller', says: 'the upload’s line at the foot' },
  fails: { as: 'caller', says: 'that line stays and says the file couldn’t be uploaded' },
})
// A site used in place (D-518): the first time someone presses `use it`, or a link that can be live is in focus.
export const liveSite = part('live site', 'opened', () => import('./LiveSite'), {
  waits: { as: 'nothing' },
  fails: 'says',
})
// What plays a recording and the bar that says so (D-519): the first press on a recording's `play`.
export const soundPlayer = part('sound player', 'opened', () => import('./SoundBar'), {
  waits: { as: 'caller', says: 'the pressed play works (its light) until the sound starts' },
  fails: { as: 'caller', says: 'the recording says the player couldn’t be fetched, with its play to try again' },
})
// What records (D-519): the first press on `record`, or when this browser still holds one to offer.
export const recorder = part('recorder', 'opened', () => import('./RecordBar'), {
  waits: { as: 'caller', says: 'nothing: the bar at the foot comes with it, asking for the microphone' },
  fails: { as: 'caller', says: 'the foot says it couldn’t be fetched' },
})
// An item's pins and putting one (D-521): when there is one on what's drawn, or one is begun.
export const pinsPart = part('pins', 'opened', () => import('./Pins'), { waits: { as: 'nothing' }, fails: 'nothing' })
// What is said in a recording, and having it written out (D-521): when its page is open.
export const wordsPart = part('recording words', 'opened', () => import('./Words'), { waits: { as: 'nothing' }, fails: 'says' })
// Choosing the part a piece shows (D-521): the spine's `crop`, or `part` on a recording.
export const partsPart = part('crop and clip', 'opened', () => import('./Parts'), { waits: { as: 'nothing' }, fails: 'says' })
// A link's pictures over time (D-524): its page open, or one being taken in its piece.
export const shotsPart = part('site pictures', 'opened', () => import('./Shots'), { waits: { as: 'nothing' }, fails: 'says' })
