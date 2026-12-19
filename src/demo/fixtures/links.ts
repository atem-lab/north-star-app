// A link or a recording alone on the canvas (media-place, media-use, media-video, media-recording): its card in gold, no HUD. The hand comes to it and rests on
// one of its spine's tools, never pressing it: a scene loads no page from outside.
import { cursor, camera, onStage, wait, type Scene } from '../director'
import { CLEAR, base, piece } from './kit'
import { NO_HUD, pageStyle } from './o12'
import type { Doc } from '../../data/documents'

// A recording's wave: talk with its pauses.
export const SOUND = Array.from({ length: 200 }, (_, i) => Math.round(8 + 92 * Math.abs(Math.sin(i / 3.1) * Math.sin(i / 17) * Math.cos(i / 1.7))))

export function linkScene(id: string, name: string, says: Pick<Doc, 'title' | 'excerpt' | 'siteName' | 'url' | 'duration' | 'peaks'> & { kind?: 'audio' }, tool: string, box = { w: 425, h: 200 }): Scene {
  const at = base.workspace.createdAt
  const { uid, name: by } = base.documents[0]
  const doc = { kind: 'link' as const, origin: 'link' as const, ...says, id: `doc-${id}`, frameable: false, uid, name: by, shared: true, size: 0, createdAt: at, updatedAt: at }
  const pieceId = `${id}-link`
  const link = piece(pieceId, { kind: 'media', docId: doc.id, x: CLEAR.x, y: CLEAR.y, ...box, name })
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
