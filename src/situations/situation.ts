// What a situation is (D-472, docs/specs/situations.md §1, §6): a path in the app and what is true around it, what a
// person sees in words, the checks that hold it, and which things of the inventory it covers. Written as
// `X.situation.ts` beside what it is about (an array of them, `export default`); `npm run check:situations`
// (scripts/check-situations.mjs) opens each on the stage (`npm run situations`, Firebase in memory) in headless Chrome.
// Imports nothing: the runner (Node) and the dev page read this file as it is.

// The values of the axes a situation can give (§2); the stage's address carries all but `os` and `device`.
export type PersonKey = 'owner' | 'editor' | 'viewer' | 'new' | 'invited' | 'asking' | 'lab-admin' | 'signed-out'
export type Device = 'desktop' | 'laptop' | 'tablet' | 'phone'
export type Given = {
  person?: PersonKey
  data?: 'pazar' | 'none'
  // `door:name part:how[:ms]` (src/situations/faults.ts).
  faults?: string[]
  theme?: 'dark' | 'light' | 'system'
  motion?: 'full' | 'reduced' | 'system'
  // The interface's size in %, 75–150.
  size?: number
  background?: 'on' | 'off'
  // What the computer itself says (for `system`): a light theme, less motion.
  os?: { light?: boolean; reduced?: boolean }
  device?: Device
  // What the browser kept from before the page loads (old keys, D-470): name → value.
  kept?: Record<string, string>
}

export const DEVICES: Record<Device, { width: number; height: number; touch?: boolean }> = {
  desktop: { width: 1440, height: 900 },
  laptop: { width: 1280, height: 720 },
  tablet: { width: 1024, height: 1366, touch: true },
  phone: { width: 390, height: 844, touch: true },
}

// What a situation's steps are handed (the runner's, as check:flows' helpers).
export type Steps = {
  // The page, for what the helpers don't say (puppeteer's Page).
  page: unknown
  // The page's text as a person reads it, spaces folded.
  text: () => Promise<string>
  // Waits until `ok` holds (asked every 100 ms) or fails saying `what`.
  until: (what: string, ok: () => Promise<boolean> | boolean, ms?: number) => Promise<void>
  // Waits until the page's text holds `words`, in any case (buttons are drawn in capitals, D-477).
  sees: (words: string, ms?: number) => Promise<void>
  // A real press on the button or link that says `words` (its own text or its label).
  press: (words: string) => Promise<void>
  key: (key: string) => Promise<void>
  // Types `text` where the keyboard is (a field focused, or pressed first).
  type: (text: string) => Promise<void>
  // The page loaded again, as a person's reload: it waits until the page shows.
  reload: () => Promise<void>
  // Runs `fn` in the page: it sees only `arg`, nothing of the file it is written in.
  read: <T, A = undefined>(fn: (arg: A) => T, arg?: A) => Promise<T>
  // How many times the page has loaded since the situation began (a reload counts one more).
  loads: () => Promise<number>
  // Fails with `what` unless `ok`.
  check: (what: string, ok: boolean) => void
  // The browser offline or back.
  offline: (on: boolean) => Promise<void>
}

// The middle of the last thing `sel` finds (a plane's cards are drawn twice, the focus's last), on the screen.
export const middleOf = (s: Steps, sel: string) =>
  s.read((q) => {
    const r = [...document.querySelectorAll(q)].pop()!.getBoundingClientRect()
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
  }, sel)
// The same once it has stopped moving (a plane fitting, a view gliding).
export async function restingAt(s: Steps, sel: string) {
  let was = await middleOf(s, sel)
  await s.until(`${sel} should come to rest`, async () => {
    const now = await middleOf(s, sel)
    const still = now.x === was.x && now.y === was.y
    was = now
    return still
  })
  return was
}

export type Situation = {
  name: string
  // Where it belongs on the dev page (§7): a system, and the page it's on.
  system: string
  page: string
  // The address in the app, with its own query (`/workspaces/pazar?focus=p-lunch`).
  path: string
  given?: Given
  // What a person sees, in words.
  sees: string
  // What a person does, and the checks (none: arriving is the situation).
  steps?: (s: Steps) => Promise<void>
  // The steps begin as soon as the page has loaded, before it shows (what the curtain holds is the situation).
  early?: boolean
  // The inventory's ids it covers (scripts/situations-inventory.mjs), and the decision or fix it holds.
  covers?: string[]
  from?: string
}

// The stage's address for a situation (vite.situations.config.ts reads it): its path with `person`, `data`, every
// `fault`, the settings and what the browser kept added. `os` and `device` aren't in it: the browser or the frame is.
export function addressOf(s: Pick<Situation, 'path' | 'given'>): string {
  const [path, query = ''] = s.path.split('?')
  const q = new URLSearchParams(query)
  const g = s.given ?? {}
  // Always named: the stage keeps the person for the tab, and the viewer's frames share one.
  q.set('person', g.person ?? 'owner')
  q.set('data', g.data ?? 'pazar')
  for (const f of g.faults ?? []) q.append('fault', f)
  // The settings and what the browser kept: the stage puts them in the page's own storage before the first paint.
  if (g.theme) q.set('theme', g.theme)
  if (g.motion) q.set('motion', g.motion)
  if (g.size) q.set('size', String(g.size))
  if (g.background) q.set('background', g.background)
  if (g.kept && Object.keys(g.kept).length) q.set('kept', JSON.stringify(g.kept))
  const qs = q.toString()
  return qs ? `${path}?${qs}` : path
}
