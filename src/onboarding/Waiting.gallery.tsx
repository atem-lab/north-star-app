import { example } from '../gallery/example'
import { Fresh, none } from '../gallery/onboarding'
import { Waiting } from './Waiting'

const WELCOME = { key: 'welcome', chip: { seen: false, area: 'welcome', title: 'Welcome to North Star', pages: 7, scene: 'canvas-fit' } }
const PLANE = { key: 'focus-plane', chip: { seen: false, area: 'planes and cards', title: "You're inside a plane", pages: 6, scene: 'plane-inside' } }

export default example({
  name: 'Waiting',
  place: 'onboarding/lessons',
  file: 'src/onboarding/Waiting.tsx',
  note: 'a lesson due here waits as the chip at the top right; nothing opens by itself; `×` folds it away for now',
  states: {
    one: { render: () => <Fresh><Waiting items={[WELCOME]} onWatch={none} /></Fresh>, size: 'full' },
    two: { render: () => <Fresh><Waiting items={[WELCOME, PLANE]} onWatch={none} /></Fresh>, size: 'full', note: '`1/2 ‹ ›` pages through them' },
  },
})
