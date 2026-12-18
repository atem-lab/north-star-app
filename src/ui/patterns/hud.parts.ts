// The HUD's later code (D-458, docs/specs/loads.md): the phone's bar and its menu (D-511), fetched only on a phone.
import { part } from '../../state/part'

export const phoneBar = part('the phone’s bar', 'opened', () => import('./PhoneBar'), {
  waits: { as: 'caller', says: 'nothing at the foot until the bar is here' },
  fails: { as: 'caller', says: 'no bar; the page itself still finds, makes and joins' },
})
