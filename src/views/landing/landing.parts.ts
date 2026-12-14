// The landing's later code (D-458, D-474): the email way's form, fetched when it is chosen (or at once when a link
// opened here needs its address). It brings the sign-in ways' code with it (data/signInWays.ts).
import { part } from '../../state/part'

export const emailWay = part('sign-in by email', 'opened', () => import('./EmailWay'), {
  waits: { as: 'soft', says: 'The email form', lines: 2 },
  fails: 'says',
})
// The kit's mark (D-477): `by ATEM` over the name, drawn once the page is idle; till then its place is empty.
export const atemMark = part('the ATEM mark', 'opened', () => import('@atem-lab/kit/mark.js'), {
  waits: { as: 'caller', says: 'nothing: the place beside `by` stays empty until the word is drawn' },
  fails: 'nothing',
})
