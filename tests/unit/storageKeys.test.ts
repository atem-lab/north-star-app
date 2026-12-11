// @vitest-environment happy-dom
// Every key this browser keeps is named once, in state/local.ts, spelt `north-star.` (A2 of the refactor); what an older
// version kept under `northstar.` or `north-star:` is moved once to its new name at boot, so nobody loses a setting or a
// key they saved.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { KEY, SESSION_KEY, moveOldKeys } from '../../src/state/local'

afterEach(() => {
  localStorage.clear()
  sessionStorage.clear()
})

describe('the keys', () => {
  it('are all spelt north-star. and none twice', () => {
    const all = [
      ...Object.values(KEY).map((k) => (typeof k === 'function' ? k('ID') : k)),
      ...Object.values(SESSION_KEY),
    ]
    for (const k of all) expect(k).toMatch(/^north-star\.[a-z][a-zA-Z0-9.-]*$/)
    expect(new Set(all).size).toBe(all.length)
  })

  it('no file in src names a key by hand', () => {
    const hand = /['"`](northstar\.|north-star[.:])(?!workspace)/
    // Not storage: the export file's format name, a cache key's salt, the dev stub's output mark, and the old filter
    // prefixes deleted on load. A situation (`*.situation.ts`) may play a browser an older version wrote to.
    const allowed = /north-star\.workspace|north-star:\$\{wid\}|DEV_STUB_MARK = |north-star:(kanban-)?filter:/
    const bad: string[] = []
    const walk = (dir: string) => {
      for (const f of readdirSync(dir)) {
        const p = join(dir, f)
        if (statSync(p).isDirectory()) walk(p)
        else if (/\.tsx?$/.test(f) && !/\.(test|situation)\.ts$/.test(f) && p !== join('src', 'state', 'local.ts'))
          readFileSync(p, 'utf8').split('\n').forEach((line, i) => {
            if (hand.test(line) && !allowed.test(line) && !line.trim().startsWith('//')) bad.push(`${p}:${i + 1}: ${line.trim()}`)
          })
      }
    }
    walk('src')
    expect(bad).toEqual([])
  })
})

describe('moving what an older version kept', () => {
  it('moves each old name to its new one, the value as it was, and drops the old', () => {
    localStorage.setItem('northstar.agent.openaiKey', 'sk-test-abc')
    localStorage.setItem('northstar.panel.width', '480')
    localStorage.setItem('north-star:split', '0.4')
    localStorage.setItem('north-star:onboarding:u1', '{"a":1}')
    localStorage.setItem('north-star:kanban-order:d1', '["x"]')
    localStorage.setItem('north-star.theme', 'light')
    sessionStorage.setItem('north-star:dev-release', 'sample')
    moveOldKeys()
    expect(localStorage.getItem(KEY.agentOpenaiKey)).toBe('sk-test-abc')
    expect(localStorage.getItem(KEY.panelWidth)).toBe('480')
    expect(localStorage.getItem(KEY.split)).toBe('0.4')
    expect(localStorage.getItem(KEY.onboarding('u1'))).toBe('{"a":1}')
    expect(localStorage.getItem(KEY.kanbanOrder('d1'))).toBe('["x"]')
    expect(localStorage.getItem(KEY.theme)).toBe('light')
    expect(sessionStorage.getItem(SESSION_KEY.devRelease)).toBe('sample')
    for (const old of ['northstar.agent.openaiKey', 'northstar.panel.width', 'north-star:split', 'north-star:onboarding:u1', 'north-star:kanban-order:d1'])
      expect(localStorage.getItem(old), old).toBeNull()
    expect(sessionStorage.getItem('north-star:dev-release')).toBeNull()
  })

  it('every name an older version used moves to its key', () => {
    const old: Record<string, string> = {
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
      'north-star:onboarding:u1': KEY.onboarding('u1'),
      'north-star:kanban-soon:d1': KEY.kanbanSoon('d1'),
      'north-star:kanban-order:d1': KEY.kanbanOrder('d1'),
      'north-star:kanban-folds:p1': KEY.kanbanFolds('p1'),
    }
    for (const k of Object.keys(old)) localStorage.setItem(k, k)
    sessionStorage.setItem('north-star:dev-onboarding-sandbox', 'x')
    moveOldKeys()
    for (const [k, now] of Object.entries(old)) expect(localStorage.getItem(now), k).toBe(k)
    expect(localStorage.length).toBe(Object.keys(old).length)
    expect(sessionStorage.getItem(SESSION_KEY.devSandbox)).toBe('x')
  })

  it('a value already under the new name wins; the old one goes', () => {
    localStorage.setItem(KEY.agentModel, 'new')
    localStorage.setItem('northstar.agent.model', 'old')
    moveOldKeys()
    expect(localStorage.getItem(KEY.agentModel)).toBe('new')
    expect(localStorage.getItem('northstar.agent.model')).toBeNull()
  })

  it('leaves alone what it does not know, the old filters (deleted elsewhere) too', () => {
    localStorage.setItem('north-star:filter:p1', '{}')
    localStorage.setItem('someone-else', '1')
    moveOldKeys()
    expect(localStorage.getItem('north-star:filter:p1')).toBe('{}')
    expect(localStorage.getItem('someone-else')).toBe('1')
  })

  it('storage refused: nothing thrown', () => {
    const real = Object.getOwnPropertyDescriptor(window, 'localStorage')!
    Object.defineProperty(window, 'localStorage', { configurable: true, get: () => { throw new Error('refused') } })
    try {
      expect(() => moveOldKeys()).not.toThrow()
    } finally {
      Object.defineProperty(window, 'localStorage', real)
    }
  })
})
