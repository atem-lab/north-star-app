// Whole screens in the gallery (D-324, G3): the demo's CanvasScreen (src/demo/views.tsx), the app's own WorkspaceScreen
// in the workspace Mount opened as the app opens one (D-494), without the rest of WorkspaceLayout's page. Over Pazar, through onCanvas (its states: focus,
// picked, edit…), and with a second canvas when the breadcrumb's prompt is the point.
import { CanvasScreen } from '../demo/views'
import { MAIN, setCanvasHere } from '../data/canvases'
import { WID } from '../demo/fixtures/pazar'
import { camOf, useCanvasView } from '../views/workspace/canvas/viewStore'
import { onCanvas, P, PAZAR, type OnCanvas } from './canvas'
import type { GalleryCtx, StateSpec } from './example'

function Screen() {
  setCanvasHere(MAIN)
  return <CanvasScreen />
}

export const screen = (o: OnCanvas = {}): StateSpec => ({ ...onCanvas(o), render: () => <Screen /> })

// Pazar on two canvases, as the `canvases` scene has it: Main (the planes, the matrix, the table) and Launch week (the
// deck, its days and the research).
const LAUNCH = 'c-launch'
const ON_LAUNCH = new Set<string>([P.deck, P.days, P.docs])
export const twoCanvases = (ws: typeof PAZAR): typeof PAZAR => ({
  ...ws,
  canvases: [...ws.canvases, { id: LAUNCH, name: 'Launch week', order: 1, createdAt: ws.workspace.createdAt }, { id: 'c-ideas', name: 'Ideas', order: 2, createdAt: ws.workspace.createdAt }],
  pieces: ws.pieces.map((p) => (ON_LAUNCH.has(p.id) ? { ...p, canvasId: LAUNCH } : p)),
})

// A point of the canvas (its px) on the page, in the canvas element's box: what a peer's cursor is placed by.
export function onCanvasAt(x: number, y: number): [number, number] {
  const cam = camOf(WID)
  const { size } = useCanvasView.getState()
  return [size.w / 2 + cam.x + x * cam.zoom, size.h / 2 + cam.y + y * cam.zoom]
}
// The same in the piece in focus, through its own view.
export function inFocusAt(x: number, y: number): [number, number] | null {
  const v = useCanvasView.getState().planeCam
  return v ? [v.ox + x * v.zoom, v.oy + y * v.zoom] : null
}

// Types into a field that comes with a part fetched when opened (the finder's window, D-458): waits for it to be on the
// page, as long as a slow fetch takes (a fixed pause missed it on CI's slower machine), then types.
export async function typeWhenThere(c: GalleryCtx, text: string, sel: string) {
  for (let waited = 0; !document.querySelector(sel) && waited < FIELD_WAIT_MS; waited += FIELD_STEP_MS) await c.wait(FIELD_STEP_MS)
  c.type(text, sel)
}
const FIELD_WAIT_MS = 5000 // tokens-ok: longer than any part's fetch on CI; a missing field still says so after it
const FIELD_STEP_MS = 50 // tokens-ok: how often it looks
