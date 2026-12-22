// Who had the keyboard before the agent took it: given back when it closes (⌘J, Escape, its ×). Shared by the orb
// (always there) and the panel (fetched when it's first opened).
import { agentActions } from './agentStore'

let before: HTMLElement | null = null
// Opened from the orb (D-408), closing gives the keyboard back to it: it is inside the agent, so `remember` skips it.
let fromOrb = false
const inAgent = (el: Element | null) => !!el?.closest('[data-agent]')
export function remember(el: EventTarget | Element | null) {
  if (el instanceof HTMLElement && el !== document.body && !inAgent(el)) before = el
}
export function openAgent(orb = false) {
  fromOrb = orb
  remember(document.activeElement)
  agentActions.open()
}
export function closeAgent() {
  agentActions.close()
  const back = before ?? (fromOrb ? document.querySelector<HTMLElement>('[data-learn=agent-orb]') : null)
  before = null
  fromOrb = false
  requestAnimationFrame(() => {
    const a = document.activeElement
    if (back?.isConnected) back.focus({ preventScroll: true })
    else if (a instanceof HTMLElement && inAgent(a)) a.blur()
  })
}
