// The media piece (D-515, docs/specs/media.md) as situations (D-472, docs/specs/situations.md): a web address pasted
// on the canvas becomes a link in gold, read by the server (memory's stand-in for `lookLink`); when the server can't
// read it the foot says so and nothing is placed; a viewer's paste places nothing.
import type { Situation, Steps } from '../../../situations/situation'

const URL = 'https://www.example.org/menu'
const FIGMA = 'https://www.figma.com/design/lunchflow/Stall-flow'

// A paste as the browser sends it, on the page (sent there whole: the address comes as its argument).
const paste = (text: string) => {
  const dt = new DataTransfer()
  dt.setData('text/plain', text)
  document.body.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }))
}
const VIDEO = 'https://vimeo.com/76979871'
const links = () => document.querySelectorAll('[data-kind="media"]').length

// The last link's right-click.
const menuOfLink = () => {
  const piece = [...document.querySelectorAll<HTMLElement>('[data-kind="media"]')].at(-1)!
  const r = piece.getBoundingClientRect()
  piece.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2, button: 2 }))
}
const framed = () => {
  const may = document.querySelector('iframe[sandbox]')?.getAttribute('sandbox') ?? ''
  return may.includes('allow-scripts') && !may.includes('top-navigation')
}

// A link to a site that may be framed, pasted, and `use it` picked in its right-click.
const useSite = async (s: Steps) => {
  await s.sees('01 Lunch')
  await s.read(paste, 'https://example.com/')
  await s.sees('A page on example.com')
  await s.read(menuOfLink)
  const row = '[data-key="use"]'
  // The menu come whole, and what a press there lands on is the row.
  await s.until('`use it` in its menu, still', async () =>
    s.read(async (sel) => {
      const at = () => document.querySelector(sel)?.getBoundingClientRect()
      const was = at()
      await new Promise((done) => setTimeout(done, 300))
      const r = at()
      return !!was && !!r && was.x === r.x && was.y === r.y && !!document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest(sel)
    }, row),
  )
  await (s.page as { click: (sel: string) => Promise<void> }).click(row)
  await s.sees('unfocus')
}

// Pasted, the foot says it couldn't be added, and nothing is placed.
const notAdded: Situation['steps'] = async (s) => {
  await s.sees('01 Lunch')
  const before = await s.read(links)
  await s.read(paste, URL)
  await s.sees('couldn’t be added')
  s.check('no piece placed', (await s.read(links)) === before)
}

const situations: Situation[] = [
  {
    name: 'an address pasted becomes a link in gold',
    system: 'canvas',
    page: 'workspace',
    path: '/workspaces/pazar',
    sees: 'A web address pasted on the canvas: a gold piece where you look, the page it names, its address at the foot.',
    steps: async (s) => {
      await s.sees('01 Lunch')
      const before = await s.read(links)
      await s.read(paste, URL)
      await s.sees('A page on example.org')
      s.check('one media piece more', (await s.read(links)) === before + 1)
    },
    from: 'D-515',
  },
  {
    name: 'a link the server can’t read says why and places nothing',
    system: 'canvas',
    page: 'workspace',
    path: '/workspaces/pazar',
    given: { faults: ['call:lookLink:refused'] },
    sees: 'The server refuses the address: the foot says the site couldn’t be added, and no piece comes.',
    steps: notAdded,
    from: 'D-515',
  },
  {
    name: 'a link read slowly says so at the foot',
    system: 'canvas',
    page: 'workspace',
    path: '/workspaces/pazar',
    given: { faults: ['call:lookLink:slow:3000'] },
    sees: 'The server takes its time: the foot says `Reading example.org` until the gold piece comes.',
    steps: async (s) => {
      await s.sees('01 Lunch')
      await s.read(paste, URL)
      await s.sees('Reading example.org')
      await s.sees('A page on example.org', 8000)
    },
    covers: ['call:lookLink:slow'],
    from: 'D-515',
  },
  {
    name: 'a link whose reading fails says why',
    system: 'canvas',
    page: 'workspace',
    path: '/workspaces/pazar',
    given: { faults: ['call:lookLink:fails'] },
    sees: 'The server call fails: the foot says the site couldn’t be added, and no piece comes.',
    steps: notAdded,
    covers: ['call:lookLink:fails'],
    from: 'D-515',
  },
  {
    name: 'a link whose write is refused places nothing',
    system: 'canvas',
    page: 'workspace',
    path: '/workspaces/pazar',
    given: { faults: ['write:documents:refused'] },
    sees: 'The site is read but the write is refused: the foot says the site couldn’t be added, and no piece comes.',
    steps: notAdded,
    covers: ['action:add a link:refused'],
    from: 'D-515',
  },
  {
    name: 'a viewer’s paste places nothing',
    system: 'canvas',
    page: 'workspace',
    path: '/workspaces/pazar',
    given: { person: 'viewer' },
    sees: 'A viewer pastes an address on the canvas: nothing is read and nothing placed.',
    steps: async (s) => {
      await s.sees('01 Lunch')
      const before = await s.read(links)
      await s.read(paste, URL)
      await new Promise((r) => setTimeout(r, 800))
      s.check('no piece placed', (await s.read(links)) === before)
    },
    from: 'D-515',
  },
  {
    name: 'a site that may be framed, too small to use where it is, opens in its focus',
    system: 'canvas',
    page: 'workspace',
    path: '/workspaces/pazar',
    sees: 'A link to a site that allows it: small on the screen, `use it` in its menu opens its focus, the site filling the page.',
    steps: async (s) => {
      await useSite(s)
      await s.until('its site, sandboxed', () => s.read(framed))
    },
    from: 'D-518',
  },
  {
    name: 'a video’s address stands as its picture, with its length',
    system: 'canvas',
    page: 'workspace',
    path: '/workspaces/pazar',
    sees: 'A Vimeo address pasted: a gold piece at the video’s shape, how long it is and a play sign; nothing plays and no player is there yet.',
    steps: async (s) => {
      await s.sees('01 Lunch')
      await s.read(paste, VIDEO)
      await s.sees('4:32')
      s.check('its play sign', await s.read(() => !!document.querySelector('[data-kind="media"] button[aria-label="play it here"]')))
      s.check('no player before anyone asked', await s.read(() => !document.querySelector('iframe[sandbox]')))
    },
    from: 'D-519',
  },
  {
    name: 'a live site’s code comes slowly',
    system: 'canvas',
    page: 'workspace',
    path: '/workspaces/pazar',
    given: { faults: ['code:live site:slow:3000'] },
    sees: 'The site’s focus, empty over its dock until its code is here, then the site.',
    steps: async (s) => {
      await useSite(s)
      s.check('no site while its code comes', !(await s.read(framed)))
      await s.until('its site', () => s.read(framed), 8000)
    },
    covers: ['part:live site:waits'],
    from: 'D-518',
  },
  {
    name: 'a live site whose code can’t come says so',
    system: 'canvas',
    page: 'workspace',
    path: '/workspaces/pazar',
    given: { faults: ['code:live site:fails'] },
    sees: 'The site’s focus with the red lamp, why, and `try again`; its dock still leads out.',
    steps: async (s) => {
      await useSite(s)
      await s.sees('try again')
    },
    covers: ['part:live site:fails'],
    from: 'D-518',
  },
  {
    name: 'an embed whose page can’t be read is named from its address',
    system: 'canvas',
    page: 'workspace',
    path: '/workspaces/pazar',
    given: { faults: ['code:embed addresses:slow:2000'] },
    sees: 'A Figma address pasted, its page not answering: the foot says it is being read, then the gold piece, named as the file is.',
    steps: async (s) => {
      await s.sees('01 Lunch')
      await s.read(paste, FIGMA)
      await s.sees('Reading figma.com')
      await s.sees('Stall flow', 8000)
    },
    covers: ['part:embed addresses:waits'],
    from: 'D-518',
  },
  {
    name: 'an embed neither read nor named isn’t added',
    system: 'canvas',
    page: 'workspace',
    path: '/workspaces/pazar',
    given: { faults: ['code:embed addresses:fails'] },
    sees: 'A Figma address pasted, its page not answering and our own list not fetched: the foot says it couldn’t be added.',
    steps: async (s) => {
      await s.sees('01 Lunch')
      const before = await s.read(links)
      await s.read(paste, FIGMA)
      await s.sees('couldn’t be added')
      s.check('no piece placed', (await s.read(links)) === before)
    },
    covers: ['part:embed addresses:fails'],
    from: 'D-518',
  },
]

export default situations
