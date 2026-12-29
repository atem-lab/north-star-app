// What the card types' scenes start from (D-499, D-517; since D-538 phase 2 step 5 in Bundles, the card types window
// gone): 01 Lunch in focus, no HUD, the workspace's Partner, and Bundles open as the page on what the scene shows (a
// type's pane, Made here's page, the map), its code here before the first frame. The stage is the page's own size (the
// frame scales it down).
import { camera, cursor, inFocus, run, wait, type Action, type Scene, type Step } from '../director'
import { bundlesPlace, typeLinks } from '../../views/workspace/bundles/bundles.parts'
import { useBundlesAt } from '../../views/workspace/bundles/bundlesAt'
import { usePlace } from '../../views/workspace/places/placeStore'
import { MADE_HERE } from '../../bundles/shown'
import { byText, focusRoute, PARTNER, withPartner } from './kit'
import { stage } from './o10'

type At = Partial<ReturnType<typeof useBundlesAt.getState>>
// Bundles as the page, at `at` (Partner's pane by default), part of the first frame.
const bundlesAt = (at: At = { bundle: MADE_HERE, type: PARTNER.id }): Action =>
  run(() => {
    useBundlesAt.setState({ bundle: null, type: null, editing: false, stays: null, naming: false, ...at })
    usePlace.setState({ open: 'bundles', page: true })
  }, 'Bundles as the page')

// The type's pane in Bundles: inside it, a selector.
export const inPane = (selector: string, id = PARTNER.id) => `[data-type-pane="${id}"] ${selector}`

export const onBundles = (id: string, steps: Scene['steps'], o: { at?: At; fixture?: Scene['fixture']; links?: boolean } = {}): Scene => ({
  id,
  fixture: o.fixture ?? withPartner(),
  view: 'focus',
  parts: o.links ? [bundlesPlace, typeLinks] : [bundlesPlace],
  route: focusRoute(),
  size: [1280, 800],
  length: 8000,
  poster: 7900,
  cursor: inFocus(420, 330),
  setup: [...stage(id), camera.frame({ x: -25, y: -25, w: 525, h: 300 }, 30), bundlesAt(o.at)],
  steps,
})
// The pane's `edit` pressed first (the page slides in cell by cell before it): its rows become what changes the type.
export const toEdit = (id = PARTNER.id): Step[] => [
  { at: 900, do: cursor.to(byText(`[data-type-pane="${id}"] button`, 'edit'), 700) },
  { do: wait(250) },
  { do: cursor.press() },
  { do: wait(600) },
]

// Down to `selector` in Bundles' own scroller, as a person's wheel would there: only it moves (scrollIntoView would move
// the stage too, and the hand would press where the row was).
export const scrollTo = (selector: string, what = 'down to it'): Action =>
  run(() => {
    const el = document.querySelector(selector)
    const box = el?.closest<HTMLElement>('[data-scrolls]')
    if (!el || !box) return
    const r = el.getBoundingClientRect()
    const b = box.getBoundingClientRect()
    box.scrollTop += r.top - b.top - (b.height - r.height) / 2
    document.scrollingElement?.scrollTo(0, 0)
  }, what)
