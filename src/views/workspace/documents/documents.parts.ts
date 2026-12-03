// The documents' later code (D-458, docs/specs/loads.md): the editor, and what reads a PDF.
import { part } from '../../../state/part'

// The editor (Tiptap, Yjs): when someone starts writing.
export const docEditor = part('document editor', 'opened', () => import('./DocEditor'))
// pdf.js with its worker's address: the first time a PDF is met.
export const pdfjs = part('pdf.js', 'opened', () => Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')]))
// Our own reading of a PDF's pages (pdf.ts), and a file's facts before it goes up (fileFacts.ts).
export const pdfReader = part('pdf reader', 'opened', () => import('./pdf'))
export const fileFactsCode = part('file facts', 'opened', () => import('./fileFacts'))
