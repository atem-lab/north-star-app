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
import { SettingsButton } from './SettingsButton'
import { ButtonGroup } from '../primitives/ButtonGroup'
import { PartView } from './PartView'
import { phoneBar } from './hud.parts'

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
export function Mark({ className }: { className?: string }) {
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
  // The bar's code comes only on a phone (D-458: a part, `hud.parts.ts`); nothing stands there meanwhile.
  if (phone) return <PartView of={phoneBar}>{(m) => <m.PhoneBar signedIn={!!user} {...acts} />}</PartView>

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
