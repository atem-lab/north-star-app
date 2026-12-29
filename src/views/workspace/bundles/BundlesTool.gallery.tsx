import { useEffect } from 'react'
import { example } from '../../../gallery/example'
import { PAZAR } from '../../../gallery/canvas'
import { usePlace } from '../places/placeStore'
import { BundlesTool } from './BundlesTool'

// Bundles open while shown.
function Open() {
  useEffect(() => usePlace.setState({ open: 'bundles' }), [])
  return <BundlesTool />
}

export default example({
  name: 'BundlesTool',
  place: 'hud/corner',
  file: 'src/views/workspace/bundles/BundlesTool.tsx',
  note: 'Bundles’ button at the HUD’s foot, under Docs (D-538): lit while Bundles is open beside the canvas or as the page',
  states: {
    closed: { fixture: PAZAR, render: () => <BundlesTool /> },
    open: { fixture: PAZAR, render: () => <Open /> },
  },
})
