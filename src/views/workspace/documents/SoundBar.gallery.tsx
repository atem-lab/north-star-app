import { example } from '../../../gallery/example'
import { Canvas, PAZAR } from '../../../gallery/canvas'
import type { Doc } from '../../../data/documents'
import { useSound } from './playing'
import { SoundBar } from './SoundBar'

const AT = PAZAR.workspace.createdAt
const D: Doc = { kind: 'audio', origin: 'upload', contentType: 'audio/mp4', size: 5_900_000, duration: 724, title: 'Interview with Jana, the bakery stall', uid: 'u-alice', name: 'Alice', shared: true, createdAt: AT, updatedAt: AT }
const state = (is: Partial<ReturnType<typeof useSound.getState>>) => ({
  size: 'full' as const,
  fixture: { ...PAZAR, pieces: [], documents: [{ ...D, id: 'doc-bar' }] },
  render: () => (
    <Canvas>
      <SoundBar />
    </Canvas>
  ),
  setup: () => useSound.setState({ d: { ...D, id: 'doc-bar' }, state: 'ready', playing: true, at: 263, length: 724, speed: 1, ...is }),
})

export default example({
  name: 'What plays',
  place: 'feedback/notices',
  file: 'src/views/workspace/documents/SoundBar.tsx',
  note: 'the recording up, at the foot wherever you are (D-519): its name goes to it',
  states: {
    playing: state({}),
    'paused, faster': state({ playing: false, speed: 1.5 }),
    'its file coming': state({ state: 'coming', playing: false, at: 0 }),
    'couldn’t be read': state({ state: 'failed', playing: false, at: 0, why: 'This recording couldn’t be read. Try again.' }),
  },
})
