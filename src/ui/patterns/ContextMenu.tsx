// The right-click menu (D-193, D-237; its look D-482): a menu (PromptPanel) at the pointer, its paper head saying what
// it's on (`head`, a MenuHead). It floats in the one positioner (Popover, D-482's step 4): `at` is the point in client
// px, `within` the space it stays inside (the canvas: what's seen of it between the docked columns). A press outside,
// the wheel outside or Escape closes it.
import { useRef, type ReactNode, type RefObject } from 'react'
import { useFocusCameFrom } from '../foundation/focus'
import type { PromptEntry } from '../foundation/promptModel'
import { PromptPanel } from './PromptPanel'
import { Popover } from './Popover'
import { Appear } from '../primitives/Appear'
import styles from './ContextMenu.module.css'

// `prompt`, `empty`: for a list that isn't about what's under the pointer (D-281: the cards to bring).
// `more`: items made from what's typed (the canvases' `new canvas "…"`, D-302).
type Props = {
  at: readonly [number, number]
  within?: RefObject<HTMLElement | null>
  items: PromptEntry[]
  what: string
  head?: ReactNode
  line?: boolean
  onClose: () => void
  prompt?: string
  empty?: string
  wide?: boolean
  more?: (typed: string) => PromptEntry[]
  // Takes the keyboard as it opens (true); false for one opened by resting the pointer on its anchor (the spine's
  // canvases, D-496), which mustn't take the keys from whatever has them.
  focus?: boolean
  'data-learn'?: string
}

// `data-learn` names it for the onboarding's lessons (D-315): the right-click menu, the move-to prompt.
export function ContextMenu({ at, within, items, what, head, line, onClose, prompt, empty, wide, more, focus, 'data-learn': learnAs }: Props) {
  const root = useRef<HTMLElement>(null)
  useFocusCameFrom(root)
  return (
    <Popover
      elRef={root}
      place={{ point: at, within }}
      onClose={() => onClose()}
      wheel
      className={styles.menu}
      data-wide={wide || undefined}
      data-learn={learnAs}
      onPointerDown={(e: React.PointerEvent) => e.stopPropagation()}
      onContextMenu={(e: React.MouseEvent) => (e.preventDefault(), e.stopPropagation())}
    >
      <Appear className={styles.cells}>
        <PromptPanel head={head} line={line} items={items} ariaLabel={prompt ? what : `On this ${what}`} prompt={prompt ?? 'find…'} empty={empty} onClose={onClose} more={more} focus={focus} />
      </Appear>
    </Popover>
  )
}
