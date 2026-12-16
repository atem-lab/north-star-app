// The side nav's `?` (D-315, docs/specs/onboarding.md §4.6), under the compass: opens the guide (every note again, the
// keys, tips on/off), as `?` does; the book asked for ahead as the pointer comes. A magenta dot on it while something
// new is still unseen.
import { openGuide } from './Coach'
import { guideBook } from './onboarding.parts'
import { useGuideDot, useGuideShown } from './guideState'
import { Button } from '../ui/primitives/Button'
import { GuideIcon } from '../ui/primitives/hudIcons'

export function GuideTool() {
  const dot = useGuideDot()
  const open = useGuideShown((s) => s.open)
  return (
    <Button icon size="md"
      word="Guide"
      pressed={open}
      label={`Guide: every note again${dot ? ', something new' : ''}`}
      dot={dot}
      title={dot ? 'guide (?) · something new' : 'guide (?)'}
      data-viewer-ok
      onClick={openGuide}
      onPointerEnter={() => guideBook.ahead()}
    >
      <GuideIcon />
    </Button>
  )
}
