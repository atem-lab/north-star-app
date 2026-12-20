// The workspace's spine (D-496, replacing the breadcrumb and the left edge's tools there, D-027, D-176, D-412): one
// paper column down the left edge, read top to bottom as where you are, what you can do here, where else you can go.
// Top: North Star's mark (back to your workspaces), the canvas shown as a cover with the workspace's name (CanvasCover;
// on a page, the workspace's name alone), the piece in focus's name under it (opened). Middle: what you do on what's shown (SideNav's tools;
// a page's own on a page, or under the canvas's while it's open beside it, D-524). Foot: the pages (Talk, Tasks, Docs; the canvas is the cover on top), who's
// here, then apart from them you and settings, the fold.
// Wide it says each tool's word (ButtonGroup `rows`); folded, the glyphs alone, as wide as the old rail. It is the
// sheet's rail (`useSheetSpine`, `data-spine` on the root setting `--sheet-rail-w`): a column docks beside it and the
// canvas keeps its middle in what's left. Folded by default; opened, kept so in this browser; a window under 1100 px folds it.
import { useEffect, useLayoutEffect, useState, type ReactNode, type RefObject } from 'react'
import { Link } from 'react-router-dom'
import { WORKSPACES } from '../../../app/paths'
import { KEY, keepLocal, readLocal } from '../../../state/local'
import { tokenPx } from '../../../styles/cssToken'
import { useSheetSpine } from '../../../ui/foundation/sheet'
import { SettingsButton, openSettingsAt, type WorkspaceSettings } from '../../../ui/patterns/SettingsButton'
import { PartView } from '../../../ui/patterns/PartView'
import { phoneSpine } from './spine.parts'
import { usePhone } from '../../../ui/foundation/phone'
import { Button } from '../../../ui/primitives/Button'
import { ButtonGroup } from '../../../ui/primitives/ButtonGroup'
import { Label } from '../../../ui/primitives/Label'
import { BackIcon, GearIcon, PrevIcon } from '../../../ui/primitives/hudIcons'
import { InSay } from '../../../ui/primitives/rows'
import { useSay } from '../../../ui/primitives/useSay'
import styles from './Spine.module.css'

export type SpineProps = {
  // The workspace's name, the top of where you are.
  name: string
  // The canvas shown, as a cover that opens the canvases (CanvasCover), the workspace's name in it; none on a page.
  canvas?: (narrow: boolean) => ReactNode
  // The piece in focus.
  focused?: { name: string }
  // What you do here, and over it what it's done on ("On the canvas", "In focus", a page's name).
  doing: string
  actions: ReactNode
  // A page open beside the canvas: its name and what you do in it, under the canvas's tools (D-524).
  beside?: { name: string; actions: ReactNode }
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

// The tools stand in the middle of the spine, those of a page open beside the canvas hung under them (D-524): where a low
// window has no room for that over the foot, they go up by what's missing, and only by that; none over them either
// (`data-tight`), the parts follow one another and the spine scrolls. `beside`: whose they are, measured again as that changes.
function useRoom(spine: RefObject<HTMLElement | null>, on: boolean, beside: string | undefined) {
  useLayoutEffect(() => {
    const nav = spine.current
    const doing = nav?.querySelector<HTMLElement>('[data-learn="sidenav"]')
    if (!on || !nav || !doing) return
    const [where, foot] = [nav.firstElementChild, nav.lastElementChild] as HTMLElement[]
    const [cap, tools, hung] = doing.children as unknown as [HTMLElement, HTMLElement, HTMLElement?]
    const fit = () => {
      const gap = tokenPx('--space-4')
      const own = cap.offsetHeight + tokenPx('--space-2') + tools.offsetHeight
      const over = nav.clientHeight - gap - foot.offsetHeight - (hung?.offsetHeight ?? 0)
      doing.style.setProperty('--lift', `${Math.max(0, (nav.clientHeight + own) / 2 - over)}px`)
      nav.toggleAttribute('data-tight', gap + where.offsetHeight + own > over)
    }
    fit()
    const seen = new ResizeObserver(fit)
    for (const el of [nav, where, tools, hung, foot]) if (el) seen.observe(el)
    return () => {
      seen.disconnect()
      doing.style.removeProperty('--lift')
      nav.removeAttribute('data-tight')
    }
  }, [spine, on, beside])
}

export function Spine(props: SpineProps) {
  const phone = usePhone()
  // On a phone the spine is a bar at the foot, its code fetched only there (spine.parts.ts); nothing stands meanwhile.
  return phone ? <PartView of={phoneSpine}>{(m) => <m.PhoneSpine {...props} />}</PartView> : <Column {...props} />
}

// The spine down the left edge (folded or opened); `sheet`: the phone's, opened over the whole screen (PhoneSpine).
export function Column({ name, canvas, focused, doing, actions, beside, pages, people, settings, settingsBadge, sheet, onPicked }: SpineProps & { sheet?: boolean; onPicked?: () => void }) {
  const folding = useFolded(!sheet)
  useSheetSpine(!sheet)
  const narrow = sheet ? false : folding.narrow
  const { small, fold } = folding
  const wide = !narrow
  // Folded, a glyph says its word on a tag beside the spine, as a piece's does (D-524); opened, the word is there.
  const { box, tag } = useSay<HTMLElement>(narrow, styles.tag)
  useRoom(box.ref, !sheet, beside?.name)
  return (
    <InSay.Provider value={narrow}>
    <nav {...box} className={styles.spine} data-narrow={narrow || undefined} data-sheet={sheet || undefined} aria-label="Workspace">
      <div className={styles.where}>
        {/* The kit's name (D-486): North Star alone with the colour cursor still; folded, the cursor alone. Pointed at
            or reached by the keyboard, a back arrow takes its place (opened, with its words), so it reads as the way out. */}
        <Link to={WORKSPACES} className={styles.home} data-say={narrow ? 'Workspaces' : undefined} aria-label="Back to your workspaces">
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
          {beside && (
            <div className={styles.beside}>
              <Label face="control" className={styles.caps}>{beside.name}</Label>
              <ButtonGroup rows={wide} vertical label={`${beside.name}'s tools`}>
                {beside.actions}
              </ButtonGroup>
            </div>
          )}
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
    {tag}
    </InSay.Provider>
  )
}
