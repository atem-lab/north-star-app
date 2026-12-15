// Settings (D-054, D-064, D-097): your square and the gear, bottom left (D-175); either opens a modal with a grouped side
// menu on the left and the chosen page on the right: you (account, display) and the current workspace (general, people,
// export, D-246). The agent's page (your own key, the model, usage: S14, D-312) is under you.
// Its layout (D-491, replacing D-404's): the Window's paper head down the left side (`head="side"`) with the pages
// under the title, a page's name with a line under it only when something there is worth a glance (who is signed in,
// people asking to join, a key missing); the page beside it opens with its title, what it is for and who it changes,
// then its groups under plain caps heads; every row an aligned form: the name and its words in one column, the control
// in the next, all starting at one line, a field as wide as that column, every button at the row's right edge.
// The agent's page is fetched when it is first opened (D-451, `AgentPage`); the rest is here from the start.
// On the one Window (D-359): focus kept inside and given back, Escape (a menu in it first) and the scrim close it.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { WAYS, WAY_NAME, signOut, useAuth, type AuthUser, type Way } from '../../data/auth'
import { againSays, deleteAccount } from '../../data/account'
import { signInCode } from '../../data/data.parts'
import { useNavigate } from 'react-router-dom'
import { useLabAdmin } from '../../data/backoffice'
import { BACKOFFICE } from '../../app/paths'
import { safePhoto, usePresence } from '../../data/presence'
import { useDisplay, type BackgroundPref } from '../../state/display'
import { UI_SIZE } from '../foundation/feel'
import { useMotion, type MotionPref } from '../../state/motion'
import { themeAccent, useTheme, type ThemePref } from '../../state/theme'
import { agentSettings } from './settings.parts'
import { PartView } from './PartView'
import { SoftBox, SoftValue } from '../primitives/Soft'
import { Button } from '../primitives/Button'
import { useEnded } from '../foundation/ended'
import { Avatar } from '../primitives/Avatar'
import { Choice } from '../primitives/Choice'
import { Slider } from '../primitives/Slider'
import { ButtonGroup } from '../primitives/ButtonGroup'
import { SettingsTool } from './SettingsTool'
import { HazardConfirm } from './HazardConfirm'
import { LegalLinks } from './LegalLinks'
import { SideList, SideNote } from './SideList'
import { Window } from './Window'
import styles from './Settings.module.css'
import { KEY } from '../../state/local'
import { noted } from '../../state/loads'

const MOTION: readonly MotionPref[] = ['full', 'reduced', 'system']
const BACKGROUND: readonly BackgroundPref[] = ['on', 'off']
const THEME: readonly ThemePref[] = ['dark', 'light', 'system']

// The workspace's own pages; WorkspaceLayout renders each (D-097).
export type WorkspacePage = 'general' | 'people' | 'key' | 'export'
// The workspace's pages drawn by its layout, and (`'note'`) what its menu row says under the page's name, if anything:
// drawn only while Settings is open, so what it reads is read then.
export type WorkspaceSettings = (page: WorkspacePage, part?: 'note') => ReactNode
type Page = 'account' | 'display' | 'agent' | WorkspacePage
type Group = 'you' | 'workspace'

// The menu, in groups (D-097): you, this workspace.
// Each page's `scope`: who what's changed there reaches (`this workspace` takes the workspace's name).
const PAGES: { id: Page; label: string; title: string; about: string; scope: string; group: Group }[] = [
  { id: 'account', label: 'account', title: 'Account', about: 'Who you are signed in as.', scope: 'Your account, wherever you sign in', group: 'you' },
  { id: 'display', label: 'display', title: 'Display', about: 'How North Star looks and moves in this browser.', scope: 'Only you, in this browser', group: 'you' },
  { id: 'agent', label: 'the agent', title: 'The agent', about: 'The agent is an AI and can make mistakes. Your own keys and the model it uses. A workspace can also have its own key (workspace → agent key).', scope: 'Only you', group: 'you' },
  { id: 'general', label: 'general', title: 'Workspace', about: 'Its name and what the team is building.', scope: 'Everyone in this workspace', group: 'workspace' },
  { id: 'people', label: 'people', title: 'People', about: 'Who is in this workspace and how others get in.', scope: 'Everyone in this workspace', group: 'workspace' },
  { id: 'key', label: 'agent key', title: 'Agent key', about: "The workspace's own OpenAI key for the agent: who may use it, and which models.", scope: 'Everyone in this workspace who may use it', group: 'workspace' },
  { id: 'export', label: 'export', title: 'Export', about: 'Take the workspace with you as a file.', scope: 'A copy for you; nothing here changes', group: 'workspace' },
]

const WORKSPACE_PAGES: readonly Page[] = ['general', 'people', 'key', 'export']

// Opens Settings on a page from elsewhere (the agent's `settings → the agent`): heard by the mounted SettingsButton.
const OPEN_AT = KEY.settingsAt
export const openSettingsAt = (page: 'agent' | 'account' | 'display') => window.dispatchEvent(new CustomEvent(OPEN_AT, { detail: page }))

type Props = {
  // The current workspace's pages, if there is one.
  workspace?: WorkspaceSettings
  workspaceName?: string
  badge?: number
}

export function SettingsButton({ workspace, workspaceName, badge = 0 }: Props) {
  const { user } = useAuth()
  const myColor = usePresence((s) => s.myColor)
  const theme = useTheme((s) => s.theme)
  const box = useRef<HTMLElement>(null)
  const [open, setOpen] = useState(false)
  const [page, setPage] = useState<Page>('account')

  // Opened (on a page or not): the keyboard on that page's menu item, so Tab and the arrows start from it. Only a
  // focus from the keyboard draws a ring there (`:focus-visible`); the item is filled as current either way.
  useEffect(() => {
    if (!open) return
    const r = requestAnimationFrame(() => box.current?.querySelector<HTMLElement>('[aria-current="page"]')?.focus({ focusVisible: false } as FocusOptions))
    return () => cancelAnimationFrame(r)
  }, [open])

  useEffect(() => {
    const on = (e: Event) => {
      setPage((e as CustomEvent<Page>).detail)
      setOpen(true)
    }
    window.addEventListener(OPEN_AT, on)
    return () => window.removeEventListener(OPEN_AT, on)
  }, [])

  if (!user) return null
  const who = user.name || user.email || 'Account'
  const pages = PAGES.filter((p) => p.group !== 'workspace' || workspace)
  // Outside a workspace its pages don't exist; fall back to the account.
  const current = pages.find((p) => p.id === page) ?? pages[0]

  const show = (on?: Page) => {
    // Someone waiting to join: open straight on the people page.
    if (on) setPage(on)
    else if (badge > 0 && workspace) setPage('people')
    setOpen(true)
  }

  return (
    <>
      <button className={styles.account} data-filled onClick={() => show('account')} aria-haspopup="dialog" aria-label={`Account: ${who}`} title={who}>
        {/* In a workspace, your square is in the colour the others see you in (D-067). */}
        <Avatar name={who} photo={safePhoto(user.photoURL)} color={myColor ? themeAccent(myColor, theme) : 'var(--accent-cyan)'} />
      </button>
      <SettingsTool open={open} waiting={badge} onClick={() => show()} />
      {open && (
        <Window
          title="Settings"
          head="side"
          nav={
            <SideList<Page>
              label="Settings"
              on="paper"
              data={{ 'data-learn': 'settings-menu' }}
              current={current.id}
              onPick={setPage}
              groups={(['you', 'workspace'] as const).map((g) => ({
                name: g === 'workspace' && workspaceName ? workspaceName : g,
                items: pages
                  .filter((p) => p.group === g)
                  .map((p) => ({
                    id: p.id,
                    label: p.label,
                    note: p.id === 'account' ? who : p.id === 'people' && badge > 0 ? <SideNote waits>{badge === 1 ? '1 asking to join' : `${badge} asking to join`}</SideNote> : workspace && WORKSPACE_PAGES.includes(p.id) ? workspace(p.id as WorkspacePage, 'note') : undefined,
                  })),
              }))}
            />
          }
          onClose={() => setOpen(false)}
          flush
          focus={false}
          elRef={box}
          className={styles.dialog}
        >
          <div className={styles.page} key={current.id}>
            {/* What the page is for and who it reaches open it (D-491); its groups under them. */}
            <header className={styles.pageHead}>
              <h3 className={styles.pageTitle}>{current.title}</h3>
              <p className={styles.about} {...(current.id === 'people' && { 'data-learn': 'settings-people' })}>
                {current.about}
              </p>
              <p className={styles.scope}>{WORKSPACE_PAGES.includes(current.id) && workspaceName ? current.scope.replace('this workspace', workspaceName) : current.scope}</p>
            </header>

            {current.id === 'account' && <AccountPage user={user} color={myColor ? themeAccent(myColor, theme) : 'var(--accent-cyan)'} />}

            {current.id === 'display' && (
              <Section>
                <SizeChoice />
                <ThemeChoice />
                <MotionChoice />
                <BackgroundChoice />
              </Section>
            )}

            {current.id === 'agent' && <AgentPage />}

            {workspace && WORKSPACE_PAGES.includes(current.id) && workspace(current.id as WorkspacePage)}
          </div>
        </Window>
      )}
    </>
  )
}

// The agent's page (D-451, D-458): a part (settings.parts.ts), its code fetched the first time the page opens. Until
// then it stands soft in its own shape (D-466): its groups' rules with their names, rows with a soft control at the
// right; then it comes into focus (D-453); opened again it is simply there.
function AgentPage() {
  return (
    <PartView of={agentSettings} className={styles.fetched} shape={<AgentShape />}>
      {(m) => <m.AgentSettings />}
    </PartView>
  )
}

const SOFT_ROWS = [
  ['keys', [[8, 30], [10, 26]]],
  ['model', [[6, 44], [10, 38]]],
  ['usage', [[12, 34]]],
] as const
function AgentShape() {
  return (
    <div className={styles.fetched}>
      {SOFT_ROWS.map(([label, rows]) => (
        <Section key={label} label={label}>
          {rows.map(([name, hint], j) => (
            <Row key={j} label={<SoftValue ch={name} />} hint={<SoftValue ch={hint} />}>
              <SoftBox className={styles.softControl} />
            </Row>
          ))}
        </Section>
      ))}
    </div>
  )
}

// Who you are and how you sign in (D-474, docs/specs/sign-in.md §4): the ways in, the address confirmed or not, another
// way added, signing out, the backoffice for a lab admin, deleting the account.
export function AccountPage({ user, color }: { user: AuthUser; color: string }) {
  const who = user.name || user.email || 'Account'
  const ways = user.ways?.length ? user.ways : (['google'] as Way[])
  const unconfirmed = user.confirmed === false && !!user.email
  // A confirmation made in the mail meanwhile: read again when the page opens.
  useEffect(() => {
    if (unconfirmed) void signInCode.load().then((m) => m.readAgain()).catch(noted('reading the account again'))
  }, [unconfirmed])
  return (
    <Section>
      <div className={styles.profile}>
        <Avatar name={who} size="lg" photo={safePhoto(user.photoURL)} color={color} />
        <span className={styles.profileText}>
          <span className={styles.profileName}>{user.name ?? who}</span>
          <span className={styles.profileEmail}>
            {user.email ? `${user.email} · ` : ''}signed in with {ways.map((w) => WAY_NAME[w]).join(' or ')}
          </span>
        </span>
        <Button onClick={() => signOut()}>sign out</Button>
      </div>
      {unconfirmed && <ConfirmAddress email={user.email!} />}
      <AddWay ways={ways} />
      <BackofficeLink uid={user.id} />
      <DeleteAccount />
      <LegalLinks />
    </Section>
  )
}

// An address Microsoft didn't confirm (D-474): a mail with a link confirms it.
function ConfirmAddress({ email }: { email: string }) {
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [ended, end] = useEnded()
  const [error, setError] = useState<string | null>(null)
  const go = () => {
    setBusy(true)
    setError(null)
    end()
    signInCode
      .load()
      .then((m) => m.confirmAddress())
      .then(() => setSent(true))
      .catch((e: Error) => (end('ill'), setError(e.message)))
      .finally(() => setBusy(false))
  }
  return (
    <>
      <Row label="address not confirmed" hint="Invites to workspaces and North Star's key need a confirmed address.">
        <Button working={busy} ended={ended} onClick={go}>
          {sent ? 'send again' : 'confirm it'}
        </Button>
      </Row>
      {sent && <Note>We sent a mail to {email}. Open its link, then come back here.</Note>}
      {error && <Note tone="error">{error}</Note>}
    </>
  )
}

// Another way into this same account (D-474): Google's or Microsoft's, those this build offers and it doesn't have yet.
// The email link needs no adding: a confirmed address can always get one.
function AddWay({ ways }: { ways: Way[] }) {
  const [busy, setBusy] = useState<Way | null>(null)
  const [error, setError] = useState<string | null>(null)
  const can = (['google', 'microsoft'] as const).filter((w) => WAYS.has(w) && !ways.includes(w))
  if (!can.length) return null
  const add = (w: 'google' | 'microsoft') => {
    setBusy(w)
    setError(null)
    signInCode
      .load()
      .then((m) => m.addWay(w))
      .catch((e: Error) => setError(e.message))
      .finally(() => setBusy(null))
  }
  return (
    <>
      <Row label="ways in" hint="Another way that opens this same account.">
        <ButtonGroup label="Add a way in">
          {can.map((w) => (
            <Button key={w} working={busy === w} onClick={() => add(w)}>
              add {WAY_NAME[w]}
            </Button>
          ))}
        </ButtonGroup>
      </Row>
      {error && <Note tone="error">{error}</Note>}
    </>
  )
}

// North Star's key's backoffice (D-434), shown only to a lab admin.
function BackofficeLink({ uid }: { uid: string }) {
  const { admin } = useLabAdmin(uid)
  const go = useNavigate()
  if (!admin) return null
  return (
    <Row label="backoffice" hint="North Star's key: its month, its people, its limits, its audit log.">
      <Button onClick={() => go(BACKOFFICE)}>open</Button>
    </Row>
  )
}

// Deleting the account (D-432): what goes, what stays, then signing in again the way the person does (D-474); by a
// link, this page waits for it to be opened, with a way to stop.
function DeleteAccount() {
  const [ask, setAsk] = useState(false)
  const [busy, setBusy] = useState(false)
  const [ended, end] = useEnded()
  const [error, setError] = useState<string | null>(null)
  const [link, setLink] = useState<{ email: string; stop: () => void } | null>(null)
  const go = () => {
    setAsk(false)
    setBusy(true)
    end()
    setError(null)
    deleteAccount((email, stop) => setLink({ email, stop }))
      .catch((e: Error) => (end('ill'), setError(e.message === 'Stopped.' ? 'Your account was not deleted.' : e.message)))
      .finally(() => (setBusy(false), setLink(null)))
  }
  return (
    <>
      <Row label="delete account" hint="This also deletes any workspace you're the only member of.">
        <Button tone="danger" working={busy} ended={ended} onClick={() => setAsk(true)}>
          delete…
        </Button>
      </Row>
      {link && (
        <Note>
          We sent a link to {link.email}. Open it to confirm; this page goes on by itself.{' '}
          <Button size="sm" onClick={link.stop}>
            cancel
          </Button>
        </Note>
      )}
      {error && <Note tone="error">{error}</Note>}
      {ask && (
        <HazardConfirm
          title="Delete your account?"
          lines={[
            "You'll lose your private documents and chats, and any workspace you're the only member of.",
            'Anything else you made in shared workspaces stays there, but your name is removed.',
            `You can't undo this. To confirm, ${againSays()}.`,
          ]}
          confirm="delete account"
          onCancel={() => setAsk(false)}
          onConfirm={go}
        />
      )}
    </>
  )
}

function ThemeChoice() {
  const pref = useTheme((s) => s.pref)
  const theme = useTheme((s) => s.theme)
  const setPref = useTheme((s) => s.setPref)
  return (
    <Row
      label="theme"
      hint={
        pref === 'system'
          ? `Following your system: ${theme}.`
          : pref === 'light'
            ? 'Dark ink on light paper.'
            : 'Light on black, the way North Star was drawn.'
      }
    >
      <Choice label="theme" bare boxed options={THEME} value={pref} onChange={setPref} />
    </Row>
  )
}

function MotionChoice() {
  const pref = useMotion((s) => s.pref)
  const reduced = useMotion((s) => s.reduced)
  const setPref = useMotion((s) => s.setPref)
  return (
    <Row
      label="motion"
      hint={
        pref === 'system'
          ? `Following your system: ${reduced ? 'reduced' : 'full'} motion.`
          : pref === 'reduced'
            ? 'Animations are off: things appear at once and the background holds still.'
            : 'All animations on, whatever your system says.'
      }
    >
      <Choice label="motion" bare boxed options={MOTION} value={pref} onChange={setPref} />
    </Row>
  )
}

function BackgroundChoice() {
  const background = useDisplay((s) => s.background)
  const setBackground = useDisplay((s) => s.setBackground)
  return (
    <Row
      label="background"
      hint={background === 'on' ? 'The ASCII field flows behind your pages.' : "No background animation while you're signed in. Uses less power."}
    >
      <Choice label="background" bare boxed options={BACKGROUND} value={background} onChange={setBackground} />
    </Row>
  )
}

// The interface's size (D-417, replacing D-348's hud size): everything on the screen, 75–150 % in steps of 5; what's on
// the canvas keeps its own zoom. Set when the knob is let go, so the page doesn't grow under the hand mid-drag.
function SizeChoice() {
  const size = useDisplay((s) => s.size)
  const setSize = useDisplay((s) => s.setSize)
  return (
    <Row label="interface size" hint="Text, buttons, panels and menus, all at once. What's on the canvas keeps its own zoom.">
      <ButtonGroup>
        <Slider label="interface size" min={UI_SIZE.min} max={UI_SIZE.max} step={UI_SIZE.step} mark={UI_SIZE.normal} format={(n) => `${n} %`} value={size} onChange={setSize} />
        <Button disabled={size === UI_SIZE.normal} onClick={() => setSize(UI_SIZE.normal)}>
          reset
        </Button>
      </ButtonGroup>
    </Row>
  )
}

// A group of rows (D-491, after D-404): its name in caps over a line (`MEMBERS … 4`, no number), lines between its
// rows, an optional note under them. A page with one group gives no label: the page's title already names it.
export function Section({ label, count, note, children }: { label?: string; count?: number; note?: ReactNode; children?: ReactNode }) {
  return (
    <section className={styles.section}>
      {label && (
        <h4 className={styles.sectionHead}>
          <span>{label}</span>
          {count !== undefined && <span className={styles.sectionCount}>{count}</span>}
        </h4>
      )}
      {children && <div className={styles.body}>{children}</div>}
      {note && <div className={styles.foot}>{note}</div>}
    </section>
  )
}

// A setting (D-491): its name and what it does in the left column, the control in the right one, every row's starting
// at the same line; a field or a text fills that column, buttons stand at the row's right edge, never mid-row. `wide`
// is kept for callers whose control is long (a field, a text): it lays out the same.
export function Row({ label, hint, wide, children }: { label: ReactNode; hint?: ReactNode; wide?: boolean; children: ReactNode }) {
  return (
    <div className={styles.row} data-wide={wide || undefined}>
      <div className={styles.rowText}>
        <span className={styles.rowLabel}>{label}</span>
        {hint && <span className={styles.hint}>{hint}</span>}
      </div>
      <div className={styles.rowValue}>{children}</div>
    </div>
  )
}

// Readable help text inside a section (not faint).
export function Note({ children, tone }: { children: ReactNode; tone?: 'error' }) {
  return (
    <p className={styles.note} data-tone={tone}>
      {children}
    </p>
  )
}
