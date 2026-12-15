// What someone did since you left, counted for the workspaces page (D-480; REFACTOR-PLAN D4): each thing once.
import { describe, expect, it } from 'vitest'
import { sinceLines } from '../../src/model/glance'
import { talkLine, workedOn } from '../../src/views/workspaces/glanceWords'
import type { ChangeEntry } from '../../src/model/changeLog'

const e = (kinds: ChangeEntry['kinds'], ids: string[], at = 1, by = 'u1'): ChangeEntry => ({ by, at, kinds, ids, actor: 'person' })

describe('sinceLines', () => {
  it('counts the ids of a one-kind entry once', () => {
    expect(workedOn(sinceLines([e(['tasks'], ['t1', 't2'])])[0].kinds)).toBe('2 tasks')
  })

  it('never counts an entry’s ids once for every kind in it', () => {
    // Two card kinds in one entry: 8 cards, not 16.
    const ids = Array.from({ length: 8 }, (_, i) => `c${i}`)
    expect(workedOn(sinceLines([e(['ideas', 'problems'], ids)])[0].kinds)).toBe('8 cards')
  })

  it('counts a card and its place on a plane as one card', () => {
    expect(workedOn(sinceLines([e(['features', 'places'], ['f1', 'plane1_f1'])])[0].kinds)).toBe('a card')
  })

  it('counts the same thing changed twice once', () => {
    expect(workedOn(sinceLines([e(['ideas'], ['i1'], 1), e(['ideas'], ['i1'], 2)])[0].kinds)).toBe('a card')
  })

  it('never says more things than an entry of several kinds touched', () => {
    const ids = Array.from({ length: 13 }, (_, i) => `x${i}`)
    const kinds = sinceLines([e(['pieces', 'ideas', 'edges'], ids)])[0].kinds
    const total = Object.values(kinds).reduce((n, v) => n + v, 0)
    expect(total).toBe(13)
    expect(kinds.pieces).toBeGreaterThanOrEqual(1)
    expect(kinds.edges).toBeGreaterThanOrEqual(1)
  })

  it('keeps people apart, newest first', () => {
    const lines = sinceLines([e(['tasks'], ['t1'], 1, 'a'), e(['tasks'], ['t2'], 5, 'b')])
    expect(lines.map((l) => l.by)).toEqual(['b', 'a'])
  })
  it('says a folder as a folder (D3)', () => {
    expect(workedOn(sinceLines([e(['folders'], ['f1', 'f2'])])[0].kinds)).toBe('2 folders')
  })
})

describe('talkLine', () => {
  const w = (by: string) => ({ by, name: `${by} Kaya` })
  it('names who wrote last, where, and whether it mentions you', () => {
    expect(talkLine({ threads: 1, mentions: 0, at: 1, writers: [w('Ayla')], others: 0 })).toBe('Ayla wrote in a conversation')
    expect(talkLine({ threads: 1, mentions: 1, at: 1, writers: [w('Ayla')], others: 0 })).toBe('Ayla wrote in a conversation that mentions you')
    expect(talkLine({ threads: 3, mentions: 1, at: 1, writers: [w('Ayla'), w('Jonas')], others: 0 })).toBe('Ayla and Jonas wrote in 3 conversations, 1 of them mentions you')
    expect(talkLine({ threads: 2, mentions: 2, at: 1, writers: [w('Ayla')], others: 0 })).toBe('Ayla wrote in 2 conversations that mention you')
    expect(talkLine({ threads: 5, mentions: 0, at: 1, writers: [w('A'), w('B'), w('C')], others: 2 })).toBe('A, B, C and 2 others wrote in 5 conversations')
  })
})
