import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app/App'
import './styles/global.css'
import './state/theme'
import { takeSandboxParam } from './onboarding/devSandbox'

// Dev only: `?onboarding=reset` / `=real`, read before the router can drop it (devSandbox.ts).
if (import.meta.env.DEV) takeSandboxParam()
// Dev only, on the emulators: what check:flows' flows that write call (app/devFlowHooks.ts, D-455).
if (import.meta.env.DEV && import.meta.env.VITE_USE_EMULATORS === 'true') void import('./app/devFlowHooks')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
