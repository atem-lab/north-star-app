// What isn't there yet, standing in its place (D-453, docs/specs/waiting.md): soft shapes with a slow light passing
// through them, in black and white. They hold the room the content will take, so nothing jumps when it comes; the
// content then comes into focus (Enter.module.css `focus`, with `useArrived`).
// - `Soft`: lines of text on their way. `lines` is how many, or each one's share of the width (0 to 1); `label` says
//   what is coming, for a screen reader (nobody else reads it); none when it's a piece of a bigger soft shape.
// - `SoftValue`: one value on its way inside a line of words, `ch` characters wide. The words round it are there.
// - `SoftBox`: a thing on its way that isn't text (a matrix's cell, a control): a soft shape as big as its class or
//   its room makes it (D-466).
// Still under reduced motion.
import styles from './Soft.module.css'

const SHARES = [1, 0.92, 0.64]

export function Soft({ label, lines = 3, className }: { label?: string; lines?: number | readonly number[]; className?: string }) {
  const shares = typeof lines === 'number' ? Array.from({ length: lines }, (_, i) => SHARES[i % SHARES.length]) : lines
  // Without a label it's part of a bigger shape that says what's coming (PartView's `shaped`): nothing to read here.
  const says = label ? { role: 'status', 'aria-label': label } : { 'aria-hidden': true }
  return (
    <div className={[styles.soft, className].filter(Boolean).join(' ')} {...says}>
      {shares.map((share, i) => (
        <i key={i} className={styles.line} style={{ inlineSize: `${share * 100}%` }} />
      ))}
    </div>
  )
}

export function SoftValue({ ch }: { ch: number }) {
  return <i className={styles.value} style={{ inlineSize: `${ch}ch` }} aria-hidden />
}

export function SoftBox({ className }: { className?: string }) {
  return <i className={[styles.box, className].filter(Boolean).join(' ')} aria-hidden />
}
