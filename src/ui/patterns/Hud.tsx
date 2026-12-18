// The workspaces page's HUD (D-480): North Star top left, where the workspace's spine has it opened (D-496,
// views/workspace/canvas/Spine.tsx), so going in and out of a workspace it doesn't move; you and settings bottom left.
// In a workspace the spine is the HUD, so this has no breadcrumb or side tools any more. `folded` (the page moved down,
// D-510): the name fades and the colour cursor stands alone where the folded spine has it, in a square as wide as the
// folded spine at the window's corner, at the same size; no ground, no line, nothing moving but the fade.
// On a phone (D-511) it is one paper bar at the foot, under the thumb: North Star (pressed, the menu, the whole screen),
// find and new, your square; the gear, joining and bringing one in are in the menu.
import { useEffect, useState } from 'react'
import { useAuth } from '../../data/auth'
import '@atem-lab/kit/name.css'
import styles from './Hud.module.css'
import { SettingsButton, openSettingsAt } from './SettingsButton'
import { ButtonGroup } from '../primitives/ButtonGroup'
import { Button } from '../primitives/Button'
import { Window } from './Window'
import { PromptPanel } from './PromptPanel'
import type { PromptEntry } from '../foundation/promptModel'
import { CodeIcon, FindIcon, FolderIcon, GearIcon, PlusIcon } from '../primitives/hudIcons'

// What the page does from the phone's bar and its menu.
export type HudActions = {
  onFind?: () => void
  onNew?: () => void
  onJoin?: () => void
  onFile?: () => void
}

// A phone: the bar at the foot in place of the mark and the corner (Workspaces.module.css keeps the page clear of it).
const PHONE = '(max-width: 640px)' // tokens-ok: the app's phone width, as the CSS's `max-width: 640px`

function usePhone() {
  const [phone, setPhone] = useState(() => typeof window !== 'undefined' && window.matchMedia(PHONE).matches)
  useEffect(() => {
    const q = window.matchMedia(PHONE)
    const on = () => setPhone(q.matches)
    q.addEventListener('change', on)
    return () => q.removeEventListener('change', on)
  }, [])
  return phone
}

// The kit's name (@atem-lab/kit/name.css, D-486): North Star alone (data-bare), in the ink it stands on (data-plain),
// with the favicon's colour cursor standing still on the baseline (data-cursor="colour").
function Mark({ className }: { className?: string }) {
  return (
    <span className={`name ${styles.mark} ${className ?? ''}`} data-of="ns" data-bare="" data-plain="" data-cursor="colour" aria-label="North Star">
      <span className="of" aria-hidden="true">
        North Star
      </span>
    </span>
  )
}

export function Hud({ folded = false, phone: forced, ...acts }: { folded?: boolean; phone?: boolean } & HudActions) {
  const { user } = useAuth()
  const media = usePhone()
  const phone = forced ?? media
  if (phone) return <PhoneBar signedIn={!!user} {...acts} />

  return (
    <header>
      <span className={styles.markBox} data-folded={folded || undefined}>
        <Mark />
        {/* Folded: the cursor alone, as the folded spine draws it (Spine.tsx). */}
        <span className={styles.folded} aria-hidden="true">
          <span className={`name ${styles.mark} ${styles.cursorOnly}`} data-of="ns" data-bare="" data-plain="" data-cursor="colour">
            <span className="of" />
          </span>
        </span>
      </span>
      {/* You and settings, only once signed in (D-175). */}
      {user && (
        <div className={styles.corner}>
          <ButtonGroup vertical label="You and settings">
            <SettingsButton />
          </ButtonGroup>
        </div>
      )}
    </header>
  )
}

// The phone's bar (D-511): the spine's paper laid along the foot. Its menu fills the screen, no margin round it.
function PhoneBar({ signedIn, onFind, onNew, onJoin, onFile }: { signedIn: boolean } & HudActions) {
  const [menu, setMenu] = useState(false)
  const close = () => setMenu(false)
  const items: PromptEntry[] = [
    { key: 'h-ws', heading: 'workspaces' },
    ...(onNew ? [{ key: 'new', label: 'new workspace', icon: <PlusIcon />, onSelect: onNew }] : []),
    ...(onJoin ? [{ key: 'join', label: 'join with a code', icon: <CodeIcon />, onSelect: onJoin }] : []),
    ...(onFile ? [{ key: 'file', label: 'bring one in', hint: '.zip', icon: <FolderIcon />, onSelect: onFile }] : []),
    { key: 'h-you', heading: 'you' },
    { key: 'settings', label: 'settings', icon: <GearIcon />, hint: 'account, display', onSelect: () => openSettingsAt('account') },
  ]

  return (
    <header>
      <nav className={styles.bar} aria-label="North Star" data-phone-bar="">
        <Button size="lg" className={styles.home} onClick={() => setMenu(true)} aria-haspopup="dialog" aria-expanded={menu} label="menu">
          <Mark />
        </Button>
        <ButtonGroup label="Find and new">
          {onFind && (
            <Button icon size="lg" label="find a workspace" onClick={onFind}>
              <FindIcon />
            </Button>
          )}
          {onNew && (
            <Button icon size="lg" label="new workspace" onClick={onNew}>
              <PlusIcon />
            </Button>
          )}
        </ButtonGroup>
        {signedIn && (
          <span className={styles.you}>
            <SettingsButton gear={false} />
          </span>
        )}
      </nav>
      {menu && (
        <Window look="bare" label="Menu" onClose={close} close className={styles.sheet} scrimProps={{ className: styles.sheetScrim }}>
          <PromptPanel className={styles.menu} ariaLabel="Menu" head={<Mark />} items={items} onClose={close} line={false} />
        </Window>
      )}
    </header>
  )
}
