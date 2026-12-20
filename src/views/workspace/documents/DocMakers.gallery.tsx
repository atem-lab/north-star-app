import { example } from '../../../gallery/example'
import { PAZAR } from '../../../gallery/canvas'
import { ButtonGroup } from '../../../ui/primitives/ButtonGroup'
import { PEOPLE } from '../../../demo/fixtures/pazar'
import { DocsHeadTools, DocsTools } from './DocMakers'

const VIEWER: typeof PAZAR = { ...PAZAR, workspace: { ...PAZAR.workspace, roles: { ...PAZAR.workspace.roles, [PEOPLE.you.uid]: 'viewer' } } }
const head = () => (
  <ButtonGroup>
    <DocsHeadTools />
  </ButtonGroup>
)
const spine = () => (
  <ButtonGroup vertical>
    <DocsTools />
  </ButtonGroup>
)

export default example({
  name: 'Docs’ makers',
  place: 'panels/documents',
  file: 'src/views/workspace/documents/DocMakers.tsx',
  note: 'what makes things in Docs: words in its head beside the canvas, glyphs in the spine while it is the page or a phone’s screen; a viewer makes their own documents, no folders',
  states: {
    'in its head': { fixture: PAZAR, render: head },
    'in the spine': { fixture: PAZAR, render: spine },
    'in its head, a viewer': { fixture: VIEWER, render: head },
    'in the spine, a viewer': { fixture: VIEWER, render: spine },
  },
})
