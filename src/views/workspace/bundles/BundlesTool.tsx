// Bundles' button (D-538 phase 2 step 3): at the spine's foot after Docs; it opens Bundles, a place beside the canvas (or
// the page), where the workspace's bundles and their card types are seen and changed.
import { Button } from '../../../ui/primitives/Button'
import { BundlesIcon } from '../../../ui/icons/icons'
import { bundlesPlace } from './bundles.parts'
import { openPlace, usePlace } from '../places/placeStore'

export function BundlesTool() {
  const open = usePlace((s) => s.open === 'bundles')
  return (
    <Button icon size="md" data-learn="bundles" pressed={open} label="Bundles" title="Bundles: the card types here, and what else you could add" data-viewer-ok onPointerEnter={bundlesPlace.ahead} onClick={() => openPlace('bundles')}>
      <BundlesIcon />
    </Button>
  )
}
