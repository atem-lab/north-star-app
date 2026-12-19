// Something said to the agent from elsewhere in the app (the card types window's `describe it`, card-types.md §7.2):
// heard by the mounted agent, which opens and takes it as the person's own message. No import of the agent's code.
import { KEY } from './local'

export const askAgent = (text: string) => window.dispatchEvent(new CustomEvent(KEY.askAgent, { detail: text }))

// Listens until the function it gives is called.
export function onAskAgent(fn: (text: string) => void): () => void {
  const on = (e: Event) => fn(String((e as CustomEvent<string>).detail))
  window.addEventListener(KEY.askAgent, on)
  return () => window.removeEventListener(KEY.askAgent, on)
}
