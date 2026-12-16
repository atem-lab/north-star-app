import type { CSSProperties } from 'react'
import { example, type GalleryCtx } from '../gallery/example'
import { Fresh, none } from '../gallery/onboarding'
import { lessonNotes } from './teach'
import { Resting } from './Resting'

// Something a lesson teaches (a plane, by its kind) and the pointer resting on it; by default with room above it.
const AT: CSSProperties = { left: 'var(--space-12)', top: 'calc(3 * var(--space-12))', width: 'var(--size-md)', height: 'var(--size-xs)' }
const Thing = ({ at = AT }: { at?: CSSProperties }) => (
  <div data-learn="piece" data-kind="plane" style={{ position: 'absolute', ...at, border: 'var(--line-w) solid var(--line-hover)' }} />
)
const rest = async (c: GalleryCtx) => {
  await c.wait(200)
  const el = c.root.querySelector('[data-learn="piece"]')
  const r = el?.getBoundingClientRect()
  el?.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, clientX: r ? r.left + r.width / 2 : 0, clientY: r ? r.top + r.height / 2 : 0 }))
  await c.wait(900)
}
const NOTES = lessonNotes({ seen: {}, armed: [] }, 'owner')
const SEEN = lessonNotes({ seen: Object.fromEntries(NOTES.map((n) => [n.id, 9])), armed: [] }, 'owner')
const TOP: CSSProperties = { ...AT, top: 'var(--hud-h)' }
const BIG: CSSProperties = { left: 'var(--space-4)', top: 'var(--space-4)', right: 'var(--space-4)', bottom: 'var(--space-4)' }

export default example({
  name: 'Resting',
  place: 'onboarding/lessons',
  file: 'src/onboarding/Resting.tsx',
  note: 'resting on a thing whose lesson isn’t seen yet shows its chip beside it, on the first side it fits whole (above, below, right, left), else inside it beside the pointer',
  states: {
    'not seen': { render: () => <Fresh><Thing /><Resting notes={NOTES} onWatch={none} /></Fresh>, setup: rest, size: 'full' },
    'no room above': { render: () => <Fresh><Thing at={TOP} /><Resting notes={NOTES} onWatch={none} /></Fresh>, setup: rest, size: 'full', note: 'below it' },
    'fills the screen': { render: () => <Fresh><Thing at={BIG} /><Resting notes={NOTES} onWatch={none} /></Fresh>, setup: rest, size: 'full', note: 'inside it, beside the pointer' },
    seen: { render: () => <Fresh><Thing /><Resting notes={SEEN} onWatch={none} /></Fresh>, setup: rest, size: 'full', note: 'nothing: a seen lesson is in `?`' },
  },
})
