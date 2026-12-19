// A site's pictures, kept over time (D-523, docs/specs/media.md §8f): what one is, and how many a link keeps. Shared with
// the server, which takes and keeps them (functions/src/shots.ts).

// At most this many a link: then it says so and someone deletes one.
export const SHOTS_MAX = 24
// How much of a page's words is kept with its picture.
export const SHOT_WORDS_MAX = 20_000
// A picture of one's own, put where the site wouldn't let one be taken.
export const SHOT_BYTES_MAX = 3 * 1024 * 1024
// The widest and tallest a picture is kept.
export const SHOT_SIDE_MAX = 8000

// The newest one, on the link's own summary: a canvas reads one document.
export type LinkShot = { id: string; at: number; path: string; thumb: string; width: number; height: number; covered?: boolean }
// One of them (`documents/{id}/shots/{sid}`), its words apart (`…/words/body`): read only when two days are compared.
export type Shot = Omit<LinkShot, 'id'> & { uid: string; name: string; by: 'site' | 'person' }

const KINDS = { webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg' } as const
export const shotType = (path: string) => KINDS[path.split('.').pop() as keyof typeof KINDS] ?? KINDS.webp
// The summary's word on a shot, the newest of what's left; none, nothing.
export function newestShot(shots: (Shot & { id: string })[]): LinkShot | null {
  const s = [...shots].sort((a, b) => b.at - a.at || (a.id < b.id ? 1 : -1))[0]
  return s ? { id: s.id, at: s.at, path: s.path, thumb: s.thumb, width: s.width, height: s.height, ...(s.covered && { covered: true }) } : null
}
