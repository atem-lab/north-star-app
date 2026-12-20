// The prompt's list (D-222): heads and rows (PromptRow); what you do most (`quick`) side by side in a row of squares at
// its top and deleting apart at its foot (D-482, `layMenu` puts them there), what's picked given from outside (usePromptNav), kept in view
// as the keys move it (only the list scrolls, never the page). A press on it never takes focus from the `>` line. The
// menus' panel (PromptPanel) is the `>` line over this; the finder and the guide hold it in their own shells.
import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { PromptHead, PromptRow } from '../primitives/PromptRow'
import { isHeading, pickable, squareGroups, squares, type How, type PromptEntry, type PromptItem } from '../foundation/promptModel'
import styles from './PromptList.module.css'

type Props = {
  entries: PromptEntry[]
  picked: string | null
  // What's typed: lit in the labels.
  q: string
  hitTone?: 'narrow' | 'found'
  // `listbox` for a Select's options, else a menu.
  role?: 'listbox' | 'menu'
  label: string
  id?: string
  // Said when there's nothing to show (nothing typed: `empty`; typed: `no match`).
  empty?: ReactNode
  onPick: (item: PromptItem, how: How) => void
  onPoint: (key: string) => void
  // Each row's id, for the `>` line's aria-activedescendant.
  idOf: (key: string) => string
  // A double-click on a row.
  onConfirm?: (item: PromptItem) => void
  className?: string
}

export function PromptList({ entries, picked, q, hitTone, role = 'menu', label, id, empty, onPick, onPoint, idOf, onConfirm, className }: Props) {
  const box = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    // What scrolls: the list, or what holds it (the finder sizes its own box round it).
    let list: HTMLElement | null = box.current
    while (list && list.scrollHeight <= list.clientHeight && list.parentElement) list = list.parentElement.closest<HTMLElement>('[data-scrolls]') ?? null
    const row = picked ? box.current?.querySelector<HTMLElement>(`[data-key="${CSS.escape(picked)}"]`) : null
    if (!list || !row) return
    // In the list's own px: a scaled stage (a lesson's demo) draws rects bigger than scrollTop counts.
    const frame = list.getBoundingClientRect()
    const scale = list.offsetHeight ? frame.height / list.offsetHeight : 1
    const top = (row.getBoundingClientRect().top - frame.top) / scale + list.scrollTop
    if (top < list.scrollTop) list.scrollTop = top
    else if (top + row.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = top + row.offsetHeight - list.clientHeight
  }, [picked])
  const rowRole = role === 'listbox' ? 'option' : 'menuitem'
  const row = (e: PromptItem) => (
    <PromptRow key={e.key} id={idOf(e.key)} item={e} picked={e.key === picked} q={q} hitTone={hitTone} role={rowRole} onPick={onPick} onPoint={onPoint} onConfirm={onConfirm} />
  )
  // Laid out only when nothing is typed: found rows are one list.
  const items = q ? [] : pickable(entries)
  const quick = q ? [] : squares(entries)
  const danger = items.filter((e) => e.danger)
  const rest = entries.filter((e) => isHeading(e) || !(quick.includes(e) || danger.includes(e)))
  return (
    <div
      ref={box}
      id={id}
      className={[styles.list, className].filter(Boolean).join(' ')}
      role={role}
      aria-label={label}
      onMouseDown={(e) => e.preventDefault()}
    >
      {pickable(entries).length === 0 && <p className={styles.empty}>{q ? 'no match' : (empty ?? 'Nothing here yet')}</p>}
      {squareGroups(quick).map((g) =>
        g.name === undefined ? (
          <div key="quick" className={styles.quick} role="none">
            {g.items.map(row)}
          </div>
        ) : (
          // Under its group's name (D-530: a bundle), three to a row whatever their number, so each group lines up.
          <div key={`g:${g.name}`} role="none">
            <PromptHead head={{ key: `g:${g.name}`, heading: g.name, count: g.items.length }} />
            <div className={styles.quick} data-grouped role="none">
              {g.items.map(row)}
            </div>
          </div>
        ),
      )}
      {rest.map((e) => (isHeading(e) ? <PromptHead key={e.key} head={e} /> : row(e)))}
      {danger.length > 0 && (
        <div className={styles.danger} role="none">
          {danger.map(row)}
        </div>
      )}
    </div>
  )
}
