// The media piece (D-515, docs/specs/media.md) as situations (D-472, docs/specs/situations.md): a web address pasted
// on the canvas becomes a link in gold, read by the server (memory's stand-in for `lookLink`); when the server can't
// read it the foot says so and nothing is placed; a viewer's paste places nothing.
import type { Situation } from '../../../situations/situation'

const URL = 'https://www.example.org/menu'

// A paste as the browser sends it, on the page (sent there whole: the address comes as its argument).
const paste = (text: string) => {
  const dt = new DataTransfer()
  dt.setData('text/plain', text)
  document.body.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }))
}
const links = () => document.querySelectorAll('[data-kind="media"]').length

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
    steps: async (s) => {
      await s.sees('01 Lunch')
      const before = await s.read(links)
      await s.read(paste, URL)
      await s.sees('couldn’t be added')
      s.check('no piece placed', (await s.read(links)) === before)
    },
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
    steps: async (s) => {
      await s.sees('01 Lunch')
      const before = await s.read(links)
      await s.read(paste, URL)
      await s.sees('couldn’t be added')
      s.check('no piece placed', (await s.read(links)) === before)
    },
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
    steps: async (s) => {
      await s.sees('01 Lunch')
      const before = await s.read(links)
      await s.read(paste, URL)
      await s.sees('couldn’t be added')
      s.check('no piece placed', (await s.read(links)) === before)
    },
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
]

export default situations
