import { example } from '../gallery/example'
import { Fresh, none } from '../gallery/onboarding'
import { LessonChip } from './LessonChip'

const NEW = { seen: false, area: 'planes and cards', title: "You're inside a plane", pages: 6, scene: 'plane-inside' }

export default example({
  name: 'LessonChip',
  place: 'onboarding/lessons',
  file: 'src/onboarding/LessonChip.tsx',
  note: 'how a lesson is offered, the same in the corner and beside a thing: its demo looping small, `watch` plays it at the top right; never a panel of its own',
  states: {
    new: () => <Fresh><LessonChip chip={NEW} onWatch={none} /></Fresh>,
    seen: { render: () => <Fresh><LessonChip chip={{ ...NEW, seen: true }} onWatch={none} /></Fresh>, note: 'resting on a thing whose lesson is seen: `watch again`' },
    'in the corner, two waiting': () => (
      <Fresh>
        <LessonChip chip={{ ...NEW, area: 'welcome', title: 'Welcome to North Star', pages: 7, scene: 'canvas-fit' }} onWatch={none} onLater={none} pager={{ at: 0, count: 2, onPrev: none, onNext: none }} />
      </Fresh>
    ),
    'no demo': { render: () => <Fresh><LessonChip chip={{ ...NEW, scene: undefined }} onWatch={none} /></Fresh>, note: 'a lesson with no scene, or another chip’s demo playing: a tile in its area’s colour' },
  },
})
