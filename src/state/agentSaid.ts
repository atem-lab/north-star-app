// What the agent has to say to this person (D-535), for the parts of the app that show it without its code: Talk lists
// what ended while they were away as a message from it. The mounted agent fills it; `open` takes them to it.
import { create } from 'zustand'

export type AgentSaid = { id: string; text: string; at: number }
export const useAgentSaid = create<{ said: AgentSaid[]; open: (id: string) => void }>(() => ({ said: [], open: () => {} }))
