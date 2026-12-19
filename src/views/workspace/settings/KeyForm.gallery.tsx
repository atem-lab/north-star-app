import { example } from '../../../gallery/example'
import { KeyForm } from './KeyForm'

const box = { width: 560 }
const nothing = () => {}

export default example({
  name: 'Key form',
  place: 'overlays/settings',
  file: 'src/views/workspace/settings/KeyForm.tsx',
  note: "Where an OpenAI key is pasted and saved: a workspace's in Settings, the lab's in the backoffice",
  states: {
    'a first key': { render: () => <div style={box}><KeyForm busy={false} onSave={nothing} /></div> },
    'replacing one': { render: () => <div style={box}><KeyForm busy={false} onSave={nothing} onCancel={nothing} /></div> },
    'being checked': { render: () => <div style={box}><KeyForm busy onSave={nothing} onCancel={nothing} /></div> },
    refused: { render: () => <div style={box}><KeyForm busy={false} ended="ill" onSave={nothing} onCancel={nothing} /></div> },
  },
})
