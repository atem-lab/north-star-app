// Docs' button (D-412): at the HUD's foot, under Talk and Tasks; it opens Docs, a place beside the canvas (or the page).
import { Button } from '../../../ui/primitives/Button'
import { DocumentsIcon } from '../../../ui/icons/icons'
import { docsPlace } from './documents.parts'
import { openPlace, usePlace } from '../places/placeStore'

export function DocsTool() {
  const open = usePlace((s) => s.open === 'docs')
  return (
    <Button icon size="md" data-learn="docs" pressed={open} label="Docs" title="Docs: every document you may see" data-viewer-ok onPointerEnter={docsPlace.ahead} onClick={() => openPlace('docs')}>
      <DocumentsIcon />
    </Button>
  )
}
