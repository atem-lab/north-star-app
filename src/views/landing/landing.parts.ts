// The landing's later code (D-458, D-474): the email way's form, fetched when it is chosen (or at once when a link
// opened here needs its address). It brings the sign-in ways' code with it (data/signInWays.ts).
import { part } from '../../state/part'

export const emailWay = part('sign-in by email', 'opened', () => import('./EmailWay'), {
  waits: { as: 'soft', says: 'The email form', lines: 2 },
  fails: 'says',
})
