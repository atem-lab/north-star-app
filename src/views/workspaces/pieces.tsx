// A workspace's tile on the workspaces page (D-480, docs/specs/workspaces-page.md §2): square, in the workspace's own
// colour. Its name, what moved in it while you were away in one line, the faces of who did it, who's in it now, what
// waits for you there, and its canvas's picture tilted in the corner. The one you left is the big one, filled with its
// colour; one where nothing moved is fainter. Clicking it opens the workspace; its actions are in its `⋯` and on a
// right-click, never on its face.
import { useMemo, useRef, type CSSProperties } from 'react'
import { Soft } from '../../ui/primitives/Soft'
import { useOnScreen } from '../../ui/foundation/onScreen'
import { Avatar } from '../../ui/primitives/Avatar'
import { Button } from '../../ui/primitives/Button'
import { PieceCard } from '../../ui/patterns/PieceCard'
import type { WithId } from '../../data/hooks'
import type { Workspace } from '../../data/model'
import { roleOf } from '../../data/workspaces'
import { presenceColor } from '../../data/presence'
import { useHereNow } from '../../data/glance'
import type { Glance } from '../../model/glance'
import { readSummary } from '../../model/summary'
import { useThemeAccent } from '../../state/theme'
import { WorkspacePicture } from './WorkspacePicture'
import { agoText, dueGroup, first, hueStyle, movedLine, talkLine } from './glanceWords'
import styles from './Workspaces.module.css'
import { plural } from '../../model/words'
import { newForYou } from '../../model/tasks'
import { MoreIcon } from '../../ui/primitives/hudIcons'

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
function HereNow({ w, uid, on }: { w: WithId<Workspace>; uid: string; on: boolean }) {
  const here = useHereNow(w.id, w.memberIds, uid, on)
  if (!here.length) return null
  return (
    <span className={styles.here} title={here.map((p) => p.name).join(', ')}>
      <span className={styles.lamp} aria-hidden />
      {here.map((h) => first(h.name)).join(', ')} {here.length === 1 ? 'is' : 'are'} in it now
    </span>
  )
}

// `glance` is what the server made of it for you (model/glance.ts); none yet, the tile's words are soft until it comes,
// or say it couldn't be fetched (`unfetched`).
export function WorkspaceTile({ w, uid, glance, unfetched, hue, big, onOpen, onMenu }: {
  w: WithId<Workspace>
  uid: string
  glance: Glance | undefined
  unfetched?: boolean
  hue: string | undefined
  big?: boolean
  onOpen: () => void
  onMenu: (at: [number, number]) => void
}) {
  const summary = useMemo(() => readSummary(glance?.picture), [glance?.picture])
  const lines = glance?.moved ?? []
  const talk = glance?.talk ?? null
  const names = Object.fromEntries([...lines, ...(talk?.writers ?? [])].flatMap((l) => (l.name ? [[l.by, l.name]] : [])))
  const faces = [...new Set([...lines.map((l) => l.by), ...(talk?.writers ?? []).map((w) => w.by)])]
  // Your unfinished tasks new for you, as the right column marks them `new`, and people asking to join.
  const forYou = (glance?.tasks ?? []).filter((t) => newForYou(t, uid, glance?.tasksSeen)).length + (glance?.asking ?? 0)
  const late = (glance?.tasks ?? []).filter((t) => dueGroup(t.due) === 'late').length
  const viewer = roleOf(w, uid) === 'viewer'
  // Who's in it now is listened to only while the tile can be seen (presence moves too often to go through the server).
  const top = useRef<HTMLDivElement>(null)
  const onScreen = useOnScreen(top)
  const line = !glance
    ? unfetched
      ? 'What moved here couldn’t be fetched; it comes when you open it.'
      : null
    : lines.length
      ? `${movedLine(lines, names, big ? 3 : 1)}${glance.cut ? ', and more' : ''}.`
      : talk
        ? `${talkLine(talk)}.`
        : glance.visited
        ? `Nothing new since you were there, ${agoText(glance.visited)}.`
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
      data-quiet={(!lines.length && !talk) || undefined}
    >
      <div className={styles.tileTop} ref={top}>
        <h3 className={styles.tileName}>{w.name}</h3>
        <More name={w.name} onMenu={onMenu} />
      </div>
      {big && w.description && <p className={styles.tileAbout}>{w.description}</p>}
      {line === null ? <Soft className={styles.tileLine} lines={1} /> : <p className={styles.tileLine}>{line}</p>}
      <div className={styles.tileFoot}>
        <Faces ids={faces} names={names} />
        <HereNow w={w} uid={uid} on={onScreen} />
      </div>
      {(forYou > 0 || late > 0 || talk || viewer) && (
        <div className={styles.tileMarks}>
          {forYou > 0 && <span className={styles.tileMark}>{forYou} new for you</span>}
          {talk && <span className={styles.tileMark}>{talk.mentions ? 'mentioned you in Talk' : `${talk.threads} new in Talk`}</span>}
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
