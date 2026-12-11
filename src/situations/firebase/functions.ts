// `firebase/functions` on the situations' stage (D-472, docs/specs/situations.md §4): a server function answered by a
// stand-in kept here. One with none yet fails, saying so, rather than pretending: give it one when a situation needs it.
// Faults (`call:<name>:<how>`) act before this, at the door. Never in a build of the app.
import { memory } from './memory'

type Data = Record<string, unknown>
const STAND_INS: Record<string, (data: Data) => unknown> = {
  // The copy of who may do what (D-426): the memory has no rules to keep it for.
  syncAccess: () => ({ ok: true }),
  // Deleting the account (D-432): the stage only says it went; signing out follows in the app.
  deleteAccount: () => ({ ok: true }),
}

export const getFunctions = () => ({ type: 'functions' })
export const connectFunctionsEmulator = () => {}
export function httpsCallable(_f: unknown, name: string) {
  return async (data: Data) => {
    await memory.answer()
    const stand = STAND_INS[name]
    if (!stand) throw Object.assign(new Error(`${name} has no stand-in on the situations' stage yet`), { code: 'functions/unimplemented' })
    return { data: stand(data ?? {}) }
  }
}
