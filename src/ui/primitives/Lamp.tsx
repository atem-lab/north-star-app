// A lamp that says how something went (D-466, docs/specs/waiting.md): a small red light before the words of what
// failed, the same everywhere a thing couldn't be fetched, read or drawn. Still: what failed has stopped working, so
// nothing moves (colour that moves is work, D-453). The words beside it say why.
import styles from './Lamp.module.css'

export function Lamp({ className }: { className?: string }) {
  return <i className={[styles.lamp, className].filter(Boolean).join(' ')} aria-hidden />
}
