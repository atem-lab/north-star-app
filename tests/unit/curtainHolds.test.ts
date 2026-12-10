// The loading curtain's holds (state/curtain.ts, B3 of the refactor): a page holds it under one key, its code and its
// data alike, with the words its part declares (app/app.parts.ts); a key held twice stays held until both let go; no
// hold shows a bare key.
import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it } from 'vitest'
import { useCurtain } from '../../src/state/curtain'
import { backofficePage, workspacePage, workspacesPage } from '../../src/app/app.parts'

const { hold, release } = useCurtain.getState()
beforeEach(() => useCurtain.setState({ holds: {} }))

describe('the curtain', () => {
  it('a key held twice stays held until both let go, with the first words', () => {
    hold('workspace', 'opening workspace')
    hold('workspace', 'something else')
    release('workspace')
    expect(useCurtain.getState().holds).toEqual({ workspace: 'opening workspace' })
    release('workspace')
    expect(useCurtain.getState().holds).toEqual({})
  })

  it('each page holds under one key, its part’s, with words', () => {
    for (const p of [workspacesPage, workspacePage, backofficePage]) {
      const w = p.shows.waits
      expect(w.as).toBe('curtain')
      if (w.as !== 'curtain') continue
      expect(w.key).not.toMatch(/-code$/)
      expect(w.says.length).toBeGreaterThan(0)
    }
  })

  it('no page holds it by a key of its own', () => {
    for (const f of ['src/views/workspaces/Workspaces.tsx', 'src/views/workspace/canvas/WorkspaceLayout.tsx', 'src/views/backoffice/Backoffice.tsx'])
      expect(readFileSync(f, 'utf8'), f).not.toMatch(/useHoldCurtain\(/)
  })
})
