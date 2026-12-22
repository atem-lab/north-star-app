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
  // The address a sign-in link was sent to, and when (data/signInWays.ts, D-474): a day at most.
  signInEmail: 'north-star.sign-in-email',
  split: 'north-star.split',
  // The workspace's spine opened to its words (views/workspace/canvas/Spine.tsx, D-496); folded by default.
  spineWide: 'north-star.spine.wide',
  snap: 'north-star.snap',
  guides: 'north-star.guides',
  settingsAt: 'north-star.settings-at',
  askAgent: 'north-star.ask-agent',
  panelWidth: 'north-star.panel.width',
  // The list at the left of a place as the page, dragged (views/workspace/places/placeStore.ts).
  listWidth: 'north-star.list.width',
  docsView: 'north-star.docs.view',
  pdfDark: 'north-star.pdf.dark',
  // Recordings whose sound this browser still holds (state/kept.ts), and whether the line about asking people first was
  // read once (views/workspace/documents/recording.ts, D-519).
  recordingsKept: 'north-star.recordings-kept',
  recordAsked: 'north-star.record-asked',
  // The sites kept live here, by their pieces (views/workspace/documents/live.ts, D-532).
  liveKept: 'north-star.live-kept',
  // A media piece's share of the window beside the canvas (views/workspace/documents/mediaSide.ts, D-534).
  mediaSide: 'north-star.media.side',
  changeLogOff: 'north-star.change-log.off',
  // How many times the workspaces page was opened here and the greeting shown (views/workspaces/greetings.ts, D-484).
  greeting: 'north-star.greeting',
  // The agent's, in this browser (agent/ui/settings.ts): the person's own keys stay here and nowhere else (D-434).
  agentOpenaiKey: 'north-star.agent.openai-key',
  agentAnthropicKey: 'north-star.agent.anthropic-key',
  agentClaudeModels: 'north-star.agent.claude-models',
  agentModel: 'north-star.agent.model',
  agentEffort: 'north-star.agent.effort',
  agentModels: 'north-star.agent.models',
  agentPay: 'north-star.agent.pay',
  // Where the agent's orb stands when it is by nothing (D-535), from the corner: `dx,dy`; none, the corner.
  agentHome: 'north-star.agent.home',
  // The days its morning note was read, and what it noticed that was answered or put off here (D-535), by workspace.
  agentMorning: 'north-star.agent.morning',
  agentHushed: 'north-star.agent.hushed',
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
  // Gone to Google's or Microsoft's sign-in page in this tab, and where to go on to once back (D-493).
  signInAway: 'north-star.sign-in-away',
} as const

// The name an older version kept a key under, as now: `north-star:a:b` was `north-star.a.b`, `northstar.aB.c` was
// `north-star.a-b.c` (but for two, renamed outright). Only a name that is one of today's keys moves: anything else
// (the old filters, deleted where they were kept) is left alone.
const RENAMED: Record<string, string> = { agentUsage: 'agent.usage', agentStub: 'agent.stub' }
const STATIC = new Set<string>([...Object.values(KEY), ...Object.values(SESSION_KEY)].filter((k) => typeof k === 'string'))
const FAMILIES = [KEY.onboarding, KEY.kanbanSoon, KEY.kanbanOrder, KEY.kanbanFolds].map((f) => f(''))
const newName = (old: string): string | null => {
  let now: string
  if (old.startsWith('north-star:')) now = `north-star.${old.slice(11).replaceAll(':', '.')}`
  else if (old.startsWith('northstar.')) now = `north-star.${old.slice(10).replace(/^[a-zA-Z]+/, (w) => RENAMED[w] ?? w).replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`
  else return null
  return STATIC.has(now) || FAMILIES.some((f) => now.startsWith(f) && now.length > f.length) ? now : null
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
