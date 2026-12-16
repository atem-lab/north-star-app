// The settings gear in the bottom-left corner, under your square (D-175): a HUD tool (Button `icon`, `md`), cyan while settings are
// open like the threads tool above it, a cyan count of people waiting to join (D-062). While
// Settings' window is fetched it works (`working`), a failed fetch its red ring (`ended`, D-453); `onAhead` when the
// pointer or the keyboard comes to it, so the window is asked for before the press (D-491).
import type { Ended } from '../foundation/ended'
import { Button } from '../primitives/Button'
import { GearIcon } from '../primitives/hudIcons'
import styles from './SettingsTool.module.css'

export function SettingsTool({ open, waiting = 0, working, ended, onAhead, onClick }: { open: boolean; waiting?: number; working?: boolean; ended?: Ended; onAhead?: () => void; onClick: () => void }) {
  return (
    <Button icon size="md"
      word="Settings"
      className={styles.gear}
      pressed={open}
      badge={waiting}
      badgeTone="cyan"
      working={working}
      ended={ended}
      onPointerEnter={onAhead}
      onFocus={onAhead}
      onClick={onClick}
      aria-haspopup="dialog"
      label={`Settings${waiting > 0 ? `, ${waiting} waiting` : ''}`}
    >
      <GearIcon />
    </Button>
  )
}
