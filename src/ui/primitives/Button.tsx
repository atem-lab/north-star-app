// The one button (D-326, the kit; D-384: empty, round, a lamp for what's on; docs/specs/controls.md). A button has
// nothing behind it at rest, a round shade under the pointer or the keyboard; what kind it is shows only in its ink and,
// for the one that goes, its fill. No brackets, no key after it (keys are in its title and taught by onboarding).
// - `sm` (the default): a 24 px pill, mono, dim; `tone` main is a row's strong one (a dock's `unfocus`), primary the
//   one that goes (filled with the ground's opposite, white on dark and black on light, D-453: save, add, make, apply;
//   at most one on a surface; pointing at it wakes the light of work), danger magenta ink, hazard the solid magenta
//   one where deleting is the point (the hazard confirm).
// - `working`: it is doing what it was pressed for (D-453, docs/specs/waiting.md): the light runs round it, its word
//   stays as it was (never "saving…"), and it takes no second press. `ended` is how that went: the light closed into a
//   green ring (`well`, which the caller takes away after a moment) or a red one (`ill`, which stays until the person
//   acts; say why in words beside it). `pressed` makes it a switch: a lamp before its
//   word, a hollow ring while `false`, lit while `true`; leave it unset on an action, which gets no lamp.
// - `md`: the page's button, a white pill (36 px), the accent wiping in from the left on hover (`accent`).
// - `icon`: a glyph alone in a circle (24 × 24; a pill when it holds more, `‹ back`, `100%`); `pressed`, the glyph
//   itself lights. A symbol on it is drawn, never typed: `CloseIcon`, `PrevIcon`, `MoreIcon`… (hudIcons.tsx), one size.
// - `link`: no pill, in the row's own colour and size, wrapping, underlined faint on hover: a name that goes somewhere
//   (a card's links, parts and planes in its panel).
// - `look`: the same button drawn as a span, for inside something that is itself the button (a card that's one target).
// A caller's class only places it (margin, flex, shown on hover); it never repaints, repads or resizes it (D-344).
import type { ButtonHTMLAttributes, CSSProperties, ReactNode, Ref } from 'react'
import { Light, type LightState } from './Light'
import styles from './Button.module.css'

export type ButtonTone = 'primary' | 'danger' | 'main' | 'hazard'
export type Accent = 'magenta' | 'cyan' | 'yellow' | 'blue' | 'green'

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
  children: ReactNode
  // React 19: a ref is a prop, passed on to the <button> (the hazard confirm focuses its cancel).
  ref?: Ref<HTMLButtonElement>
  size?: 'sm' | 'md'
  tone?: ButtonTone
  accent?: Accent
  pressed?: boolean
  icon?: boolean
  link?: boolean
  look?: boolean
  working?: boolean
  ended?: 'well' | 'ill'
}

export function Button({ children, size = 'sm', tone, accent = 'magenta', pressed, icon, link, look, working, ended, className, style, type = 'button', onClick, ...rest }: Props) {
  const md = size === 'md'
  // The light: at work, then how it ended; the main button is `ready`, so pointing at it wakes it.
  const light: LightState = working ? 'work' : (ended ?? (tone === 'primary' && !md ? 'ready' : 'off'))
  const cls = [md ? styles.md : styles.sm, className].filter(Boolean).join(' ')
  if (look)
    return (
      <span className={cls} data-tone={tone} data-icon={icon || undefined} data-look aria-hidden style={style}>
        {children}
      </span>
    )
  return (
    <button
      {...rest}
      // At work it takes no second press: a submit button submits nothing meanwhile.
      type={working && type === 'submit' ? 'button' : type}
      className={cls}
      data-tone={tone}
      data-icon={icon || undefined}
      data-link={link || undefined}
      aria-pressed={pressed}
      aria-busy={working || undefined}
      data-working={working || undefined}
      data-lit={light === 'off' ? undefined : ''}
      onClick={working ? undefined : onClick}
      style={md ? ({ '--accent': `var(--accent-${accent})`, ...style } as CSSProperties) : style}
    >
      {md ? <span className={styles.label}>{children}</span> : children}
      <Light state={light} />
    </button>
  )
}
