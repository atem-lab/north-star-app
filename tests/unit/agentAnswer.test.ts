// What an answer carries besides its words (D-535, src/agent/answer.ts).
import { describe, expect, it } from 'vitest'
import { numbered, partsOf, howSureOf } from '../../src/agent/answer'

describe('an answer', () => {
  it('says how sure a line is, and hides one still being written', () => {
    expect(howSureOf('1. c4 has no evidence {data: 0 of 6 have any}.')).toEqual({ text: '1. c4 has no evidence', sure: { how: 'data', why: '0 of 6 have any' } })
    expect(howSureOf('Cooks leave in winter {guess}')).toEqual({ text: 'Cooks leave in winter', sure: { how: 'guess', why: '' } })
    expect(howSureOf('Cooks leave {gue')).toEqual({ text: 'Cooks leave' })
    expect(howSureOf('Cooks leave {guess: nobody ask')).toEqual({ text: 'Cooks leave' })
    expect(howSureOf('A plain line')).toEqual({ text: 'A plain line' })
  })
  it('takes the choices and what it learned off the end only', () => {
    expect(partsOf('Which one?\n\n> The lunch plane\n> All of them')).toEqual({ body: 'Which one?', choices: ['The lunch plane', 'All of them'] })
    expect(partsOf('Done.\nremember: prices are in euros')).toEqual({ body: 'Done.', choices: [], learned: 'prices are in euros' })
    expect(partsOf('> a quote\nand after it')).toEqual({ body: '> a quote\nand after it', choices: [] })
  })
  it('numbers each card once, by the first it names', () => {
    expect(numbered('1. c4 is bare {links: none}\n2) c4 again\n3. t2 is late\n4. **c9** and c4')).toEqual([{ n: 1, short: 'c4', sure: { how: 'links', why: 'none' } }, { n: 4, short: 'c9' }])
  })
})
