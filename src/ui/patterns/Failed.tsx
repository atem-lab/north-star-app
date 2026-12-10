// What failed, said one way everywhere (D-466, docs/specs/waiting.md): the red lamp, the words saying why in the
// page's grey, and the one button that puts it right (`try again`, `reload`), with `back to workspaces` when there is
// nowhere else to go. In its place for a part; `page` for a whole page: the words and buttons stand in the middle, on
// the backdrop. It stays until it's put right.
import type { ReactNode } from 'react'
import { Lamp } from '../primitives/Lamp'
import { ButtonGroup } from '../primitives/ButtonGroup'
import styles from './Failed.module.css'

export function Failed({ says, page, children }: { says: string; page?: boolean; children?: ReactNode }) {
  return (
    <div className={styles.failed} data-page={page || undefined} role="alert">
      <p className={styles.says}>
        <Lamp />
        {says}
      </p>
      {children && <ButtonGroup>{children}</ButtonGroup>}
    </div>
  )
}
