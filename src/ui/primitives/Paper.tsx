// Paper (D-482's ground, outside a window): a small surface on `--paper` whose ink is `--on-paper`, the greys and the
// hover remapped to it, so what's drawn on it (a Label, a Button) reads its ink as on a window's head. For a thing that
// is paper all over and isn't a window or a menu: a lesson's chip. `as` the element it is; other attributes go on it.
import type { HTMLAttributes, ReactNode, Ref } from 'react'
import styles from './Paper.module.css'

type Props = Omit<HTMLAttributes<HTMLElement>, 'children'> & {
  as?: 'div' | 'aside' | 'section' | 'header'
  elRef?: Ref<HTMLElement>
  children: ReactNode
} & Record<`data-${string}`, string | boolean | undefined>

export function Paper({ as: Tag = 'div', elRef, className, children, ...rest }: Props) {
  return (
    <Tag {...rest} ref={elRef as Ref<HTMLDivElement>} className={[styles.paper, className].filter(Boolean).join(' ')}>
      {children}
    </Tag>
  )
}
