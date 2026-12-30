// The lesson chip: how a lesson is offered, the same small paper card in the top-right corner (a lesson due here,
// Waiting) and beside a thing you rest on (Resting). The lesson's own demo loops small on its left (still under reduced
// motion; with no scene, a tile in its area's colour), `NEW HERE · AREA` (`SEEN · AREA`) over the title, then `N pages`,
// `watch` (`watch again`) and, where it fits, `1/2 ‹ ›` and `×` (later: nothing marked seen). It never opens a panel:
// `watch` plays the lesson in the player docked at the top right (Pages). Only one chip's demo plays at a time (`still`).
import { useEffect, type Ref } from 'react'
import { stopCanvas } from '../ui/foundation/canvasGuard'
import { tokenPx } from '../styles/cssToken'
import { Button } from '../ui/primitives/Button'
import { Label } from '../ui/primitives/Label'
import { Paper } from '../ui/primitives/Paper'
import { CloseIcon, NextIcon, PrevIcon } from '../ui/icons/icons'
import enter from '../ui/foundation/Enter.module.css'
import { Demo } from './Demo'
import styles from './LessonChip.module.css'
import { lessonPlayer } from './onboarding.parts'
import { bundleWords } from '../views/workspace/bundles/words.parts'

export type ChipData = { seen: boolean; area: string; title: string; pages: number; scene?: string }

type Props = {
  chip: ChipData
  onWatch: () => void
  onLater?: () => void
  // Several waiting: which one this is, and the ones either side.
  pager?: { at: number; count: number; onPrev: () => void; onNext: () => void }
  // Another chip's demo is playing: a tile here.
  still?: boolean
  elRef?: Ref<HTMLElement>
  onPointerLeave?: () => void
}

const HUES = ['cyan', 'magenta', 'yellow', 'blue', 'green'] as const
const hueOf = (area: string) => HUES[[...area].reduce((k, c) => k + c.charCodeAt(0), 0) % HUES.length]

// The demo's width: two of the biggest control (LessonChip.module.css's `.thumb`), 16:10 tall.
export const thumbW = () => tokenPx('--control-xl') * 2

export function LessonChip({ chip, onWatch, onLater, pager, still, elRef, onPointerLeave }: Props) {
  // The player `watch` opens, and the bundles' words it colours, asked for as soon as a chip shows.
  useEffect(() => {
    lessonPlayer.ahead()
    bundleWords.ahead()
  }, [])
  return (
    <Paper as="aside" elRef={elRef} className={[styles.chip, enter.rise].join(' ')} aria-label={`A lesson: ${chip.title}`} data-coach {...stopCanvas} onPointerLeave={onPointerLeave}>
      <div className={styles.thumb} data-hue={hueOf(chip.area)}>
        {chip.scene && !still && <Demo scene={chip.scene} width={thumbW()} bare />}
      </div>
      <div className={styles.text}>
        <Label face="control" className={styles.kind}>
          {chip.seen ? 'seen' : 'new here'} · {chip.area}
        </Label>
        <span className={styles.title}>{chip.title}</span>
        <span className={styles.row}>
          <span className={styles.meta}>{chip.pages === 1 ? '1 page' : `${chip.pages} pages`}</span>
          <Button tone="primary" onClick={onWatch}>
            {chip.seen ? 'watch again' : 'watch'}
          </Button>
          <span className={styles.grow} />
          {pager && pager.count > 1 && (
            <>
              <span className={styles.meta}>
                {pager.at + 1}/{pager.count}
              </span>
              <Button icon label="the lesson before" onClick={pager.onPrev}>
                <PrevIcon />
              </Button>
              <Button icon label="the next lesson" onClick={pager.onNext}>
                <NextIcon />
              </Button>
            </>
          )}
          {onLater && (
            <Button icon label="later" onClick={onLater}>
              <CloseIcon />
            </Button>
          )}
        </span>
      </div>
    </Paper>
  )
}
