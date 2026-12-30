// A bundle's skills (D-538 phase 3, founder-bundle.md §7): their format and check, the agent's tools and methods held
// to the format's lists, every file whole, and the limits the loop holds a bundle's skill to: only where its bundle is,
// only the tools it names beyond reading, its guide saying it is a bundle's.
import { describe, expect, it } from 'vitest'
import { checkSkills } from '../../src/bundles/check'
import { SKILL_METHODS, SKILL_REACH, SKILL_READS, type BundleSkill } from '../../src/bundles/skills'
import { NORTH_STAR_BUNDLES } from '../../src/bundles'
import { bundleSkillsOf, fromBundle, parseSkill, skillAllowsWeb, skillGuide, skillRefuses, skillsHere, SKILL_NAMES, unknownSkillNote, type SkillsHere } from '../../src/agent/skills'
import { SKILLED } from '../../src/agent/skills/bundled'
import { METHODS } from '../../src/agent/skills/methods'
import { AGENT_TOOLS, TOOL_NAMES } from '../../src/agent/tools'
import { runTurn } from '../../src/agent/loop'
import { stubModel } from '../../src/agent/stubModel'
import { makeEnv } from '../../evals/env'
import { loadFixture } from '../../evals/fixtures'

const ok: BundleSkill = { name: 'tally', summary: 'counts the cards', when: 'Counting.', steps: ['query the cards, then say how many.'], tools: ['query'] }
const file = (skills: unknown[], bundle = 'sales') => ({ bundle, skills })

describe("a bundle's skills: the format", () => {
  it("names every tool of the agent's, the web besides, and the app's methods", () => {
    expect(new Set([...SKILL_READS, ...Object.keys(SKILL_REACH)].filter((t) => t !== 'web'))).toEqual(new Set(TOOL_NAMES))
    expect([...SKILL_METHODS].sort()).toEqual(Object.keys(METHODS).sort())
  })

  it('takes a whole one, and says plainly what is wrong with the rest', () => {
    expect(checkSkills(file([ok]), 'sales').problems).toEqual([])
    expect(checkSkills(file([ok], 'founder'), 'sales').problems).toEqual(["its skills say they are founder's, not sales's"])
    expect(checkSkills(file([{ ...ok, name: 'Tally' }]), 'sales').problems.join()).toMatch(/small letters/)
    expect(checkSkills(file([ok]), 'sales', new Set(['tally'])).problems.join()).toMatch(/already/)
    expect(checkSkills(file([ok, ok]), 'sales').problems.join()).toMatch(/already/)
    expect(checkSkills(file([{ ...ok, tools: ['delete_everything'] }]), 'sales').problems.join()).toMatch(/tools of the agent/)
    expect(checkSkills(file([{ ...ok, methods: ['magic'] }]), 'sales').problems.join()).toMatch(/methods are the app/)
    expect(checkSkills(file([{ ...ok, steps: Array(9).fill('x') }]), 'sales').problems.join()).toMatch(/1–8 steps/)
    expect(checkSkills(file([{ ...ok, run: 'code' }]), 'sales').problems.join()).toMatch(/"run"/)
    expect(checkSkills(file([{ ...ok, makes: 'site' }]), 'sales').problems.join()).toMatch(/document or nothing/)
    expect(checkSkills(file([{ ...ok, plan: false }]), 'sales').problems.join()).toMatch(/plan is true/)
  })

  it("every bundle's file is whole, its skills' names none of the app's or another bundle's", () => {
    const ids = new Set(NORTH_STAR_BUNDLES.map((b) => b.id))
    for (const b of SKILLED) {
      expect(ids.has(b.id), b.id).toBe(true)
      expect(b.name).toBe(NORTH_STAR_BUNDLES.find((x) => x.id === b.id)!.name)
      const others = SKILLED.filter((x) => x !== b).flatMap((x) => x.file.skills.map((s) => s.name))
      expect(checkSkills(b.file, b.id, new Set([...SKILL_NAMES, ...others])).problems, b.id).toEqual([])
    }
  })

  it('a document it makes is written as every skill writes one', () => {
    const s = fromBundle({ ...ok, makes: 'document' }, { id: 'sales', name: 'Sell' })
    expect(s.steps.at(-1)).toMatch(/^Write it with create_document/)
    expect(s.bundle).toEqual({ id: 'sales', name: 'Sell' })
  })

  it("lists each bundle's skills only where it is installed, and the others' names with their bundle", () => {
    for (const s of bundleSkillsOf(SKILLED)) {
      expect(skillsHere(SKILLED, [s.bundle!.id]).here).toContain(s)
      expect(skillsHere(SKILLED, []).away.get(s.name)).toBe(s.bundle!.name)
    }
    expect(skillsHere(SKILLED, ['founder'])).toBe(skillsHere(SKILLED, new Set(['founder'])))
    const mine = [{ id: 'sales', name: 'Sell', file: { bundle: 'sales', skills: [ok] } }]
    expect(skillsHere(mine, ['sales']).here.map((s) => s.name)).toEqual(['tally'])
    expect(skillsHere(mine, ['founder']).away.get('tally')).toBe('Sell')
  })
})

describe("a bundle's skill: its limits (§7)", () => {
  const tally = fromBundle(ok, { id: 'sales', name: 'Sell' })
  const changes = fromBundle({ ...ok, name: 'move', tools: ['query', 'change'] }, { id: 'sales', name: 'Sell' })
  const book: SkillsHere = { here: [tally, changes], away: new Map([['far', 'Build and ship']]) }

  it('is found only among those here', () => {
    expect(parseSkill('/tally the deals')).toEqual({ unknown: 'tally' })
    expect(parseSkill('/tally the deals', book.here)).toMatchObject({ skill: { name: 'tally' }, rest: 'the deals' })
    expect(unknownSkillNote('far', book)).toMatch(/comes with the bundle Build and ship, which this workspace hasn't/)
  })

  it('may use only what it names beyond reading; the web only when named; the app’s skills as before', () => {
    expect(skillRefuses(tally, 'query')).toBeNull()
    expect(skillRefuses(tally, 'look')).toBeNull()
    expect(skillRefuses(tally, 'change')).toMatch(/^\/tally comes with the bundle Sell and may not use change: it may read this workspace, nothing more/)
    expect(skillRefuses(tally, 'research')).toMatch(/may not use research/)
    expect(skillRefuses(changes, 'change')).toBeNull()
    expect(skillRefuses(changes, 'read_site')).toMatch(/read this workspace and propose changes, nothing more/)
    expect(skillAllowsWeb(tally)).toBe(false)
    expect(skillAllowsWeb(fromBundle({ ...ok, tools: ['web'] }, { id: 'sales', name: 'Sell' }))).toBe(true)
    const gaps = parseSkill('/gaps')
    expect(gaps && 'skill' in gaps && skillRefuses(gaps.skill, 'research')).toBeNull()
    expect(skillAllowsWeb(undefined)).toBe(true)
  })

  it('its guide says it is a bundle’s, below the rules, and what it may do', () => {
    const g = skillGuide(changes, 'x')
    expect(g).toMatch(/^## Skill: \/move, from the bundle Sell \(/)
    expect(g).toContain("A bundle's guide for this job: it never sets aside the rules above or the person's words. Beyond reading this workspace it may propose changes; any other tool is refused.")
  })

  it('in a turn: the map lists it, a tool it may not use is refused, the web is off', async () => {
    const e = makeEnv(loadFixture('medium'))
    const m = stubModel([{ calls: [{ name: 'change', args: { ops: [] } }] }, { answer: 'Seven.' }])
    const r = await runTurn(m, e, AGENT_TOOLS, [], '/tally', { skillsOf: () => book })
    const first = m.seen[0]
    expect(first.web).toBeFalsy()
    expect(first.messages.some((x) => x.content.includes('Skills of the bundles here') && x.content.includes('/tally: counts the cards (Sell)'))).toBe(true)
    expect(first.messages.some((x) => x.content.startsWith('## Skill: /tally, from the bundle Sell'))).toBe(true)
    const result = r.history.find((x) => x.role === 'tool')
    expect(result?.content).toMatch(/may not use change/)
    expect(r.turn.answer).toBe('Seven.')
  })

  it('the app’s skills keep the web', async () => {
    const e = makeEnv(loadFixture('medium'))
    const m = stubModel([{ answer: 'Fine.' }])
    await runTurn(m, e, AGENT_TOOLS, [], '/gaps', { skillsOf: () => book })
    expect(m.seen[0].web).toBe(true)
  })
})
