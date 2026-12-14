// The workspaces page's right column (D-480, docs/specs/workspaces-page.md §3): two square cards that read apart. On top
// what waits for you, each with what you can do about it: people first (they wait on an answer: an invite, someone
// asking to join one of yours, your own request, your address to confirm), then the tasks given to you by when
// they're due, each in its workspace's colour. Under it, what happened while you were away, newest first: who did
// what, where.
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { AuthUser } from '../../data/auth'
import type { WithId } from '../../data/hooks'
import type { Invite, JoinRequest, Workspace } from '../../data/model'
import { acceptInvite, declineInvite, withdrawJoinRequest } from '../../data/workspaces'
import { sinceLines, type Visit } from '../../data/glance'
import { presenceColor } from '../../data/presence'
import { useThemeAccent } from '../../state/theme'
import { dueText } from '../../model/tasks'
import { codeText, people, plural } from '../../model/words'
import { Avatar } from '../../ui/primitives/Avatar'
import { Button } from '../../ui/primitives/Button'
import { ButtonGroup } from '../../ui/primitives/ButtonGroup'
import { openSettingsAt } from '../../ui/patterns/Settings'
import { workspacePath } from '../../app/paths'
import type { Glance } from './pieces'
import { agoText, DUE_GROUPS, dueGroup, first, hueStyle, workedOn } from './glanceWords'
import styles from './Workspaces.module.css'

// Shown before `all N`.
const SHOWN = 6

// Where a task given to you opens: Tasks as the page, on the tab of yours (D-423's address).
const tasksPath = (wid: string) => `${workspacePath(wid)}?page=tasks&deck=mine`

function Panel({ title, tone, children }: { title: string; tone?: 'needs'; children: ReactNode }) {
  return (
    <section className={styles.panel} data-tone={tone}>
      <h2 className={styles.panelHead}>{title}</h2>
      {children}
    </section>
  )
}

// One thing someone waits on you for: its workspace's colour as the block's ground, its buttons at its end.
function Act({ hue, title, line, children, learn }: { hue?: string; title: ReactNode; line: ReactNode; children: ReactNode; learn?: string }) {
  return (
    <div className={styles.act} style={hueStyle(hue)} data-learn={learn}>
      <span className={styles.actWords}>
        <b>{title}</b>
        <span>{line}</span>
      </span>
      {children}
    </div>
  )
}

type Mine = { key: string; wid: string; title: string; due?: string; isNew: boolean; where: string }

export function WaitingPanel({ user, workspaces, glances, visits, asking, invites, requests, hues, onOpen, onError }: {
  user: AuthUser
  workspaces: readonly WithId<Workspace>[]
  glances: Record<string, Glance>
  visits: Record<string, Visit>
  asking: Record<string, number>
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
  const askingIn = workspaces.filter((w) => (asking[w.id] ?? 0) > 0)
  const mine: Mine[] = workspaces
    .flatMap((w) => {
      const g = glances[w.id]
      return (g?.tasks ?? []).map((t) => ({ key: `${w.id}/${t.id}`, wid: w.id, title: t.title, due: t.due, where: w.name, isNew: !!t.givenBy && t.givenBy !== user.id && (t.givenAt ?? 0) > (visits[w.id]?.tasks ?? 0) }))
    })
    .sort((a, b) => (a.due ?? '~').localeCompare(b.due ?? '~'))
  const total = (unconfirmed ? 1 : 0) + invites.length + askingIn.length + requests.length + mine.length
  let left = all ? Infinity : SHOWN
  return (
    <Panel title="Waiting for you" tone="needs">
      {total === 0 && <p className={styles.empty}>Nothing waits for you. Invites, people asking to join yours and tasks given to you show here.</p>}
      {unconfirmed && (
        <Act hue="var(--accent-yellow)" title="Your address isn’t confirmed" line={`Invites to ${user.email} reach you once it is.`}>
          <Button tone="main" onClick={() => openSettingsAt('account')}>
            confirm it
          </Button>
        </Act>
      )}
      {invites.map((i) => (
        <Act key={i.id} hue={hues.get(i.workspaceId)} title={i.name} line={`invited you · ${people(i.memberCount)} in it`}>
          <ButtonGroup>
            <Button tone="primary" disabled={busy !== null} onClick={() => runBusy(i.id, 'Could not join. Check your connection and try again; the invite may have been taken back.', async () => (await acceptInvite(i.workspaceId, user), onOpen(i.workspaceId)))}>
              join
            </Button>
            <Button tone="danger" disabled={busy !== null} onClick={() => runBusy(i.id, 'Could not decline the invite. Check your connection and try again.', () => declineInvite(i.workspaceId, user.email ?? ''))}>
              decline
            </Button>
          </ButtonGroup>
        </Act>
      ))}
      {askingIn.map((w) => (
        <Act key={w.id} hue={hues.get(w.id)} title={`${plural(asking[w.id], 'person asks', 'people ask')} to join`} line={`${w.name} · let them in from its settings → people`}>
          <Button tone="main" onClick={() => onOpen(w.id)}>
            open
          </Button>
        </Act>
      ))}
      {requests.map((r) => (
        <Act key={r.id} learn="pending-row" title={`You asked to join ${codeText(r.code)}`} line="an owner lets you in; it opens here then">
          <Button tone="danger" disabled={busy !== null} onClick={() => runBusy(r.id, 'Could not withdraw the request. Check your connection and try again.', () => withdrawJoinRequest(r.workspaceId, user.id))}>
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
                    <span className={styles.rowTitle}>
                      <span className={styles.cut}>{t.title}</span>
                      {t.isNew && <span className={styles.newMark}>new</span>}
                    </span>
                    <span className={styles.rowWhere}>{t.where}</span>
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

// While you were away: a row for each person in each workspace, newest first.
export function AwayPanel({ workspaces, glances, hues }: { workspaces: readonly WithId<Workspace>[]; glances: Record<string, Glance>; hues: Map<string, string> }) {
  const [all, setAll] = useState(false)
  const accent = useThemeAccent()
  const feed = workspaces
    .flatMap((w) => sinceLines(glances[w.id]?.since ?? []).map((l) => ({ ...l, w, name: glances[w.id]?.names[l.by] })))
    .sort((a, b) => b.at - a.at)
  return (
    <Panel title="While you were away">
      {feed.length === 0 && <p className={styles.empty}>Nobody worked in your workspaces since you were last in them.</p>}
      <ul className={styles.rows}>
        {(all ? feed : feed.slice(0, SHOWN)).map((x) => (
          <li key={`${x.w.id}/${x.by}`} style={hueStyle(hues.get(x.w.id))}>
            <Link to={workspacePath(x.w.id)} className={styles.feedRow}>
              <Avatar name={x.name ?? '?'} color={accent(presenceColor(x.by))} size="sm" />
              <span className={styles.feedWords}>
                <span>
                  <b>{first(x.name)}</b> worked on {workedOn(x.kinds)}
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
      {feed.length > SHOWN && (
        <Button className={styles.more} onClick={() => setAll((a) => !a)}>
          {all ? 'fewer' : `all ${feed.length}`}
        </Button>
      )}
    </Panel>
  )
}
