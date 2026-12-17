import { example, type GalleryCtx } from '../../../gallery/example'
import { screen, typeWhenThere } from '../../../gallery/screens'
import { openFinder } from './find'

const find = (q: string) => async (c: GalleryCtx) => {
  openFinder()
  await typeWhenThere(c, q, 'input[aria-label="Find"]')
}

export default example({
  name: 'Find preview',
  place: 'overlays/finder',
  file: 'src/views/workspace/find/FindPreview.tsx',
  note: 'the live preview of where the finder will land (D-201)',
  states: {
    'a card': screen({ then: find('permit') }),
    'a piece': screen({ then: find('launch days') }),
    'a task': screen({ then: find('bezirksamt') }),
  },
})
