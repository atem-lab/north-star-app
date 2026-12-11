// Dev only, on the emulators (D-455): `window.__flow` for check:flows' flows that write (scripts/check-flows.mjs): sign
// in as a test person, make a workspace from a seed (data/flowSeed.ts), and the stores a flow reads what's open from.
// Loaded by main.tsx only in dev with VITE_USE_EMULATORS; never in a build.
import { seed, signIn } from '../data/flowSeed'
import { useHistory } from '../data/history'
import { useCanvasView } from '../views/workspace/canvas/viewStore'
import { useRightColumn } from '../ui/foundation/rightColumn'
import { usePlace } from '../views/workspace/places/placeStore'
import { useThreadView } from '../views/workspace/threads/threadView'
import { holdRest, isWhole } from '../state/whole'

;(window as unknown as { __flow: unknown }).__flow = { signIn, seed, stores: { useCanvasView, usePlace, useThreadView, useRightColumn, useHistory }, whole: isWhole, letRest: () => holdRest(false) }
