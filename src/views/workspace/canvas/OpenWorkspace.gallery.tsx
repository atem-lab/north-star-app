import { example } from '../../../gallery/example'
import { WID } from '../../../demo/fixtures/tiny'
import { plural } from '../../../model/words'
import { OpenWorkspace } from './OpenWorkspace'

export default example({
  name: 'Open workspace',
  place: 'screens/workspace',
  file: 'src/views/workspace/canvas/OpenWorkspace.tsx',
  note: 'a workspace read and opened as the app, a lesson’s stage and this page open one (D-494): what it gives what draws it, or why it couldn’t',
  states: {
    opened: {
      render: () => (
        <OpenWorkspace wid={WID}>
          {({ workspace, data, whole, shown }) => (
            <p>
              {workspace.name}: {plural(data.pieces.length, 'piece')}, {plural(data.cards.length, 'card')} on the canvas {shown}
              {whole ? ', whole' : ''}
            </p>
          )}
        </OpenWorkspace>
      ),
    },
    'not here': { size: [720, 420], render: () => <OpenWorkspace wid="gone">{() => null}</OpenWorkspace> },
  },
})
