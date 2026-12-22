import { example } from '../../../gallery/example'
import { WebBox } from './MediaAdd'

// The address box the `+` menu's `from the web…` turns into, saying what is typed before it's read.
const box = (typed: string, note?: string) => ({
  size: [480, 260] as [number, number],
  note,
  render: () => <WebBox at={[16, 16]} typed={typed} onLink={() => {}} />,
})

export default example({
  name: 'Media from the web',
  place: 'overlays/menus',
  file: 'src/views/workspace/documents/MediaAdd.tsx',
  note: 'the `+` menu’s `from the web…` (D-529): an address typed or pasted, what it is said before it goes on the canvas',
  states: {
    empty: box(''),
    'a video': box('https://youtu.be/dQw4w9WgXcQ', 'it plays where it stands'),
    'a tool': box('https://www.figma.com/design/abc123/Board', 'a known tool works on the canvas'),
    'a site': box('https://example.com/pricing'),
    'not an address yet': box('example dot com', 'said in red; Enter does nothing'),
  },
})
