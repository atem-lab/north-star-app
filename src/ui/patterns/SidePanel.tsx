// The right panel (D-219): one look for every panel that opens on the right, whatever fills it. A terminal column flush
// with the screen's right edge (EdgeColumn, D-359); the things you opened share it by tabs (D-516). Its head
// (PanelHead: the kind in its colour, tools, `×`), the title under it, then only the sections that hold something, each
// under its name in plain words (D-516); what is empty is one `Add` row at the end. Actions at the foot, joined (D-344). The main screen drawing back uncovers it as it opens and covers
// it again as it closes (D-395): wrap it in <AnimatePresence>.
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import styles from './SidePanel.module.css'
import { Button } from '../primitives/Button'
import { DragLine } from '../primitives/DragLine'
import { Label } from '../primitives/Label'
import { EdgeColumn } from './EdgeColumn'
import { PanelHead } from './PanelHead'
import { RightTabs } from './RightTabs'
import { clearOpened, closeOpened, useBehind, useOpened } from '../foundation/rightColumn'
import { useIsPresent } from 'motion/react'
import { dragPanelWidth, keepPanelWidth } from './panelWidth'

type Props = {
  // What it shows, in words (`problem`), and that kind's colour.
  kind: string
  tone?: string
  title: ReactNode
  // Under the title, before the sections: the one thing about it that is always there to set (a card's status).
  under?: ReactNode
  label: string
  // Which thing it is (an id), its name on the right column's tabs (D-516), and what opens it again from there once
  // another has taken its place; without that it goes with its panel.
  of?: string
  name?: string
  reopen?: () => void
  // The `×` and Escape (on the one Escape stack, D-359: a menu or a thread over it closes first).
  onClose: () => void
  // Actions at its foot (PanelAction), joined; a danger one goes to the far right.
  actions?: ReactNode
  // Its width when it isn't the right panels' own (a task's inside the tasks side view, D-300: narrower, or all of it):
  // that one isn't dragged.
  width?: number
  // More along the top, before the `×`, joined with it (that side view's `full`, `‹ back`).
  tools?: ReactNode
  children?: ReactNode
}

// On the docked column (EdgeColumn, D-359): fixed right, full height, under the sheet, Escape; this is what's in it.
export function SidePanel({ kind, tone, title, under, label, of, name, reopen, onClose, actions, width, tools, children }: Props) {
  // Where its right edge is on the screen, read as a drag starts (what's beside it can move it).
  const edge = useRef(0)
  const id = of ?? label
  // Read, never `usePresence()`: that one makes the leaving wait for a `safeToRemove` this never calls, so a closed panel
  // stayed for good, keeping Escape and the sheet (2026-12-03). EdgeColumn is what says when it may go.
  const present = useIsPresent()
  // The Add row's place, where empty sections put what makes them.
  const [adds, setAdds] = useState<HTMLElement | null>(null)
  useOpened({ id, kind, name: name ?? label, open: reopen }, present)
  // Escape lets go of everything opened; its own `×` only of this one, the one before coming forward.
  const letGo = () => {
    onClose()
    clearOpened(id)
  }
  return (
    <EdgeColumn
      width={width ?? 'min(var(--panel-width, var(--panel-w)), 100vw)'}
      behind={useBehind(id)}
      label={label}
      onClose={letGo}
      data-learn="card-panel"
      style={{ ['--tone' as string]: tone ?? 'var(--accent-magenta)' }}
    >
      {width === undefined && (
        <DragLine
          at="left"
          label="The panel's width"
          onStart={(e) => (edge.current = e.currentTarget.parentElement?.getBoundingClientRect().right ?? window.innerWidth)}
          onDrag={(e) => dragPanelWidth(edge.current, e.clientX)}
          onEnd={keepPanelWidth}
        />
      )}
      <RightTabs />
      <PanelHead className={tone ? styles.toned : undefined} kind={kind} tools={tools} onClose={() => closeOpened(id, onClose)} />
      <div className={[styles.title, tone ? styles.toned : ''].filter(Boolean).join(' ')}>{title}</div>
      <div className={styles.body}>
        {under && <div className={styles.under}>{under}</div>}
        <Adds.Provider value={adds}>{children}</Adds.Provider>
        <section className={styles.adds}>
          <Label face="control">Add</Label>
          <div ref={setAdds} className={styles.addList} />
        </section>
      </div>
      {actions && <footer className={styles.foot}>{actions}</footer>}
    </EdgeColumn>
  )
}

const Adds = createContext<HTMLElement | null>(null)

// One `+ word` in the panel's Add row, from wherever in the panel what it adds belongs.
export function PanelAdd({ label, onClick }: { label: string; onClick: () => void }) {
  const host = useContext(Adds)
  return host && createPortal(<AddButton label={label} onClick={onClick} />, host)
}

const AddButton = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <Button onClick={onClick}>
    <span className={styles.plus}>+ </span>
    {label}
  </Button>
)

// A section under its name, a count after it and what adds to it at the line's right end (`+ tag`). With nothing in it
// it isn't drawn: what adds to it is in the panel's Add row, and pressed there the section comes into view.
// `data-learn`: its name for the onboarding's lessons (D-315).
type SectionProps = { name: ReactNode; count?: ReactNode; add?: { label: string; onClick: () => void }; empty?: boolean; children?: ReactNode; 'data-learn'?: string }

export function PanelSection({ name, count, add, empty, children, 'data-learn': learnAs }: SectionProps) {
  const el = useRef<HTMLElement>(null)
  const asked = useRef(false)
  useEffect(() => {
    if (empty || !asked.current) return
    asked.current = false
    el.current?.scrollIntoView({ block: 'nearest' })
  }, [empty])
  if (empty)
    return add ? (
      <PanelAdd
        label={add.label}
        onClick={() => {
          asked.current = true
          add.onClick()
        }}
      />
    ) : null
  return (
    <section ref={el} className={styles.section} data-learn={learnAs}>
      <header className={styles.name}>
        <Label as="h3" face="control">
          {name}
        </Label>
        {count !== undefined && <span className={styles.count}>{count}</span>}
        {add && <AddButton {...add} />}
      </header>
      {children}
    </section>
  )
}

// An action at the panel's foot; `danger` turns magenta on hover and sits in the far right corner.
export function PanelAction({ label, title, danger, onClick }: { label: string; title?: string; danger?: boolean; onClick: () => void }) {
  return (
    <Button className={styles.action} tone={danger ? 'danger' : undefined} title={title} onClick={onClick}>
      {label}
    </Button>
  )
}
