// Said to the agent from elsewhere in the app, with no import of its code; heard by the mounted agent.
//   askAgent       words, taken as the person's own message (the card types window's `describe it`, card-types.md §7.2)
//   askAgentInTalk `@agent` written in a conversation (D-535): it answers its writer, who sends the answer there or not
//   askAgentAt     an empty spot double-clicked (D-535): it comes there and asks what goes there
import { KEY } from './local'

// A place on a canvas (`canvas`) or in a plane (its id), in that space's px.
export type Spot = { space: string; x: number; y: number }
// A conversation of Talk it was asked in: `text` as written there, `before` what was said before it.
export type InTalk = { thread: string; name: string; text: string; before: string; card?: string }
export type Asked = { text: string } | { spot: Spot } | { talk: InTalk }

const say = (detail: Asked) => void window.dispatchEvent(new CustomEvent<Asked>(KEY.askAgent, { detail }))
export const askAgent = (text: string) => say({ text })
export const askAgentInTalk = (talk: InTalk) => say({ talk })
export const askAgentAt = (spot: Spot) => say({ spot })

// Listens until the function it gives is called.
export function onAskAgent(fn: (asked: Asked) => void): () => void {
  const on = (e: Event) => fn((e as CustomEvent<Asked>).detail)
  window.addEventListener(KEY.askAgent, on)
  return () => window.removeEventListener(KEY.askAgent, on)
}
