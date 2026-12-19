import { example } from '../../../gallery/example'
import { PAZAR } from '../../../gallery/canvas'
import { SOUND } from '../../../gallery/samples'
import type { WithId } from '../../../data/hooks'
import type { Doc } from '../../../data/documents'
import { Sound } from './Sound'

const AT = PAZAR.workspace.createdAt
const D: WithId<Doc> = { id: 'doc-sample', kind: 'audio', origin: 'upload', contentType: 'audio/mp4', size: 5_900_000, duration: 724, peaks: SOUND, title: 'Interview with Jana, the bakery stall', uid: 'u-alice', name: 'Alice', shared: true, createdAt: AT, updatedAt: AT }

export default example({
  name: 'Recording',
  place: 'panels/frame',
  file: 'src/views/workspace/documents/Sound.tsx',
  note: 'a recording in its document’s page (D-519); on its piece, in the Document example',
  states: {
    'in its page': () => <Sound d={D} />,
    'only looked at': { render: () => <Sound d={D} still />, note: 'the finder’s preview: no play' },
    'no wave, no length': () => <Sound d={{ ...D, peaks: undefined, duration: undefined }} />,
  },
})
