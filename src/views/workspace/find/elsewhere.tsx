// What the finder finds off the canvas (D-495): Talk and the notes. Talk from what's already loaded with the workspace
// (a channel's name, what a conversation is on, its last message); a conversation's other messages are fetched only
// for the one picked, by its preview. Notes are the lessons, played at the top right from the finder.
import { useMemo, type ReactNode } from 'react'
import { useWs } from '../canvas/context'
import { closeFinder, matchesIn } from './find'
import type { Row } from './findIndex'
import { useProgress } from '../../../onboarding/progress'
import { guideModel } from '../../../onboarding/guideModel'
import { useGuideRole } from '../../../onboarding/guideState'
import { playNote } from '../../../onboarding/Coach'
import { GuideIcon, ThreadsIcon } from '../../../ui/primitives/hudIcons'
import { openPlace } from '../places/placeStore'
import { openThread } from '../threads/threadView'

// What to look through, in the order the list shows them; `go` is a place to go to with nothing typed.
export type Cat = 'canvas' | 'tasks' | 'docs' | 'talk' | 'notes' | 'go'
export const CATS: { k: Exclude<Cat, 'go'>; name: string }[] = [
  { k: 'canvas', name: 'canvas' },
  { k: 'tasks', name: 'tasks' },
  { k: 'docs', name: 'docs' },
  { k: 'talk', name: 'talk' },
  { k: 'notes', name: 'notes' },
]

// A row of the finder's list: what it is (`kind`, its colour `tint`), its second line, and what its preview draws (a
// match on the canvas `row`, a conversation `thread`, a note `note`).
export type FoundRow = {
  id: string
  cat: Cat
  text: string
  kind: string
  tint: string
  line?: ReactNode
  glyph?: ReactNode
  icon?: ReactNode
  where: string
  piece: string | null
  go: () => void
  row?: Row
  thread?: string
  note?: { id: string; body: string; pages: number; seen: boolean; scene?: string; area: string }
}

const TALK_TINT = 'var(--accent-magenta)'
const NOTE_TINT = 'var(--accent-cyan)'
// A conversation's last message as the list shows it: cut, the hit kept in view.
const LAST_MOST = 90

export function useTalkFound(re: RegExp | null): FoundRow[] {
  const ws = useWs()
  return useMemo(() => {
    if (!re) return []
    const nameOf = (id: string) => ws.cards.find((c) => c.id === id)?.title ?? ws.pieces.find((p) => p.id === id)?.name ?? ws.tasks.find((t) => t.id === id)?.title ?? ws.labels.find((l) => l.id === id)?.text ?? ws.documents.find((d) => d.id === id)?.title ?? 'something'
    return ws.threads.flatMap((t): FoundRow[] => {
      const channel = t.on === 'channel'
      const name = channel ? `#${t.targetId}` : `on ${nameOf(t.targetId)}`
      const last = t.lastText ? `${t.lastName ?? ''}: ${t.lastText}` : ''
      if (!matchesIn(name, re, 1).length && !matchesIn(last, re, 1).length) return []
      return [
        {
          id: `talk:${t.id}`,
          cat: 'talk',
          text: name,
          kind: channel ? 'channel' : 'conversation',
          tint: TALK_TINT,
          line: last.length > LAST_MOST ? `${last.slice(0, LAST_MOST)}…` : last || undefined,
          icon: <ThreadsIcon />,
          where: 'talk',
          piece: null,
          go: () => (closeFinder(), openPlace('talk'), openThread(t.id)),
          thread: t.id,
        },
      ]
    })
  }, [re, ws.threads, ws.cards, ws.pieces, ws.tasks, ws.labels, ws.documents])
}

export function useNotesFound(re: RegExp | null): FoundRow[] {
  const seen = useProgress((s) => s.seen)
  const armed = useProgress((s) => s.armed)
  const welcome = useProgress((s) => s.welcome)
  const role = useGuideRole((s) => s.role)
  return useMemo(() => {
    if (!re) return []
    const m = guideModel({ seen, armed, welcome }, role)
    return m.areas.flatMap((a) =>
      a.notes
        .filter((n) => matchesIn(`${n.title} ${n.body}`, re, 1).length)
        .map(
          (n): FoundRow => ({
            id: `note:${n.id}`,
            cat: 'notes',
            text: n.title,
            kind: n.seen ? 'note · seen' : 'note · not seen',
            tint: NOTE_TINT,
            line: n.line.replace(/`/g, ''),
            icon: <GuideIcon />,
            where: a.name,
            piece: null,
            go: () => (closeFinder(), playNote(n.id)),
            note: { id: n.id, body: n.body, pages: n.pages, seen: n.seen, scene: n.scene, area: a.name },
          }),
        ),
    )
  }, [re, seen, armed, welcome, role])
}

// Where you went from the finder lately, kept for the tab (nothing typed shows them first).
const LATELY_MOST = 5
let lately: FoundRow[] = []
export const latelyFound = () => lately
export const rememberFound = (r: FoundRow) => (lately = [r, ...lately.filter((x) => x.id !== r.id)].slice(0, LATELY_MOST))
