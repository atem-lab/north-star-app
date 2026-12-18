// `media-place` "Pictures, links and documents" (lessons.ts, D-515): a link pasted on the canvas, its card in gold (the
// site's name, its title, what it says of itself, its address), no HUD. The hand comes to it: its spine shows `open`
// first, the site in a new tab (not pressed: the scene never leaves its page).
import { cursor, camera, onStage, wait, type Scene } from '../director'
import { CLEAR, base, piece } from '../fixtures/kit'
import { NO_HUD, pageStyle } from '../fixtures/o12'
import type { Doc } from '../../data/documents'
import type { WithId } from '../../data/hooks'

const LINK: WithId<Doc> = {
  id: 'doc-markthalle',
  kind: 'link',
  origin: 'link',
  title: 'Markthalle Neun: a market hall in Kreuzberg',
  excerpt: 'Street food on Thursdays, a weekly market on Fridays and Saturdays, and the breakfast market every Sunday.',
  siteName: 'Markthalle Neun',
  url: 'https://markthalleneun.de/',
  frameable: false,
  uid: base.documents[0].uid,
  name: base.documents[0].name,
  shared: true,
  size: 0,
  createdAt: base.workspace.createdAt,
  updatedAt: base.workspace.createdAt,
}
const PIECE = 'mp-link'
const link = piece(PIECE, { kind: 'media', docId: LINK.id, x: CLEAR.x, y: CLEAR.y, w: 425, h: 200, name: 'Markthalle Neun' })

const scene: Scene = {
  id: 'media-place',
  fixture: { ...base, documents: [...base.documents, LINK], pieces: [...base.pieces, link] },
  view: 'canvas',
  size: [640, 400],
  length: 4200,
  poster: 4100,
  cursor: onStage(600, 380),
  setup: [pageStyle('media-place', NO_HUD), camera.set(CLEAR.x + 212, CLEAR.y + 100, 1)],
  steps: [
    { at: 400, do: cursor.to(`[data-target="plane:${PIECE}"]`, 900) },
    { do: wait(500) },
    { do: cursor.to(`[data-target="plane:${PIECE}"] button[aria-label="open markthalleneun.de"]`, 700) },
    { do: wait(1500) },
  ],
}
export default scene
