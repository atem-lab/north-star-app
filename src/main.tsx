import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app/App'
import './styles/global.css'
import './state/theme'
import { takeSandboxParam } from './onboarding/devSandbox'

// Dev only: `?onboarding=reset` / `=real`, read before the router can drop it (devSandbox.ts).
if (import.meta.env.DEV) takeSandboxParam()
// On the emulators only, never in the app's build: signing in as a test person and making a workspace from a seed
// (app/devFlowHooks.ts), for check:flows' flows that write (D-455: in dev, from the start) and for
// `npm run measure:loads` (its own build: only when the measure asks, so what it measures loads nothing extra).
if (import.meta.env.VITE_USE_EMULATORS === 'true') {
  if (import.meta.env.DEV) void import('./app/devFlowHooks')
  else if (import.meta.env.VITE_LOADS === '1') (window as unknown as { __flowLoad: () => Promise<unknown> }).__flowLoad = () => import('./app/devFlowHooks')
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
