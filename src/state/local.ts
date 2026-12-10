// This browser's own settings (D-361): read from and kept in localStorage, never throwing. Storage can refuse any
// access (a private window, Safari blocking site data, no window in node): then nothing is read (`null`, the default
// applies) and nothing kept (the setting lasts this tab). What lasts only while the tab is open (a dev switch, the
// reload guard) is the same through sessionStorage: `readSession`, `keepSession`.
type Area = 'localStorage' | 'sessionStorage'

// Every key this browser keeps, named here once, one spelling: `north-star.` and its name; a key for one thing (a
// person, a deck) ends with its id (A2 of the refactor). Never a key written by hand elsewhere (tests/unit/storageKeys.test.ts).
export const KEY = {
  // The page's settings (prefs.ts, also read before the first paint).
  theme: 'north-star.theme',
  uiSize: 'north-star.ui-size',
  background: 'north-star.background',
  motion: 'north-star.motion',
  // D-348's old size steps, read once by display.ts.
  oldHudSize: 'north-star.hud-size',
  // Someone was signed in here last time (app/chunks.ts): only that, never who.
  signedIn: 'north-star.signed-in',
  split: 'north-star.split',
  snap: 'north-star.snap',
  guides: 'north-star.guides',
  settingsAt: 'north-star.settings-at',
  panelWidth: 'north-star.panel.width',
  docsView: 'north-star.docs.view',
  pdfDark: 'north-star.pdf.dark',
  changeLogOff: 'north-star.change-log.off',
  // The agent's, in this browser (agent/ui/settings.ts): the person's own keys stay here and nowhere else (D-434).
  agentOpenaiKey: 'north-star.agent.openai-key',
  agentAnthropicKey: 'north-star.agent.anthropic-key',
  agentClaudeModels: 'north-star.agent.claude-models',
  agentModel: 'north-star.agent.model',
  agentEffort: 'north-star.agent.effort',
  agentModels: 'north-star.agent.models',
  agentPay: 'north-star.agent.pay',
  agentWidth: 'north-star.agent.width',
  agentServer: 'north-star.agent.server',
  agentUsage: 'north-star.agent.usage.v1',
  // Dev only: the agent's scripted stub without a key.
  agentStub: 'north-star.agent.stub',
  onboarding: (uid: string) => `north-star.onboarding.${uid}`,
  kanbanSoon: (id: string) => `north-star.kanban-soon.${id}`,
  kanbanOrder: (id: string) => `north-star.kanban-order.${id}`,
  kanbanFolds: (piece: string) => `north-star.kanban-folds.${piece}`,
} as const

// What lasts only while the tab is open.
export const SESSION_KEY = {
  chunkReload: 'north-star.chunk-reload',
  devSandbox: 'north-star.dev-onboarding-sandbox',
  devRelease: 'north-star.dev-release',
} as const

// The names an older version kept them under, each with its new one; a family by its old prefix.
const OLD: Record<string, string> = {
  'north-star:split': KEY.split,
  'north-star:snap': KEY.snap,
  'north-star:guides': KEY.guides,
  'north-star:settings-at': KEY.settingsAt,
  'northstar.panel.width': KEY.panelWidth,
  'northstar.docs.view': KEY.docsView,
  'northstar.pdf.dark': KEY.pdfDark,
  'northstar.changeLog.off': KEY.changeLogOff,
  'northstar.agent.openaiKey': KEY.agentOpenaiKey,
  'northstar.agent.anthropicKey': KEY.agentAnthropicKey,
  'northstar.agent.claudeModels': KEY.agentClaudeModels,
  'northstar.agent.model': KEY.agentModel,
  'northstar.agent.effort': KEY.agentEffort,
  'northstar.agent.models': KEY.agentModels,
  'northstar.agent.pay': KEY.agentPay,
  'northstar.agent.width': KEY.agentWidth,
  'northstar.agent.server': KEY.agentServer,
  'northstar.agentUsage.v1': KEY.agentUsage,
  'northstar.agentStub': KEY.agentStub,
  'north-star:dev-onboarding-sandbox': SESSION_KEY.devSandbox,
  'north-star:dev-release': SESSION_KEY.devRelease,
}
const OLD_FAMILIES: [string, (id: string) => string][] = [
  ['north-star:onboarding:', KEY.onboarding],
  ['north-star:kanban-soon:', KEY.kanbanSoon],
  ['north-star:kanban-order:', KEY.kanbanOrder],
  ['north-star:kanban-folds:', KEY.kanbanFolds],
]
const newName = (old: string): string | null => {
  if (old in OLD) return OLD[old]
  for (const [prefix, key] of OLD_FAMILIES) if (old.startsWith(prefix)) return key(old.slice(prefix.length))
  return null
}

// What an older version kept, moved once to its new name (boot's first step, app/boot.ts), so nobody loses a setting or a
// key they saved. A value already under the new name wins. Runs at every boot, so a tab still on the old version that
// writes an old name is caught next time; with nothing old it only reads the names.
export function moveOldKeys() {
  for (const area of ['localStorage', 'sessionStorage'] as const) {
    try {
      const st = globalThis[area]
      for (const old of Object.keys(st)) {
        const now = newName(old)
        if (!now) continue
        const value = st.getItem(old)
        if (value !== null && st.getItem(now) === null) st.setItem(now, value)
        st.removeItem(old)
      }
    } catch {
      // Storage refused: nothing kept, nothing to move.
    }
  }
}

function read(area: Area, key: string): string | null {
  try {
    return globalThis[area].getItem(key)
  } catch {
    return null
  }
}

// `null` takes it away. Says whether it was kept (false: storage refused it).
function keep(area: Area, key: string, value: string | null): boolean {
  try {
    if (value === null) globalThis[area].removeItem(key)
    else globalThis[area].setItem(key, value)
    return true
  } catch {
    return false
  }
}

export const readLocal = (key: string) => read('localStorage', key)
export const readSession = (key: string) => read('sessionStorage', key)

// A JSON value as kept; `fallback` when there's none or it doesn't parse.
export function readLocalJson<T>(key: string, fallback: T): T {
  const raw = readLocal(key)
  if (raw === null) return fallback
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

// `null` takes it away (back to the default). Not kept, it applies for this tab only.
export const keepLocal = (key: string, value: string | null) => keep('localStorage', key, value)
export const keepSession = (key: string, value: string | null) => keep('sessionStorage', key, value)

// Everything kept under names starting with `prefix`, taken away (a setting no longer kept in the browser).
export function forgetLocal(prefix: string) {
  try {
    for (const k of Object.keys(localStorage)) if (k.startsWith(prefix)) localStorage.removeItem(k)
  } catch {
    // Nothing kept, nothing to take away.
  }
}
