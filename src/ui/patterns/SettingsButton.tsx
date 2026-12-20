// Settings' two ways in (D-054, D-064, D-097): your square and the gear, bottom left (D-175). The window itself is a
// part, fetched the first time either is pressed (D-491; asked for ahead when the pointer or the keyboard comes to
// them): meanwhile the gear works (`working`); a failed fetch leaves its ring red and says so at the foot.
import { useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { useAuth } from '../../data/auth'
import { safePhoto, usePresence } from '../../data/presence'
import { KEY } from '../../state/local'
import { NOT_FETCHED } from '../../state/reload'
import { themeAccent, useTheme } from '../../state/theme'
import { useWork } from '../../state/work'
import { useEnded } from '../foundation/ended'
import { Avatar } from '../primitives/Avatar'
import { InRows, InSay } from '../primitives/rows'
import buttonStyles from '../primitives/Button.module.css'
import { PartView } from './PartView'
import { SettingsTool } from './SettingsTool'
import { settingsWindow } from './settings.parts'
import styles from './SettingsButton.module.css'

// The workspace's own pages; WorkspaceLayout renders each (D-097).
export type WorkspacePage = 'general' | 'types' | 'people' | 'key' | 'export'
// The workspace's pages drawn by its layout, and (`'note'`) what its menu row says under the page's name, if anything:
// drawn only while Settings is open, so what it reads is read then.
export type WorkspaceSettings = (page: WorkspacePage, part?: 'note') => ReactNode
export type SettingsPage = 'account' | 'display' | 'agent' | WorkspacePage
// Opens Settings on a page from elsewhere (the agent's `settings → the agent`): heard by the mounted SettingsButton.
const OPEN_AT = KEY.settingsAt
// No page: where the gear goes (the people page while someone asks to join).
export const openSettingsAt = (page?: 'agent' | 'account' | 'display') => window.dispatchEvent(new CustomEvent(OPEN_AT, { detail: page }))
// Shuts it, from a window over it that goes on elsewhere (the card types window's `describe it`, to the agent).
export const closeSettings = () => window.dispatchEvent(new CustomEvent(OPEN_AT, { detail: SHUT }))
const SHUT = 'shut'

type Props = {
  // The current workspace's pages, if there is one.
  workspace?: WorkspaceSettings
  workspaceName?: string
  badge?: number
  // Without the gear: your square alone (the phone's bar, Hud.tsx; Settings then opens from its menu, `openSettingsAt`).
  gear?: boolean
}

export function SettingsButton({ workspace, workspaceName, badge = 0, gear = true }: Props) {
  const { user } = useAuth()
  const myColor = usePresence((s) => s.myColor)
  const theme = useTheme((s) => s.theme)
  const [open, setOpen] = useState(false)
  const [page, setPage] = useState<SettingsPage>('account')
  const [busy, setBusy] = useState(false)
  const [ended, end] = useEnded()

  const show = (on?: SettingsPage) => {
    // Someone waiting to join: open straight on the people page.
    if (on) setPage(on)
    else if (badge > 0 && workspace) setPage('people')
    if (settingsWindow.now()) return setOpen(true)
    setBusy(true)
    end()
    settingsWindow
      .load()
      .then(() => setOpen(true))
      .catch(() => {
        end('ill')
        const work = useWork.getState()
        work.end(work.start('Opening settings'), 'ill', 'Settings didn’t open', NOT_FETCHED)
      })
      .finally(() => setBusy(false))
  }
  // The event's listener reads the newest `show` (the workspace and the badge it opens by).
  const opens = useRef(show)
  useEffect(() => {
    opens.current = show
  })
  useEffect(() => {
    const on = (e: Event) => {
      const to = (e as CustomEvent<SettingsPage | typeof SHUT>).detail
      if (to === SHUT) setOpen(false)
      else opens.current(to)
    }
    window.addEventListener(OPEN_AT, on)
    return () => window.removeEventListener(OPEN_AT, on)
  }, [])

  if (!user) return null
  const who = user.name || user.email || 'Account'
  const ahead = () => settingsWindow.ahead()
  // In a group of rows (the spine's wide face, D-496) your square is a row with your name after it.
  const row = useContext(InRows)
  const says = useContext(InSay) && !row

  return (
    <>
      <button className={row ? `${buttonStyles.button} ${styles.accountRow}` : styles.account} data-row={row || undefined} data-size={row ? 'md' : undefined} data-filled={row ? undefined : ''} onClick={() => show('account')} onPointerEnter={ahead} onFocus={ahead} aria-haspopup="dialog" aria-label={`Account: ${who}`} title={says ? undefined : who} data-say={says ? who : undefined}>
        {/* In a workspace, your square is in the colour the others see you in (D-067). */}
        <Avatar name={who} photo={safePhoto(user.photoURL)} color={myColor ? themeAccent(myColor, theme) : 'var(--accent-cyan)'} />
        {row && <span data-word>{user.name || 'You'}</span>}
      </button>
      {gear && <SettingsTool open={open} waiting={badge} working={busy} ended={ended} onAhead={ahead} onClick={() => show()} />}
      {open && (
        <PartView of={settingsWindow}>
          {(m) => <m.SettingsWindow user={user} page={page} onPage={setPage} onClose={() => setOpen(false)} workspace={workspace} workspaceName={workspaceName} badge={badge} />}
        </PartView>
      )}
    </>
  )
}
