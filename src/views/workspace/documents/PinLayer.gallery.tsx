import { example } from '../../../gallery/example'
import { PAZAR } from '../../../gallery/canvas'
import type { WithId } from '../../../data/hooks'
import type { Doc } from '../../../data/documents'
import { PinLayer } from './PinLayer'
import { startPinning } from './pinning'

const AT = PAZAR.workspace.createdAt
const D: WithId<Doc> = { id: 'doc-layer', kind: 'image', origin: 'upload', contentType: 'image/png', size: 1, path: 'a', width: 3, height: 2, title: 'a picture', uid: 'u-alice', name: 'Alice', shared: true, createdAt: AT, updatedAt: AT }
const Box = ({ d }: { d: WithId<Doc> }) => (
  <div style={{ position: 'relative', height: 'var(--size-sm)', background: 'var(--wash-2)' }}>
    <PinLayer d={d} />
  </div>
)

export default example({
  name: 'Pins’ layer',
  place: 'panels/frame',
  file: 'src/views/workspace/documents/PinLayer.tsx',
  note: 'where a picture’s or a wave’s pins stand (D-521); their looks are in Pins',
  states: {
    'waiting for a spot': { render: () => <Box d={D} />, setup: () => startPinning(D.id), note: 'the cross only where the whole picture is' },
    'nothing on it': () => <Box d={{ ...D, id: 'doc-none' }} />,
  },
})
