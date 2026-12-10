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
// On the emulators only, never in the app's build: signing in as a test person and making a workspace from a seed
// (app/devFlowHooks.ts), for check:flows' flows that write (D-455: in dev, from the start) and for
// `npm run measure:loads` (its own build: only when the measure asks, so what it measures loads nothing extra).
if (import.meta.env.VITE_USE_EMULATORS === 'true') {
  if (import.meta.env.DEV) flowHooks?.ahead()
  else if (flowHooks) (window as unknown as { __flowLoad: () => Promise<unknown> }).__flowLoad = flowHooks.load
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
