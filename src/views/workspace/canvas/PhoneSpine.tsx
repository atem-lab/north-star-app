// A workspace on a phone (D-511): the spine's paper laid along the foot. North Star's cursor and the workspace's name
// (pressed, the spine opened over the whole screen above the bar: where you are and the canvases, the pages, who's
// here, settings), what you do here as glyphs, your square. No rail: the canvas takes the whole width. A part
// (spine.parts.ts): only a phone fetches it.
import { useState } from 'react'
import { SettingsButton } from '../../../ui/patterns/SettingsButton'
import { Window } from '../../../ui/patterns/Window'
import { Button } from '../../../ui/primitives/Button'
import { ButtonGroup } from '../../../ui/primitives/ButtonGroup'
import { Column, type SpineProps } from './Spine'
import spine from './Spine.module.css'
import styles from './PhoneSpine.module.css'

export function PhoneSpine(props: SpineProps) {
  const { name, actions, settings, settingsBadge } = props
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  return (
    <>
      <nav className={styles.bar} aria-label="Workspace" data-phone-bar="">
        <Button size="lg" className={styles.barHome} dot={!!settingsBadge} onClick={() => setOpen(true)} aria-haspopup="dialog" aria-expanded={open} label="the workspace’s menu">
          <span className={`name ${spine.mark} ${styles.barCursor}`} data-of="ns" data-bare="" data-plain="" data-cursor="colour" aria-hidden="true">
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
