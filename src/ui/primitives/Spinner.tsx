// The one sign of work in a line of text (D-098, D-326; D-453, docs/specs/waiting.md): the cursor, filled with the four
// accents and flowing. The same block that blinks white where you type; in colour it means the app is working. The
// curtain's line, the prompt's sign and the agent's steps all draw this one. Steady, in colour, under reduced motion.
// A glyph's cell wide, so the words after it never shift; the caller's class gives its size.
import styles from './Spinner.module.css'

export function Spinner({ className }: { className?: string }) {
  return <span className={[styles.spinner, className].filter(Boolean).join(' ')} aria-hidden />
}
