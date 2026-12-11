// Dev only (D-474): the sign-in link just sent, where no mail goes out. The auth emulator keeps the links it would have
// mailed (its `oobCodes`); the situations' stage keeps the last one on the window (src/situations/firebase/auth.ts).
// Read only behind `import.meta.env.DEV`, so a build never carries it.
import { request } from '../state/net'

const EMULATOR_PROJECT = 'demo-north-star'

export async function devSentLink(email: string): Promise<string | null> {
  const stage = (window as { __signInLink?: string }).__signInLink
  if (stage) return stage
  try {
    const r = await request('the auth emulator’s sign-in links')(`http://127.0.0.1:9099/emulator/v1/projects/${EMULATOR_PROJECT}/oobCodes`)
    const { oobCodes = [] } = (await r.json()) as { oobCodes?: { email: string; oobLink: string; requestType: string }[] }
    return oobCodes.filter((c) => c.requestType === 'EMAIL_SIGNIN' && c.email === email).at(-1)?.oobLink ?? null
  } catch {
    return null
  }
}
