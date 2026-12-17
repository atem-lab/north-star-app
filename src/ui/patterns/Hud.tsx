// The workspaces page's HUD (D-480): North Star top left, where the workspace's spine has it opened (D-496,
// views/workspace/canvas/Spine.tsx), so going in and out of a workspace it doesn't move; you and settings bottom left.
// In a workspace the spine is the HUD, so this has no breadcrumb or side tools any more. `folded` (the page moved down,
// D-510): the name fades and the colour cursor stands alone where the folded spine has it, in a square as wide as the
// folded spine at the window's corner, at the same size; no ground, no line, nothing moving but the fade.
import { useAuth } from '../../data/auth'
import '@atem-lab/kit/name.css'
import styles from './Hud.module.css'
import { SettingsButton } from './SettingsButton'
import { ButtonGroup } from '../primitives/ButtonGroup'

export function Hud({ folded = false }: { folded?: boolean }) {
  const { user } = useAuth()

  return (
    <header>
      <span className={styles.markBox} data-folded={folded || undefined}>
        {/* The kit's name (@atem-lab/kit/name.css, D-486): North Star alone (data-bare), in the page's ink
            (data-plain), with the favicon's colour cursor standing still on the baseline (data-cursor="colour"). */}
        <span className={`name ${styles.mark}`} data-of="ns" data-bare="" data-plain="" data-cursor="colour" aria-current="page" aria-label="North Star">
          <span className="of" aria-hidden="true">
            North Star
          </span>
        </span>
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
