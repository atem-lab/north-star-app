// A menu's panel (D-222; its look D-482, docs/specs/overlays.md §3): a paper head saying what it's about (`head`), a
// field to find in when the list is long (FIND_FROM rows, or `more` makes items from what's typed), what you do most
// side by side, the rest as rows, deleting apart at the foot. Typing narrows it (matches lit, a letter puts its item
// first); the keys move what's picked while focus stays in the field (or the panel, with no field), Enter picks it (the
// first row until you move), a tick row keeps it open, anything else runs and closes it. An item that `opens` a list
// of its own turns the panel into it where it is (D-503), the keys and the field going with it; Escape goes back. No
// count, no keys (D-344).
// The menus are built on it: Menu (a trigger's), ContextMenu (at the pointer), InPlaceMenu (laid in the page).
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { PromptField } from '../primitives/PromptField'
import { PromptList } from './PromptList'
import { layMenu, narrow, pickable as pickables, type How, type PromptEntry, type PromptItem } from '../foundation/promptModel'
import { usePromptNav } from '../foundation/usePromptNav'
import { FIND_FROM } from '../foundation/feel'
import { FindIcon } from '../primitives/hudIcons'

import styles from './PromptPanel.module.css'

type Props = {
  items: PromptEntry[]
  ariaLabel: string
  // Said when there's nothing to pick.
  empty?: ReactNode
  // What the field to find in says before anything is typed.
  prompt?: string
  // Over it all, on paper: what it's about (MenuHead: a card's badge and name, a workspace's colour and name).
  head?: ReactNode
  // Closes it; `refocus`: give focus back to what opened it.
  onClose: (refocus?: boolean) => void
  // The list's id (a trigger's aria-controls).
  id?: string
  // Items made from what's typed, after what it finds (the card picker's `new idea "…"`).
  more?: (typed: string) => PromptEntry[]
  // `listbox` for a Select's options.
  role?: 'listbox' | 'menu'
  // The row picked at first (a Select's value), else the first.
  start?: string
  hitTone?: 'narrow' | 'found'
  // On the field's right (a scope, a switch).
  tools?: ReactNode
  // The field to find in: by default only for a long list or one that makes items from what's typed; `false` never,
  // `true` always. Without it the panel holds the keys, a letter jumps to a row.
  line?: boolean
  // Takes the keyboard as it opens (a menu asked for); false for one that lies in the page beside something else
  // that has it (the agent's page: its chats beside the prompt, D-424).
  focus?: boolean
  className?: string
}

export function PromptPanel(props: Props) {
  // The list an item opened (D-503), shown in this one's place until Escape; a new panel each way, so what's typed and
  // what's picked start afresh, and the keys go to it.
  const [inner, setInner] = useState<PromptItem | null>(null)
  const opened = inner?.opens
  const back = () => setInner(null)
  return opened ? (
    <List key={`opens-${inner.key}`} {...props} items={opened.items} head={opened.head ?? props.head} more={undefined} start={undefined} focus onBack={back} />
  ) : (
    <List key="own" {...props} focus={props.focus ?? true} onOpen={setInner} />
  )
}

function List({ items, ariaLabel, empty, prompt = 'find…', head, onClose, id, more, role, start, hitTone, tools, line: wanted, focus = true, className, onOpen, onBack }: Props & { onOpen?: (item: PromptItem) => void; onBack?: () => void }) {
  const [query, setQuery] = useState('')
  const own = useId()
  const listId = id ?? own
  const field = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null)
  const root = useRef<HTMLDivElement>(null)
  const shown = useMemo(() => layMenu(narrow(items, query, more), query), [items, query, more])
  const line = (wanted ?? (!!more || pickables(items).length >= FIND_FROM)) && (items.length > 0 || !!more)

  const pick = (item: PromptItem, how: How) => {
    if (item.opens && onOpen) return onOpen(item)
    const kept = item.onSelect(how) === 'keep'
    if (item.checked === undefined && !kept) onClose()
  }
  // Escape in a list an item opened goes back to where it was; Tab still lets focus go on.
  const close = (refocus?: boolean) => (onBack && refocus ? onBack() : onClose(refocus))
  const nav = usePromptNav(shown, { onPick: pick, onClose: close, start, letters: !line })
  const idOf = (key: string) => `${listId}-${key}`

  useEffect(() => {
    if (!focus) return
    const raf = requestAnimationFrame(() => (field.current ?? root.current)?.focus())
    return () => cancelAnimationFrame(raf)
    // As it opens, and when it's asked to take the keys later (a menu shown by resting on it, then pressed, D-496).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus])

  return (
    <div
      ref={root}
      className={[styles.panel, className].filter(Boolean).join(' ')}
      tabIndex={line ? undefined : -1}
      // A list an item opened keeps its Escape, field or not: it goes back, not shut (the menu's layer would close it).
      data-own-escape={line && !onBack ? undefined : ''}
      aria-activedescendant={!line && nav.picked ? idOf(nav.picked) : undefined}
      // Keys stay in it: the canvas's own shortcuts (Delete, 0, ⌘Z) don't fire.
      onKeyDown={(e) => {
        e.stopPropagation()
        if (!line) nav.onKeyDown(e)
      }}
    >
      {head !== undefined && <div className={styles.head}>{head}</div>}
      {line && (
        <PromptField
          sign={<FindIcon />}
          ref={field}
          framed
          className={styles.line}
          value={query}
          onChange={(v) => (setQuery(v), nav.setPicked(null))}
          onSubmit={() => {}}
          onKeyDown={nav.onKeyDown}
          label={`${ariaLabel}: type to find`}
          placeholder={prompt}
          controls={listId}
          active={nav.picked ? idOf(nav.picked) : undefined}
        >
          {tools && <span className={styles.tools}>{tools}</span>}
        </PromptField>
      )}
      <PromptList
        id={listId}
        entries={shown}
        picked={nav.picked}
        q={query.trim()}
        hitTone={hitTone}
        role={role}
        label={ariaLabel}
        empty={empty}
        onPick={pick}
        onPoint={nav.setPicked}
        idOf={idOf}
      />
    </div>
  )
}
