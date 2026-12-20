// The one button (D-326, the kit; its look D-477 "Çizgi", docs/specs/controls.md). atem-lab.com's: square, heavy wide
// capitals, nothing behind it at rest; a rule under its words drawn in when pointed at, kept while it's on, running while
// it works. What kind it is shows in its ink and, for the one that goes, its fill. No brackets, no key after it (keys are
// in its title and taught by onboarding).
//
// There is one button, and everything below can be asked of it at any size: no size has a look or a part of its own.
// - `size`: `sm` (the default, 24 px: rows, bars, docks, panels), `md` (30 px: the HUD's tools, a place's head), `lg`
//   (48 px: the page's, the landing's ways in). A size is only its numbers.
// - `tone`: main is a row's strong one (a dock's `unfocus`) in a lined box, primary the one that goes (a paper block on
//   dark, black on light, cyan when pointed at: save, add, make, apply, sign in; at most one on a surface, never a glyph
//   alone, D-508), danger red ink (`--danger`, D-482), hazard the solid red one where deleting is the point (the hazard
//   confirm).
// - `working`: it is doing what it was pressed for (D-453, docs/specs/waiting.md): its rule runs in colour, its word
//   stays as it was (never "saving…"), and it takes no second press. `ended` is how that went: the rule green (`well`,
//   which the caller takes away after a moment) or red (`ill`, which stays until the person acts; say why in words
//   beside it).
// - `pressed` makes it a switch: a dotted rule under its word while `false`, a solid one while `true`; leave it unset
//   on an action, which gets none.
// - `icon`: a glyph alone in a square (wider when it holds more, `‹ back`, `100%`); `pressed`, the glyph goes strong
//   with the rule under it. A symbol on it is drawn, never typed: `CloseIcon`, `PrevIcon`, `MoreIcon`… (src/ui/icons), one size per
//   button size. A glyph has no words, so say what it does with `label` (read out; shown on hover unless `title` says
//   more).
// - `word`: in a group of rows (ButtonGroup `rows`, D-496) a glyph alone says its word after it, the whole width: this
//   word, else `label` (a label that says more, `Talk, 3 new`, gives its short word here). Its corner mark sits at the
//   row's end; on, the row is an ink block.
// - in a group of cells (the kit's `Cells`, D-503, a piece's spine) a glyph alone fills the column's width, a cell
//   tall, no fill, its glyph dim (D-513); pointed at, with the keyboard or its menu open, its glyph in
//   the strongest ink (D-513). Its `word` (else `label`) is what the group says beside it.
// - `dot` is a magenta mark on its corner (something new, unread); `badge` a count there (CountBadge), magenta for
//   what's new, `badgeTone` cyan for people waiting (the gear).
// - `link`: no box, in the row's own face, colour and size, wrapping, underlined faint on hover: a name that goes somewhere
//   (a card's links, parts and planes in its panel).
// - `look`: the same button drawn as a span, for inside something that is itself the button (a card that's one target).
// - `href`: it goes to a page instead of doing something: drawn as a link (`<a>`) with the same look; `away` opens it in
//   a tab of its own, so what's open here stays as it was (the legal pages, the product page).
// A caller's class only places it (margin, flex, shown on hover); it never repaints, repads or resizes it (D-344).
import { useContext, type ButtonHTMLAttributes, type ReactNode, type Ref } from 'react'
import { CountBadge } from './CountBadge'
import { InCells, InRows, InSay } from './rows'
import styles from './Button.module.css'

export type ButtonTone = 'primary' | 'danger' | 'main' | 'hazard'
export type ButtonSize = 'sm' | 'md' | 'lg'

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
  children: ReactNode
  // React 19: a ref is a prop, passed on to the <button> (the hazard confirm focuses its cancel).
  ref?: Ref<HTMLButtonElement>
  size?: ButtonSize
  tone?: ButtonTone
  pressed?: boolean
  icon?: boolean
  // What a glyph alone does, read out (an icon has no words).
  label?: string
  word?: string
  link?: boolean
  look?: boolean
  working?: boolean
  ended?: 'well' | 'ill'
  dot?: boolean
  badge?: number
  badgeTone?: 'magenta' | 'cyan'
  'data-learn'?: string
  'data-viewer-ok'?: boolean
  href?: string
  away?: boolean
}

export function Button({ children, size = 'sm', tone, pressed, icon, label, word, link, look, working, ended, dot, badge, badgeTone, className, type = 'button', onClick, href, away, ...rest }: Props) {
  const cls = [styles.button, className].filter(Boolean).join(' ')
  const row = useContext(InRows) && icon && !look && !href
  const cell = useContext(InCells) && icon && !look && !href
  // In the folded spine a tag beside the column says its word (useSay).
  const tagged = useContext(InSay) && icon && !row && !look && !href
  const says = cell || tagged
  const sized = size === 'sm' ? undefined : size
  if (href)
    return (
      <a href={href} target={away ? '_blank' : undefined} rel={away ? 'noopener' : undefined} aria-label={label} title={rest.title} className={cls} data-size={sized} data-tone={tone} data-icon={icon || undefined} style={rest.style} data-learn={rest['data-learn']}>
        {children}
      </a>
    )
  if (look)
    return (
      <span className={cls} data-size={sized} data-tone={tone} data-icon={icon || undefined} data-look aria-hidden style={rest.style}>
        {children}
      </span>
    )
  const mark = badge ? <CountBadge count={badge} tone={badgeTone} placement={row ? 'inline' : 'corner'} /> : dot ? <span className={styles.dot} aria-hidden /> : null
  return (
    <button
      aria-label={label}
      {...rest}
      // A glyph alone says what it does when pointed at (D-508): its `title`, else its `label`; in a column of cells the
      // tag beside it says it, in a group of rows its word.
      title={says && !cell ? undefined : (rest.title ?? (icon && !cell && !row ? label : undefined))}
      // At work it takes no second press: a submit button submits nothing meanwhile.
      type={working && type === 'submit' ? 'button' : type}
      className={cls}
      data-size={sized}
      data-tone={tone}
      data-icon={icon || undefined}
      data-link={link || undefined}
      data-row={row || undefined}
      data-cell={cell || undefined}
      data-say={says ? (word ?? label) : undefined}
      data-mark={mark ? '' : undefined}
      aria-pressed={pressed}
      aria-busy={working || undefined}
      data-working={working || undefined}
      data-ended={working ? undefined : ended}
      onClick={working ? undefined : onClick}
    >
      {children}
      {row && <span data-word>{word ?? label}</span>}
      {mark}
    </button>
  )
}
