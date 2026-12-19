// A site's picture being taken (D-524, docs/specs/media.md §8f): which links are at it and why one couldn't. Apart from
// what draws the pictures (Shots.tsx, a part), so the canvas's tools can start one and its piece can wait for it.
import { create } from 'zustand'
import { putShot, takeShot, type OwnShot } from '../../../data/shots'

// `refused`: the site itself said no, or couldn't be drawn: a picture of one's own is the way then.
export type Shooting = 'work' | { why: string; refused: boolean }
export const useShooting = create<{ at: Record<string, Shooting>; seen: Record<string, boolean> }>(() => ({ at: {}, seen: {} }))
const set = (doc: string, to?: Shooting) => useShooting.setState((s) => ({ at: { ...Object.fromEntries(Object.entries(s.at).filter(([id]) => id !== doc)), ...(to && { [doc]: to }) } }))
export const forgetShooting = (doc: string) => set(doc)
// A link that can be live shows its pictures in its focus instead, or goes back to being live.
export const showPictures = (doc: string, on: boolean) => useShooting.setState((s) => ({ seen: { ...s.seen, [doc]: on } }))

// One asked for; gives its id, or null with why kept for the piece and the page to say.
async function shoot(doc: string, ask: () => Promise<{ shot: string }>): Promise<string | null> {
  if (useShooting.getState().at[doc] === 'work') return null
  set(doc, 'work')
  try {
    const { shot } = await ask()
    set(doc)
    return shot
  } catch (e) {
    set(doc, { why: (e as Error).message, refused: ((e as Error).cause as { code?: string } | undefined)?.code === 'functions/unavailable' })
    return null
  }
}
export const takePicture = (wid: string, doc: string) => shoot(doc, () => takeShot(wid, doc))
export const putPicture = (wid: string, doc: string, own: () => Promise<OwnShot>) => shoot(doc, async () => putShot(wid, doc, await own()))
