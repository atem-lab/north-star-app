// A dropdown menu (D-053): a trigger, the one dropdown trigger (D-344), opening a menu (PromptPanel, D-222) under it,
// above it (`up`) or beside it (`right`), in the one positioner (Popover, D-482's step 4: over everything, a docked
// column too). Tick rows keep it open; anything else runs and closes it. Escape closes it and gives focus back to the
// trigger, a press outside closes it. `hud` only sizes the trigger as the HUD's tools. A glyph trigger in a group of rows
// (ButtonGroup `rows`, D-496) is the row Button draws there: its glyph, its `word` after it, the whole width; in a
// column of `Cells` (D-503) it is Button's cell, the column's width, its word said beside the column.
import { AnimatePresence } from 'motion/react'
import { useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Popover } from './Popover'
import { Appear } from '../primitives/Appear'
import type { PromptEntry } from '../foundation/promptModel'
import { PromptPanel } from './PromptPanel'
import styles from './Menu.module.css'
import buttonStyles from '../primitives/Button.module.css'
import { InCells, InRows, InSay } from '../primitives/rows'

type Props = {
  // Its word in a group of rows (D-496), after its glyph.
  word?: string
  // What the trigger says, e.g. "show" or "+".
  label: ReactNode
  // Faint text after the label, e.g. "5/5" or "any".
  summary?: ReactNode
  items: PromptEntry[]
  // Open above the trigger (for the bottom toolbar).
  up?: boolean
  // Open to the right of the trigger, its top level with it (the side nav, D-176).
  right?: boolean
  // Right-align the panel with the trigger.
  alignEnd?: boolean
  // A filled, prominent trigger (the create button).
  primary?: boolean
  // An unframed icon trigger like the settings gear, its glyph magenta (the side nav's `+`, D-178).
  icon?: boolean
  // That icon grey like the side nav's fit, not magenta (go to, D-196).
  quiet?: boolean
  // That icon in the HUD: sized with the HUD's tools, which Settings → display sets (D-348).
  hud?: boolean
  // Plain text, `lanes none ▾`, no frame or fill: in a console or a dock, beside its bracketed actions and the link
  // dropdown (a Select), which it looks like (D-289).
  plain?: boolean
  // A filter that's narrowing what you see: the trigger stays lit.
  active?: boolean
  ariaLabel: string
  empty?: string
  // What the field to find in says before anything is typed (a long list's).
  prompt?: string
  // What it's about, on paper over it (MenuHead, D-482).
  head?: ReactNode
  // The onboarding's names (D-315) for the trigger and the open panel, and what hears it open.
  'data-learn'?: string
  panelLearn?: { 'data-learn': string }
  onOpen?: () => void
  // It closed (D-406: who owns an Escape layer under it, people here's follow, waits while it's open).
  onClose?: () => void
}

export function Menu({ word, label, summary, items, up, right, alignEnd, primary, icon, quiet, hud, plain, active, ariaLabel, empty, prompt, head, 'data-learn': learnAs, panelLearn, onOpen, onClose }: Props) {
  const [open, setOpen] = useState(false)
  const said = useRef({ onOpen, onClose, was: false })
  said.current = { ...said.current, onOpen, onClose }
  useEffect(() => {
    const s = said.current
    if (open) s.onOpen?.()
    else if (s.was) s.onClose?.()
    s.was = open
  }, [open])
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const id = useId()
  const row = useContext(InRows) && !!icon
  const cell = useContext(InCells) && !!icon
  const tagged = useContext(InSay) && !!icon && !row
  const says = cell || tagged

  const close = (refocus = true) => {
    setOpen(false)
    if (refocus) trigger.current?.focus()
  }

  const panel = useRef<HTMLElement>(null)

  const menu = (
    <AnimatePresence>
      {open && (
        <Popover
          key="menu"
          elRef={panel}
          anchor={trigger}
          place={{ side: right ? 'right' : up ? 'above' : 'below', end: alignEnd }}
          onClose={close}
          className={styles.panel}
          {...panelLearn}
        >
          <Appear className={styles.cells}>
            <PromptPanel id={id} head={head} items={items} ariaLabel={ariaLabel} empty={empty} prompt={prompt} onClose={close} />
          </Appear>
        </Popover>
      )}
    </AnimatePresence>
  )

  return (
    <div ref={root} className={styles.root}>
      <button
        ref={trigger}
        className={row || cell ? buttonStyles.button : icon ? styles.icon : primary ? styles.primary : plain ? styles.plain : styles.trigger}
        data-row={row || undefined}
        data-cell={cell || undefined}
        data-say={says ? (word ?? ariaLabel) : undefined}
        data-size={row || cell ? 'md' : undefined}
        aria-haspopup="menu"
        aria-expanded={open}
        data-active={active || undefined}
        data-on={(icon && !quiet && open) || undefined}
        data-icon={icon || undefined}
        data-quiet={quiet || undefined}
        data-hud={(icon && hud) || undefined}
        aria-controls={open ? id : undefined}
        aria-label={ariaLabel}
        // A glyph alone says what it opens when pointed at, as a Button's does (D-508).
        title={icon && !row && !says ? ariaLabel : undefined}
        data-learn={learnAs}
        onClick={() => (open ? close(false) : setOpen(true))}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' && !open) (e.preventDefault(), setOpen(true))
        }}
      >
        {row || cell ? label : <span className={styles.label}>{label}</span>}
        {row && <span data-word>{word ?? ariaLabel}</span>}
        {summary !== undefined && <span className={styles.summary}>{summary}</span>}
        {!primary && !icon && (
          <span className={styles.caret} aria-hidden>
            ▾
          </span>
        )}
      </button>
      {menu}
    </div>
  )
}
