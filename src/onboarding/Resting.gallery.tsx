import { example, type GalleryCtx } from '../gallery/example'
import { Fresh, none } from '../gallery/onboarding'
import { lessonNotes } from './teach'
import { Resting } from './Resting'

// Something a lesson teaches (a plane, by its kind) and the pointer resting on it.
const Thing = () => (
  <div data-learn="piece" data-kind="plane" style={{ position: 'absolute', left: 'var(--space-12)', top: 'calc(3 * var(--space-12))', width: 'var(--size-md)', height: 'var(--size-xs)', border: 'var(--line-w) solid var(--line-hover)' }} />
)
const rest = async (c: GalleryCtx) => {
  await c.wait(200)
  c.root.querySelector('[data-learn="piece"]')?.dispatchEvent(new PointerEvent('pointerover', { bubbles: true }))
  await c.wait(900)
}
const NOTES = lessonNotes({ seen: {}, armed: [] }, 'owner')
const SEEN = lessonNotes({ seen: Object.fromEntries(NOTES.map((n) => [n.id, 9])), armed: [] }, 'owner')

export default example({
  name: 'Resting',
  place: 'onboarding/lessons',
  file: 'src/onboarding/Resting.tsx',
  note: 'resting on a thing with a lesson shows its chip just above its top-left, below the breadcrumb’s row',
  states: {
    'not seen': { render: () => <Fresh><Thing /><Resting notes={NOTES} onWatch={none} /></Fresh>, setup: rest, size: 'full' },
    seen: { render: () => <Fresh><Thing /><Resting notes={SEEN} onWatch={none} /></Fresh>, setup: rest, size: 'full', note: '`watch again`' },
  },
})
