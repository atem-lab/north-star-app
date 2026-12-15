// How a lesson reaches a person: it never opens by itself. A lesson due here waits as the lesson chip at the top right
// (Waiting); resting on a thing that has one shows the same chip beside it (Resting); `watch` plays it in the player
// docked at the top right (Pages). This file: which lesson a thing on the page is taught by, and this person's notes.
import { useMemo } from 'react'
import { create } from 'zustand'
import { useProgress } from './progress'
import { guideModel } from './guideModel'
import { useGuideRole } from './guideState'

// What a thing on the page is taught by: its `data-learn` anchor, a piece by its kind.
const BY_ANCHOR: Record<string, string> = {
  crumb: 'canvases',
  threads: 'comment',
  thread: 'comment',
  'thread-column': 'comment',
  tasks: 'side-view',
  docs: 'docs',
  people: 'people-here',
  plus: 'piece-made',
  'card-panel': 'card-panel',
  card: 'card-panel',
  sticky: 'sticky-made',
  heading: 'text-made',
  'package-band': 'package-made',
  'link-bar': 'link-made',
  split: 'beside',
  'settings-menu': 'settings',
  'settings-people': 'people-settings',
}
const BY_KIND: Record<string, string> = { plane: 'focus-plane', matrix: 'matrix', table: 'table', documents: 'documents', document: 'doc-place', kanban: 'deck', timeline: 'timeline' }
export function lessonFor(el: Element): string | null {
  const a = el.getAttribute('data-learn')
  if (!a) return null
  if (a === 'piece') return BY_KIND[el.getAttribute('data-kind') ?? ''] ?? null
  return BY_ANCHOR[a] ?? null
}

// A note as the finder and the chip list it.
export type NoteInfo = { id: string; title: string; line: string; area: string; scene?: string; pages: number; seen: boolean; isNew: boolean }
export function lessonNotes(p: { seen: Record<string, number>; armed: string[]; welcome?: string | null }, role: Parameters<typeof guideModel>[1]): NoteInfo[] {
  return guideModel(p, role).areas.flatMap((a) =>
    a.notes.map((n) => ({ id: n.id, title: n.title, line: n.line.replace(/`/g, ''), area: a.name, scene: n.scene, pages: n.pages, seen: n.seen, isNew: n.isNew })),
  )
}
// This person's notes here (their role), live with what they've seen.
export function useNotes(): NoteInfo[] {
  const seen = useProgress((s) => s.seen)
  const armed = useProgress((s) => s.armed)
  const welcome = useProgress((s) => s.welcome)
  const role = useGuideRole((s) => s.role)
  return useMemo(() => lessonNotes({ seen, armed, welcome }, role), [seen, armed, welcome, role])
}

// A chip beside a thing is showing: only one chip's demo plays at a time, so the corner's holds still meanwhile.
export const useHoverChip = create<{ on: boolean }>(() => ({ on: false }))
