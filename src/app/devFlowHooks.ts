// Dev only, on the situations' stage or the emulators (D-455, D-494): `window.__flow` for check:flows' flows that write
// (scripts/check-flows.mjs) and measure:loads: sign in, make a workspace from a seed (data/flowSeed.ts), hold the second
// tier back and let it come, and the stores a flow reads what's open from. Loaded by main.tsx only there; never in the
// app's build.
import { seed, signIn } from '../data/flowSeed'
import { useHistory } from '../data/history'
import { useCanvasView } from '../views/workspace/canvas/viewStore'
import { useRightColumn } from '../ui/foundation/rightColumn'
import { usePlace } from '../views/workspace/places/placeStore'
import { useThreadView } from '../views/workspace/threads/threadView'
import { holdRest, isWhole } from '../state/whole'
import { useLive } from '../views/workspace/documents/live'

;(window as unknown as { __flow: unknown }).__flow = { signIn, seed, stores: { useCanvasView, usePlace, useThreadView, useRightColumn, useHistory, useLive }, whole: isWhole, holdRest: () => holdRest(true), letRest: () => holdRest(false) }
