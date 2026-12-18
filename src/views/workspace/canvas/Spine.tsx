// The workspace's spine (D-496, replacing the breadcrumb and the left edge's tools there, D-027, D-176, D-412): one
// paper column down the left edge, read top to bottom as where you are, what you can do here, where else you can go.
// Top: North Star's mark (back to your workspaces), the canvas shown as a cover with the workspace's name (CanvasCover;
// on a page, the workspace's name alone), the piece in focus's name under it (opened). Middle: what you do on what's shown (SideNav's tools;
// a page's own on a page). Foot: the pages (Talk, Tasks, Docs; the canvas is the cover on top), who's
// here, then apart from them you and settings, the fold.
// Wide it says each tool's word (ButtonGroup `rows`); folded, the glyphs alone, as wide as the old rail. It is the
// sheet's rail (`useSheetSpine`, `data-spine` on the root setting `--sheet-rail-w`): a column docks beside it and the
// canvas keeps its middle in what's left. Folded by default; opened, kept so in this browser; a window under 1100 px folds it.
import { useEffect, useLayoutEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { WORKSPACES } from '../../../app/paths'
import { KEY, keepLocal, readLocal } from '../../../state/local'
import { useSheetSpine } from '../../../ui/foundation/sheet'
import { SettingsButton, openSettingsAt, type WorkspaceSettings } from '../../../ui/patterns/SettingsButton'
import { Window } from '../../../ui/patterns/Window'
import { usePhone } from '../../../ui/foundation/phone'
import { Button } from '../../../ui/primitives/Button'
import { ButtonGroup } from '../../../ui/primitives/ButtonGroup'
import { Label } from '../../../ui/primitives/Label'
import { BackIcon, GearIcon, PrevIcon } from '../../../ui/primitives/hudIcons'
import styles from './Spine.module.css'

type Props = {
  // The workspace's name, the top of where you are.
  name: string
  // The canvas shown, as a cover that opens the canvases (CanvasCover), the workspace's name in it; none on a page.
  canvas?: (narrow: boolean) => ReactNode
  // The piece in focus.
  focused?: { name: string }
  // What you do here, and over it what it's done on ("On the canvas", "In focus", a page's name).
  doing: string
  actions: ReactNode
  // The pages: Talk, Tasks, Docs.
  pages: ReactNode
  // Who's here now.
  people: ReactNode
  settings?: WorkspaceSettings
  settingsBadge?: number
}

// A window this narrow keeps the spine folded: a small laptop's window with a card's panel open would leave the canvas
// a strip (D-496).
const SMALL = '(max-width: 1099px)' // tokens-ok: under this the wide spine (232) and a panel (400) leave the canvas too little

function useFolded(rail = true) {
  // Folded by default (the user, 2026-12-16): opened, it's kept so in this browser.
  const [open, setOpen] = useState(() => readLocal(KEY.spineWide) === '1')
  const [small, setSmall] = useState(() => typeof window !== 'undefined' && window.matchMedia(SMALL).matches)
  useEffect(() => {
    const q = window.matchMedia(SMALL)
    const on = () => setSmall(q.matches)
    q.addEventListener('change', on)
    return () => q.removeEventListener('change', on)
  }, [])
  const narrow = !open || small
  // The root says it, so the rail's width (`--sheet-rail-w`) and everything docked beside it follow; before the sheet
  // measures it (useSheetSpine, after this) and before the canvas's first fit.
  // Not for the phone's sheet: there is no rail on a phone, the canvas the whole width.
  useLayoutEffect(() => {
    if (!rail) return
    const root = document.documentElement
    root.dataset.spine = narrow ? 'narrow' : 'wide'
    return () => void delete root.dataset.spine
  }, [narrow, rail])
  const fold = () => {
    keepLocal(KEY.spineWide, open ? null : '1')
    setOpen(!open)
  }
  return { narrow, small, fold }
}

export function Spine(props: Props) {
  const phone = usePhone()
  return phone ? <PhoneSpine {...props} /> : <Column {...props} />
}

// The spine down the left edge (folded or opened); `sheet`: the phone's, opened over the whole screen (PhoneSpine).
function Column({ name, canvas, focused, doing, actions, pages, people, settings, settingsBadge, sheet, onPicked }: Props & { sheet?: boolean; onPicked?: () => void }) {
  const folding = useFolded(!sheet)
  useSheetSpine(!sheet)
  const narrow = sheet ? false : folding.narrow
  const { small, fold } = folding
  const wide = !narrow
  return (
    <nav className={styles.spine} data-narrow={narrow || undefined} data-sheet={sheet || undefined} aria-label="Workspace">
      <div className={styles.where}>
        {/* The kit's name (D-486): North Star alone with the colour cursor still; folded, the cursor alone. Pointed at
            or reached by the keyboard, a back arrow takes its place (opened, with its words), so it reads as the way out. */}
        <Link to={WORKSPACES} className={styles.home} aria-label="Back to your workspaces">
          <span className={`name ${styles.mark}`} data-of="ns" data-bare="" data-plain="" data-cursor="colour">
            <span className="of" aria-hidden="true">
              {wide ? 'North Star' : ''}
            </span>
          </span>
          <span className={styles.back} aria-hidden="true">
            <BackIcon />
            {wide && <Label face="control" className={styles.backWord}>Workspaces</Label>}
          </span>
        </Link>
        {canvas
          ? canvas(narrow)
          : wide
            ? (
                <p className={styles.workspace} title={name}>
                  <Label face="control" className={styles.caps}>Workspace</Label>
                  <span className={styles.name}>{name}</span>
                </p>
              )
            : (
                // Folded on a page: the workspace's name written up the spine, as the cover's folded names are.
                <p className={styles.up} title={name}>{name}</p>
              )}
        {/* The piece in focus, its name only, opened: the way out is Escape or the focus dock's own. */}
        {focused && wide && (
          <p className={`${styles.focus} ${styles.focusName}`} title={focused.name}>
            <Label face="control" className={styles.caps}>In focus</Label>
            <span className={styles.name}>{focused.name}</span>
          </p>
        )}
      </div>

      {!sheet && (
        <div className={styles.doing} data-learn="sidenav">
          {/* Folded too, unseen: the tools then stand where they stand opened. */}
          <Label face="control" className={styles.caps}>{doing}</Label>
          <ButtonGroup rows={wide} vertical label="Tools">
            {actions}
          </ButtonGroup>
        </div>
      )}

      <div className={styles.foot}>
        {wide && <Label face="control" className={styles.caps}>Pages</Label>}
        {/* On the phone's sheet a page picked closes it, the page then shown. */}
        <ButtonGroup rows={wide} vertical label="Pages" onClick={onPicked}>
          {pages}
        </ButtonGroup>
        {/* Who's here: a facepile opened, a stack folded; its head only while someone is (CSS, since PeopleHere draws nothing then). */}
        <div className={styles.people}>
          {wide && <Label face="control" className={styles.caps}>Here now</Label>}
          {people}
        </div>
        <ButtonGroup rows={wide} vertical label="You and settings" className={styles.you}>
          {sheet ? (
            // The phone's bar holds your square (one SettingsButton on the page): here the way into Settings.
            <Button icon size="md" word="Settings" label="Settings" badge={settingsBadge} badgeTone="cyan" onClick={() => (onPicked?.(), openSettingsAt())}>
              <GearIcon />
            </Button>
          ) : (
            <SettingsButton workspace={settings} workspaceName={name} badge={settingsBadge} />
          )}
          {!small && !sheet && (
            <Button icon size="md" word="Fold" label={wide ? 'Fold the side' : 'Open the side'} title={wide ? 'only the icons' : 'the icons with their words'} onClick={fold}>
              <span className={styles.fold} data-open={narrow || undefined}>
                <PrevIcon />
              </span>
            </Button>
          )}
        </ButtonGroup>
      </div>
    </nav>
  )
}

// A phone (D-511): the spine's paper laid along the foot. North Star's cursor and the workspace's name (pressed, the
// spine opened over the whole screen above the bar: where you are and the canvases, the pages, who's here, settings),
// what you do here as glyphs, your square. No rail: the canvas takes the whole width.
function PhoneSpine(props: Props) {
  const { name, actions, settings, settingsBadge } = props
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  return (
    <>
      <nav className={styles.bar} aria-label="Workspace" data-phone-bar="">
        <Button size="lg" className={styles.barHome} dot={!!settingsBadge} onClick={() => setOpen(true)} aria-haspopup="dialog" aria-expanded={open} label="the workspace’s menu">
          <span className={`name ${styles.mark} ${styles.barCursor}`} data-of="ns" data-bare="" data-plain="" data-cursor="colour" aria-hidden="true">
            <span className="of" />
          </span>
          <span className={styles.barName}>{name}</span>
        </Button>
        <ButtonGroup label="Tools" className={styles.barTools}>
          {actions}
        </ButtonGroup>
        <span className={styles.barYou}>
          <SettingsButton workspace={settings} workspaceName={name} badge={settingsBadge} gear={false} />
        </span>
      </nav>
      {open && (
        <Window look="bare" label="Workspace" onClose={close} close className={styles.sheetBox} scrimProps={{ className: styles.sheetScrim }}>
          <Column {...props} sheet onPicked={close} />
        </Window>
      )}
    </>
  )
}
