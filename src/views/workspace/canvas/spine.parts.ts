// The spine's later code (D-458, docs/specs/loads.md): the phone's bar and its sheet (D-511), fetched only on a phone.
import { part } from '../../../state/part'

export const phoneSpine = part('the workspace’s phone bar', 'opened', () => import('./PhoneSpine'), {
  waits: { as: 'caller', says: 'nothing at the foot until the bar is here' },
  fails: { as: 'caller', says: 'no bar; the canvas itself still pans and zooms' },
})
