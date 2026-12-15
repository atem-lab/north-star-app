// A workspace's tile on the workspaces page (D-480, docs/specs/workspaces-page.md §2): square, in the workspace's own
// colour. Its name, what moved in it while you were away in one line, the faces of who did it, who's in it now, what
// waits for you there, and its canvas's picture tilted in the corner. The one you left is the big one, filled with its
// colour; one where nothing moved is fainter. Clicking it opens the workspace; its actions are in its `⋯` and on a
// right-click, never on its face.
import type { CSSProperties } from 'react'
import { Avatar } from '../../ui/primitives/Avatar'
import { Button } from '../../ui/primitives/Button'
import { PieceCard } from '../../ui/patterns/PieceCard'
import type { WithId } from '../../data/hooks'
import type { Workspace } from '../../data/model'
import { roleOf } from '../../data/workspaces'
import { presenceColor } from '../../data/presence'
import { sinceCut, sinceLines, useHereNow, useSummary, type MyTask, type Visit } from '../../data/glance'
import type { ChangeEntry } from '../../model/changeLog'
import { useThemeAccent } from '../../state/theme'
import { WorkspacePicture } from './WorkspacePicture'
import { agoText, dueGroup, first, hueStyle, movedLine } from './glanceWords'
import styles from './Workspaces.module.css'
import { plural } from '../../model/words'
import { newForYou } from '../../model/tasks'
import { MoreIcon } from '../../ui/primitives/hudIcons'

// What the page knows of one workspace without opening it (glance.ts' reads, gathered by the page).
export type Glance = { tasks: MyTask[]; since: ChangeEntry[]; names: Record<string, string> }

// The workspace's menu (open, rename, invite code, leave, delete), under its `⋯`: right-click opens the same.
function More({ name, onMenu }: { name: string; onMenu: (at: [number, number]) => void }) {
  return (
    <Button icon aria-label={`more for ${name}`} title="more: rename, invite code, leave, delete" className={styles.tileMore} onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); onMenu([r.left, r.bottom]) }}>
      <MoreIcon />
    </Button>
  )
}

// People's circles, a little over each other, each in their colour.
const FACES = 4
function Faces({ ids, names }: { ids: readonly string[]; names: Record<string, string> }) {
  const accent = useThemeAccent()
  if (!ids.length) return null
  return (
    <span className={styles.faces}>
      {ids.slice(0, FACES).map((u) => (
        <Avatar key={u} name={names[u] ?? '?'} color={accent(presenceColor(u))} size="sm" />
      ))}
    </span>
  )
}

// Who's in it now: a lamp that beats and their first names.
function HereNow({ w, uid }: { w: WithId<Workspace>; uid: string }) {
  const here = useHereNow(w.id, w.memberIds, uid)
  if (!here.length) return null
  return (
    <span className={styles.here} title={here.map((p) => p.name).join(', ')}>
      <span className={styles.lamp} aria-hidden />
      {here.map((h) => first(h.name)).join(', ')} {here.length === 1 ? 'is' : 'are'} in it now
    </span>
  )
}

export function WorkspaceTile({ w, uid, visit, glance, asking = 0, hue, big, onOpen, onMenu }: {
  w: WithId<Workspace>
  uid: string
  visit: Visit | undefined
  glance: Glance | undefined
  asking?: number
  hue: string | undefined
  big?: boolean
  onOpen: () => void
  onMenu: (at: [number, number]) => void
}) {
  const summary = useSummary(w.id).data
  const since = glance?.since ?? []
  const lines = sinceLines(since)
  const names = glance?.names ?? {}
  // Your unfinished tasks new for you, as the right column marks them `new`, and people asking to join.
  const forYou = (glance?.tasks ?? []).filter((t) => newForYou(t, uid, visit?.tasks)).length + asking
  const late = (glance?.tasks ?? []).filter((t) => dueGroup(t.due) === 'late').length
  const viewer = roleOf(w, uid) === 'viewer'
  const line = lines.length
    ? `${movedLine(lines, names, big ? 3 : 1)}${sinceCut(since) ? ', and more' : ''}.`
    : visit?.visited
      ? `Nothing new since you were there, ${agoText(visit.visited)}.`
      : 'You haven’t opened it yet.'
  return (
    <PieceCard
      tier={big ? 'l' : 'm'}
      onOpen={onOpen}
      onMenu={onMenu}
      bare
      className={styles.tile}
      style={hueStyle(hue) as CSSProperties}
      data-big={big || undefined}
      data-quiet={!lines.length || undefined}
    >
      <div className={styles.tileTop}>
        <h3 className={styles.tileName}>{w.name}</h3>
        <More name={w.name} onMenu={onMenu} />
      </div>
      {big && w.description && <p className={styles.tileAbout}>{w.description}</p>}
      <p className={styles.tileLine}>{line}</p>
      <div className={styles.tileFoot}>
        <Faces ids={lines.map((l) => l.by)} names={names} />
        <HereNow w={w} uid={uid} />
      </div>
      {(forYou > 0 || late > 0 || viewer) && (
        <div className={styles.tileMarks}>
          {forYou > 0 && <span className={styles.tileMark}>{forYou} new for you</span>}
          {late > 0 && (
            <span className={styles.tileMark} data-tone="late">
              {plural(late, 'task')} of yours late
            </span>
          )}
          {viewer && (
            <span className={styles.tileMark} data-tone="quiet">
              you can read it
            </span>
          )}
        </div>
      )}
      <div className={styles.tilePic} aria-hidden>
        <WorkspacePicture summary={summary} />
      </div>
      {big && (
        <Button size="lg" tone="primary" className={styles.tileOpen} onClick={onOpen}>
          open {w.name}
        </Button>
      )}
    </PieceCard>
  )
}
