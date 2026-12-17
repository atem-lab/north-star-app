// The workspaces page's right column (D-480, D-510, docs/specs/workspaces-page.md §3): a margin note, two lists that
// lie on the page with no box, each under a rule and a small title with its count, read over the backdrop through a
// ground with no edge (the CSS's `.side::before`). On top what waits for you, each with what you can do about it: people
// first (they wait on an answer: an invite, someone asking to join one of yours, your own request, your address to
// confirm), then the tasks given to you by when they're due, each in its workspace's colour. Under it, what happened
// while you were away, newest first: who did what, where.
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { AuthUser } from '../../data/auth'
import type { WithId } from '../../data/hooks'
import type { Invite, JoinRequest, Workspace } from '../../data/model'
import { acceptInvite, declineInvite, removeJoinRequest } from '../../data/workspaces'
import { presenceColor } from '../../data/presence'
import { useThemeAccent } from '../../state/theme'
import { dueText, newForYou } from '../../model/tasks'
import { codeText, people, plural } from '../../model/words'
import { Avatar } from '../../ui/primitives/Avatar'
import { Button } from '../../ui/primitives/Button'
import { Label } from '../../ui/primitives/Label'
import { ButtonGroup } from '../../ui/primitives/ButtonGroup'
import { openSettingsAt } from '../../ui/patterns/SettingsButton'
import { workspacePath } from '../../app/paths'
import { byDue, type Glance } from '../../model/glance'
import { agoText, DUE_GROUPS, dueGroup, first, hueStyle, talkWords, workedOn } from './glanceWords'
import styles from './Workspaces.module.css'

// Shown before `all N`: your tasks, and who worked while you were away.
const SHOWN = 6
const SHOWN_AWAY = 4

// Where a task given to you opens: Tasks as the page, on the tab of yours (D-423's address).
const tasksPath = (wid: string) => `${workspacePath(wid)}?page=tasks&deck=mine`

// A list under a rule: its title small, its count beside it, how many are late in magenta (D-510).
function Panel({ title, count, late, children }: { title: string; count: number; late?: number; children: ReactNode }) {
  return (
    <section className={styles.panel}>
      <h2 className={styles.panelHead}>
        {title}
        <span className={styles.count}>{count}</span>
        {!!late && <span className={styles.lateMark}>{late} late</span>}
      </h2>
      {children}
    </section>
  )
}

// One thing someone waits on you for: a row as a task's, its workspace's square, its buttons under its words.
function Act({ hue, title, line, children, learn }: { hue?: string; title: ReactNode; line: ReactNode; children: ReactNode; learn?: string }) {
  return (
    <div className={styles.act} style={hueStyle(hue)} data-learn={learn}>
      <span className={styles.rowWords}>
        <span className={styles.rowTitle}>
          <span className={styles.cut}>{title}</span>
        </span>
        <span className={styles.rowWhere}>{line}</span>
      </span>
      <ButtonGroup className={styles.actGo}>{children}</ButtonGroup>
    </div>
  )
}

type Mine = { key: string; wid: string; title: string; due?: string; isNew: boolean; where: string }

export function WaitingPanel({ user, workspaces, glances, invites, requests, hues, onOpen, onError }: {
  user: AuthUser
  workspaces: readonly WithId<Workspace>[]
  // What the server made of each workspace for you (model/glance.ts): your tasks, who asks to join.
  glances: Record<string, Glance>
  invites: readonly WithId<Invite>[]
  requests: readonly WithId<JoinRequest>[]
  hues: Map<string, string>
  onOpen: (wid: string) => void
  onError: (text: string) => void
}) {
  const [all, setAll] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  // A refusal or a lost connection is said in the page's note, never swallowed.
  const runBusy = async (key: string, failed: string, fn: () => Promise<unknown>) => {
    setBusy(key)
    await fn().catch(() => onError(failed))
    setBusy(null)
  }
  const unconfirmed = user.confirmed === false && !!user.email
  const asking = (wid: string) => glances[wid]?.asking ?? 0
  const askingIn = workspaces.filter((w) => asking(w.id) > 0)
  const mine: Mine[] = workspaces
    .flatMap((w) => {
      const g = glances[w.id]
      return (g?.tasks ?? []).map((t) => ({ key: `${w.id}/${t.id}`, wid: w.id, title: t.title, due: t.due, where: w.name, isNew: newForYou(t, user.id, g?.tasksSeen) }))
    })
    .sort((a, b) => byDue(a.due, b.due))
  const total = (unconfirmed ? 1 : 0) + invites.length + askingIn.length + requests.length + mine.length
  let left = all ? Infinity : SHOWN
  // Nothing waits: not shown, as `While you were away` isn't when nothing moved.
  if (total === 0) return null
  const late = mine.filter((t) => dueGroup(t.due) === 'late').length
  return (
    <Panel title="Waiting for you" count={total} late={late}>
      {unconfirmed && (
        <Act hue="var(--accent-yellow)" title="Your address isn’t confirmed" line={`Invites to ${user.email} reach you once it is.`}>
          <Button onClick={() => openSettingsAt('account')}>
            confirm it
          </Button>
        </Act>
      )}
      {invites.map((i) => (
        <Act key={i.id} hue={hues.get(i.workspaceId)} title={i.name} line={`invited you · ${people(i.memberCount)} in it`}>
          <Button disabled={busy !== null} onClick={() => runBusy(i.id, 'Could not join. Check your connection and try again; the invite may have been taken back.', async () => (await acceptInvite(i.workspaceId, user), onOpen(i.workspaceId)))}>
              join
            </Button>
            <Button tone="danger" disabled={busy !== null} onClick={() => runBusy(i.id, 'Could not decline the invite. Check your connection and try again.', () => declineInvite(i.workspaceId, user.email ?? ''))}>
              decline
            </Button>
        </Act>
      ))}
      {askingIn.map((w) => (
        <Act key={w.id} hue={hues.get(w.id)} title={`${plural(asking(w.id), 'person asks', 'people ask')} to join`} line={`${w.name} · let them in from its settings → people`}>
          <Button onClick={() => onOpen(w.id)}>
            open
          </Button>
        </Act>
      ))}
      {requests.map((r) => (
        <Act key={r.id} learn="pending-row" title={`You asked to join ${codeText(r.code)}`} line="an owner lets you in; it opens here then">
          <Button tone="danger" disabled={busy !== null} onClick={() => runBusy(r.id, 'Could not withdraw the request. Check your connection and try again.', () => removeJoinRequest(r.workspaceId, user.id))}>
            withdraw
          </Button>
        </Act>
      ))}
      {DUE_GROUPS.map(([group, name]) => {
        const list = mine.filter((t) => dueGroup(t.due) === group).slice(0, Math.max(0, left))
        left -= list.length
        if (!list.length) return null
        return (
          <div key={group} className={styles.group}>
            <h3 className={styles.groupHead} data-late={group === 'late' || undefined}>
              {name}
            </h3>
            <ul className={styles.rows}>
              {list.map((t) => (
                <li key={t.key} style={hueStyle(hues.get(t.wid))}>
                  <Link to={tasksPath(t.wid)} className={styles.taskRow}>
                    <span className={styles.rowWords}>
                      <span className={styles.rowTitle}>
                        <span className={styles.cut}>{t.title}</span>
                        {t.isNew && <Label face="control" className={styles.newMark}>new</Label>}
                      </span>
                      <span className={styles.rowWhere}>{t.where}</span>
                    </span>
                    {t.due && (
                      <span className={styles.rowDue} data-late={group === 'late' || undefined}>
                        {group === 'late' ? `since ${dueText(t.due)}` : dueText(t.due)}
                      </span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )
      })}
      {mine.length > SHOWN && (
        <Button className={styles.more} onClick={() => setAll((a) => !a)}>
          {all ? 'fewer' : `all ${plural(mine.length, 'task')}`}
        </Button>
      )}
    </Panel>
  )
}

// While you were away: a row for each person in each workspace, and one for what was written in its Talk, newest first.
type Row = { key: string; w: WithId<Workspace>; at: number; by: string; name?: string; what: ReactNode }

export function AwayPanel({ workspaces, glances, hues }: { workspaces: readonly WithId<Workspace>[]; glances: Record<string, Glance>; hues: Map<string, string> }) {
  const [all, setAll] = useState(false)
  const accent = useThemeAccent()
  // Who worked on what, a row a person; what was written in Talk, a row a workspace (by who wrote last in it).
  const feed: Row[] = workspaces
    .flatMap((w): Row[] => {
      const g = glances[w.id]
      const rows: Row[] = (g?.moved ?? []).map((l) => ({ key: `${w.id}/${l.by}`, w, at: l.at, by: l.by, name: l.name, what: <><b>{first(l.name)}</b> worked on {workedOn(l.kinds)}</> }))
      const t = g?.talk
      if (t) rows.push({ key: `${w.id}/talk`, w, at: t.at, by: t.writers[0]?.by ?? '', name: t.writers[0]?.name, what: <><b>{talkWords(t)[0]}</b> {talkWords(t)[1]}</> })
      return rows
    })
    .sort((a, b) => b.at - a.at)
  if (feed.length === 0) return null
  return (
    <Panel title="While you were away" count={feed.length}>
      <ul className={styles.rows}>
        {(all ? feed : feed.slice(0, SHOWN_AWAY)).map((x) => (
          <li key={x.key} style={hueStyle(hues.get(x.w.id))}>
            <Link to={workspacePath(x.w.id)} className={styles.feedRow}>
              <Avatar name={x.name ?? '?'} color={accent(presenceColor(x.by))} size="sm" />
              <span className={styles.rowWords}>
                <span className={styles.rowTitle}>
                  <span className={styles.cut}>{x.what}</span>
                </span>
                <span className={styles.rowWhere}>
                  <i className={styles.swatch} aria-hidden />
                  {x.w.name} · {agoText(x.at)}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {feed.length > SHOWN_AWAY && (
        <Button className={styles.more} onClick={() => setAll((a) => !a)}>
          {all ? 'fewer' : `all ${feed.length}`}
        </Button>
      )}
    </Panel>
  )
}
