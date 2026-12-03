// A chunk that can't be fetched most often means a new version was deployed: Pages drops the old chunks, so a tab opened
// before that can't load them. It reloads once, onto the new version; not again within a minute, so a chunk that
// really can't load shows its error instead of looping. Apart from chunks.ts (which names the pages' chunks), so a
// part that only needs the reload doesn't bring those pages along (the lessons' demo draws Settings).
import { keepSession, readSession } from './local'

const RELOADED = 'north-star.chunk-reload'
const RELOAD_GAP_MS = 60_000 // tokens-ok: how long a reload counts as just done, not a design value

// Reloads the tab unless it did so a moment ago; says whether it did. With storage blocked it can't tell, so it never
// reloads by itself (it could loop): the error shows, with its own reload button.
export function reloaded(): boolean {
  const last = Number(readSession(RELOADED) ?? 0)
  if (Date.now() - last <= RELOAD_GAP_MS) return false
  if (!keepSession(RELOADED, String(Date.now()))) return false
  location.reload()
  return true
}

// A file of code that can't be fetched reads the same in every browser once it's thrown: a dynamic import's failure.
export const isChunkError = (e: unknown) =>
  e instanceof Error && /dynamically imported module|Importing a module script failed|error loading dynamically/i.test(e.message)

// For a fetch of code that failed: reloads if that is what failed (anything else, a part that threw as it ran, is not
// a new version's doing), then hands the failure on.
export function reloadOnce(error: unknown): never {
  if (isChunkError(error)) reloaded()
  throw error
}
