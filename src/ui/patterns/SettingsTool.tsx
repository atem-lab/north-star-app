// The settings gear in the bottom-left corner, under your square (D-175): a HUD tool (Button `icon`, `md`), cyan while settings are
// open like the threads tool above it, a cyan count of people waiting to join (D-062); it turns on hover.
import { Button } from '../primitives/Button'
import { GearIcon } from '../primitives/hudIcons'
import styles from './SettingsTool.module.css'

export function SettingsTool({ open, waiting = 0, onClick }: { open: boolean; waiting?: number; onClick: () => void }) {
  return (
    <Button icon size="md"
      className={styles.gear}
      pressed={open}
      badge={waiting}
      badgeTone="cyan"
      onClick={onClick}
      aria-haspopup="dialog"
      label={`Settings${waiting > 0 ? `, ${waiting} waiting` : ''}`}
    >
      <GearIcon />
    </Button>
  )
}
