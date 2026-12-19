import { example } from '../../../gallery/example'
import { onCanvas, PAZAR } from '../../../gallery/canvas'
import { SOUND } from '../../../gallery/samples'
import { setMessages, setSeen } from '../../../gallery/panels'
import { DEMO_DAY } from '../../../demo/clock'
import { PEOPLE, WID } from '../../../demo/fixtures/pazar'
import { thread } from '../../../demo/fixtures/o13'
import { memory } from '../../../memory/memory'
import type { Doc } from '../../../data/documents'
import type { Piece } from '../../../data/model'
import { openThread, startComment } from '../threads/Threads'
import { startPinning } from './pinning'

const AT = PAZAR.workspace.createdAt + 9 * 24 * 3600 * 1000
const MIN = 60_000
const FILE = `workspaces/${WID}/documents/doc-page/pricing.svg`
const by = { uid: PEOPLE.ayla.uid, name: 'Ayla Demir', shared: true, createdAt: AT, updatedAt: AT }
// A made-up pricing page, drawn (no network).
const PAGE = new Blob(
  [
    // tokens-ok: a made-up picture's own colours, not the app's
    `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600" font-family="sans-serif"><rect width="900" height="600" fill="#f4efe6"/><text x="60" y="90" font-size="40" fill="#222">Lunch for your team</text>${[0, 1, 2].map((i) => `<rect x="${60 + i * 270}" y="150" width="240" height="340" fill="#fff" stroke="#ccc"/><text x="${84 + i * 270}" y="210" font-size="28" fill="#222">${['Small', 'Team', 'Office'][i]}</text><text x="${84 + i * 270}" y="270" font-size="36" fill="#222">${['€ 8', '€ 7', 'ask us'][i]}</text><rect x="${84 + i * 270}" y="410" width="192" height="50" fill="#d4572a"/>`).join('')}</svg>`,
  ],
  { type: 'image/svg+xml' },
)
const PICTURE: Doc = { kind: 'image', origin: 'upload', contentType: 'image/svg+xml', size: 2400, path: FILE, width: 900, height: 600, title: 'Lunchpost’s pricing page', ...by }
const TALK: Doc = { kind: 'audio', origin: 'upload', contentType: 'audio/mp4', size: 5_900_000, path: `workspaces/${WID}/documents/doc-rec/interview.m4a`, duration: 724, peaks: SOUND, title: 'Interview with Jana, the bakery stall', ...by }

const pins = [
  thread('pin-1', { on: 'media', targetId: 'doc-page', planeId: 'canvas', pin: { x: 0.2, y: 0.72 }, count: 2, uid: PEOPLE.jonas.uid, name: 'Jonas Weber', createdAt: DEMO_DAY - 90 * MIN, lastAt: DEMO_DAY - 60 * MIN, lastUid: PEOPLE.jonas.uid, lastName: 'Jonas Weber', lastText: 'Same button on all three.' }),
  thread('pin-2', { on: 'media', targetId: 'doc-page', planeId: 'canvas', pin: { x: 0.72, y: 0.44 }, count: 2, uid: PEOPLE.ayla.uid, name: 'Ayla Demir', createdAt: DEMO_DAY - 50 * MIN, lastAt: DEMO_DAY - 12 * MIN, lastUid: PEOPLE.ayla.uid, lastName: 'Ayla Demir', lastText: 'No price for offices: that is our way in.' }),
  thread('pin-3', { on: 'media', targetId: 'doc-rec', planeId: 'canvas', pin: { t: 84 }, count: 1, uid: PEOPLE.lena.uid, name: 'Lena Hoffmann', createdAt: DEMO_DAY - 40 * MIN, lastAt: DEMO_DAY - 40 * MIN, lastUid: PEOPLE.lena.uid, lastName: 'Lena Hoffmann', lastText: 'She throws away ten loaves a day.' }),
  thread('pin-4', { on: 'media', targetId: 'doc-rec', planeId: 'canvas', pin: { t: 431 }, count: 1, uid: PEOPLE.jonas.uid, name: 'Jonas Weber', createdAt: DEMO_DAY - 30 * MIN, lastAt: DEMO_DAY - 30 * MIN, lastUid: PEOPLE.jonas.uid, lastName: 'Jonas Weber', lastText: 'Here she names a price.' }),
]
// Parts' example too: the same pieces, showing a part of their things.
export const mediaWorld = ({ crop, clip, size }: Pick<Piece, 'crop' | 'clip'> & { size?: { w: number; h: number } } = {}) => (ws: typeof PAZAR): typeof PAZAR => ({
  ...ws,
  documents: [...ws.documents, { ...PICTURE, id: 'doc-page' }, { ...TALK, id: 'doc-rec' }],
  pieces: [
    ...ws.pieces,
    { id: 'p-page', kind: 'media' as const, docId: 'doc-page', x: 0, y: 0, w: 675, h: 425, ...size, ...(crop && { crop }), createdAt: AT, updatedAt: AT },
    { id: 'p-rec', kind: 'media' as const, docId: 'doc-rec', x: 0, y: 0, w: 475, h: 200, ...(clip && { clip }), createdAt: AT, updatedAt: AT },
  ],
  threads: pins,
})
// The picture's file, what is said, the first picture pin and the recording's read already.
export const plantMedia = () => {
  memory.files.set(FILE, PAGE)
  setMessages('pin-2', [
    { id: 'a', uid: PEOPLE.ayla.uid, name: 'Ayla Demir', text: 'Offices have to ask.', createdAt: DEMO_DAY - 50 * MIN },
    { id: 'b', uid: PEOPLE.ayla.uid, name: 'Ayla Demir', text: 'No price for offices: that is our way in.', createdAt: DEMO_DAY - 12 * MIN },
  ])
  setMessages('pin-3', [{ id: 'a', uid: PEOPLE.lena.uid, name: 'Lena Hoffmann', text: 'She throws away ten loaves a day.', createdAt: DEMO_DAY - 40 * MIN }])
  setSeen({ 'pin-1': DEMO_DAY, 'pin-3': DEMO_DAY, 'pin-4': DEMO_DAY })
}

export default example({
  name: 'Pins',
  place: 'canvas/pieces',
  file: 'src/views/workspace/documents/Pins.tsx',
  note: 'conversations on one spot of a picture or one moment of a recording (D-521): a numbered square in the colour of who put it, the magenta lamp when something new is said',
  states: {
    'on a picture': onCanvas({ only: ['p-page'], change: mediaWorld(), then: plantMedia, note: 'its second has something new' }),
    'on a recording': onCanvas({ only: ['p-rec'], change: mediaWorld(), then: plantMedia, note: 'under each moment of its wave' }),
    'too small for each': onCanvas({ only: ['p-page'], change: mediaWorld(), zoom: 0.2, then: plantMedia, note: 'one count in the corner' }),
    'in focus': onCanvas({ only: ['p-page'], change: mediaWorld(), focus: 'p-page', then: plantMedia }),
    'a recording in focus': onCanvas({ only: ['p-rec'], change: mediaWorld(), focus: 'p-rec', then: plantMedia }),
    'putting one': onCanvas({ only: ['p-page'], change: mediaWorld(), then: () => (plantMedia(), startPinning('doc-page')), note: 'a cross under the pointer, moved by the arrows; a press or Enter puts it' }),
    'one being started': onCanvas({ only: ['p-page'], change: mediaWorld(), then: () => (plantMedia(), startComment({ on: 'media', targetId: 'doc-page', planeId: 'canvas', at: [0, 0], pin: { x: 0.5, y: 0.72 } })), note: 'nothing is written until its first message' }),
    'its conversation': onCanvas({ only: ['p-page'], change: mediaWorld(), then: () => (plantMedia(), openThread('pin-2')), note: 'in Talk, the picture round its spot on top' }),
    'a moment’s conversation': onCanvas({ only: ['p-rec'], change: mediaWorld(), then: () => (plantMedia(), openThread('pin-3')), note: '`play from 1:24` on top' }),
  },
})
