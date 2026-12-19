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
    // Seconds of a low tone, as a .wav a browser can play.
    if (w.sound) {
      const n = 8000 * w.sound
      const v = new DataView(new ArrayBuffer(44 + n))
      const text = (at, t) => [...t].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)))
      text(0, 'RIFF'), v.setUint32(4, 36 + n, true), text(8, 'WAVEfmt '), v.setUint32(16, 16, true), v.setUint16(20, 1, true), v.setUint16(22, 1, true)
      v.setUint32(24, 8000, true), v.setUint32(28, 8000, true), v.setUint16(32, 1, true), v.setUint16(34, 8, true), text(36, 'data'), v.setUint32(40, n, true)
      for (let i = 0; i < n; i++) v.setUint8(44 + i, 128 + 60 * Math.sin(i / 8))
      dt.items.add(new File([v.buffer], 'interview.wav', { type: 'audio/wav' }))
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
  {
    name: 'media 5 a recording pasted plays from its piece, goes on at the foot, jumps by the keys, and stops',
    seed: { ...SEED, pieces: [{ ...SEED.pieces[0], w: 325, h: 200 }] },
    async run(f) {
      await seeded(f)
      await paste(f, { sound: 60 })
      await f.until('its piece, how long it is', async () => (await media(f)).some((t) => t.includes('interview') && t.includes('1:00')))
      await f.page.keyboard.press('0')
      await f.tick(1500)
      if (await f.read(() => !!document.querySelector('[data-foot-bar]'))) throw new Error('something plays before anyone asked')
      await f.click('[data-kind="media"] button[aria-label="play"]')
      const bar = () => f.read(() => document.querySelector('[data-foot-bar]')?.innerText.replace(/\s+/g, ' ') ?? null)
      await f.until('the bar, and its time going on', async () => /0:0[1-9] \/ 1:00/.test((await bar()) ?? ''))
      await f.read(() => document.querySelector('[data-kind="media"] input[type=range]').focus())
      await f.page.keyboard.press('PageUp')
      await f.page.keyboard.press('ArrowRight')
      await f.until('further by 11 seconds', async () => /0:1[2-9] \/ 1:00/.test((await bar()) ?? ''))
      await f.click('[data-foot-bar] button[aria-label="pause"]')
      await f.until('paused in its piece too', () => f.read(() => !!document.querySelector('[data-kind="media"] button[aria-label="play"]')))
      const x = () => f.read(() => document.querySelector('[data-kind="media"]').getBoundingClientRect().x)
      const was = await x()
      await f.read(() => {
        const e = document.querySelector('[data-kind="media"] input[type=range]')
        e.focus()
      })
      await f.page.keyboard.press('ArrowLeft')
      await f.tick(300)
      if ((await x()) !== was) throw new Error('an arrow on the wave moved the piece')
      await f.click('[data-foot-bar] button[aria-label="stop"]')
      await f.until('the bar gone', async () => (await bar()) === null)
      if (!(await media(f)).some((t) => /0:0\d|0:1\d/.test(t))) throw new Error('where it was left is forgotten')
    },
  },
  {
    name: 'media 6 a recording made from `+`: its time and wave at the foot, paused and gone on, stopped onto the canvas, named as it lands, then played',
    seed: { ...SEED, pieces: [{ ...SEED.pieces[0], w: 325, h: 200 }] },
    async run(f) {
      await seeded(f)
      await f.click('[aria-label="Add to the canvas"]')
      await f.until('the menu', () => f.read(() => !!document.querySelector('[data-key="record"]')))
      await f.tick(400)
      await f.click('[data-key="record"]')
      const bar = () => f.read(() => document.querySelector('[data-foot-bar]')?.innerText.replace(/\s+/g, ' ') ?? null)
      const secs = async () => Number(/0:(\d\d)/.exec((await bar()) ?? '')?.[1] ?? -1)
      await f.until('asking people said once, and where it goes', async () => /Ask everyone/.test((await bar()) ?? '') && /goes on the canvas/.test((await bar()) ?? ''))
      await f.until('its time going on', async () => (await secs()) >= 2)
      await f.click('[data-foot-bar] button[aria-label="pause"]')
      const held = await secs()
      await new Promise((r) => setTimeout(r, 1300))
      if ((await secs()) !== held) throw new Error('its time went on while paused')
      await f.click('[data-foot-bar] button[aria-label="go on recording"]')
      await f.until('gone on', async () => (await secs()) > held + 1)
      await f.read(() => [...document.querySelectorAll('[data-foot-bar] button')].find((b) => b.textContent === 'stop').setAttribute('data-stop', ''))
      await f.click('[data-foot-bar] [data-stop]')
      await f.until('its name to be typed', () => f.read(() => document.activeElement?.getAttribute('aria-label') === 'The recording’s name'))
      await f.page.keyboard.type('Talk with Jana')
      await f.until('on the canvas', async () => (await media(f)).length === 1)
      await f.page.keyboard.press('Enter')
      await f.until('named, with its length', async () => (await media(f)).some((t) => t.includes('Talk with Jana') && /0:0[3-9]/.test(t)))
      await f.until('the bar gone', async () => (await bar()) === null)
      const left = await f.read(() => localStorage.getItem('north-star.recordings-kept'))
      if (left) throw new Error(`still held here: ${left}`)
      await f.page.keyboard.press('0')
      await f.tick(1500)
      await f.click('[data-kind="media"] button[aria-label="play"]')
      await f.until('it plays', async () => /0:0[1-9] \/ 0:0/.test((await bar()) ?? ''))
    },
  },
  {
    name: 'media 7 a pin on a picture: where the right-click was, kept once said, by the keyboard too; Escape puts none',
    seed: { ...SEED, pieces: [{ ...SEED.pieces[0], w: 325, h: 200 }] },
    async run(f) {
      await seeded(f)
      await paste(f, { picture: true })
      await f.until('its picture', () => f.read(() => !!document.querySelector('[data-kind="media"] [data-pins]')))
      await f.page.keyboard.press('0')
      await f.tick(1500)
      const pic = () =>
        f.read(() => {
          const r = document.querySelector('[data-kind="media"] [data-pins]').getBoundingClientRect()
          return { x: r.x, y: r.y, w: r.width, h: r.height }
        })
      // The pins and the one being started, by their middles as shares of the layer.
      const pins = () =>
        f.read(() => {
          const l = document.querySelector('[data-kind="media"] [data-pins]')
          const r = l.getBoundingClientRect()
          return [...l.querySelectorAll('[data-screen-sized]')]
            .map((e) => ({ e, b: e.getBoundingClientRect() }))
            .filter(({ b }) => b.width > 0)
            .map(({ e, b }) => ({ n: e.textContent, draft: e.hasAttribute('data-draft'), x: (b.x + b.width / 2 - r.x) / r.width, y: (b.y + b.height / 2 - r.y) / r.height }))
        })
      const near = (a, b) => Math.abs(a - b) < 0.02
      const r = await pic()
      await f.page.mouse.click(r.x + r.w * 0.25, r.y + r.h * 0.5, { button: 'right' })
      await f.until('its menu', () => f.read(() => !!document.querySelector('[data-key="comment"]')))
      await f.tick(400)
      await f.click('[data-key="comment"]')
      await f.until('the one being started, at the spot', async () => (await pins()).some((p) => p.draft && near(p.x, 0.25) && near(p.y, 0.5)))
      await f.until('its field', () => f.read(() => document.activeElement?.tagName === 'TEXTAREA'))
      await f.page.keyboard.type('No price here')
      await f.page.keyboard.press('Enter')
      await f.until('pin 1 where it was pressed', async () => (await pins()).some((p) => p.n === '1' && near(p.x, 0.25) && near(p.y, 0.5)))
      // By the keyboard: the spine's tool, the arrows, Enter.
      const tool = '[data-kind="media"] button[aria-label="comment on a spot"]'
      const q = await pic()
      await f.page.mouse.move(q.x + q.w / 2, q.y + q.h / 2)
      await f.until('its tool on the spine', () => f.read((t) => !!document.querySelector(t), tool))
      await f.click(tool)
      const waits = () => f.read(() => /^Where on/.test(document.activeElement?.getAttribute('aria-label') ?? ''))
      await f.until('waiting for the spot', waits)
      await f.page.keyboard.press('Escape')
      await f.until('Escape: no longer', async () => !(await waits()))
      if ((await pins()).length !== 1) throw new Error('Escape put a pin')
      await f.click(tool)
      await f.until('waiting again', waits)
      // The canvas still (Talk's column docking moves it).
      let from = await pic()
      await f.until('the canvas still', async () => {
        const now = await pic()
        const same = now.x === from.x && now.y === from.y && now.w === from.w
        from = now
        return same
      })
      for (let i = 0; i < 5; i++) await f.page.keyboard.press('ArrowRight')
      const to = await pic()
      if (to.x !== from.x || to.y !== from.y) throw new Error(`an arrow moved the piece: ${JSON.stringify([from, to])}`)
      await f.page.keyboard.press('Enter')
      await f.until('started where the arrows left it', async () => (await pins()).some((p) => p.draft && near(p.x, 0.6) && near(p.y, 0.5)))
    },
  },
  {
    name: 'media 8 a pin on a recording: at the moment pointed at; opened, the recording waits there and doesn’t play',
    seed: { ...SEED, pieces: [{ ...SEED.pieces[0], w: 325, h: 200 }] },
    async run(f) {
      await seeded(f)
      await paste(f, { sound: 60 })
      await f.until('its wave', () => f.read(() => !!document.querySelector('[data-kind="media"] [data-pins][data-on="wave"]')))
      await f.page.keyboard.press('0')
      await f.tick(1500)
      const r = await f.read(() => {
        const b = document.querySelector('[data-kind="media"] [data-pins]').getBoundingClientRect()
        return { x: b.x, y: b.y, w: b.width, h: b.height }
      })
      await f.page.mouse.click(r.x + r.w / 2, r.y + r.h / 2, { button: 'right' })
      await f.until('its menu says the moment', () => f.read(() => /comment at 0:(29|30)/i.test(document.querySelector('[data-key="comment"]')?.textContent ?? '') || /comment at 0:(29|30)/i.test(document.querySelector('[data-key="comment"]')?.getAttribute('aria-label') ?? '')))
      await f.tick(400)
      await f.click('[data-key="comment"]')
      await f.until('its field', () => f.read(() => document.activeElement?.tagName === 'TEXTAREA'))
      await f.page.keyboard.type('Ten loaves a day')
      await f.page.keyboard.press('Enter')
      const pin = '[data-kind="media"] [data-pins] button[aria-label^="Pin 1 at 0:"]'
      await f.until('its pin', () => f.read((p) => !!document.querySelector(p), pin))
      // Closed, then opened by its pin: there, not playing.
      await f.click(pin)
      await f.until('closed', () => f.read(() => !document.querySelector('[data-learn="thread"]')))
      await f.click(pin)
      await f.until('opened', () => f.read(() => /ten loaves a day/i.test(document.querySelector('[data-learn="thread"]')?.innerText ?? '')))
      await f.until('it waits at that moment', async () => (await media(f)).some((t) => /0:(29|30)/.test(t)))
      if (await f.read(() => !!document.querySelector('[data-foot-bar]'))) throw new Error('opening a pin started the recording')
      await f.read(() => [...document.querySelectorAll('[data-learn="thread"] button')].find((b) => /play from 0:/i.test(b.textContent)).setAttribute('data-from', ''))
      await f.click('[data-from]')
      await f.until('played from there', () => f.read(() => /0:(29|3\d) \/ 1:00/.test(document.querySelector('[data-foot-bar]')?.innerText.replace(/\s+/g, ' ') ?? '')))
    },
  },
]
