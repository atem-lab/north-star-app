// A piece's spine (D-500, docs/specs/piece-spine.md): the coloured column down a framed piece's left edge, holding its
// kind, its name and its tools. At rest: its kind's glyph and its name written up it. Opened (pointed at, tapped, the
// keyboard in it): wider over the contents (they don't move) with its tools under the glyph, one per slot, what doesn't
// fit in `⋯` with its words (O2); the whole name is kept before any tool but the first, which always stays. A lens's
// plane is said by the seam between them (CanvasView's `Bond`, D-503), not here. In edit (E3) the spine turns black, the kind's colour
// moves to its ink, the name is typed where it reads; nothing is drawn outside the piece. Small on the screen (FLAG) it
// thins to a line and the name flies as a flag across the piece's top-left, as wide as the name, never past the piece.
// The keyboard comes in by its glyph (or the flag), one stop per piece: focused, the spine opens and Tab goes on into
// its tools; the menu key (or ⇧F10) there is the piece's right-click. A tool pointed at or focused says its word on a
// tag beside the spine (the kit's `Cells`), in edit too: every tool acts alike (D-505).
//
// It draws only itself, in screen px: the caller places it at its piece's left edge (the piece's size on the screen
// given), lays the contents right of `spineInset`, and says what each tool does.
import { useLayoutEffect, useRef, useState, type CSSProperties, type FocusEvent, type KeyboardEvent, type ReactNode, type RefObject } from 'react'
import { Button } from '../../../ui/primitives/Button'
import { Cells } from '../../../ui/primitives/Cells'
import { Field } from '../../../ui/primitives/Field'
import { Label } from '../../../ui/primitives/Label'
import { Menu } from '../../../ui/patterns/Menu'
import { MenuHead } from '../../../ui/patterns/MenuHead'
import { TypeBadge } from '../cards/TypeBadge'
import { Popover } from '../../../ui/patterns/Popover'
import { PieceMoreIcon } from '../../../ui/primitives/hudIcons'
import type { PromptEntry } from '../../../ui/foundation/promptModel'
import { PIECE_TONE } from '../../../ui/foundation/pieceTone'
import { PIECE_FLAG } from '../../../ui/foundation/feel'
import { tokenPx } from '../../../styles/cssToken'
import { leadingNumber } from '../../../model/words'
import type { PieceKind } from '../../../data/model'
import { KIND_NAME } from '../../../model/pieces'
import { PIECE_GLYPH } from './glyphs'
import styles from './PieceSpine.module.css'

// A point on the screen beside what was pressed: where a prompt it opens hangs (move to…, where).
export type SpineAt = [number, number]

export type SpineTool = {
  key: string
  // What it does, read out (and said in full where there's room).
  label: string
  // Its short word, when `label` says more (`comments` for `2 conversations inside, something new`): on its square in
  // a menu and on the tag beside the spine.
  word?: string
  icon: ReactNode
  onPress?: (at: SpineAt) => void
  // A pick instead of a press (a lens's plane): on the spine the kit's menu beside it; in a menu (`⋯`, the right-click)
  // one square that turns the menu into this list where it is (the kit's `opens`), with a field to find in once it is
  // long, Escape back to the squares (D-503).
  items?: PromptEntry[]
  // Controls of its own (an unframed table's pages, a timeline's weeks, a documents list's tools): a panel beside the
  // spine, opened by the tool and closed by it, Escape or a press elsewhere.
  panel?: ReactNode
  // Deleting: its glyph red, red when pointed at (D-505: no tool is filled at rest).
  tone?: 'danger'
  // Something it switches that is on now (a link held).
  on?: boolean
  // A count on it (conversations inside), magenta when something's new.
  badge?: number
  fresh?: boolean
  // Shown at rest too, not only opened: something new waiting (D-195's small tab).
  keep?: boolean
  'data-learn'?: string
}

type Props = {
  kind: PieceKind
  name: string
  // The piece's size on the screen (px): how many tools fit, and whether it flies a flag.
  width: number
  height: number
  // Small on the screen it flies a flag (a framed piece); off, it stays a spine (an unframed one has its heading line).
  flag?: boolean
  // Its tools are shown (pointed at, tapped, the keyboard in it). Edit shows them too.
  open?: boolean
  editing?: boolean
  // In order, most used first: what fits stays on the spine, the rest goes into `⋯`.
  tools: SpineTool[]
  // In edit: the name as typed; Enter keeps it and ends edit, Escape ends edit (the caller puts a changed name back, keeps a first one, D-508), leaving keeps it.
  onRename?: (name: string) => void
  onDone?: () => void
  onCancel?: () => void
  onLeave?: () => void
  nameLabel?: string
  placeholder?: string
  nameMax?: number
  // The keyboard came into its tools or left them.
  onKeys?: (on: boolean) => void
  'data-learn'?: string
}

// A piece's tools as a menu's entries (D-503): its `⋯` and its right-click list them alike, with the right-click's look
// (D-482): every tool a square with its icon over its short word, three to a row, deleting last apart; a pick (a lens's
// plane) a square too, which opens its list where the menu was (`head` over it). A tool with a panel of its own opens
// it through `openPanel` (left out without one). `at`: where a prompt it opens hangs.
export function spineEntries(tools: SpineTool[], at: () => SpineAt, head: (t: SpineTool) => ReactNode, openPanel?: (t: SpineTool) => void): PromptEntry[] {
  return tools.flatMap((t): PromptEntry[] =>
    t.items
      ? [{ key: t.key, label: t.word ?? t.label, icon: t.icon, quick: true, onSelect: () => 'keep' as const, opens: { head: head(t), items: t.items } }]
      : t.panel && !openPanel
        ? []
        : [{ key: t.key, label: t.word ?? t.label, icon: t.icon, quick: t.tone !== 'danger' || undefined, danger: t.tone === 'danger', hint: t.badge || undefined, onSelect: () => (t.panel ? openPanel?.(t) : t.onPress?.(at())) }],
  )
}

// What a piece's menu is about, on its paper head: its kind as a badge in its colour, its name.
export const spineHead = (kind: PieceKind, name: string, meta?: string) => <MenuHead mark={<TypeBadge kind={KIND_NAME[kind]} tone={PIECE_TONE[kind]} />} name={name || `untitled ${KIND_NAME[kind]}`} meta={meta} />

// The room kept under the name, in screen px. The glyph's cell on top and each tool's are `cell()` (the CSS's
// `--spine-cell`).
const FOOT = 4
const cell = () => tokenPx('--control') + tokenPx('--space-1')

const small = (width: number, height: number) => width < PIECE_FLAG.w || height < PIECE_FLAG.h

// How far in from the piece's left edge its contents start, in the piece's own px at `zoom`: the spine's width, or the
// flag's line.
export function spineInset(width: number, height: number, zoom: number) {
  return tokenPx(small(width * zoom, height * zoom) ? '--piece-spine-thin' : '--piece-spine') / zoom
}

// The piece's right-click from the keyboard (D-503): the menu key or ⇧F10 on its spine (or Enter on a flag, which has
// no tools), opened under what has the keys as a press there would.
const menuKey = (e: KeyboardEvent<HTMLElement>, enter: boolean) => {
  const asked = e.key === 'ContextMenu' || (e.key === 'F10' && e.shiftKey) || (enter && (e.key === 'Enter' || e.key === ' '))
  if (!asked) return false
  e.preventDefault()
  const at = e.target as HTMLElement
  const r = at.getBoundingClientRect()
  at.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: r.left, clientY: r.bottom }))
  return true
}

// What a press on the spine's tools and name does: their own, never the piece's move or the canvas's pan.
const own = (e: { stopPropagation: () => void }) => e.stopPropagation()

export function PieceSpine({ kind, name, width, height, flag: flies = true, open, editing, tools, onRename, onDone, onCancel, onLeave, nameLabel = 'Piece name', placeholder, nameMax, onKeys, 'data-learn': learnAs }: Props) {
  const flag = flies && small(width, height)
  const shown = !flag && (open || editing)
  const numbered = leadingNumber(name)
  const root = useRef<HTMLDivElement>(null)
  // The tool whose panel is open, and what it hangs from (its button, or the spine when it was in `⋯`).
  const [panel, setPanel] = useState<{ key: string; from: RefObject<HTMLElement | null> } | null>(null)

  // How long the name runs up the spine, measured as drawn, so it is kept whole before the tools are laid out.
  const measure = useRef<HTMLSpanElement>(null)
  const [nameLen, setNameLen] = useState(0)
  useLayoutEffect(() => {
    // Its laid-out length, not its box on the screen: a scaled stage (the lessons' frame) or the canvas mid-zoom would
    // count their scale in it.
    const read = () => measure.current && setNameLen(measure.current.offsetHeight)
    read()
    // Measured in a fallback face until Mona Sans is in, which runs longer: again once it is.
    let live = true
    void document.fonts.ready.then(() => live && read())
    return () => void (live = false)
  }, [name, flag])

  const slot = cell()
  // The glyph's cell, the name, the room under it and the hairline over the tools.
  const room = height - slot - nameLen - FOOT - tokenPx('--line-w')
  const fits = Math.max(0, Math.floor(room / slot))
  const on = shown ? tools : tools.filter((t) => t.keep)
  const all = fits >= on.length
  // What fits keeps a slot for `⋯`; the first tool (focus, or done in edit) always stays, even over the name's end.
  const kept = all ? on : on.slice(0, Math.max(1, fits - 1))
  const rest = all ? [] : on.slice(kept.length)

  // Beside the spine, level with what was pressed.
  const beside = (el: Element | null): SpineAt => {
    const r = (el ?? root.current)?.getBoundingClientRect()
    return r ? [r.right + 6, r.top] : [0, 0]
  }

  const style = { '--kind': PIECE_TONE[kind] } as CSSProperties
  const nameText = name ? (
    numbered ? (
      <>
        <span className={styles.num}>{numbered.num}</span> {numbered.rest}
      </>
    ) : (
      name
    )
  ) : (
    placeholder
  )

  if (flag)
    return (
      <div ref={root} className={styles.spine} data-flag data-editing={editing || undefined} data-ground={editing || undefined} style={style}>
        <div
          className={styles.flag}
          // The keyboard's one stop on a small piece: its right-click by the menu key (D-503).
          tabIndex={0}
          role="button"
          aria-haspopup="menu"
          aria-label={`${KIND_NAME[kind]} ${name}: its menu`.replace('  ', ' ')}
          onMouseDown={(e) => e.preventDefault()}
          // Enter, Space or the menu key: the piece's right-click, here (it has no room for tools).
          onKeyDown={(e) => void menuKey(e, true)} data-size={width < 100 ? 'xs' : width < 150 ? 'sm' : undefined} style={{ maxWidth: width }} title={name || undefined}>
          <span className={styles.glyph} aria-hidden>
            {PIECE_GLYPH[kind]}
          </span>
          <Label face="control" className={styles.flagName}>
            {nameText}
          </Label>
        </div>
      </div>
    )

  const openPanel = (t: SpineTool, el: HTMLElement | null) =>
    setPanel((was) => (was?.key === t.key ? null : { key: t.key, from: { current: el ?? root.current } }))
  const panelOn = panel && on.find((t) => t.key === panel.key && t.panel)
  const tool = (t: SpineTool) =>
    t.items ? (
      <Menu key={t.key} icon quiet right label={t.icon} ariaLabel={t.label} word={t.word} head={spineHead(kind, name, t.word ?? t.label)} items={t.items} />
    ) : (
      <Button
        key={t.key}
        icon
        size="md"
        label={t.label}
        word={t.word}
        tone={t.tone}
        pressed={t.panel ? panel?.key === t.key : t.on}
        badge={t.badge || undefined}
        badgeTone={t.fresh ? 'magenta' : undefined}
        data-learn={t['data-learn']}
        onClick={(e) => (t.panel ? openPanel(t, e.currentTarget) : t.onPress?.(beside(e.currentTarget)))}
      >
        {t.icon}
      </Button>
    )

  return (
    <div
      ref={root}
      className={styles.spine}
      // The menu key or ⇧F10 anywhere on it but the name being typed: the piece's right-click (D-503).
      onKeyDown={(e) => void (!(e.target as HTMLElement).closest('input, textarea') && menuKey(e, false))}
      data-open={shown || undefined}
      data-editing={editing || undefined}
      // In edit it's black in both themes, so it reads dark's colours (D-421's ground, D-513).
      data-ground={editing || undefined}
      data-learn={shown ? learnAs : undefined}
      style={style}
      // Only the keyboard holds it open (D-513): a press focuses a tool too, and the name's field takes the focus in edit,
      // and neither may keep the tools out once the pointer has gone.
      onFocus={(e: FocusEvent<HTMLDivElement>) => {
        const t = e.target as HTMLElement
        if (!t.closest('input, textarea') && t.matches(':focus-visible')) onKeys?.(true)
      }}
      onBlur={(e: FocusEvent<HTMLDivElement>) => !e.currentTarget.contains(e.relatedTarget as Node | null) && onKeys?.(false)}
    >
      <span
        className={styles.glyph}
        // The keyboard's way in (D-503): one stop per piece; focused, the spine opens and Tab goes on into its tools.
        // A press doesn't take focus (it would hold the spine open after the pointer leaves).
        tabIndex={0}
        role="button"
        aria-label={`${KIND_NAME[kind]} ${name}: its tools`.replace('  ', ' ')}
        onMouseDown={(e) => e.preventDefault()}
        // Enter or Space: into its first tool (the menu key is the whole spine's, below).
        onKeyDown={(e) => {
          if (e.key !== 'Enter' && e.key !== ' ') return
          e.preventDefault()
          root.current?.querySelector<HTMLElement>('[data-cell]')?.focus()
        }}
      >
        {PIECE_GLYPH[kind]}
      </span>
      {!!on.length && (
        <Cells label="tools" className={styles.tools} onPointerDown={own}>
          {kept.map(tool)}
          {!!rest.length && (
            <Menu
              icon
              quiet
              right
              label={<PieceMoreIcon />}
              ariaLabel="more"
              head={spineHead(kind, name)}
              items={spineEntries(
                rest,
                () => beside(null),
                (t) => spineHead(kind, name, t.word ?? t.label),
                (t) => openPanel(t, null),
              )}
            />
          )}
        </Cells>
      )}
      {panelOn && (
        <Popover anchor={panel.from} place={{ side: 'right' }} onClose={(refocus) => (setPanel(null), refocus && panel.from.current?.focus())} aria-label={panelOn.label} role="group" framed>
          {panelOn.panel}
        </Popover>
      )}
      <div className={styles.name}>
        {editing && onRename ? (
          <span className={styles.nameBox} onPointerDown={own}>
            <Field
              label={nameLabel}
              look="plain"
              orient="up"
              className={styles.nameField}
              value={name}
              placeholder={placeholder}
              onChange={onRename}
              onEnter={() => onDone?.()}
              onEscape={() => onCancel?.()}
              onBlur={() => onLeave?.()}
              maxLength={nameMax}
            />
          </span>
        ) : (
          <Label face="control" className={styles.nameText} title={name || undefined}>
            {nameText}
          </Label>
        )}
      </div>
      <span ref={measure} className={styles.measure} aria-hidden>
        {name || placeholder}
      </span>
    </div>
  )
}
