// The workspaces page with no workspaces (D-315, docs/specs/onboarding.md §4.7; D-338, D-481): not a modal, the empty
// state itself teaches. Drawn by the coach into the page's row under its big tile (`data-learn="workspaces-empty"`,
// Workspaces.tsx), in place of its own two tiles and looking as they do ("Ayna"): joining a teammate's and bringing one
// in, each going to what it says (the join window, D-506; the file picker). Starting one is the big tile itself. Gone
// (and seen) at the first workspace made or the first join asked for; the page's own tiles show after that.
import type { CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { Appear } from '../ui/primitives/Appear'
import type { Choice } from './lessons'
import styles from './Coach.module.css'
import { Button } from '../ui/primitives/Button'
import { PieceCard } from '../ui/patterns/PieceCard'

// What each choice goes to on the page, by its place in the list: the first opens the join window (the page's `join`,
// D-506), the second the file picker; each in the colour the page's own tile has.
const GO: (() => void)[] = [() => document.querySelector<HTMLElement>('[data-ws-join]')?.click(), () => document.getElementById('ws-import')?.click()]
const HUE = ['var(--ws-hue-2)', 'var(--ws-hue-5)']

export function Choices({ into, choices }: { into: Element; choices: readonly Choice[] }) {
  return createPortal( // kit-ok: the choices drawn into the page's own box for them
    <ul className={styles.choices} data-coach aria-label="ways to start">
      {choices.map((c, i) => (
        <Appear as="li" key={c.label} className={styles.choiceItem}>
          <PieceCard as="button" bare onOpen={() => GO[i]?.()} className={styles.choice} style={{ '--hue': HUE[i] } as CSSProperties}>
            <span className={styles.choiceLabel}>{c.label}</span>
            <span className={styles.choiceLine}>{c.line}</span>
            {/* What a code looks like, as on the page's own tile. */}
            {i === 0 && (
              <span className={styles.choiceCode} aria-hidden>
                ABCD-EFGH
              </span>
            )}
            {/* Its verb, as on the page's own tile: the card's press is the button's. */}
            <Button look className={styles.choiceAct}>
              {i === 0 ? 'join' : 'choose file'}
            </Button>
          </PieceCard>
        </Appear>
      ))}
    </ul>,
    into,
  )
}
