import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app/App'
import { boot } from './app/boot'
import './styles/global.css'
import { takeSandboxParam } from './state/devSandbox'
import { flowHooks } from './app/app.parts'
import { holdRest } from './state/whole'

boot()

// Dev only: `?onboarding=reset` / `=real`, read before the router can drop it (devSandbox.ts).
if (import.meta.env.DEV) takeSandboxParam()
// Dev only: `?holdRest` keeps a workspace's second tier from coming until a flow lets it (state/whole.ts).
if (import.meta.env.DEV && new URLSearchParams(location.search).has('holdRest')) holdRest(true)
// On the situations' stage (the app on Firebase in memory) and the emulators only, never in the app's build: signing in
// and making a workspace from a seed (app/devFlowHooks.ts), for check:flows' flows that write (D-455, D-494: on the
// stage) and for `npm run measure:loads` (on the emulators, its own build). In dev on the emulators from the start;
// elsewhere only when a flow or the measure asks (`__flowLoad`), so a page there loads nothing extra.
const onStage = import.meta.env.DEV && import.meta.env.MODE === 'situations'
if (import.meta.env.VITE_USE_EMULATORS === 'true' || onStage) {
  if (import.meta.env.DEV && !onStage) flowHooks?.ahead()
  else if (flowHooks) (window as unknown as { __flowLoad: () => Promise<unknown> }).__flowLoad = flowHooks.load
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
