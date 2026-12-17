// read_site's readers (D-502): a provider that refuses or finds nothing with the search held to the site is asked
// again with the web open, and only the site's pages are kept.
import { describe, expect, it } from 'vitest'
import { readSite } from '../../src/agent/siteRead'
import { webTool } from '../../src/agent/anthropic'
import type { AgentEnv, AgentModel, ModelRequest, ModelResponse } from '../../src/agent/contract'

const USAGE = { input: 1, output: 1 }
const answer = (text: string, urls: string[]): ModelResponse => ({ text, toolCalls: [], usage: USAGE, stop: 'end', web: { queries: ['q'], sources: urls.map((url) => ({ url, cited: true })) } })

function model(on: (req: ModelRequest) => ModelResponse): AgentModel & { asked: ModelRequest[] } {
  const asked: ModelRequest[] = []
  return { name: 'fake', asked, respond: async (req: ModelRequest) => (asked.push(req), on(req)) } as unknown as AgentModel & { asked: ModelRequest[] }
}
const env = (m: AgentModel) => ({ model: m }) as unknown as AgentEnv & { model: AgentModel }

describe('read_site', () => {
  it('reads with the search held to the site when the provider can', async () => {
    const m = model(() => answer('Acme sells widgets ([about](https://acme.com/about)).', ['https://acme.com/about']))
    const out = await readSite(env(m), 'www.acme.com/en/', '')
    expect(out.ok).toBe(true)
    expect(m.asked).toHaveLength(4)
    expect(m.asked.every((r) => r.domains?.[0] === 'acme.com')).toBe(true)
  })

  it('asks again with the web open when the held search fails, keeping only the site’s pages', async () => {
    const m = model((req) =>
      req.domains?.length
        ? { text: '', toolCalls: [], usage: USAGE, stop: 'error', error: 'allowed_domains outside the organisation list' }
        : answer('Acme sells widgets.', ['https://investors.acme.com/report', 'https://news.other.com/acme']),
    )
    const out = await readSite(env(m), 'acme.com', '')
    expect(out.ok).toBe(true)
    expect(m.asked).toHaveLength(8)
    expect(m.asked.slice(4).every((r) => !r.domains && /site:acme\.com/.test(r.messages.map((x) => x.content).join(' ')))).toBe(true)
    expect(out.web?.sources.map((s) => s.url)).toEqual(['https://investors.acme.com/report'])
  })

  it('counts the site’s links in a reader’s answer when its search cites none (a provider reading results in its own code)', async () => {
    const m = model(() => answer('Acme sells widgets ([about](https://www.acme.com/about)).', []))
    const out = await readSite(env(m), 'acme.com', '')
    expect(out.ok).toBe(true)
    expect(m.asked).toHaveLength(4)
  })

  it('on Claude, a search held to a site is the basic one, with no code execution under it', () => {
    expect(webTool('claude-opus-5-5', 5, ['acme.com'])).toMatchObject({ type: 'web_search_20250305', allowed_domains: ['acme.com'] })
    expect(webTool('claude-opus-5-5', 5).type).toBe('web_search_20260209')
  })

  it('says why when nothing of the site can be read, and writes nothing from memory', async () => {
    const m = model(() => ({ text: 'I could not search.', toolCalls: [], usage: USAGE, stop: 'end', web: { queries: ['q'], sources: [], errors: ['unavailable'] } }))
    const out = await readSite(env(m), 'acme.com', '')
    expect(out.ok).toBe(false)
    expect(out.text).toMatch(/the web search failed \(unavailable\)/)
    expect(out.text).toMatch(/word for word/)
  })
})
