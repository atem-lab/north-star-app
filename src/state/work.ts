// Work that goes on while you do something else (D-453, docs/specs/waiting.md): files going up, a workspace being
// packed. One place says so, the foot of the screen where the toast is (Toast.tsx draws these before any notice): what
// is being done, how far it is when that is known, and how it ended. One that went well leaves after a moment; one
// that did not stays, with its reason, until it is sent away.
import { create } from 'zustand'

export type Job = {
  id: number
  says: string
  // How far, when it is known: `done` of `of` things.
  done?: number
  of?: number
  ended?: 'well' | 'ill'
  // Why it did not go well, in words.
  why?: string
}

type Work = {
  jobs: Job[]
  // Starts one and gives its id.
  start: (says: string, of?: number) => number
  step: (id: number, done: number) => void
  end: (id: number, ended: 'well' | 'ill', says: string, why?: string) => void
  drop: (id: number) => void
}

// As long as a notice shows (Toast.tsx).
const LEAVES_MS = 2600 // tokens-ok: how long an ending is read, a notice's time, not a design value
let next = 1

export const useWork = create<Work>((set, get) => ({
  jobs: [],
  start: (says, of) => {
    const id = next++
    set((s) => ({ jobs: [...s.jobs, { id, says, of, done: of === undefined ? undefined : 0 }] }))
    return id
  },
  step: (id, done) => set((s) => ({ jobs: s.jobs.map((j) => (j.id === id ? { ...j, done } : j)) })),
  end: (id, ended, says, why) => {
    set((s) => ({ jobs: s.jobs.map((j) => (j.id === id ? { ...j, ended, says, why, done: undefined, of: undefined } : j)) }))
    if (ended === 'well') window.setTimeout(() => get().drop(id), LEAVES_MS)
  },
  drop: (id) => set((s) => ({ jobs: s.jobs.filter((j) => j.id !== id) })),
}))
