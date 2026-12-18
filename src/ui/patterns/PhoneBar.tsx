// The workspaces page's HUD on a phone (D-511): the spine's paper laid along the foot, under the thumb. North Star,
// pressed, opens the menu over the whole screen, no margin round it (new workspace, join, bring one in, settings);
// find and new at its right, your square last. A part (hud.parts.ts): only a phone fetches it.
import { useState } from 'react'
import styles from './PhoneBar.module.css'
import { Mark, type HudActions } from './Hud'
import { SettingsButton, openSettingsAt } from './SettingsButton'
import { ButtonGroup } from '../primitives/ButtonGroup'
import { Button } from '../primitives/Button'
import { Window } from './Window'
import { PromptPanel } from './PromptPanel'
import type { PromptEntry } from '../foundation/promptModel'
import { CodeIcon, FindIcon, FolderIcon, GearIcon, PlusIcon } from '../primitives/hudIcons'

export function PhoneBar({ signedIn, onFind, onNew, onJoin, onFile }: { signedIn: boolean } & HudActions) {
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
