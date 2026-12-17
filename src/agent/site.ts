// `read_site` (`/business-model`, the Catalyst demo, D-502): a company's own website read by researchers held to that
// site; what it does is siteRead.ts. A plain import, not a part: the server's agent runs the same tools, and a part
// (state/part.ts) is the browser's (tests/unit/serverAgent.test.ts). Pure: no React, no Firebase.
import { toolDef, type AgentTool } from './contract'
import { readSite } from './siteRead'
import { kept as cut } from '../model/words'

const FOCUS_MAX = 300

export const readSiteTool: AgentTool = {
  def: toolDef(
    'read_site',
    "Read a company's own website for /business-model: researchers search only that site, one per part of the business model (who it serves, what it offers, how it runs, money), and return what the pages state with their links, then the rules for the model's 12 sections. Give the address as the person wrote it. Changes nothing.",
    {
      properties: {
        url: { type: 'string', description: 'the site, as the person wrote it (axelspringer.com/en/)' },
        focus: { type: 'string', description: `optional: what the person wants to look at most (≤ ${FOCUS_MAX} characters)` },
      },
      required: ['url'],
    },
  ),
  kind: 'read',
  run: async (env, a) => {
    if (env.skill !== 'business-model') return { ok: false, text: 'read_site runs only in /business-model. For one fact, search the web yourself.' }
    if (!env.model) return { ok: false, text: 'read_site has no model to run here' }
    return readSite({ ...env, model: env.model }, a.url, cut(a.focus, FOCUS_MAX))
  },
}
