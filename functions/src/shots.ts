// A site's picture asked for (D-523, docs/specs/media.md §8f): what may be asked, by whom, and the keeping of it. The page is
// drawn elsewhere (functions-browser/, which has no rights here); this side checks, stores and writes the record. Kept
// apart from index.ts so it's tested without Firebase. Never logs the address, the words or the picture.
import { SHOT_BYTES_MAX, SHOT_SIDE_MAX, SHOT_WORDS_MAX } from '../../src/model/shots'
import { pictureType } from './link'

// A workspace's pictures a day, a person's a minute: each takes a browser several seconds.
export const SHOTS_PER_DAY = 50
export const SHOTS_PER_MINUTE = 5

export class ShotError extends Error {}

export type ShotPicture = { bytes: Buffer; thumb: Buffer; ext: string; type: string; thumbType: string; thumbExt: string; width: number; height: number; words: string; covered: boolean }
export type ShotAsk = { wid: string; docId: string } & ({ do: 'take' } | { do: 'own'; picture: ShotPicture } | { do: 'drop'; shot: string })

const ID = /^[A-Za-z0-9_-]{1,128}$/
const EXT: Record<string, string> = { 'image/webp': 'webp', 'image/png': 'png', 'image/jpeg': 'jpg' }
const side = (v: unknown) => (typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= SHOT_SIDE_MAX ? v : null)

// A picture's bytes as they were sent; what it is, by those bytes and not by what's said of it.
function picture(v: unknown): { bytes: Buffer; type: string; ext: string } {
  if (typeof v !== 'string' || v.length > Math.ceil((SHOT_BYTES_MAX * 4) / 3) + 4) throw new ShotError('That picture is too big to keep.')
  const bytes = Buffer.from(v, 'base64')
  const type = pictureType(bytes)
  if (!type || !EXT[type]) throw new ShotError('That file isn’t a picture.')
  return { bytes, type, ext: EXT[type] }
}

// A page drawn, or a picture of someone's own: the same shape, checked the same way (the browser's answer too, since a
// stranger's page ran beside it).
export function readPicture(v: unknown): ShotPicture {
  const d = (v ?? {}) as Record<string, unknown>
  const big = picture(d.picture)
  const small = picture(d.thumb)
  const [width, height] = [side(d.width), side(d.height)]
  if (!width || !height) throw new ShotError('That picture has no size.')
  return { bytes: big.bytes, type: big.type, ext: big.ext, thumb: small.bytes, thumbType: small.type, thumbExt: small.ext, width, height, words: typeof d.words === 'string' ? d.words.slice(0, SHOT_WORDS_MAX) : '', covered: d.covered === true }
}

export function readShotAsk(data: unknown): ShotAsk {
  const d = (data ?? {}) as Record<string, unknown>
  if (typeof d.wid !== 'string' || !ID.test(d.wid) || typeof d.docId !== 'string' || !ID.test(d.docId)) throw new ShotError('Which link?')
  const of = { wid: d.wid, docId: d.docId }
  if (d.do === 'take') return { ...of, do: 'take' }
  // Its words are the page's alone: one's own picture has none.
  if (d.do === 'own') return { ...of, do: 'own', picture: { ...readPicture(d), words: '', covered: false } }
  if (d.do === 'drop' && typeof d.shot === 'string' && ID.test(d.shot)) return { ...of, do: 'drop', shot: d.shot }
  throw new ShotError('That can’t be done.')
}

// Who may: its author, or an owner or editor once it's shared; never a viewer.
export const mayShoot = (uid: string, role: string | undefined, d: { uid?: unknown; shared?: unknown }) => (role === 'owner' || role === 'editor') && (d.uid === uid || d.shared === true)

// What the browser answered when it couldn't: in its own words, or ours when they aren't known.
const REFUSALS: Record<string, string> = {
  refused: 'This site doesn’t let its picture be taken.',
  slow: 'The site took too long.',
  unreachable: 'The site couldn’t be reached.',
  'not-a-page': 'That address isn’t a web page.',
  'too-big': 'The page’s picture is too big to keep.',
}
export const refusalOf = (code: unknown) => (typeof code === 'string' && REFUSALS[code]) || 'The picture couldn’t be taken. Try again.'
