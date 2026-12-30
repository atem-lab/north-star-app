// A bundle's skills (D-538 phase 3, founder-bundle.md §7): their format, apart from format.ts so that what the agent
// and a bundle's page read of it doesn't bring the bundles' types along (and the other way round).
// A skill (phase 3, founder-bundle.md §7): a guide the agent follows for one job, started by a message's `/name`. Only
// in a workspace that has its bundle, only proposing (D-312's previews). What it reaches beyond reading this workspace
// it names in `tools`, and nothing else is open to it (agent/loop.ts refuses the rest); its words are a guide, never
// rules above the app's own. Kept in its bundle's own file, so the types load without its text.
// What a skill must name to do it; what it may name besides, without asking more (reading this workspace, moving what
// the person sees, its own plan). tests/unit/bundleSkills.test.ts holds both to the agent's tools.
export const SKILL_REACH = { change: 'propose changes', research: 'research the web', read_site: 'read a site', web: 'search the web' } as const
export const SKILL_READS = ['search', 'query', 'get', 'view', 'neighbours', 'read_document', 'whats_new', 'structure', 'where_am_i', 'look', 'go_to', 'focus', 'select', 'open_panel', 'show_beside', 'plan', 'progress'] as const
// The app's methods a skill may load with it (agent/skills/methods.ts; the test holds the list to them).
export const SKILL_METHODS = ['momTest', 'jtbd', 'experiment', 'rice', 'swot', 'leanCanvas', 'positioning'] as const
export type BundleSkill = {
  name: string
  summary: string
  usage?: string
  when: string
  steps: string[]
  methods?: (typeof SKILL_METHODS)[number][]
  tools?: string[]
  // A big job: planned first, nothing changed until the person says go.
  plan?: boolean
  // Its guide holds on the person's next message too.
  follows?: boolean
  // What it ends in: `document`, written as the app writes every document a skill makes.
  makes?: 'document'
}
export type BundleSkills = { bundle: string; skills: BundleSkill[] }

// What a skill reaches beyond reading the workspace, in words (`propose changes, research the web`).
export const reachWords = (tools: readonly string[] = []) =>
  tools.filter((t): t is keyof typeof SKILL_REACH => t in SKILL_REACH).map((t) => SKILL_REACH[t]).join(', ')
