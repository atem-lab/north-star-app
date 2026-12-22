// What the agent notices by itself (D-535): facts of the workspace, never a guess.
import { describe, expect, it } from 'vitest'
import { noticed, NOTICES_MAX } from '../../src/agent/notice'

type Ws = Parameters<typeof noticed>[0]
const card = (id: string, type: string, title: string, more = {}) => ({ id, type, title, pieceId: 'p', x: 0, y: 0, tags: [], ...more })
const ws = (o: Record<string, unknown>) => ({ cards: [], evidence: [], tasks: [], pieces: [], edges: [], ...o }) as unknown as Ws
const says = (o: Record<string, unknown>) => noticed(ws(o)).map((n) => n.id.split(':')[0])

describe('what the agent notices', () => {
  it('says nothing about an empty workspace, or a card with no name', () => {
    expect(noticed(ws({}))).toEqual([])
    expect(says({ cards: [card('a', 'problem', ' ')] })).toEqual([])
  })
  it('objects to a card said to be validated with nothing behind it', () => {
    const [n] = noticed(ws({ cards: [card('a', 'problem', 'Too slow', { validation: 'validated' })] }))
    expect([n.objection, n.cards]).toEqual([true, ['a']])
    expect(says({ cards: [card('a', 'problem', 'Too slow', { validation: 'validated' })], evidence: [{ nodeId: 'a', stance: 'supports' }] })).toEqual([])
  })
  it('sees evidence that disagrees, a problem nobody checked and an idea tied to nothing', () => {
    expect(says({ cards: [card('a', 'problem', 'Too slow')], evidence: [{ nodeId: 'a', stance: 'supports' }, { nodeId: 'a', stance: 'contradicts' }] })).toEqual(['torn'])
    expect(says({ cards: [card('a', 'problem', 'Too slow')] })).toEqual(['bare'])
    expect(says({ cards: [card('i', 'idea', 'A shelf')] })).toContain('alone')
    expect(says({ cards: [card('i', 'idea', 'A shelf')], edges: [{ fromId: 'i', toId: 'x' }] })).toEqual([])
  })
  it('joins several of a kind in one line and stops at a few', () => {
    const many = noticed(ws({ cards: [1, 2, 3].map((n) => card(`c${n}`, 'problem', `Problem ${n}`)) }))
    expect(many).toHaveLength(1)
    expect(many[0].cards).toHaveLength(3)
    expect(NOTICES_MAX).toBe(4)
  })
})
