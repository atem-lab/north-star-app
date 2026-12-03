// The one button (D-326, the kit; D-384: empty, round, a lamp for what's on; docs/specs/controls.md). A button has
// nothing behind it at rest, a round shade under the pointer or the keyboard; what kind it is shows only in its ink and,
// for the one that goes, its fill. No brackets, no key after it (keys are in its title and taught by onboarding).
//
// There is one button, and everything below can be asked of it at any size: no size has a look or a part of its own.
// - `size`: `sm` (the default, 24 px: rows, bars, docks, panels), `md` (30 px: the HUD's tools, a place's head), `lg`
//   (36 px: the page's, the landing's sign-in). A size is only its numbers.
// - `tone`: main is a row's strong one (a dock's `unfocus`), primary the one that goes (filled with the ground's
//   opposite, white on dark and black on light, D-453: save, add, make, apply, sign in; at most one on a surface;
//   pointing at it wakes the light of work), danger magenta ink, hazard the solid magenta one where deleting is the
//   point (the hazard confirm).
// - `working`: it is doing what it was pressed for (D-453, docs/specs/waiting.md): the light runs round it, its word
//   stays as it was (never "saving…"), and it takes no second press. `ended` is how that went: the light closed into a
//   green ring (`well`, which the caller takes away after a moment) or a red one (`ill`, which stays until the person
//   acts; say why in words beside it).
// - `pressed` makes it a switch: a lamp before its word, a hollow ring while `false`, lit while `true`; leave it unset
//   on an action, which gets no lamp.
// - `icon`: a glyph alone in a circle (a pill when it holds more, `‹ back`, `100%`); `pressed`, the glyph itself
//   lights. A symbol on it is drawn, never typed: `CloseIcon`, `PrevIcon`, `MoreIcon`… (hudIcons.tsx), one size per
//   button size. A glyph has no words, so say what it does with `label` (read out; shown on hover unless `title` says
//   more).
// - `dot` is a magenta mark on its corner (something new, unread); `badge` a count there (CountBadge), magenta for
//   what's new, `badgeTone` cyan for people waiting (the gear).
// - `link`: no pill, in the row's own colour and size, wrapping, underlined faint on hover: a name that goes somewhere
//   (a card's links, parts and planes in its panel).
// - `look`: the same button drawn as a span, for inside something that is itself the button (a card that's one target).
// A caller's class only places it (margin, flex, shown on hover); it never repaints, repads or resizes it (D-344).
import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react'
import { CountBadge } from './CountBadge'
import { Light, type LightState } from './Light'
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
  link?: boolean
  look?: boolean
  working?: boolean
  ended?: 'well' | 'ill'
  dot?: boolean
  badge?: number
  badgeTone?: 'magenta' | 'cyan'
  'data-learn'?: string
  'data-viewer-ok'?: boolean
}

export function Button({ children, size = 'sm', tone, pressed, icon, label, link, look, working, ended, dot, badge, badgeTone, className, type = 'button', onClick, ...rest }: Props) {
  // The light: at work, then how it ended; the main button is `ready`, so pointing at it wakes it.
  const light: LightState = working ? 'work' : (ended ?? (tone === 'primary' ? 'ready' : 'off'))
  const cls = [styles.button, className].filter(Boolean).join(' ')
  const sized = size === 'sm' ? undefined : size
  if (look)
    return (
      <span className={cls} data-size={sized} data-tone={tone} data-icon={icon || undefined} data-look aria-hidden style={rest.style}>
        {children}
      </span>
    )
  const mark = badge ? <CountBadge count={badge} tone={badgeTone} /> : dot ? <span className={styles.dot} aria-hidden /> : null
  return (
    <button
      aria-label={label}
      {...rest}
      // At work it takes no second press: a submit button submits nothing meanwhile.
      type={working && type === 'submit' ? 'button' : type}
      className={cls}
      data-size={sized}
      data-tone={tone}
      data-icon={icon || undefined}
      data-link={link || undefined}
      data-mark={mark ? '' : undefined}
      aria-pressed={pressed}
      aria-busy={working || undefined}
      data-working={working || undefined}
      data-lit={light === 'off' ? undefined : ''}
      onClick={working ? undefined : onClick}
    >
      {children}
      {mark}
      <Light state={light} />
    </button>
  )
}
