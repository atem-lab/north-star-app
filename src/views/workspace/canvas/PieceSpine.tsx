// A piece's spine (D-500, docs/specs/piece-spine.md): the coloured column down a framed piece's left edge, holding its
// kind, its name and its tools. At rest: its kind's glyph and its name written up it. Opened (pointed at, tapped, the
// keyboard in it): wider over the contents (they don't move) with its tools under the glyph, one per slot, what doesn't
// fit in `⋯` with its words (O2); the whole name is kept before any tool, one tool always stays. A lens on a plane wears
// the plane's number on top, `⇆ 01`, in that plane's colour (L0). In edit (E3) the spine turns black, the kind's colour
// moves to its ink, the name is typed where it reads; nothing is drawn outside the piece. Small on the screen (FLAG) it
// thins to a line and the name flies as a flag across the piece's top-left, as wide as the name, never past the piece.
//
// It draws only itself: the caller places it at its piece's left edge (screen px, the piece's height and width on the
// screen given), lays the contents right of `--piece-spine`, and says what each tool does.
import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Button } from '../../../ui/primitives/Button'
import { Field } from '../../../ui/primitives/Field'
import { Label } from '../../../ui/primitives/Label'
import { Menu } from '../../../ui/patterns/Menu'
import { MoreIcon } from '../../../ui/primitives/hudIcons'
import { PIECE_TONE } from '../../../ui/foundation/pieceTone'
import { PIECE_FLAG } from '../../../ui/foundation/feel'
import { tokenPx } from '../../../styles/cssToken'
import { leadingNumber } from '../../../model/words'
import type { PieceKind } from '../../../data/model'
import { PIECE_GLYPH } from './glyphs'
import styles from './PieceSpine.module.css'

export type SpineTool = {
  key: string
  // Its word: on hover beside the spine, in `⋯`'s list, read out.
  label: string
  icon: ReactNode
  onPress: () => void
  tone?: 'primary' | 'danger'
  // Something it switches that is on now (a link held).
  on?: boolean
  'data-learn'?: string
}

type Props = {
  kind: PieceKind
  name: string
  // The piece's size on the screen (px): how many tools fit, and whether it flies a flag.
  width: number
  height: number
  // Its tools are shown (pointed at, tapped, the keyboard in it). Edit shows them too.
  open?: boolean
  editing?: boolean
  // The plane a lens is stuck to: its number or first letters, and its colour.
  link?: { label: string; tone: string }
  // In order, most used first: what fits stays on the spine, the rest goes into `⋯`.
  tools: SpineTool[]
  // In edit: the name as typed, and how edit ends (Enter, Escape).
  onRename?: (name: string) => void
  onDone?: () => void
  nameMax?: number
}

// The glyph's cell on top and the room kept under the name, in screen px.
const HEAD = 30
const FOOT = 4

export function PieceSpine({ kind, name, width, height, open, editing, link, tools, onRename, onDone, nameMax }: Props) {
  const flag = width < PIECE_FLAG.w || height < PIECE_FLAG.h
  const shown = !flag && (open || editing)
  const numbered = leadingNumber(name)

  // How long the name runs up the spine, measured as drawn, so it is kept whole before the tools are laid out.
  const measure = useRef<HTMLSpanElement>(null)
  const [nameLen, setNameLen] = useState(0)
  useLayoutEffect(() => {
    const read = () => measure.current && setNameLen(measure.current.getBoundingClientRect().height)
    read()
    // Measured in a fallback face until Mona Sans is in, which runs longer: again once it is.
    let live = true
    void document.fonts.ready.then(() => live && read())
    return () => void (live = false)
  }, [name, flag])

  const slot = tokenPx('--control')
  const room = height - HEAD - (link ? slot : 0) - nameLen - FOOT
  const fits = Math.max(0, Math.floor(room / slot))
  const all = fits >= tools.length
  const kept = all ? tools : tools.slice(0, Math.max(1, fits - 1))
  const rest = all ? [] : tools.slice(kept.length)

  const style = { '--kind': PIECE_TONE[kind], ...(link && { '--host': link.tone }) } as CSSProperties
  const nameText = numbered ? (
    <>
      <span className={styles.num}>{numbered.num}</span> {numbered.rest}
    </>
  ) : (
    name
  )

  if (flag)
    return (
      <div className={styles.spine} data-flag data-editing={editing || undefined} style={style}>
        <div className={styles.flag} data-size={width < 100 ? 'xs' : width < 150 ? 'sm' : undefined} style={{ maxWidth: width }}>
          {link && <span className={styles.flagHost}>⇆ {link.label}</span>}
          <span className={styles.glyph} aria-hidden>
            {PIECE_GLYPH[kind]}
          </span>
          <Label face="control" className={styles.flagName}>
            {nameText}
          </Label>
        </div>
      </div>
    )

  return (
    <div className={styles.spine} data-open={shown || undefined} data-editing={editing || undefined} style={style}>
      {link && (
        <span className={styles.host} title={`linked to ${link.label}`}>
          ⇆ {link.label}
        </span>
      )}
      <span className={styles.glyph} aria-hidden>
        {PIECE_GLYPH[kind]}
      </span>
      {shown && (
        <div className={styles.tools}>
          {kept.map((t) => (
            <Button key={t.key} icon size="md" label={t.label} tone={t.tone} pressed={t.on} onClick={t.onPress} data-learn={t['data-learn']}>
              {t.icon}
            </Button>
          ))}
          {!!rest.length && (
            <Menu
              icon
              quiet
              right
              label={<MoreIcon />}
              ariaLabel="more"
              items={rest.map((t) => ({ key: t.key, label: t.label, glyph: t.icon, danger: t.tone === 'danger', onSelect: () => t.onPress() }))}
            />
          )}
        </div>
      )}
      <div className={styles.name}>
        {editing && onRename ? (
          <Field label="Piece name" look="plain" orient="up" className={styles.nameField} value={name} onChange={onRename} onEnter={() => onDone?.()} onEscape={() => onDone?.()} maxLength={nameMax} autoFocus />
        ) : (
          <Label face="control" className={styles.nameText} title={name}>
            {nameText}
          </Label>
        )}
      </div>
      <span ref={measure} className={styles.measure} aria-hidden>
        {name}
      </span>
    </div>
  )
}
