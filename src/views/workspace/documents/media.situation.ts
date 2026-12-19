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

// ---- Recordings (D-519)

// Seconds of a low tone pasted as a .wav.
const pasteSound = () => {
  const n = 8000 * 30
  const v = new DataView(new ArrayBuffer(44 + n))
  const text = (at: number, t: string) => [...t].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)))
  text(0, 'RIFF')
  v.setUint32(4, 36 + n, true)
  text(8, 'WAVEfmt ')
  v.setUint32(16, 16, true)
  v.setUint16(20, 1, true)
  v.setUint16(22, 1, true)
  v.setUint32(24, 8000, true)
  v.setUint32(28, 8000, true)
  v.setUint16(32, 1, true)
  v.setUint16(34, 8, true)
  text(36, 'data')
  v.setUint32(40, n, true)
  for (let i = 0; i < n; i++) v.setUint8(44 + i, 128 + 60 * Math.sin(i / 8))
  const dt = new DataTransfer()
  dt.items.add(new File([v.buffer], 'interview.wav', { type: 'audio/wav' }))
  document.body.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }))
}
const heldHere = () => !!localStorage.getItem('north-star.recordings-kept') // kit-ok: read in the page, where nothing of the app can be imported
const bar = () => document.querySelector('[data-foot-bar]')?.textContent ?? ''
const recordHere = async (s: Steps) => {
  await s.sees('01 Lunch')
  await s.press('Add to the canvas')
  await s.until('`recording` in the menu, still', async () =>
    s.read(async () => {
      const at = () => document.querySelector('[data-key="record"]')?.getBoundingClientRect()
      const was = at()
      await new Promise((done) => setTimeout(done, 300))
      const r = at()
      return !!was && !!r && was.x === r.x && was.y === r.y
    }),
  )
  await (s.page as { click: (sel: string) => Promise<void> }).click('[data-key="record"]')
}
const twoSeconds = (s: Steps) => s.until('two seconds of it', async () => /0:0[2-9]/.test(await s.read(bar)))
// The browser's own answer to the microphone, as it would give it.
const noMicrophone = (name: string) => {
  navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('', name))
}
const soundPlay = async (s: Steps) => {
  await s.sees('01 Lunch')
  await s.read(pasteSound)
  await s.until('its piece', () => s.read(() => !!document.querySelector('[data-kind="media"] button[aria-label="play"]')))
  await s.read(() => document.querySelector<HTMLButtonElement>('[data-kind="media"] button[aria-label="play"]')!.click())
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
  {
    name: 'a recording’s player comes slowly',
    system: 'canvas',
    page: 'workspace',
    path: '/workspaces/pazar',
    given: { faults: ['code:sound player:slow:2500'] },
    sees: 'Play pressed on a recording: nothing plays until the player is here, then its bar at the foot and its time going on.',
    steps: async (s) => {
      await soundPlay(s)
      s.check('nothing playing yet', !(await s.read(bar)))
      await s.until('it plays', async () => /0:0[1-9]/.test(await s.read(bar)), 8000)
    },
    covers: ['part:sound player:waits'],
    from: 'D-519',
  },
  {
    name: 'a recording whose player can’t come says so',
    system: 'canvas',
    page: 'workspace',
    path: '/workspaces/pazar',
    given: { faults: ['code:sound player:fails'] },
    sees: 'Play pressed: the red lamp in the recording and why, its play still there to try again.',
    steps: async (s) => {
      await soundPlay(s)
      await s.sees('The player couldn’t be fetched')
    },
    covers: ['part:sound player:fails'],
    from: 'D-519',
  },
  {
    name: 'recording with the microphone refused',
    system: 'canvas',
    page: 'workspace',
    path: '/workspaces/pazar',
    sees: 'The browser says no to the microphone: the bar at the foot says how to allow it, with `try again`; nothing is recorded.',
    steps: async (s) => {
      await s.sees('01 Lunch')
      await s.read(noMicrophone, 'NotAllowedError')
      await recordHere(s)
      await s.sees('may not use the microphone')
      await s.sees('try again')
    },
    from: 'D-519',
  },
  {
    name: 'recording with no microphone',
    system: 'canvas',
    page: 'workspace',
    path: '/workspaces/pazar',
    sees: 'No microphone on the machine: the bar says so and what to do.',
    steps: async (s) => {
      await s.sees('01 Lunch')
      await s.read(noMicrophone, 'NotFoundError')
      await recordHere(s)
      await s.sees('No microphone was found')
    },
    from: 'D-519',
  },
  {
    name: 'a recorder slow to come',
    system: 'canvas',
    page: 'workspace',
    path: '/workspaces/pazar',
    given: { faults: ['code:recorder:slow:2500'] },
    sees: '`recording` pressed: nothing at the foot until the recorder is here, then the bar, recording.',
    steps: async (s) => {
      await recordHere(s)
      s.check('no bar yet', !(await s.read(bar)))
      await twoSeconds(s)
    },
    covers: ['part:recorder:waits'],
    from: 'D-519',
  },
  {
    name: 'a recorder that can’t come says so',
    system: 'canvas',
    page: 'workspace',
    path: '/workspaces/pazar',
    given: { faults: ['code:recorder:fails'] },
    sees: '`recording` pressed: the foot says it couldn’t be fetched.',
    steps: async (s) => {
      await recordHere(s)
      await s.sees('What records couldn’t be fetched')
    },
    covers: ['part:recorder:fails'],
    from: 'D-519',
  },
  {
    name: 'a recording cut off by a reload is offered again, and kept',
    system: 'canvas',
    page: 'workspace',
    path: '/workspaces/pazar',
    sees: 'The page goes while it records: opened again, the foot offers what this browser kept; `keep` puts it on the canvas.',
    steps: async (s) => {
      const page = s.page as { on: (e: 'dialog', f: (d: { type: () => string; accept: () => Promise<void> }) => void) => void }
      let asked = false
      page.on('dialog', (d) => ((asked = d.type() === 'beforeunload'), void d.accept()))
      await recordHere(s)
      await s.until('some of it kept here', async () => /0:0[7-9]/.test(await s.read(bar)))
      await s.reload()
      s.check('the browser asked before leaving', asked)
      await s.sees('This one was cut off')
      const before = await s.read(links)
      await s.press('keep')
      await s.until('on the canvas', async () => (await s.read(links)) === before + 1)
      await s.until('nothing left in this browser', () => s.read(heldHere).then((h) => !h))
    },
    from: 'D-519',
  },
  {
    name: 'a recording that can’t be sent stays in this browser',
    system: 'canvas',
    page: 'workspace',
    path: '/workspaces/pazar',
    given: { faults: ['write:documents:refused'] },
    sees: 'Stopped, its upload refused: the bar says it is safe in this browser, with `try again` and throwing it away.',
    steps: async (s) => {
      await recordHere(s)
      await twoSeconds(s)
      await s.press('stop')
      await s.sees('safe in this browser')
      await s.sees('try again')
      s.check('held here', await s.read(heldHere))
    },
    from: 'D-519',
  },
  {
    name: 'a recording thrown away is asked about first',
    system: 'canvas',
    page: 'workspace',
    path: '/workspaces/pazar',
    sees: 'The bin on the bar asks; answered, nothing is kept and nothing placed.',
    steps: async (s) => {
      await recordHere(s)
      await twoSeconds(s)
      const before = await s.read(links)
      await s.press('throw away')
      await s.sees('can’t be undone')
      await s.until('the answer', () => s.read(() => !!document.querySelector('[role="alertdialog"] button[data-tone="hazard"]')))
      await s.read(() => document.querySelector<HTMLButtonElement>('[role="alertdialog"] button[data-tone="hazard"]')!.click())
      await s.until('the bar gone', async () => !(await s.read(bar)))
      s.check('nothing placed', (await s.read(links)) === before)
      s.check('nothing held here', await s.read(heldHere).then((h) => !h))
    },
    from: 'D-519',
  },
  {
    name: 'a viewer records into Docs',
    system: 'canvas',
    page: 'workspace',
    path: '/workspaces/pazar?place=docs',
    given: { person: 'viewer' },
    sees: 'A viewer presses `record` in Docs: the bar says only they can hear it; stopped, it is in the list and not on the canvas.',
    steps: async (s) => {
      await s.press('record')
      await s.sees('only you can hear it')
      await twoSeconds(s)
      const before = await s.read(links)
      await s.press('stop')
      await s.until('its name to be typed', () => s.read(() => document.activeElement?.getAttribute('aria-label') === 'The recording’s name'))
      await s.press('done')
      await s.until('in the list', async () => /Recording, \d/.test(await s.text()))
      s.check('not on the canvas', (await s.read(links)) === before)
    },
    from: 'D-519',
  },
]

export default situations
