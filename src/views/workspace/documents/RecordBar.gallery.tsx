import { example } from '../../../gallery/example'
import { Canvas, PAZAR } from '../../../gallery/canvas'
import { SOUND } from '../../../gallery/samples'
import { NOTHING, useRecording } from './recording'
import { RecordBar } from './RecordBar'

type State = ReturnType<typeof useRecording.getState>
const KEPT = { id: 'r', wid: PAZAR.wid, uid: 'u-alice', goes: { to: 'canvas' as const }, mime: 'audio/mp4', startedAt: PAZAR.workspace.createdAt }
const state = (is: Partial<State>, note?: string) => ({
  size: 'full' as const,
  fixture: { ...PAZAR, pieces: [] },
  note,
  render: () => (
    <Canvas>
      <RecordBar />
    </Canvas>
  ),
  setup: () => useRecording.setState({ ...NOTHING, phase: 'on', goes: { to: 'canvas' }, seconds: 245, levels: SOUND.slice(0, 72), title: 'Recording, 19 Dec 14:05', kept: KEPT, ...is }),
})

export default example({
  name: 'Recording in the app',
  place: 'feedback/notices',
  file: 'src/views/workspace/documents/RecordBar.tsx',
  note: 'a recording being made, at the foot wherever you are (D-519), until it is safely up',
  states: {
    'asking for the microphone': state({ phase: 'asking', seconds: 0 }),
    recording: state({}),
    'the first time': state({ first: true, seconds: 3, levels: SOUND.slice(0, 30) }, 'asking people first, said once in this browser'),
    'into docs': state({ goes: { to: 'docs' } }),
    paused: state({ phase: 'paused' }),
    'ten minutes left': state({ soon: true, seconds: 6720 }),
    'stopped, its name to be typed': state({ phase: 'sending' }),
    'stopped by itself': state({ phase: 'sent', ended: 'The microphone went away, so it stopped here.' }),
    'not sent': state({ phase: 'kept', why: 'It couldn’t be sent. It is safe in this browser.' }),
    'left from a crash': state({ phase: 'kept' }, 'offered when its maker opens the workspace again'),
    'no microphone': state({ phase: 'refused', why: 'No microphone was found. Plug one in, or turn it on, then try again.' }),
  },
})
