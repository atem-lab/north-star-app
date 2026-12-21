// `card-types` "What you do here" (lessons.ts, D-522, D-530): 01 Lunch in focus, no HUD. A right-click on empty plane,
// `types` typed, Enter: the window; `what you do here` in its side list, `Learn from people` ticked: the research bundle's
// four types stand in the workspace's list (shown with set(), what the window's write would have made: the stage writes
// nothing). Held there.
import { cursor, inFocus, set, wait } from '../director'
import { byText, toTypesWindow } from '../fixtures/kit'
import { onTypesWindow } from '../fixtures/cardTypes'
import { PACK_TYPES } from '../../model/packs/more'
import { bringInPage } from '../../views/workspace/cardTypes/cardTypes.parts'

const button = (words: string) => byText('[role="dialog"] button, [role="dialog"] [role="radio"]', words)

const scene = onTypesWindow('card-type-bring', [
  ...toTypesWindow(inFocus(420, 200)),
  // The window comes in cell by cell first.
  { do: wait(600) },
  { do: cursor.to(button('what you do here'), 600) },
  { do: wait(200) },
  { do: cursor.press() },
  { do: wait(600) },
  { do: cursor.to(button('Learn from people'), 700) },
  { do: wait(250) },
  {
    do: set(
      (ws) => ({
        ...ws,
        workspace: ws.workspace && { ...ws.workspace, uses: ['idea', 'learn'] },
        cardTypes: [...(ws.cardTypes ?? []), ...PACK_TYPES.research.map((t, i) => ({ ...t, createdAt: (ws.workspace?.createdAt ?? 0) + i }))],
      }),
      'learning from people is ticked: the research bundle comes in',
    ),
  },
  { do: wait(900) },
])
// Its page's code here before the first frame too.
export default { ...scene, parts: [...(scene.parts ?? []), bringInPage] }
