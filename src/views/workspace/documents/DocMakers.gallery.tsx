import { example } from '../../../gallery/example'
import { PAZAR } from '../../../gallery/canvas'
import { ButtonGroup } from '../../../ui/primitives/ButtonGroup'
import { PEOPLE } from '../../../demo/fixtures/pazar'
import { DocsTools } from './DocMakers'

const VIEWER: typeof PAZAR = { ...PAZAR, workspace: { ...PAZAR.workspace, roles: { ...PAZAR.workspace.roles, [PEOPLE.you.uid]: 'viewer' } } }
const spine = () => (
  <ButtonGroup vertical>
    <DocsTools />
  </ButtonGroup>
)

export default example({
  name: 'Docs’ makers',
  place: 'panels/documents',
  file: 'src/views/workspace/documents/DocMakers.tsx',
  note: 'what makes things in Docs: glyphs in the spine whenever Docs is open (D-524), on a phone’s bar too; a viewer makes their own documents, no folders',
  states: {
    'in the spine': { fixture: PAZAR, render: spine },
    'in the spine, a viewer': { fixture: VIEWER, render: spine },
  },
})
