// A lesson played (D-315, docs/specs/onboarding.md): the welcome, every lesson and what's new, in one player docked at
// the top right. It never opens by itself: `watch` on a lesson's chip (LessonChip), a note from the guide or the finder
// (`playNote`) plays it. The page beside it stays usable: no scrim, the canvas takes presses and keys; the focus stays
// where it was. The Window (D-326, D-482), not modal: its paper head (what it is and which page over the title, the
// close), the demo as wide as it, the words, and the foot (the pages as a row of short bars, back, show me, next or
// done). `←` `→` page while the focus is in it; Escape closes it (the Escape stack: it is on top).
// What's new is the same player: the pages are the changes, `show me` where an item has somewhere to go, the last page
// `+ N more` as a list.
import { useState, type KeyboardEvent } from 'react'
import { Window } from '../ui/patterns/Window'
import { stopCanvas } from '../ui/foundation/canvasGuard'
import { tokenPx } from '../styles/cssToken'
import { Demo } from './Demo'
import { bits, plain, type PageModel } from './words'
import type { ReleaseItem } from './releases'
import styles from './Pages.module.css'
import { Button } from '../ui/primitives/Button'
import { Tip } from '../ui/patterns/Tip'
import { keyGlyphs } from '../ui/foundation/keyGlyphs'
import { terms } from './glossary'

export type PagesEnd = { how: 'done' | 'skipped'; go?: NonNullable<ReleaseItem['go']>['action'] }

// A line with its key chips (backticks), written as this computer writes keys (Ctrl off a Mac, D-355), and the app's
// own words coloured with their meaning on hover, each only the first time it comes up in the line (glossary.ts).
function Words({ text }: { text: string }) {
  const seen = new Set<string>()
  return (
    <>
      {bits(text).map((b, i) =>
        b.key ? (
          <kbd key={i} className={styles.kbd}>
            {keyGlyphs(b.text)}
          </kbd>
        ) : (
          <span key={i}>
            {terms(b.text, seen).map((t, j) =>
              t.term ? (
                <Tip key={j} tip={t.term.meaning}>
                  {t.text}
                </Tip>
              ) : (
                t.text
              ),
            )}
          </span>
        ),
      )}
    </>
  )
}

type Props = {
  // `lesson`: any other note, named by `name` (its area).
  kind: 'welcome' | 'news' | 'lesson'
  pages: PageModel[]
  onEnd: (end: PagesEnd) => void
  name?: string
}

export function Pages({ kind, pages, onEnd, name: called }: Props) {
  const [i, setI] = useState(0)
  const n = pages.length
  const page = pages[Math.min(i, n - 1)]
  const last = i >= n - 1
  const go = (to: number) => setI(Math.max(0, Math.min(n - 1, to)))
  const forward = () => (last ? onEnd({ how: 'done' }) : go(i + 1))
  const skip = () => onEnd({ how: 'skipped' })
  const showMe = page.go ? () => onEnd({ how: 'done', go: page.go!.action }) : undefined
  const onKey = (e: KeyboardEvent) => {
    // The canvas and the app's own keys never hear what's pressed in here.
    e.stopPropagation()
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      forward()
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      go(i - 1)
    }
  }
  const name = kind === 'welcome' ? 'welcome' : kind === 'news' ? "what's new" : (called ?? 'note')
  // The demo kept across pages (one frame; a page turn sends it the next scene).
  const scene = pages.find((p, k) => k >= i && p.scene)?.scene ?? pages.find((p) => p.scene)?.scene
  return (
    <Window
      modal={false}
      focus={false}
      title={plain(page.title)}
      context={`${name} · ${i + 1} of ${n}`}
      onClose={skip}
      flush
      className={styles.dock}
      onKeyDown={onKey}
      data-coach
      {...stopCanvas}
      foot={
        <>
          <Button onClick={() => go(i - 1)} disabled={i === 0}>
            back
          </Button>
          {showMe && (
            <Button tone="primary" onClick={showMe}>
              show me
            </Button>
          )}
          <Button tone="main" onClick={forward}>
            {last ? 'done' : 'next'}
          </Button>
        </>
      }
      aside={
        <span className={styles.bars} aria-label={`page ${i + 1} of ${n}`}>
          {pages.map((_, k) => (
            <i key={k} className={styles.bar} data-on={k <= i || undefined} />
          ))}
        </span>
      }
    >
      <div className={styles.stage}>
        {scene && (
          <div className={styles.demoKeep} data-away={!page.scene || undefined} aria-hidden={!page.scene || undefined}>
            <Demo scene={page.scene ?? scene} width={tokenPx('--lesson-dock-w')} bare />
          </div>
        )}
        {/* Over the demo's place (kept, hidden), so the player keeps its height on this page too. */}
        {!page.scene && <NewsList page={page} over={!!scene} />}
      </div>
      <Body page={page} className={styles.body} />
    </Window>
  )
}

function NewsList({ page, over }: { page: PageModel; over: boolean }) {
  if (!page.list) return null
  return (
    <div className={styles.newsList} data-over={over || undefined}>
      <div className={styles.nls}>
      {page.list.map((it) => (
        <div key={it.title} className={styles.nl}>
          <span className={styles.num}>›</span>
          <div>
            <div className={styles.nt}>{it.title}</div>
            <div className={styles.nb}>
              <Words text={it.line} />
            </div>
          </div>
        </div>
      ))}
      </div>
      <div className={styles.nf}>
        Their notes show the first time you meet them, marked <span className={styles.newChip}>NEW</span> in the guide.
      </div>
    </div>
  )
}

const Body = ({ page, className }: { page: PageModel; className: string }) =>
  page.body || page.extra ? (
    <p className={className}>
      <Words text={page.body} />
      {page.extra && (
        <>
          {' '}
          <span className={styles.extra}>{page.extra}</span>
        </>
      )}
    </p>
  ) : null

