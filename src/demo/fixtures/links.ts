// A link or a recording alone on the canvas (media-place, media-use, media-video, media-recording, media-part): its card in gold, no HUD. The hand comes to it and rests on
// one of its spine's tools, never pressing it: a scene loads no page from outside.
import { cursor, camera, onStage, run, wait, type Scene } from '../director'
import { memory } from '../../memory/memory'
import { PEOPLE, WID } from './pazar'
import { thread } from './o13'
import { pinsPart, shotsPart, wordsPart } from '../../views/workspace/documents/documents.parts'
import { page, SIZE, WORDS } from './site'
import { newestShot, type Shot } from '../../model/shots'
import { CLEAR, base, piece } from './kit'
import { NO_HUD, pageStyle } from './o12'
import type { Doc } from '../../data/documents'
import type { Piece } from '../../data/model'

// A recording's wave: talk with its pauses.
export const SOUND = Array.from({ length: 200 }, (_, i) => Math.round(8 + 92 * Math.abs(Math.sin(i / 3.1) * Math.sin(i / 17) * Math.cos(i / 1.7))))

export function linkScene(id: string, name: string, says: Pick<Doc, 'title' | 'excerpt' | 'siteName' | 'url' | 'duration' | 'peaks' | 'words' | 'path'> & { kind?: 'audio' }, tool: string, box = { w: 425, h: 200 }, more: Pick<Piece, 'clip'> = {}): Scene {
  const at = base.workspace.createdAt
  const { uid, name: by } = base.documents[0]
  const doc = { kind: 'link' as const, origin: 'link' as const, ...says, id: `doc-${id}`, frameable: false, uid, name: by, shared: true, size: 0, createdAt: at, updatedAt: at }
  const pieceId = `${id}-link`
  const link = piece(pieceId, { kind: 'media', docId: doc.id, x: CLEAR.x, y: CLEAR.y, ...box, name, ...more })
  return {
    id,
    fixture: { ...base, documents: [...base.documents, doc], pieces: [...base.pieces, link] },
    view: 'canvas',
    size: [640, 400],
    length: 4200,
    poster: 4100,
    cursor: onStage(600, 380),
    setup: [pageStyle(id, NO_HUD), camera.set(CLEAR.x + box.w / 2, CLEAR.y + box.h / 2, 1)],
    steps: [
      { at: 400, do: cursor.to(`[data-target="plane:${pieceId}"]`, 900) },
      { do: wait(500) },
      { do: cursor.to(`[data-target="plane:${pieceId}"] button[aria-label="${tool}"]`, 700) },
      { do: wait(1500) },
    ],
  }
}

// ---- One recording, met again: its pins, a part of it, what is said in it (D-521)
export const JANA = { title: 'Interview with Jana, the bakery stall', kind: 'audio' as const, duration: 724, peaks: SOUND, path: `workspaces/${WID}/documents/doc-jana/interview.m4a` }
const SAID = [
  'I bake at four. By noon I know whether it was a good day.',
  'What is left over I throw away. Ten loaves, most days.',
  'Twenty euros a month to know how many? At once.',
  'On my phone, I have no computer at the stall.',
]

// Its pins: the hand goes to one and opens what was said there.
export function pinScene(id: string): Scene {
  const at = linkScene(id, JANA.title, JANA, 'play', { w: 475, h: 200 })
  const on = { on: 'media' as const, targetId: `doc-${id}`, planeId: 'canvas' }
  return {
    ...at,
    parts: [pinsPart],
    fixture: {
      ...at.fixture,
      threads: [
        thread(`${id}-1`, { ...on, pin: { t: 84 }, uid: PEOPLE.lena.uid, name: PEOPLE.lena.name, lastUid: PEOPLE.lena.uid, lastName: PEOPLE.lena.name, lastText: 'Ten loaves a day.' }),
        thread(`${id}-2`, { ...on, pin: { t: 431 }, uid: PEOPLE.jonas.uid, name: PEOPLE.jonas.name, lastUid: PEOPLE.jonas.uid, lastName: PEOPLE.jonas.name, lastText: 'Here she names a price.' }),
      ],
    },
    steps: [{ at: 400, do: cursor.to('button[aria-label^="Pin 1 at"]', 1000) }, { do: wait(900) }, { do: cursor.to('button[aria-label^="Pin 2 at"]', 900) }, { do: wait(900) }],
  }
}

// Written out, in its focus: the hand comes to a line and ticks it.
export function wordsScene(id: string): Scene {
  const at = linkScene(id, JANA.title, { ...JANA, words: SAID.join(' ').split(' ').length }, 'play', { w: 475, h: 200 })
  return {
    ...at,
    parts: [wordsPart],
    view: 'focus',
    route: `/workspaces/${WID}?focus=${id}-link`,
    setup: [
      pageStyle(id, NO_HUD),
      run(() => {
        memory.docs.set(`workspaces/${WID}/documents/doc-${id}/content/body`, { lines: SAID.map((text, i) => ({ t: i * 28, text })) })
        memory.changed()
      }, 'written out'),
    ],
    steps: [{ at: 600, do: cursor.to('section[aria-label="what is said in it"] li:nth-child(2) p', 1000) }, { do: wait(500) }, { do: cursor.to('[role="checkbox"][aria-label^="the line at 0:28"]', 700) }, { do: cursor.press() }, { do: wait(1200) }],
  }
}

// A site as it looked on two days, in its focus: the hand puts them side by side.
export function daysScene(id: string): Scene {
  const at = linkScene(id, 'Lunchpost', { title: 'Lunchpost: lunch for your team', url: 'https://lunchpost.example/pricing' }, 'open')
  const link = `workspaces/${WID}/documents/doc-${id}`
  const shots = [['a', 264], ['b', 0]].map(([sid, ago]): Shot & { id: string } => ({
    id: String(sid), at: base.workspace.createdAt - Number(ago) * 24 * 3600 * 1000, uid: PEOPLE.ayla.uid, name: PEOPLE.ayla.name, by: 'site',
    path: `${link}/shot-${id}-${sid}.webp`, thumb: `${link}/shot-${id}-${sid}-thumb.webp`, ...SIZE,
  }))
  return {
    ...at,
    parts: [shotsPart],
    view: 'focus',
    route: `/workspaces/${WID}?focus=${id}-link`,
    length: 5200,
    poster: 5100,
    setup: [
      pageStyle(id, NO_HUD),
      run(() => {
        for (const { id: sid, ...s } of shots) {
          memory.files.set(s.path, page(sid === 'b'))
          memory.docs.set(`${link}/shots/${sid}`, s)
          memory.docs.set(`${link}/shots/${sid}/words/body`, { text: WORDS[sid] })
        }
        memory.docs.set(link, { ...(memory.docs.get(link) as object), shot: newestShot(shots) })
        memory.changed()
      }, 'its pictures'),
    ],
    steps: [{ at: 600, do: cursor.to('button[title^="an earlier day beside it"]', 1000) }, { do: cursor.press() }, { do: wait(900) }, { do: cursor.to('[aria-label="how it looked"] li:nth-child(2)', 800) }, { do: wait(1500) }],
  }
}
