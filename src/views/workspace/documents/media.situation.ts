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

// ---- Pins, parts and what is said (D-521)

const KEY = { 'north-star.agent.openai-key': 'sk-made-up-for-a-situation-0000' }
const SAYS = 'section[aria-label="what is said in it"]'
const saysNow = () => document.querySelector('section[aria-label="what is said in it"]')?.textContent ?? ''
// A recording pasted, then its focus, as a link there would go.
const inRecording = async (s: Steps) => {
  await s.sees('01 Lunch')
  await s.read(pasteSound)
  await s.until('its piece', () => s.read(() => !!document.querySelector('[data-kind="media"] button[aria-label="play"]')))
  await s.read(() => {
    const id = [...document.querySelectorAll<HTMLElement>('[data-kind="media"]')].at(-1)!.dataset.target!.slice('plane:'.length)
    history.pushState(null, '', `${location.pathname}?focus=${id}`)
    dispatchEvent(new PopStateEvent('popstate'))
  })
  await s.sees('unfocus')
}
const yes = async (s: Steps) => {
  await s.press('write it out')
  await s.sees('goes to OpenAI')
  await s.until('`write it out` ready', () => s.read((at) => [...document.querySelectorAll<HTMLButtonElement>(`${at} button`)].some((b) => b.textContent?.trim() === 'write it out' && !b.disabled), SAYS))
  await s.press('write it out')
}
// `part` picked in the right-click of a recording just pasted.
const partOfSound = async (s: Steps) => {
  await s.sees('01 Lunch')
  await s.read(pasteSound)
  await s.until('its piece', () => s.read(() => !!document.querySelector('[data-kind="media"] button[aria-label="play"]')))
  // Near enough to take hold of: from far off it isn't offered.
  const on = await s.read(() => {
    const r = [...document.querySelectorAll('[data-kind="media"]')].at(-1)!.getBoundingClientRect()
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
  })
  const mouse = (s.page as { mouse: { move: (x: number, y: number) => Promise<void>; wheel: (d: { deltaY: number }) => Promise<void> } }).mouse
  await mouse.move(on.x, on.y)
  await s.until('near enough', async () => {
    await mouse.wheel({ deltaY: -200 })
    return s.read(() => [...document.querySelectorAll('[data-kind="media"]')].at(-1)!.getBoundingClientRect().width > 400)
  })
  await s.read(menuOfLink)
  await s.until('`part` in its menu', () => s.read(() => !!document.querySelector('[data-key="part"]')))
  await s.read(() => document.querySelector<HTMLElement>('[data-key="part"]')!.click())
}
const parting = () => !!document.querySelector('[data-parting] [aria-label="Where it ends"]')
// A pin begun by the right-click of a recording just pasted.
const pinOnSound = async (s: Steps) => {
  await s.sees('01 Lunch')
  await s.read(pasteSound)
  await s.until('its piece', () => s.read(() => !!document.querySelector('[data-kind="media"] button[aria-label="play"]')))
  await s.read(menuOfLink)
  await s.until('`comment` in its menu', () => s.read(() => !!document.querySelector('[data-key="comment"]')))
  await s.read(() => document.querySelector<HTMLElement>('[data-key="comment"]')!.click())
  await s.until('its field', () => s.read(() => document.activeElement?.tagName === 'TEXTAREA'))
  await s.type('Ten loaves a day')
  await s.key('Enter')
}
// The keyboard back on the page: Talk's field is the last thing a Tab reaches, and so is a menu opened by the pointer
// with nothing focused before it (gone, the next Tab leaves the page first, as from its end).
const backOnPage = (s: Steps) => s.read(() => document.querySelector<HTMLElement>('button[aria-label="Add to the canvas"]')?.focus())
const pin = () => !!document.querySelector('[data-kind="media"] button[aria-label^="Pin 1 at"]')
// ---- A site's pictures (D-524)

// A link pasted, then its focus: its pictures there.
const inSite = async (s: Steps, url = URL) => {
  await s.sees('01 Lunch')
  const before = await s.read(links)
  await s.read(paste, url)
  await s.until('its piece', async () => (await s.read(links)) > before)
  await s.read(() => {
    const id = [...document.querySelectorAll<HTMLElement>('[data-kind="media"]')].at(-1)!.dataset.target!.slice('plane:'.length)
    history.pushState(null, '', `${location.pathname}?focus=${id}`)
    dispatchEvent(new PopStateEvent('popstate'))
  })
  await s.sees('unfocus')
}
const taken = () => document.querySelectorAll('[aria-label="days"] button').length
const takeOne = async (s: Steps, word = 'take its picture') => {
  const before = await s.read(taken)
  await s.press(word)
  await s.until('one day more', async () => (await s.read(taken)) === before + 1, 8000)
}
const at = { system: 'canvas', page: 'workspace', path: '/workspaces/pazar', from: 'D-521' }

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
  {
    ...at,
    name: 'a recording written out on nobody’s key says how to get one',
    sees: 'In its focus, `write it out`: what it costs and that the sound goes to OpenAI, that nobody can pay, and `add a key`; nothing is sent.',
    steps: async (s) => {
      await inRecording(s)
      await s.press('write it out')
      await s.sees('Nobody can pay for it yet')
      await s.sees('add a key')
    },
  },
  {
    ...at,
    name: 'a recording’s writing out slow to start',
    given: { kept: KEY, faults: ['call:writeOut:slow:3000'] },
    sees: 'The yes given, the server late: its button works and keeps its word, then the lines come in.',
    steps: async (s) => {
      await inRecording(s)
      await yes(s)
      s.check('no line yet', !(await s.read(saysNow)).includes('We bake at four'))
      await s.until('its lines', async () => (await s.read(saysNow)).includes('Twenty euros a month'), 10000)
    },
    covers: ['call:writeOut:slow'],
  },
  {
    ...at,
    name: 'a recording’s writing out that can’t start says so, where it was asked',
    given: { kept: KEY, faults: ['call:writeOut:fails'] },
    sees: 'The server fails: the red lamp and why beside the button, which is still there to press again.',
    steps: async (s) => {
      await inRecording(s)
      await yes(s)
      await s.sees('couldn’t be started')
    },
    covers: ['call:writeOut:fails'],
  },
  {
    ...at,
    name: 'a recording whose server stopped halfway keeps its lines',
    given: { kept: KEY },
    sees: 'The run ended with a reason: the red lamp and why, `try again`, the lines written so far still there.',
    steps: async (s) => {
      await inRecording(s)
      await yes(s)
      await s.until('its lines', async () => (await s.read(saysNow)).includes('Twenty euros a month'))
      await s.read(async () => {
        // Written as the server would: its words as they were, the run failed.
        const { memory } = (await import(/* @vite-ignore */ '/src/memory/memory.ts' as string)) as { memory: { docs: Map<string, { writing?: object }>; changed: () => void } } // kit-ok: run in the page by the check, where a server's write is put into Firebase in memory
        for (const [path, d] of memory.docs) if (d.writing) memory.docs.set(path, { ...d, writing: { ...d.writing, state: 'failed', why: 'The key’s OpenAI account has no credit left.' } })
        memory.changed()
      })
      await s.sees('no credit left')
      await s.sees('try again')
      s.check('its lines still there', (await s.read(saysNow)).includes('We bake at four'))
    },
    covers: ['said:src/views/workspace/documents/Words.tsx:Failed'],
  },
  {
    ...at,
    name: 'what is said in a recording, its code slow to come',
    given: { faults: ['code:recording words:slow:2500'] },
    sees: 'A recording’s focus: its wave and play at once, what is said under it once its code is here.',
    steps: async (s) => {
      await inRecording(s)
      s.check('its play at once', await s.read(() => !!document.querySelector('button[aria-label="play"]')))
      s.check('nothing under it yet', !(await s.read(saysNow)))
      await s.until('what is said', async () => /write it out/i.test(await s.read(saysNow)), 8000)
    },
    covers: ['part:recording words:waits'],
  },
  {
    ...at,
    name: 'what is said in a recording, its code not coming, says so',
    given: { faults: ['code:recording words:fails'] },
    sees: 'A recording’s focus: it plays as ever, with the red lamp and `try again` where what is said would be.',
    steps: async (s) => {
      await inRecording(s)
      await s.sees('try again')
      s.check('its play still there', await s.read(() => !!document.querySelector('button[aria-label="play"]')))
    },
    covers: ['part:recording words:fails'],
  },
  {
    ...at,
    name: 'a part of a recording, its code slow to come',
    given: { faults: ['code:crop and clip:slow:2500'] },
    sees: '`part` pressed: the piece as it was until its code is here, then its two handles.',
    steps: async (s) => {
      await partOfSound(s)
      s.check('no handles yet', !(await s.read(parting)))
      await s.until('its handles', () => s.read(parting), 8000)
    },
    covers: ['part:crop and clip:waits'],
  },
  {
    ...at,
    name: 'a part of a recording, its code not coming, says so',
    given: { faults: ['code:crop and clip:fails'] },
    sees: '`part` pressed: it says it couldn’t be fetched; the recording is as it was.',
    steps: async (s) => {
      await partOfSound(s)
      await s.sees('couldn’t')
      s.check('no handles', !(await s.read(parting)))
      await backOnPage(s)
    },
    covers: ['part:crop and clip:fails'],
  },
  {
    ...at,
    name: 'pins whose code is slow to come',
    given: { faults: ['code:pins:slow:2500'] },
    sees: 'A comment at a moment of a recording, said: its conversation in Talk at once, its pin once its code is here.',
    steps: async (s) => {
      await pinOnSound(s)
      await s.until('its pin', () => s.read(pin), 8000)
      await backOnPage(s)
    },
    covers: ['part:pins:waits'],
  },
  {
    ...at,
    name: 'pins whose code can’t come leave the conversation in Talk',
    given: { faults: ['code:pins:fails'] },
    sees: 'A comment at a moment of a recording, said: no pin on it, its conversation in Talk to read.',
    steps: async (s) => {
      await pinOnSound(s)
      await s.sees('Ten loaves a day')
      s.check('no pin', !(await s.read(pin)))
      await backOnPage(s)
    },
    covers: ['part:pins:fails'],
  },
  {
    ...at,
    from: 'D-524',
    name: 'a site’s picture taken twice, two days beside each other',
    sees: 'A link’s page: its whole page as it looks, who took it; taken again, `two days` puts both beside each other with the line that changed.',
    steps: async (s) => {
      await inSite(s)
      await takeOne(s)
      await s.sees('Taken by you')
      await takeOne(s, 'take it again')
      await s.press('two days')
      await s.sees('1 line changed')
      await s.sees('€29 a month')
    },
  },
  {
    ...at,
    from: 'D-524',
    name: 'a site that doesn’t let its picture be taken',
    sees: 'It says so, and `use my own` takes a screenshot pasted or chosen instead; nothing is kept yet.',
    steps: async (s) => {
      await inSite(s, 'https://refuses.example/prices')
      await s.press('take its picture')
      await s.sees('doesn’t let its picture be taken')
      await s.press('use my own')
      await s.sees('Paste a screenshot of the page here')
      s.check('no picture kept', (await s.read(taken)) === 0)
    },
  },
  {
    ...at,
    from: 'D-524',
    name: 'a site’s picture that takes long',
    given: { faults: ['call:siteShot:slow:3000'] },
    sees: 'Pressed, the button works and the line under it says what is done; then the picture is there.',
    steps: async (s) => {
      await inSite(s)
      await s.press('take its picture')
      await s.sees('read through once and drawn')
      await s.until('its day', async () => (await s.read(taken)) === 1, 12_000)
    },
    covers: ['call:siteShot:slow'],
  },
  {
    ...at,
    from: 'D-524',
    name: 'a site’s picture the server couldn’t take',
    given: { faults: ['call:siteShot:fails'] },
    sees: 'It says it couldn’t be taken, with the way to put one’s own.',
    steps: async (s) => {
      await inSite(s)
      await s.press('take its picture')
      await s.sees('couldn’t be taken')
      await s.sees('use my own')
    },
    covers: ['call:siteShot:fails', 'said:src/views/workspace/documents/Shots.tsx:Failed'],
  },
  {
    ...at,
    from: 'D-524',
    name: 'a link’s pictures whose code is slow to come',
    given: { faults: ['code:site pictures:slow:2500'] },
    sees: 'The link’s page as it was, its name and words; then how it looked under them.',
    steps: async (s) => {
      await inSite(s)
      await s.sees('A page on example.org')
      s.check('not here yet', !(await s.read(() => !!document.querySelector('[aria-label="how it looked"]'))))
      await s.until('its pictures’ part', () => s.read(() => !!document.querySelector('[aria-label="how it looked"]')), 8000)
    },
    covers: ['part:site pictures:waits'],
  },
  {
    ...at,
    from: 'D-524',
    name: 'a link’s pictures whose code can’t come',
    given: { faults: ['code:site pictures:fails'] },
    sees: 'The link’s page with its name, words and address; where its pictures would be, that they couldn’t be fetched.',
    steps: async (s) => {
      await inSite(s)
      await s.sees('A page on example.org')
      await s.sees('couldn’t')
    },
    covers: ['part:site pictures:fails'],
  },
  {
    ...at,
    from: 'D-524',
    name: 'a link’s pictures slow to be read',
    given: { faults: ['listen:shots:slow:2500'] },
    sees: 'Taken, its place stays soft until its days are read; then the picture.',
    steps: async (s) => {
      await inSite(s)
      await s.press('take its picture')
      await s.until('its day', async () => (await s.read(taken)) === 1, 12_000)
    },
    covers: ['said:src/views/workspace/documents/Shots.tsx:Soft'],
  },
  {
    ...at,
    from: 'D-524',
    name: 'a link’s pictures that can’t be read',
    given: { faults: ['listen:shots:fails'] },
    sees: 'It says its pictures couldn’t be read.',
    steps: async (s) => {
      await inSite(s)
      await s.sees('pictures couldn’t be read')
    },
    covers: ['data:shots:read-fails'],
  },
  {
    ...at,
    from: 'D-524',
    name: 'what changed on a site that can’t be read',
    given: { faults: ['read:words:fails'] },
    sees: 'The two pictures beside each other; over them, that what the page said couldn’t be read.',
    steps: async (s) => {
      await inSite(s)
      await takeOne(s)
      await takeOne(s, 'take it again')
      await s.press('two days')
      await s.sees('What the page said couldn’t be read')
    },
    covers: ['data:words:read-fails'],
  },
]

export default situations
