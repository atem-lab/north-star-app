// `card-types` "Bring some in" (lessons.ts, D-522): 01 Lunch in focus, no HUD. A right-click on empty plane, `types`
// typed, Enter: the window; `+ bring types in` in its side list, the research pack picked and brought: its four types
// stand in the workspace's list (shown with set(), what the window's write would have made: the stage writes nothing).
// Held there.
import { useCanvasView } from '../../views/workspace/canvas/viewStore'
import { cursor, inFocus, run, set, wait } from '../director'
import { byText, toTypesWindow } from '../fixtures/kit'
import { onTypesWindow } from '../fixtures/cardTypes'
import { PACK_TYPES } from '../../model/packs/more'
import { bringInPage } from '../../views/workspace/cardTypes/cardTypes.parts'

const button = (words: string) => byText('[role="dialog"] button, [role="dialog"] [role="radio"]', words)

const scene = onTypesWindow('card-type-bring', [
  ...toTypesWindow(inFocus(420, 200)),
  // The window comes in cell by cell first.
  { do: wait(600) },
  { do: cursor.to(button('+ bring types in'), 600) },
  { do: wait(200) },
  { do: cursor.press() },
  { do: wait(600) },
  { do: cursor.to(button('Research'), 600) },
  { do: wait(200) },
  { do: cursor.press() },
  { do: wait(600) },
  { do: cursor.to(button('bring in 4 types'), 700) },
  { do: wait(250) },
  { do: set((ws) => ({ ...ws, cardTypes: [...(ws.cardTypes ?? []), ...PACK_TYPES.research.map((t, i) => ({ ...t, createdAt: ws.workspace.createdAt + i }))] }), 'the research pack is brought in') },
  { do: wait(60) },
  { do: run(() => useCanvasView.setState({ typesOpen: PACK_TYPES.research[0].id }), 'the window shows its first type') },
  { do: wait(700) },
])
// Its page's code here before the first frame too.
export default { ...scene, parts: [...(scene.parts ?? []), bringInPage] }
