// Pasted on the canvas (D-515, docs/specs/media.md M1.4): one web address alone becomes a link piece at the view's
// middle, read by the server, its document and its piece one undo step; a picture becomes a picture piece, shared at
// once; text that isn't an address, or pasted while typing, makes nothing.

const SEED = {
  name: 'Media',
  pieces: [{ id: 'p-lunch', kind: 'plane', x: -2000, y: -1200, w: 600, h: 400, name: '01 Lunch' }],
}

const media = (f) => f.read(() => [...document.querySelectorAll('[data-kind="media"]')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()))
const past = (f) => f.read(() => window.__flow.stores.useHistory.getState().past.length)
const seeded = (f) => f.until('the plane is drawn', async () => f.read(() => !!document.querySelector('[data-kind="plane"]')))

// A paste as the browser sends it: text, or a file, on whatever has the focus.
const paste = (f, what) =>
  f.read(async (w) => {
    const dt = new DataTransfer()
    if (w.text) dt.setData('text/plain', w.text)
    if (w.picture) {
      const c = document.createElement('canvas')
      c.width = 320
      c.height = 200
      const g = c.getContext('2d')
      g.fillStyle = '#c0522c'
      g.fillRect(0, 0, 320, 200)
      const blob = await new Promise((r) => c.toBlob(r, 'image/png'))
      dt.items.add(new File([blob], 'stall.png', { type: 'image/png' }))
    }
    const target = w.into ? document.querySelector(w.into) : document.activeElement ?? document.body
    target.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }))
  }, what)

export default [
  {
    name: 'media 1 an address pasted is a link piece, one undo step; other text, or a paste while typing, makes nothing',
    seed: SEED,
    async run(f) {
      await seeded(f)
      const before = await past(f)
      await paste(f, { text: 'just some words' })
      await f.tick(600)
      if ((await media(f)).length) throw new Error('text that is no address made a piece')
      // While typing (here a field of the page's own), the paste is the field's.
      await f.read(() => {
        const field = document.createElement('input')
        field.id = 'typing'
        document.body.append(field)
        field.focus()
      })
      await paste(f, { text: 'https://www.example.org/typed', into: '#typing' })
      await f.tick(600)
      await f.read(() => document.getElementById('typing')?.remove())
      if ((await media(f)).length) throw new Error('a paste while typing made a piece')
      await paste(f, { text: 'https://www.example.org/menu' })
      await f.until('a link piece with its page', async () => (await media(f)).some((t) => t.includes('A page on example.org')))
      if ((await past(f)) !== before + 1) throw new Error(`not one step: ${(await past(f)) - before}`)
      await f.page.keyboard.down('Meta')
      await f.page.keyboard.press('z')
      await f.page.keyboard.up('Meta')
      await f.until('one undo takes it away', async () => (await media(f)).length === 0)
    },
  },
  {
    name: 'media 2 a picture pasted is a picture piece, shared at once',
    seed: SEED,
    async run(f) {
      await seeded(f)
      await paste(f, { picture: true })
      await f.until('a picture piece showing it', async () =>
        f.read(() => !!document.querySelector('[data-kind="media"] img')),
      )
      const shared = await f.read(() => window.__flow.stores.useHistory.getState().past.at(-1)?.label)
      if (shared !== 'share and place a document') throw new Error(`its last step: ${shared}`)
    },
  },
  {
    name: 'media 3 a site used in place: the pointer is its, a press outside, Escape or `done` gives it back, `still` its card',
    // A small plane, so the link lands on the screen at its own size.
    seed: { ...SEED, pieces: [{ ...SEED.pieces[0], w: 325, h: 200 }] },
    async run(f) {
      await seeded(f)
      await paste(f, { text: 'https://example.com/' })
      await f.until('its card', async () => (await media(f)).some((t) => t.includes('A page on example.com')))
      const site = () =>
        f.read(() => {
          const e = document.querySelector('[data-kind="media"] iframe')
          if (!e) return null
          const r = e.getBoundingClientRect()
          return { src: e.src, takes: getComputedStyle(e).pointerEvents === 'auto', may: e.getAttribute('sandbox'), x: r.x, y: r.y, w: r.width, h: r.height }
        })
      if (await site()) throw new Error('live before anyone asked')
      await f.page.keyboard.press('0')
      await f.tick(1500)
      const at = await f.read(() => {
        const r = document.querySelector('[data-kind="media"]').getBoundingClientRect()
        return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
      })
      await f.page.mouse.move(at.x, at.y)
      // The spine's tools by the right-click, whatever fits on the spine itself.
      const pick = async (key) => {
        await f.page.mouse.click(at.x, at.y, { button: 'right' })
        await f.until('its menu', () => f.read((k) => !!document.querySelector(`[data-key="${k}"]`), key))
        await f.tick(400)
        await f.click(`[data-key="${key}"]`)
      }
      await pick('use')
      await f.until('the site in use', async () => (await site())?.takes === true)
      const s = await site()
      if (s.src !== 'https://example.com/') throw new Error(`framed: ${s.src}`)
      if (!s.may || /top-navigation|modals|downloads/.test(s.may)) throw new Error(`sandbox: ${s.may}`)
      await f.page.keyboard.press('Escape')
      await f.until('Escape: live, the pointer the canvas’s', async () => (await site())?.takes === false)
      await pick('use')
      await f.until('in use again', async () => (await site())?.takes === true)
      await f.page.mouse.click(at.x, 4)
      await f.until('a press outside gives it back', async () => (await site())?.takes === false)
      await f.click('[data-kind="media"] button[title="back to its card"]')
      await f.until('its card again', async () => (await site()) === null)
    },
  },
  {
    name: 'media 4 a video plays where it stands by its own player, from its sign; `still` brings its picture back',
    seed: { ...SEED, pieces: [{ ...SEED.pieces[0], w: 325, h: 200 }] },
    async run(f) {
      await seeded(f)
      await paste(f, { text: 'https://youtu.be/dQw4w9WgXcQ?t=42' })
      await f.until('its length', async () => (await media(f)).some((t) => t.includes('4:32')))
      await f.page.keyboard.press('0')
      await f.tick(1500)
      const player = () => f.read(() => document.querySelector('[data-kind="media"] iframe')?.src ?? null)
      if (await player()) throw new Error('a player before anyone asked')
      await f.click('[data-kind="media"] button[aria-label="play it here"]')
      await f.until('its player', async () => (await player()) !== null)
      if (!/^https:\/\/www\.youtube-nocookie\.com\/embed\/dQw4w9WgXcQ\?.*autoplay=1.*start=42/.test(await player())) throw new Error(`framed: ${await player()}`)
      await f.click('[data-kind="media"] button[title="back to its card"]')
      await f.until('its picture again', async () => (await player()) === null)
    },
  },
]
