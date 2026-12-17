// A piece's spine (D-500, docs/specs/piece-spine.md): the coloured column down a framed piece's left edge, holding its
// kind, its name and its tools. At rest: its kind's glyph and its name written up it. Opened (pointed at, tapped, the
// keyboard in it): wider over the contents (they don't move) with its tools under the glyph, one per slot, what doesn't
// fit in `⋯` with its words (O2); the whole name is kept before any tool but the first, which always stays. A lens's
// plane is said by the seam between them (CanvasView's `Bond`, D-503), not here. In edit (E3) the spine turns black, the kind's colour
// moves to its ink, the name is typed where it reads; nothing is drawn outside the piece. Small on the screen (FLAG) it
// thins to a line and the name flies as a flag across the piece's top-left, as wide as the name, never past the piece.
//
// It draws only itself, in screen px: the caller places it at its piece's left edge (the piece's size on the screen
// given), lays the contents right of `spineInset`, and says what each tool does.
import { useLayoutEffect, useRef, useState, type CSSProperties, type FocusEvent, type ReactNode, type RefObject } from 'react'
import { Button } from '../../../ui/primitives/Button'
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
  // Its word: on hover beside the spine, in `⋯`'s list, read out.
  label: string
  icon: ReactNode
  onPress?: (at: SpineAt) => void
  // A pick instead of a press (a lens's plane): on the spine the kit's menu beside it; in a menu (`⋯`, the right-click)
  // one square that turns the menu into this list where it is, with a field to find in once it is long (D-503).
  items?: PromptEntry[]
  // Controls of its own (an unframed table's pages, a timeline's weeks, a documents list's tools): a panel beside the
  // spine, opened by the tool and closed by it, Escape or a press elsewhere.
  panel?: ReactNode
  tone?: 'primary' | 'danger'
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
  // In edit: the name as typed; Enter keeps it and ends edit, Escape puts it back and ends edit, leaving keeps it.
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
// (D-482): every tool a square with its icon over its word, three to a row, deleting last apart; a pick (a lens's
// plane) a square too, which `openPick` turns into its list where the menu was. A tool with a panel of its own opens it
// through `openPanel` (left out without one). `at`: where a prompt it opens hangs.
export function spineEntries(tools: SpineTool[], at: () => SpineAt, openPanel?: (t: SpineTool) => void, openPick?: (t: SpineTool) => void): PromptEntry[] {
  return tools.flatMap((t): PromptEntry[] =>
    t.items
      ? [{ key: t.key, label: t.label, icon: t.icon, quick: true, onSelect: () => (openPick?.(t), 'keep' as const) }]
      : t.panel && !openPanel
        ? []
        : [{ key: t.key, label: t.label, icon: t.icon, quick: t.tone !== 'danger' || undefined, danger: t.tone === 'danger', hint: t.badge || undefined, onSelect: () => (t.panel ? openPanel?.(t) : t.onPress?.(at())) }],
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

// What a press on the spine's tools and name does: their own, never the piece's move or the canvas's pan.
const own = (e: { stopPropagation: () => void }) => e.stopPropagation()

export function PieceSpine({ kind, name, width, height, flag: flies = true, open, editing, tools, onRename, onDone, onCancel, onLeave, nameLabel = 'Piece name', placeholder, nameMax, onKeys, 'data-learn': learnAs }: Props) {
  const flag = flies && small(width, height)
  const shown = !flag && (open || editing)
  const numbered = leadingNumber(name)
  const root = useRef<HTMLDivElement>(null)
  // The tool whose panel is open, and what it hangs from (its button, or the spine when it was in `⋯`).
  const [panel, setPanel] = useState<{ key: string; from: RefObject<HTMLElement | null> } | null>(null)
  // A pick picked in `⋯` (a lens's plane): the same menu shows its list until it closes.
  const [picking, setPicking] = useState<SpineTool | null>(null)
  // The tool under the pointer or the keyboard: its word on paper beside the spine, at its height (D-503).
  const [tip, setTip] = useState<{ label: string; top: number } | null>(null)
  const tipFor = (e: { target: EventTarget }) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button[aria-label]')
    const r = root.current?.getBoundingClientRect()
    if (!b || !r || b.getAttribute('aria-expanded') === 'true') return setTip(null)
    // In the spine's own px (a scaled stage counts its scale in the boxes).
    const scale = r.height / (root.current?.offsetHeight || r.height)
    const br = b.getBoundingClientRect()
    setTip({ label: b.getAttribute('aria-label') ?? '', top: (br.top + br.height / 2 - r.top) / scale })
  }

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
  const room = height - slot - nameLen - FOOT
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
      <div ref={root} className={styles.spine} data-flag data-editing={editing || undefined} style={style}>
        <div className={styles.flag} data-size={width < 100 ? 'xs' : width < 150 ? 'sm' : undefined} style={{ maxWidth: width }} title={name || undefined}>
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
      <Menu key={t.key} icon quiet right label={t.icon} ariaLabel={t.label} head={spineHead(kind, name, t.label)} items={t.items} />
    ) : (
      <Button
        key={t.key}
        icon
        size="md"
        label={t.label}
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
      data-open={shown || undefined}
      data-editing={editing || undefined}
      data-learn={shown ? learnAs : undefined}
      style={style}
      onFocus={() => onKeys?.(true)}
      onBlur={(e: FocusEvent<HTMLDivElement>) => !e.currentTarget.contains(e.relatedTarget as Node | null) && onKeys?.(false)}
    >
      <span className={styles.glyph} aria-hidden>
        {PIECE_GLYPH[kind]}
      </span>
      {!!on.length && (
        <div className={styles.tools} onPointerDown={own} onPointerOver={tipFor} onFocus={tipFor} onPointerLeave={() => setTip(null)} onBlur={() => setTip(null)} onClick={() => setTip(null)}>
          {kept.map(tool)}
          {!!rest.length && (
            <Menu
              icon
              quiet
              right
              label={<PieceMoreIcon />}
              ariaLabel="more"
              head={spineHead(kind, name, picking?.label)}
              items={picking?.items ?? spineEntries(rest, () => beside(null), (t) => openPanel(t, null), setPicking)}
              onClose={() => setPicking(null)}
            />
          )}
        </div>
      )}
      {tip && shown && (
        <span className={styles.tip} style={{ top: tip.top }} aria-hidden>
          <Label face="control">{tip.label}</Label>
        </span>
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
