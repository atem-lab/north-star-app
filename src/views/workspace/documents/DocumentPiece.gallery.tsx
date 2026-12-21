import { example } from '../../../gallery/example'
import { docTexts, onCanvas, PAZAR } from '../../../gallery/canvas'
import type { WithId } from '../../../data/hooks'
import type { Piece } from '../../../data/model'
import { useDocUi } from './Documents'
import { memory } from '../../../memory/memory'
import { PEOPLE, WID } from '../../../demo/fixtures/pazar'
import type { Doc } from '../../../data/documents'
import { SOUND } from '../../../gallery/samples'
import { useSound } from './playing'
import { soundPlayer } from './documents.parts'

const AT = PAZAR.workspace.createdAt + 9 * 24 * 3600 * 1000
const DOC: WithId<Piece> = { id: 'doc-piece', kind: 'media', docId: 'doc-interviews', x: 0, y: 0, w: 600, h: 375, name: '08 Interviews', createdAt: AT, updatedAt: AT }
const add = (ws: typeof PAZAR) => ({ ...ws, pieces: [...ws.pieces, DOC] })
// Placing a document only you see (DocPlace): it asks first, since the canvas shares it with everyone (D-232).
// Yours, or it wouldn't be there at all: a document that isn't shared is seen by its author alone.
const unshared = (ws: typeof PAZAR) => ({ ...ws, documents: ws.documents.map((d) => (d.id === 'doc-interviews' ? { ...d, uid: PEOPLE.you.uid, name: PEOPLE.you.name, shared: false } : d)) })

// A link and a picture on their own (D-515, look A): the thing fills the piece. Their files planted in the in-memory
// Storage (a drawn picture, no network).
const DRAWN = (w: number, h: number, words: string) =>
  new Blob(
    [
      // tokens-ok: a made-up picture's own colours, not the app's
      `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2a1d4f"/><stop offset="1" stop-color="#d4572a"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/><text x="50%" y="55%" font-family="sans-serif" font-size="${Math.round(h / 6)}" fill="#fff" text-anchor="middle">${words}</text></svg>`,
    ],
    { type: 'image/svg+xml' },
  )
const LINK_PIC = `workspaces/${WID}/documents/doc-link/preview.png`
const IMAGE = `workspaces/${WID}/documents/doc-photo/stall.svg`
const plant = () => {
  memory.files.set(LINK_PIC, DRAWN(1200, 630, 'Markthalle Neun'))
  memory.files.set(IMAGE, DRAWN(900, 600, 'the stall at 7:40'))
}
const media = (id: string, d: Doc, box: { w: number; h: number }) => (ws: typeof PAZAR) => ({
  ...ws,
  documents: [...ws.documents, { ...d, id }],
  pieces: [...ws.pieces, { id: `p-${id}`, kind: 'media' as const, docId: id, x: 0, y: 0, ...box, createdAt: AT, updatedAt: AT }],
})
const by = { uid: 'u-alice', name: 'Alice', shared: true, createdAt: AT, updatedAt: AT }
const LINK: Doc = { kind: 'link', origin: 'link', size: 0, url: 'https://markthalle-neun.de/en/', title: 'Markthalle Neun: a market hall in Kreuzberg', excerpt: 'Street food on Thursdays, a weekly market on Fridays and Saturdays, and the breakfast market every Sunday.', siteName: 'Markthalle Neun', thumbPath: LINK_PIC, frameable: false, lookedAt: AT, ...by }
const BARE: Doc = { ...LINK, title: 'Lunch delivery in Berlin: what offices pay', siteName: undefined, thumbPath: undefined, url: 'https://example.com/report/lunch-2026', excerpt: 'Eleven offices asked, three answers.' }
// A known tool whose page gave no picture (D-532): its name big, `live` and `use it here`.
const TOOL: Doc = { ...LINK, title: 'Pulsating circle animation', siteName: undefined, thumbPath: undefined, url: 'https://codepen.io/peeke/pen/BjxXZa', excerpt: undefined }
const VIDEO: Doc = { ...LINK, url: 'https://vimeo.com/76979871', title: 'The breakfast market in a minute', siteName: 'Vimeo', excerpt: 'Markthalle Neun', duration: 62, width: 1280, height: 720 }
const PHOTO: Doc = { kind: 'image', origin: 'upload', contentType: 'image/svg+xml', size: 2400, path: IMAGE, width: 900, height: 600, title: 'stall at 7:40', ...by }
const TALK: Doc = { kind: 'audio', origin: 'upload', contentType: 'audio/mp4', size: 5_900_000, path: `workspaces/${WID}/documents/doc-talk/interview.m4a`, duration: 724, peaks: SOUND, title: 'Interview with Jana, the bakery stall', ...by }
const SOUND_BOX = { w: 475, h: 200 }
// As a press on its play leaves it, held there (a gallery has no press, and a browser wants one to make a sound).
const heard = (is: Partial<ReturnType<typeof useSound.getState>>) => async () => {
  await soundPlayer.load()
  useSound.setState({ d: { ...TALK, id: 'doc-talk' }, state: 'ready', playing: true, at: 263, length: 724, ...is })
}

export default example({
  name: 'Document',
  place: 'canvas/pieces',
  file: 'src/views/workspace/documents/DocumentPiece.tsx',
  note: 'one document in a window; its text drawn by the gallery (no Firestore to load it from)',
  states: {
    'on the canvas': onCanvas({ only: [DOC.id], change: add, then: () => docTexts() }),
    'in focus': onCanvas({ only: [DOC.id], change: add, focus: DOC.id, then: () => docTexts() }),
    unframed: onCanvas({ only: [DOC.id], change: add, open: [DOC.id], then: () => docTexts() }),
    'a link': onCanvas({ only: ['p-doc-link'], change: media('doc-link', LINK, { w: 420, h: 440 }), then: plant, note: 'the site’s picture, name, title and words; open and read again on its spine' }),
    'a link with no picture': onCanvas({ only: ['p-doc-bare'], change: media('doc-bare', BARE, { w: 420, h: 440 }), note: 'a site with no picture of its own, which doesn’t let itself be framed: its words alone, `open` at its foot (D-532)' }),
    'a tool that works here': onCanvas({ only: ['p-doc-tool'], change: media('doc-tool', TOOL, { w: 420, h: 440 }), note: 'a known tool with no picture: its name big, `live` in its corner, `use it here` at its foot (D-532)' }),
    'a video': onCanvas({ only: ['p-doc-video'], change: media('doc-video', VIDEO, { w: 650, h: 375 }), then: plant, note: 'its picture, its length and the play sign; `play` first on its spine' }),
    'a video with no picture': onCanvas({ only: ['p-doc-video-bare'], change: media('doc-video-bare', { ...VIDEO, thumbPath: undefined, duration: undefined }, { w: 650, h: 375 }), note: 'its name in the picture’s place' }),
    'a recording': onCanvas({ only: ['p-doc-talk'], change: media('doc-talk', TALK, SOUND_BOX), note: 'its name, play, its wave and how long it is; nothing of its file read yet' }),
    'a recording playing': onCanvas({ only: ['p-doc-talk'], change: media('doc-talk', TALK, SOUND_BOX), then: heard({}), note: 'the part heard in gold; the bar at the foot goes on wherever you are' }),
    'a recording coming': onCanvas({ only: ['p-doc-talk'], change: media('doc-talk', TALK, SOUND_BOX), then: heard({ state: 'coming', playing: false, at: 0 }), note: 'its file being read: the light on its play' }),
    'a recording that can’t play': onCanvas({ only: ['p-doc-talk'], change: media('doc-talk', TALK, SOUND_BOX), then: heard({ state: 'failed', playing: false, at: 0, why: 'This recording couldn’t be read. Try again.' }) }),
    'a recording with no wave': onCanvas({ only: ['p-doc-talk'], change: media('doc-talk', { ...TALK, peaks: undefined, duration: 5400 }, SOUND_BOX), note: 'longer than an hour: a line' }),
    'a recording in focus': onCanvas({ only: ['p-doc-talk'], change: media('doc-talk', TALK, SOUND_BOX), focus: 'p-doc-talk' }),
    'a picture': onCanvas({ only: ['p-doc-photo'], change: media('doc-photo', PHOTO, { w: 600, h: 400 }), then: plant, note: 'at its own shape, the piece round it' }),
    'share it? from the list': onCanvas({
      change: unshared,
      then: () => useDocUi.setState({ placing: { docId: 'doc-interviews' } }),
      note: 'place ↗ on a document only you see: the window asks before the canvas shares it',
    }),
    'share it? dropped on the canvas': onCanvas({
      change: unshared,
      zoom: 1,
      then: () => useDocUi.setState({ placing: { docId: 'doc-interviews', at: [1750, 875] } }),
      note: 'dragged from the list and let go: its ghost where it lands, the question inside it',
    }),
  },
})
