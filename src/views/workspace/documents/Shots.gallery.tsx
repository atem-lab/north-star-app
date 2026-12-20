import { example } from '../../../gallery/example'
import { onCanvas, PAZAR } from '../../../gallery/canvas'
import { DEMO_DAY } from '../../../demo/clock'
import { PEOPLE, WID } from '../../../demo/fixtures/pazar'
import { thread } from '../../../demo/fixtures/o13'
import { page, SIZE, WORDS } from '../../../demo/fixtures/site'
import { memory } from '../../../memory/memory'
import type { Doc } from '../../../data/documents'
import type { Piece } from '../../../data/model'
import { newestShot, SHOTS_MAX, type Shot } from '../../../model/shots'
import { useShooting, type Shooting } from './shooting'
import { startPinning } from './pinning'

const DAY = 24 * 3600 * 1000
const AT = PAZAR.workspace.createdAt + 9 * DAY
const ID = 'doc-site'
const BASE = `workspaces/${WID}/documents/${ID}`
const shotAt = (id: string, at: number, extra: Partial<Shot> = {}): Shot & { id: string } => ({ id, at, uid: PEOPLE.ayla.uid, name: 'Ayla Demir', by: 'site', path: `${BASE}/shot-${id}.webp`, thumb: `${BASE}/shot-${id}-thumb.webp`, ...SIZE, ...extra })
const MARCH = shotAt('a', DEMO_DAY - 264 * DAY)
const NOW = shotAt('b', DEMO_DAY - 2 * 3600 * 1000)
const SITE: Doc = { kind: 'link', origin: 'link', size: 0, url: 'https://lunchpost.example/pricing', title: 'Lunchpost: lunch for your team', siteName: 'Lunchpost', excerpt: 'Two dishes a day, at your desk by noon.', lookedAt: AT, frameable: false, uid: PEOPLE.ayla.uid, name: 'Ayla Demir', shared: true, createdAt: AT, updatedAt: AT }

type Of = { shots?: (Shot & { id: string })[]; state?: Shooting; focus?: boolean; crop?: Piece['crop']; doc?: Partial<Doc>; note?: string; more?: () => void; pins?: boolean }
const site = ({ shots = [], state, focus, crop, doc, note, more, pins }: Of = {}) =>
  onCanvas({
    only: ['p-site'],
    note,
    ...(focus && { focus: 'p-site' }),
    change: (ws) => {
      return {
        ...ws,
        documents: [...ws.documents, { ...SITE, ...doc, id: ID }],
        pieces: [...ws.pieces, { id: 'p-site', kind: 'media' as const, docId: ID, x: 0, y: 0, w: 600, h: 450, ...(crop && { crop }), createdAt: AT, updatedAt: AT }],
        threads: pins ? [thread('pin-site', { on: 'media', targetId: ID, planeId: 'canvas', pin: { x: 0.2, y: 0.15, shot: 'b' }, count: 1, uid: PEOPLE.jonas.uid, name: 'Jonas Weber', createdAt: DEMO_DAY - 3600_000, lastAt: DEMO_DAY - 3600_000, lastUid: PEOPLE.jonas.uid, lastName: 'Jonas Weber', lastText: 'Four euros more than in March.' })] : [],
      }
    },
    then: () => {
      for (const [k] of memory.docs) if (k.startsWith(`${BASE}/shots/`)) memory.docs.delete(k)
      for (const { id, ...s } of shots) {
        memory.files.set(s.path, page(id !== 'a'))
        memory.docs.set(`${BASE}/shots/${id}`, s)
        if (WORDS[id]) memory.docs.set(`${BASE}/shots/${id}/words/body`, { text: WORDS[id] })
      }
      // On its link once its file is here, as the server writes it.
      const shot = newestShot(shots)
      if (shot) memory.docs.set(BASE, { ...(memory.docs.get(BASE) as object), shot })
      memory.changed()
      useShooting.setState({ at: state ? { [ID]: state } : {}, seen: {} })
      more?.()
    },
  })
const REFUSED = { why: 'This site doesn’t let its picture be taken.', refused: true }

export default example({
  name: 'A site’s pictures',
  place: 'canvas/pieces',
  file: 'src/views/workspace/documents/Shots.tsx',
  note: `a link's page as it looked, kept by day (D-526), in ${PAZAR.workspace.name}`,
  states: {
    'in its piece': site({ shots: [MARCH, NOW], note: 'the newest picture’s top, whose site and how long ago; `take its picture again` on its spine' }),
    'a part of it': site({ shots: [NOW], crop: { x: 0.04, y: 0.08, w: 0.62, h: 0.17 }, note: '`crop` as on any picture' }),
    'being taken': site({ state: 'work', note: 'its card stays, the light round it' }),
    refused: site({ state: REFUSED, note: 'the site said no: `use my own`' }),
    'its page': site({ shots: [MARCH, NOW], focus: true, pins: true, note: 'a row of days, the one picked whole, its pins on it; `two days` beside each other' }),
    'its page, none yet': site({ focus: true }),
    'its page, refused': site({ focus: true, state: REFUSED }),
    'under a cookie box': site({ focus: true, shots: [{ ...NOW, covered: true }] }),
    'as many as are kept': site({ focus: true, shots: Array.from({ length: SHOTS_MAX }, (_, i) => shotAt(`x${i}`, DEMO_DAY - i * 14 * DAY)), note: 'delete one to take another' }),
    'a spot about to be pinned': site({ focus: true, shots: [NOW], more: () => startPinning(ID) }),
  },
})
