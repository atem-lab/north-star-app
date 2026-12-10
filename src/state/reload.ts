// A chunk that can't be fetched most often means a new version was deployed: Pages drops the old chunks, so a tab opened
// before that can't load them. It reloads once, onto the new version; not again within a minute, so a chunk that
// really can't load shows its error instead of looping. Apart from chunks.ts (which names the pages' chunks), so a
// part that only needs the reload doesn't bring those pages along (the lessons' demo draws Settings).
import { SESSION_KEY, keepSession, readSession } from './local'

const RELOADED = SESSION_KEY.chunkReload
const RELOAD_GAP_MS = 60_000 // tokens-ok: how long a reload counts as just done, not a design value

// Reloads the tab unless it did so a moment ago; says whether it did. With storage blocked it can't tell, so it never
// reloads by itself (it could loop): the error shows, with its own reload button.
function reloaded(): boolean {
  const last = Number(readSession(RELOADED) ?? 0)
  if (Date.now() - last <= RELOAD_GAP_MS) return false
  if (!keepSession(RELOADED, String(Date.now()))) return false
  location.reload()
  return true
}

// Code that couldn't be fetched, in words a person can read: what a part's `load()` fails with (state/part.ts), so
// whoever shows the failure's message (a line at the foot, the chat) shows this and not the browser's own sentence
// ("Failed to fetch dynamically imported module"), which stays as its `cause`.
// Offline it says so (`offline`): no new version is to blame, and no reload is spent on it.
export const NOT_FETCHED = 'This couldn’t be fetched. Check your connection, then try again.'
export const OFFLINE = 'You’re offline. Check your connection, then try again.'
export class NotFetched extends Error {
  constructor(
    cause: unknown,
    readonly offline = false,
  ) {
    super(offline ? OFFLINE : NOT_FETCHED, { cause })
    this.name = 'NotFetched'
  }
}
export const isOffline = (e: unknown) => e instanceof NotFetched && e.offline

// A file of code that can't be fetched reads the same in every browser once it's thrown: a dynamic import's failure.
const fetchFailed = (e: unknown) => e instanceof Error && /dynamically imported module|Importing a module script failed|error loading dynamically/i.test(e.message)
export const isChunkError = (e: unknown) => e instanceof NotFetched || fetchFailed(e)

// For a fetch of code that failed: reloads if that is what failed (anything else, a part that threw as it ran, is not
// a new version's doing) and the browser is online (offline, a reload would only fail too), then hands the failure on.
export function reloadOnce(error: unknown): never {
  if (!isChunkError(error) || error instanceof NotFetched) throw error
  const offline = typeof navigator !== 'undefined' && navigator.onLine === false
  if (!offline) reloaded()
  throw new NotFetched(error, offline)
}
