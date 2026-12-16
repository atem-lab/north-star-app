// The side nav's compass, under fit: the finder (D-236), which is go to too (D-196): the places with nothing typed (↓),
// anything in the workspace once something is. ⌘F does the same; cyan while the finder is open; its window's code asked for ahead when pointed at (find.parts.ts). Under it the guide's `?`.
import { openFinder, useFind } from '../find/find'
import { findWindow } from '../find/find.parts'
import { useFinderComing } from '../find/Finder'
import { Button } from '../../../ui/primitives/Button'
import { CompassIcon } from '../../../ui/primitives/hudIcons'

export function FinderTool() {
  const open = useFind((s) => s.open)
  const coming = useFinderComing()
  return (
    <Button icon size="md" word="Find" pressed={open} working={coming} label="Find and go to" title="find, go to (⌘F)" onClick={openFinder} onPointerEnter={() => findWindow.ahead()} data-learn="finder">
      <CompassIcon />
    </Button>
  )
}
