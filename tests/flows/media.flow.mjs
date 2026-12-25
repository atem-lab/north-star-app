// Pasted on the canvas (D-515, docs/specs/media.md M1.4): one web address alone becomes a link piece at the view's
// middle, read by the server, its document and its piece one undo step; a picture becomes a picture piece, shared at
// once; text that isn't an address, or pasted while typing, makes nothing.

const SEED = {
  name: 'Media',
  pieces: [{ id: 'p-lunch', kind: 'plane', x: -2000, y: -1200, w: 600, h: 400, name: '01 Lunch' }],
}

const media = (f) => f.read(() => [...document.querySelectorAll('[data-kind="media"]')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()))
const past = (f) => f.read(() => window.__flow.stores.useHistory.getState().past.length)
// A link's card big enough on the screen to be used where it is (under 320 px, `use it` opens its focus): the wheel
// over it zooms in round it.
const bigEnough = async (f, which = 0) => {
  for (let i = 0; i < 20; i++) {
    const r = await f.read((n) => { const e = document.querySelectorAll('[data-kind="media"]')[n].getBoundingClientRect(); return { x: e.x + e.width / 2, y: e.y + e.height / 2, w: e.width } }, which)
    if (r.w >= 340) return
    await f.page.mouse.move(r.x, r.y)
    await f.page.mouse.wheel({ deltaY: -120 })
    await f.tick(300)
  }
  throw new Error('the card stays too small on the screen')
}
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

// `crop` or `part` by the right-click, whatever fits on the spine itself.
const pickPart = async (f, x, y) => {
  await f.page.mouse.click(x, y, { button: 'right' })
  await f.until('its menu', () => f.read(() => !!document.querySelector('[data-key="part"]')))
  await f.tick(400)
  await f.click('[data-key="part"]')
}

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
      await bigEnough(f)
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
      // A pixel: the last of a glide. An arrow would move it 25.
      if (Math.abs(to.x - from.x) > 1 || Math.abs(to.y - from.y) > 1) throw new Error(`an arrow moved the piece: ${JSON.stringify([from, to])}`)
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
  {
    name: 'media 9 a picture cropped: a side dragged, Escape back, a press outside keeps it, one undo step, its pins by the whole picture',
    seed: { ...SEED, pieces: [{ ...SEED.pieces[0], w: 325, h: 200 }] },
    async run(f) {
      await seeded(f)
      await paste(f, { picture: true })
      await f.until('its picture', () => f.read(() => !!document.querySelector('[data-kind="media"] [data-pins]')))
      await f.page.keyboard.press('0')
      await f.tick(1500)
      const box = (sel) =>
        f.read((s) => {
          const r = document.querySelector(s)?.getBoundingClientRect()
          return r ? { x: r.x, y: r.y, w: r.width, h: r.height } : null
        }, sel)
      const start = async () => {
        const p = await box('[data-kind="media"]')
        await pickPart(f, p.x + p.w / 2, p.y + p.h / 2)
        await f.until('the whole picture in handles, the menu gone', () => f.read(() => !!document.querySelector('[data-parting] [role="group"]') && !document.querySelector('[data-learn="menu"]')))
      }
      const part = () => f.read(() => document.querySelector('[data-kind="media"] svg[role="img"]')?.getAttribute('viewBox') ?? null)
      const shape = async () => (await box('[data-kind="media"]')).h
      const was = await shape()
      const drag = async (at, dx, dy) => {
        const h = await box(`[data-parting] [data-at="${at}"]`)
        const whole = await f.read(() => {
          const r = document.querySelector('[data-parting] [role="group"]').parentElement.getBoundingClientRect()
          return { w: r.width, h: r.height }
        })
        const [x, y] = [h.x + h.w / 2, h.y + h.h / 2]
        await f.page.mouse.move(x, y)
        await f.page.mouse.down()
        await f.page.mouse.move(x + whole.w * dx, y + whole.h * dy, { steps: 4 })
        await f.page.mouse.up()
        await f.until('half of it kept', () => f.read(() => parseFloat(document.querySelector('[data-parting] [role="group"]')?.style.width ?? '') < 55))
      }
      await start()
      await drag('e', -0.5, 0)
      await f.page.keyboard.press('Escape')
      await f.until('Escape: as it was', async () => !(await f.read(() => !!document.querySelector('[data-parting]'))) && (await part()) === null)
      await start()
      await drag('e', -0.5, 0)
      const before = await past(f)
      // The bare canvas over it (the left edge is the spine's).
      const over = await box('[data-kind="media"]')
      await f.page.mouse.click(over.x + over.w / 2, 4)
      await f.until('its left half', async () => /^0 0 (1[56]\d)(\.\d+)? 200/.test((await part()) ?? ''))
      if ((await past(f)) !== before + 1) throw new Error('not one undo step')
      await f.until('the piece in the part’s shape', async () => (await shape()) > was * 1.3)
      const z = async (shift) => {
        await f.page.keyboard.down('Meta')
        if (shift) await f.page.keyboard.down('Shift')
        await f.page.keyboard.press('z')
        if (shift) await f.page.keyboard.up('Shift')
        await f.page.keyboard.up('Meta')
      }
      await z()
      await f.until('one undo: whole, in its old shape', async () => (await part()) === null && Math.abs((await shape()) - was) < 2)
      await z(true)
      await f.until('redone: the part again', async () => (await part()) !== null && (await shape()) > was * 1.3)
      // A pin put on the part is at its spot on the whole.
      const p = await box('[data-kind="media"] [data-pins]')
      await f.page.mouse.click(p.x + p.w / 2, p.y + p.h / 2, { button: 'right' })
      await f.until('its menu', () => f.read(() => !!document.querySelector('[data-key="comment"]')))
      await f.tick(400)
      await f.click('[data-key="comment"]')
      await f.until('started in the part’s middle', () =>
        f.read(() => {
          const l = document.querySelector('[data-kind="media"] [data-pins]').getBoundingClientRect()
          const d = document.querySelector('[data-kind="media"] [data-draft]')?.getBoundingClientRect()
          return !!d && Math.abs(d.x + d.width / 2 - l.x - l.width / 2) < 6
        }),
      )
    },
  },
  {
    name: 'media 10 a part of a recording: its end moved by the keys, kept by Enter; it plays from its start and stops at its end; the whole again',
    seed: { ...SEED, pieces: [{ ...SEED.pieces[0], w: 325, h: 200 }] },
    async run(f) {
      await seeded(f)
      await paste(f, { sound: 60 })
      await f.until('its piece', async () => (await media(f)).some((t) => t.includes('1:00')))
      await f.page.keyboard.press('0')
      await f.tick(1500)
      const start = async () => {
        const c = await f.read(() => {
          const r = document.querySelector('[data-kind="media"]').getBoundingClientRect()
          return { x: r.x + r.width / 2, y: r.y + 20 }
        })
        await pickPart(f, c.x, c.y)
        await f.until('its start in the keyboard', () => f.read(() => document.activeElement?.getAttribute('aria-label') === 'Where it starts'))
      }
      await start()
      await f.page.keyboard.press('PageUp')
      await f.page.keyboard.press('ArrowRight')
      await f.read(() => document.querySelector('[data-parting] [aria-label="Where it ends"]').focus())
      for (let i = 0; i < 4; i++) await f.page.keyboard.press('PageDown')
      for (let i = 0; i < 6; i++) await f.page.keyboard.press('ArrowLeft')
      await f.page.keyboard.press('Enter')
      await f.until('three seconds, said of the whole', async () => (await media(f)).some((t) => t.includes('0:03') && t.includes('from 0:11 of 1:00')))
      await f.click('[data-kind="media"] button[aria-label="play"]')
      const bar = () => f.read(() => document.querySelector('[data-foot-bar]')?.innerText.replace(/\s+/g, ' ') ?? null)
      await f.until('it plays from its start', async () => /0:1[123] \/ 1:00/.test((await bar()) ?? ''))
      await f.until('it stops at its end, by itself', () => f.read(() => !!document.querySelector('[data-foot-bar] button[aria-label="play"]')))
      if (!/0:11 \/ 1:00/.test(await bar())) throw new Error(`stopped at ${await bar()}`)
      await start()
      await f.read(() => [...document.querySelectorAll('[data-parting] button')].find((b) => b.textContent === 'the whole recording').setAttribute('data-whole', ''))
      await f.click('[data-parting] [data-whole]')
      await f.until('the whole again', async () => (await media(f)).some((t) => t.includes('1:00') && !t.includes('from 0:11')))
    },
  },
  {
    name: 'media 11 a recording written out: nobody can pay, then a key; its lines come, one is played from, two become evidence on a card, one undo step',
    seed: { ...SEED, pieces: [{ ...SEED.pieces[0], w: 1200, h: 725 }], problems: [{ id: 'r-waste', pieceId: 'p-lunch', title: 'Bread is thrown away', x: 100, y: 100 }] },
    async run(f) {
      await seeded(f)
      const route = await f.read(() => location.pathname)
      await paste(f, { sound: 60 })
      await f.until('its piece', async () => (await media(f)).some((t) => t.includes('1:00')))
      const id = await f.read(() => document.querySelector('[data-kind="media"]').dataset.target.slice('plane:'.length))
      await f.go(`${route}?focus=${id}`)
      const button = (name) => f.read((n) => [...document.querySelectorAll('section[aria-label="what is said in it"] button')].some((b) => b.textContent.trim() === n && !b.disabled && (b.setAttribute('data-press', n), true)), name)
      const press = async (name) => {
        await f.until(`\`${name}\``, () => button(name))
        await f.click(`[data-press="${name}"]`)
      }
      const says = () => f.read(() => document.querySelector('section[aria-label="what is said in it"]')?.innerText.replace(/\s+/g, ' ') ?? '')
      await press('write it out')
      await f.until('it says where the sound goes and that nobody can pay', async () => /goes to OpenAI.*€0\.01.*Nobody can pay for it yet/.test(await says()))
      await press('not now')
      await f.read(() => localStorage.setItem('north-star.agent.openai-key', 'sk-made-up-for-a-flow-000000'))
      await press('write it out')
      await f.until('paid by your key', async () => /Paid by your key/.test(await says()))
      if (/0:14/.test(await says())) throw new Error('written before the yes')
      await press('write it out')
      await f.until('it says how far it is', async () => /of 3 parts written/.test(await says()))
      await f.until('its three lines', async () => /0:00 We bake.*0:14 Yesterday.*0:31 Twenty euros/.test(await says()))
      await f.until('its words counted', async () => /\d+ words/.test(await says()))
      await f.read(() => [...document.querySelectorAll('section[aria-label="what is said in it"] li p')][1].setAttribute('data-line', ''))
      await f.click('[data-line]')
      await f.until('played from that line, lit', () => f.read(() => /0:1\d \/ 1:00/.test(document.querySelector('[data-foot-bar]')?.innerText.replace(/\s+/g, ' ') ?? '') && document.querySelector('li[data-now] p')?.textContent.startsWith('Yesterday')))
      const before = await past(f)
      for (const at of ['0:14', '0:31']) {
        await f.read((a) => document.querySelector(`[role="checkbox"][aria-label="the line at ${a}, for evidence"]`).focus(), at)
        await f.page.keyboard.press('Space')
      }
      await press('for a card')
      await f.until('its cards', () => f.read(() => /bread is thrown away/i.test(document.querySelector('section[aria-label="what is said in it"]')?.innerText ?? '')))
      await f.page.keyboard.type('bread')
      await f.page.keyboard.press('Enter')
      await f.until('kept, the ticks gone', async () => (await past(f)) === before + 1 && (await f.read(() => !document.querySelector('li[data-ticked]'))))
      await f.go(`${route}?focus=${f.ids.pieces['01 Lunch']}`)
      await f.until('its plane', () => f.read((c) => !!document.querySelector(`[data-target="card:${c}"]`), f.ids.cards['Bread is thrown away']))
      await f.read((c) => window.__flow.stores.useCanvasView.setState({ cardSelected: c }), f.ids.cards['Bread is thrown away'])
      await f.until('on the card, with its moment', () => f.read(() => /Yesterday I threw away ten loaves.*Twenty euros/s.test(document.body.innerText) && [...document.querySelectorAll('button')].some((b) => b.textContent.trim() === '0:14')))
    },
  },
  {
    name: 'media 12 a site refuses its picture: a screenshot of one’s own pasted is kept, not made a piece; then a pin on a spot of it, and the picture deleted',
    seed: SEED,
    async run(f) {
      await seeded(f)
      const route = await f.read(() => location.pathname)
      await paste(f, { text: 'https://refuses.example/prices' })
      await f.until('its piece', async () => (await media(f)).length === 1)
      const before = await past(f)
      const id = await f.read(() => document.querySelector('[data-kind="media"]').dataset.target.slice('plane:'.length))
      await f.go(`${route}?focus=${id}`)
      const AT = 'section[aria-label="how it looked"]'
      const press = async (name) => {
        await f.until(`\`${name}\``, () => f.read((n, at) => [...document.querySelectorAll(`${at} button, [role="alertdialog"] button`)].some((b) => b.textContent.trim() === n && !b.disabled && (document.querySelectorAll('[data-press]').forEach((x) => x.removeAttribute('data-press')), b.setAttribute('data-press', ''), true)), name, AT))
        // A window still coming in cell by cell lets a press through: pressed once it is whole.
        if (await f.read(() => !!document.querySelector('[data-press]').closest('[role="alertdialog"]'))) await f.tick(600)
        await f.click('[data-press]')
      }
      await press('take its picture')
      await f.until('it says no', () => f.read(() => /doesn’t let its picture be taken/.test(document.body.innerText)))
      await press('use my own')
      await f.until('its box has the keys', () => f.read(() => document.activeElement?.getAttribute('aria-label')?.startsWith('Paste a screenshot')))
      await paste(f, { picture: true })
      await f.until('kept as its day', () => f.read((at) => document.querySelectorAll(`${at} [aria-label="days"] button`).length === 1 && /put by you/.test(document.querySelector(at).innerText), AT))
      if ((await past(f)) !== before) throw new Error('a picture of a site is no step of the workspace’s undo')
      await f.until('drawn', () => f.read((at) => !!document.querySelector(`${at} img`)?.naturalWidth, AT))
      await press('comment on a spot')
      await f.until('the picture waits for the spot', () => f.read((at) => document.activeElement?.getAttribute('aria-label')?.startsWith('Where on') && !!document.activeElement.closest(at), AT))
      await f.page.keyboard.press('Enter')
      await f.until('its conversation', () => f.read(() => document.activeElement?.tagName === 'TEXTAREA'))
      await f.page.keyboard.type('The price is gone')
      await f.page.keyboard.press('Enter')
      await f.until('its pin on that picture', () => f.read((at) => !!document.querySelector(`${at} button[aria-label^="Pin 1"]`), AT))
      await press('delete this picture')
      await press('delete it')
      await f.until('gone, the link as before', () => f.read((at) => !document.querySelector(`${at} [aria-label="days"]`) && [...document.querySelectorAll(`${at} button`)].some((b) => b.textContent.trim() === 'take its picture'), AT))
      await f.go(route)
      await f.until('one piece, its card again', async () => { const m = await media(f); return m.length === 1 && m[0].includes('refuses.example') })
    },
  },
  {
    name: 'media 13 found in the real app: a menu says what the thing is and its name, a pasted picture fills its piece, a refusal in words alone',
    // A small plane, so what's pasted lands on the screen at its own size.
    seed: { ...SEED, pieces: [{ ...SEED.pieces[0], w: 325, h: 200 }] },
    async run(f) {
      await seeded(f)
      const head = () => f.read(() => document.querySelector('[data-learn="menu"]')?.innerText.replace(/\s+/g, ' ') ?? '')
      const menuOf = async (want) => {
        await f.page.keyboard.press('0')
        await f.tick(1500)
        const [x, y] = await f.read(() => { const r = document.querySelector('[data-kind="media"]').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2] })
        await f.page.mouse.click(x, y, { button: 'right' })
        await f.until(`its menu: ${want}`, async () => want.test(await head()))
        await f.page.keyboard.press('Escape')
      }
      await paste(f, { picture: true })
      await f.until('the picture', () => f.read(() => !!document.querySelector('[data-kind="media"] img')?.naturalWidth))
      await f.until('no band over or beside it', () => f.read(() => {
        const i = document.querySelector('[data-kind="media"] img')
        return Math.abs(i.clientWidth / i.clientHeight - i.naturalWidth / i.naturalHeight) < 0.02
      }))
      await menuOf(/picture stall/i)
      await f.page.keyboard.down('Meta')
      await f.page.keyboard.press('z')
      await f.page.keyboard.up('Meta')
      await f.until('gone', async () => !(await media(f)).length)
      await paste(f, { text: 'https://www.example.org/menu' })
      await f.until('the link', async () => (await media(f)).some((t) => t.includes('A page on example.org')))
      await menuOf(/link A page on example.org/i)
      await paste(f, { text: 'https://gone.example/' })
      await f.until('why, with no code', () => f.read(() => /There is no page at that address\.(?! ?\[)/.test(document.body.innerText)))
      // A failure stands at the foot until sent away; what is done meanwhile is still said.
      await f.page.keyboard.down('Meta')
      await f.page.keyboard.press('z')
      await f.page.keyboard.up('Meta')
      await f.until('the undo said beside the failure', () => f.read(() => /no page at that address[^]*add a link/.test(document.querySelector('[data-learn="toast"]')?.innerText ?? '')))
    },
  },
  {
    name: 'media 14 found in the real app: a page that turns our reader away still comes, a card named from its address that says it wasn’t read',
    seed: { ...SEED, pieces: [{ ...SEED.pieces[0], w: 325, h: 200 }] },
    async run(f) {
      await seeded(f)
      await paste(f, { text: 'https://refused.example/community/file/123/wireframe-kit' })
      await f.until('a card named from its address', async () => (await media(f)).some((t) => /wireframe kit/i.test(t) && /couldn’t read this page/i.test(t)))
      await f.until('no failure said', () => f.read(() => !/didn’t let us read it/.test(document.body.innerText)))
      // Found in the real app: an address with no name in it (a Figma community file by its number) is named by its
      // site, never by a word of its route ("file").
      await paste(f, { text: 'https://refused.example/community/file/1182244925103410000' })
      await f.until('a second card', async () => (await media(f)).length === 2)
      const titles = await f.read(() => [...document.querySelectorAll('[data-kind="media"] p:nth-of-type(2)')].map((e) => e.innerText.trim()))
      if (titles.some((t) => /^file$/i.test(t))) throw new Error(`named by its route: ${titles.join(' | ')}`)
      if (!titles.includes('refused.example')) throw new Error(`not named by its site: ${titles.join(' | ')}`)
    },
  },
  {
    name: 'media 15 a site kept live: live without asking each time, in a new tab too, the pointer still the canvas’s; `still` lets it go',
    seed: { ...SEED, pieces: [{ ...SEED.pieces[0], w: 325, h: 200 }] },
    async run(f) {
      await seeded(f)
      await paste(f, { text: 'https://example.com/' })
      await f.until('its card', async () => (await media(f)).some((t) => t.includes('A page on example.com')))
      const site = () => f.read(() => { const e = document.querySelector('[data-kind="media"] iframe'); return e ? { takes: getComputedStyle(e).pointerEvents === 'auto' } : null })
      const kept = () => f.read(() => localStorage.getItem('north-star.live-kept') ?? '')
      await f.page.keyboard.press('0')
      await f.tick(1500)
      const at = await f.read(() => { const r = document.querySelector('[data-kind="media"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 } })
      await f.page.mouse.click(at.x, at.y, { button: 'right' })
      await f.until('its menu', () => f.read(() => !!document.querySelector('[data-key="keep"]')))
      await f.tick(400)
      await f.click('[data-key="keep"]')
      await f.until('live, the pointer the canvas’s', async () => (await site())?.takes === false)
      await f.until('kept in this browser', async () => JSON.parse((await kept()) || '[]').length === 1)
      // A new tab: nothing live in it yet.
      await f.read(() => window.__flow.stores.useLive.setState({ live: [], inUse: null }))
      await f.until('live again by itself', async () => (await site())?.takes === false)
      await f.click('[data-kind="media"] button[title="back to its card"]')
      await f.until('its card again', async () => !(await site()))
      await f.tick(1000)
      if (await site()) throw new Error('`still` didn’t let it go')
      if (JSON.parse((await kept()) || '[]').length) throw new Error('still kept after `still`')
    },
  },
  {
    name: 'media 16 a link’s card says whether it works here: `live` and `use it here` on one that can be, `open` alone on one that can’t, one size',
    seed: { ...SEED, pieces: [{ ...SEED.pieces[0], w: 325, h: 200 }] },
    async run(f) {
      await seeded(f)
      await paste(f, { text: 'https://example.org/' })
      await f.until('a site that can’t be used here', async () => (await media(f)).some((t) => t.includes('A page on example.org')))
      await paste(f, { text: 'https://example.com/' })
      await f.until('one that can', async () => (await media(f)).length === 2)
      const cards = () => f.read(() => [...document.querySelectorAll('[data-kind="media"]')].map((e) => ({ text: e.innerText.replace(/\s+/g, ' '), w: Math.round(e.getBoundingClientRect().width), h: Math.round(e.getBoundingClientRect().height) })))
      const [no, yes] = ['example.org', 'example.com'].map(async (h) => (await cards()).find((c) => c.text.includes(`A page on ${h}`)))
      const [a, b] = [await no, await yes]
      if (!/\blive\b/i.test(b.text) || !/use it here/i.test(b.text)) throw new Error(`the one that works: ${b.text}`)
      if (/use it here/i.test(a.text) || !/open/i.test(a.text)) throw new Error(`the one that doesn’t: ${a.text}`)
      if (a.w !== b.w || a.h !== b.h) throw new Error(`sizes ${a.w}×${a.h} and ${b.w}×${b.h}`)
      await f.page.keyboard.press('0')
      await f.tick(1500)
      const n = await f.read(() => [...document.querySelectorAll('[data-kind="media"]')].findIndex((e) => /use it here/i.test(e.innerText)))
      await bigEnough(f, n)
      await f.read(() => [...document.querySelectorAll('[data-kind="media"] button')].find((x) => /use it here/i.test(x.innerText)).click())
      await f.until('in use', () => f.read(() => { const e = document.querySelector('[data-kind="media"] iframe'); return !!e && getComputedStyle(e).pointerEvents === 'auto' }))
    },
  },
  {
    name: 'media 17 a link opened beside the canvas, the canvas level; ⤢ the whole window and back; Escape closes it',
    seed: { ...SEED, pieces: [{ ...SEED.pieces[0], w: 325, h: 200 }] },
    async run(f) {
      await seeded(f)
      await paste(f, { text: 'https://example.com/' })
      await f.until('its card', async () => (await media(f)).some((t) => t.includes('A page on example.com')))
      await f.page.keyboard.press('0')
      await f.tick(1500)
      const at = await f.read(() => {
        const r = document.querySelector('[data-kind="media"]').getBoundingClientRect()
        return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
      })
      const pick = async (key) => {
        await f.page.mouse.click(at.x, at.y, { button: 'right' })
        await f.until('its menu', () => f.read((k) => !!document.querySelector(`[data-key="${k}"]`), key))
        await f.tick(400)
        await f.click(`[data-key="${key}"]`)
      }
      const route = () => f.read(() => location.search)
      const side = () =>
        f.read(() => {
          const e = document.querySelector('[data-media-side]')
          if (!e) return null
          const r = e.getBoundingClientRect()
          return { x: r.x, w: r.width, right: innerWidth - r.right }
        })
      await pick('focus')
      await f.until('beside the canvas', async () => !!(await side()))
      if ((await route()).includes('focus=')) throw new Error('it went into a focus, not beside the canvas')
      const s = await side()
      if (s.right > 1 || Math.abs(s.w - (await f.read(() => innerWidth)) / 2) > 2) throw new Error(`not the right half of the window: ${JSON.stringify(s)}`)
      if (!(await f.read(() => !!document.querySelector('[data-kind="plane"]')))) throw new Error('the canvas went')
      // The site reaches the foot: no band under it where the dock was (the island floats over it, D-534).
      const gap = await f.read(() => { const p = document.querySelector('[data-media-side]'); const fr = p.querySelector('iframe'); return p.getBoundingClientRect().bottom - fr.getBoundingClientRect().bottom })
      if (gap > 1) throw new Error(`a band of ${gap} px under the site`)
      // ⤢: the whole window, today's focus; and back beside it.
      await f.click('[data-media-side] button[aria-label="whole window"]')
      await f.until('in its focus', async () => (await route()).includes('focus='))
      await f.tick(1500)
      await f.click('button[aria-label="beside the canvas"]')
      await f.until('beside again', async () => !(await route()).includes('focus=') && !!(await side()))
      await f.page.keyboard.press('Escape')
      await f.until('closed', async () => !(await side()))
    },
  },
  {
    name: 'media 18 a picture fills its piece: no band on its left or top, nothing cut on its right or bottom, on the canvas and in edit',
    seed: SEED,
    async run(f) {
      await seeded(f)
      await paste(f, { picture: true })
      await f.until('a picture piece showing it', async () => f.read(() => !!document.querySelector('[data-kind="media"] img')))
      await f.page.keyboard.press('0')
      await f.tick(1500)
      // The picture's box against the piece's own, in screen px, the spine (its left edge) left out of the piece.
      const fit = () =>
        f.read(() => {
          const piece = document.querySelector('[data-kind="media"]')
          const img = piece.querySelector('img')
          const p = piece.getBoundingClientRect()
          const i = img.getBoundingClientRect()
          return { left: i.left - p.left, top: i.top - p.top, right: p.right - i.right, bottom: p.bottom - i.bottom, w: p.width, h: p.height }
        })
      const m = await fit()
      const off = Math.max(m.left, m.top, -m.right, -m.bottom)
      const band = m.top > 2 || m.left > m.w * 0.12
      const cut = m.right < -1 || m.bottom < -1
      if (band || cut) throw new Error(`the picture doesn't sit in its piece (${off.toFixed(1)} px): ${JSON.stringify(m)}`)
      // Opened beside the canvas, and the whole window: the picture whole in its pane, as big as fits, nothing cut.
      const whole = (where) =>
        f.read((w) => {
          const pane = w === 'side' ? document.querySelector('[data-media-side]') : document.querySelector('[data-alone]')
          const img = [...pane.querySelectorAll('img')].pop()
          const p = pane.getBoundingClientRect()
          const i = img.getBoundingClientRect()
          return { inside: i.left >= p.left - 1 && i.top >= p.top - 1 && i.right <= p.right + 1 && i.bottom <= Math.min(p.bottom, innerHeight) + 1, big: i.width >= p.width * 0.85 || i.height >= p.height * 0.8, i: [i.left, i.top, i.width, i.height].map(Math.round), p: [p.left, p.top, p.width, p.height].map(Math.round) }
        }, where)
      const at = await f.read(() => { const r = document.querySelector('[data-kind="media"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 } })
      await f.page.mouse.click(at.x, at.y, { button: 'right' })
      await f.until('its menu', () => f.read(() => !!document.querySelector('[data-key="focus"]')))
      await f.tick(400)
      await f.click('[data-key="focus"]')
      await f.until('beside the canvas', () => f.read(() => !!document.querySelector('[data-media-side] img')))
      await f.tick(1000)
      const side = await whole('side')
      if (!side.inside || !side.big) throw new Error(`beside the canvas the picture isn't whole in its pane: ${JSON.stringify(side)}`)
      await f.click('[data-media-side] button[aria-label="whole window"]')
      await f.until('in its focus', () => f.read(() => location.search.includes('focus=')))
      await f.tick(2500)
      const all = await whole('focus')
      if (!all.inside || !all.big) throw new Error(`in its focus the picture isn't whole in the window: ${JSON.stringify(all)}`)
    },
  },
  {
    name: 'media 19 a video plays where it stands while a person can see it, smaller than a site needs (a short a column wide)',
    seed: { ...SEED, pieces: [{ ...SEED.pieces[0], w: 325, h: 200 }] },
    async run(f) {
      await seeded(f)
      await paste(f, { text: 'https://youtu.be/dQw4w9WgXcQ' })
      await f.until('its length', async () => (await media(f)).some((t) => t.includes('4:32')))
      await f.page.keyboard.press('0')
      await f.tick(1500)
      const width = () => f.read(() => document.querySelector('[data-kind="media"]').getBoundingClientRect().width)
      // Out until it is between what a player needs and what a site needs on the screen.
      for (let i = 0; i < 40 && (await width()) > 290; i++) {
        const at = await f.read(() => { const r = document.querySelector('[data-kind="media"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 } })
        await f.page.mouse.move(at.x, at.y)
        await f.page.mouse.wheel({ deltaY: 40 })
        await f.tick(200)
      }
      const w = await width()
      if (w > 300 || w < 220) throw new Error(`not between: ${w}`)
      await f.tick(400)
      await f.click('[data-kind="media"] button[aria-label="play it here"]')
      await f.until('its player where it stands', () => f.read(() => !!document.querySelector('[data-kind="media"] iframe')))
      if (await f.read(() => !!document.querySelector('[data-media-side]'))) throw new Error('opened beside the canvas instead')
    },
  },
  {
    name: 'media 20 the `+` menu’s Media: from your computer, from the web (an address box that says what it is), record, write a page (D-529)',
    seed: { ...SEED, pieces: [{ ...SEED.pieces[0], w: 325, h: 200 }] },
    async run(f) {
      await seeded(f)
      const open = async () => {
        await f.click('[aria-label="Add to the canvas"]')
        await f.until('the menu', () => f.read(() => !!document.querySelector('[data-key="web"]')))
        await f.tick(400)
      }
      await open()
      const rows = await f.read(() => ['computer', 'web', 'record', 'page'].map((k) => document.querySelector(`[data-key="${k}"]`)?.innerText.replace(/\s+/g, ' ').trim() ?? null))
      if (rows.some((r) => !r)) throw new Error(`its rows: ${JSON.stringify(rows)}`)
      // From the web: the menu turns into an address box that says what's typed is.
      await f.click('[data-key="web"]')
      await f.until('an address box', () => f.read(() => document.activeElement?.getAttribute('aria-label') === 'An address on the web'))
      await f.page.keyboard.type('https://youtu.be/dQw4w9WgXcQ')
      await f.until('it says a video', () => f.read(() => /a video/i.test(document.querySelector('[data-web-box]')?.innerText ?? '')))
      await f.page.keyboard.press('Enter')
      await f.until('the video on the canvas', async () => (await media(f)).some((t) => t.includes('4:32')))
      // From your computer: the browser's own file window; a picture chosen goes on the canvas.
      await f.until('the video read and placed', () => f.read(() => !document.querySelector('[data-foot] [data-working]')))
      await f.tick(1500)
      await open()
      await f.tick(800)
      const [chooser] = await Promise.all([f.page.waitForFileChooser(), f.click('[data-key="computer"]')])
      const file = (await import('node:path')).join((await import('node:os')).tmpdir(), 'ns-flow-stall.png')
      const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAQAAAADCAIAAAA7ljmRAAAAEklEQVR4nGP4z8AARwwMDA0MAAZlD/H7f6HuAAAAAElFTkSuQmCC', 'base64')
      ;(await import('node:fs')).writeFileSync(file, png)
      await chooser.accept([file])
      await f.tick(800)
      await f.until('the picture on the canvas', () => f.read(() => !!document.querySelector('[data-kind="media"] img')), 20000)
      // Write a page: a document made, on the canvas, open to be written.
      await open()
      await f.click('[data-key="page"]')
      await f.until('open to be written', () => f.read(() => !!document.querySelector('[contenteditable="true"]')), 20000)
    },
  },
  {
    name: 'media 21 a PDF on the canvas is its first page filling the piece at its shape: no head over it, no band, nothing cut',
    seed: { ...SEED, pieces: [{ ...SEED.pieces[0], w: 325, h: 200 }] },
    async run(f) {
      await seeded(f)
      // Two slides, 960 × 540, each filled orange with a white rim.
      const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R 5 0 R] /Count 2 >>', '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 960 540] /Contents 4 0 R >>']
      const ink = '1 1 1 rg 0 0 960 540 re f 0.75 0.32 0.17 rg 20 20 920 500 re f'
      objs.push(`<< /Length ${ink.length} >>\nstream\n${ink}\nendstream`, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 960 540] /Contents 4 0 R >>')
      let pdf = '%PDF-1.4\n'
      const at = []
      objs.forEach((o, i) => ((at.push(pdf.length), (pdf += `${i + 1} 0 obj\n${o}\nendobj\n`))))
      const xref = pdf.length
      pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${at.map((n) => `${String(n).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`
      const file = (await import('node:path')).join((await import('node:os')).tmpdir(), 'ns-flow-slides.pdf')
      ;(await import('node:fs')).writeFileSync(file, pdf)
      await f.click('[aria-label="Add to the canvas"]')
      await f.until('the menu', () => f.read(() => !!document.querySelector('[data-key="computer"]')))
      await f.tick(600)
      const [chooser] = await Promise.all([f.page.waitForFileChooser(), f.click('[data-key="computer"]')])
      await chooser.accept([file])
      await f.tick(800)
      // A PDF is asked about first (it's private): shared and placed.
      await f.until('asked to place it', () => f.read(() => [...document.querySelectorAll('button')].some((b) => /share and place/i.test(b.innerText))), 20000)
      await f.read(() => [...document.querySelectorAll('button')].find((b) => /share and place/i.test(b.innerText)).click())
      await f.until('its piece', () => f.read(() => !!document.querySelector('[data-kind="media"]')), 20000)
      await f.page.keyboard.press('Escape')
      await f.page.keyboard.press('0')
      await f.tick(2500)
      const m = await f.read(() => {
        const piece = document.querySelector('[data-kind="media"]')
        const img = piece.querySelector('img')
        const p = piece.getBoundingClientRect()
        const i = img?.getBoundingClientRect()
        return { img: !!img, head: /dark pages/i.test(piece.innerText) || !!piece.querySelector('[data-heading="title"]'), pages: /2 pages/i.test(piece.innerText), left: i && i.left - p.left, top: i && i.top - p.top, right: i && p.right - i.right, bottom: i && p.bottom - i.bottom, shape: p.height / p.width }
      })
      if (!m.img || m.head || !m.pages || m.top > 2 || m.left > 60 || m.right < -1 || m.bottom < -1 || m.right > 3 || m.bottom > 3) throw new Error(`the PDF doesn't sit in its piece as its first page: ${JSON.stringify(m)}`)
    },
  },
  {
    name: 'media 22 a piece beside the canvas is in the address: written as it opens and closes, and opened again on arriving',
    seed: { ...SEED, pieces: [{ ...SEED.pieces[0], w: 325, h: 200 }] },
    async run(f) {
      await seeded(f)
      await paste(f, { text: 'https://example.com/' })
      await f.until('its card', async () => (await media(f)).some((t) => t.includes('A page on example.com')))
      await f.page.keyboard.press('0')
      await f.tick(1500)
      const at = await f.read(() => { const r = document.querySelector('[data-kind="media"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 } })
      await f.page.mouse.click(at.x, at.y, { button: 'right' })
      await f.until('its menu', () => f.read(() => !!document.querySelector('[data-key="focus"]')))
      await f.tick(400)
      await f.click('[data-key="focus"]')
      await f.until('beside the canvas', () => f.read(() => !!document.querySelector('[data-media-side]')))
      const route = () => f.read(() => location.search)
      await f.until('in the address', async () => /[?&]side=\w+/.test(await route()))
      const here = await f.read(() => location.pathname + location.search)
      // Gone from the workspace and back by that address: open beside it again.
      await f.go('/workspaces')
      await f.tick(1500)
      await f.go(here)
      await f.until('opened again on arriving', () => f.read(() => !!document.querySelector('[data-media-side]')), 20000)
      // Closed: out of the address.
      await f.page.keyboard.press('Escape')
      await f.until('let go of the address', async () => !(await route()).includes('side='))
    },
  },
  {
name: 'media 23 a piece beside the canvas stands still at the window’s right edge and the canvas moves aside for it: what was opened is wholly left of it, in the middle of what is left; back as it closes',
    seed: { ...SEED, pieces: [{ ...SEED.pieces[0], w: 325, h: 200 }] },
    async run(f) {
      await seeded(f)
      await paste(f, { text: 'https://example.com/' })
      await f.until('its card', async () => (await media(f)).some((t) => t.includes('A page on example.com')))
      await f.page.keyboard.press('0')
      await f.tick(1500)
      const plane = () => f.read(() => document.querySelector('[data-kind="plane"]').getBoundingClientRect().x)
      const was = await plane()
      const at = await f.read(() => { const r = document.querySelector('[data-kind="media"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 } })
      await f.page.mouse.click(at.x, at.y, { button: 'right' })
      await f.until('its menu', () => f.read(() => !!document.querySelector('[data-key="focus"]')))
      await f.tick(400)
      await f.click('[data-key="focus"]')
      await f.until('beside the canvas', () => f.read(() => !!document.querySelector('[data-media-side]')))
      // At once at the window's edge, not gliding in from past it.
      const first = await f.read(() => innerWidth - document.querySelector('[data-media-side]').getBoundingClientRect().right)
      if (Math.abs(first) > 1) throw new Error(`the pane came in ${first} px from the window's right edge`)
      await f.tick(1500)
      const m = await f.read(() => {
        const pane = document.querySelector('[data-media-side]').getBoundingClientRect()
        const piece = document.querySelector('[data-kind="media"]').getBoundingClientRect()
        const x0 = parseFloat(getComputedStyle(document.querySelector('[data-sheet]')).getPropertyValue('--sheet-x0')) || 0
        return { paneLeft: pane.left, right: innerWidth - pane.right, pieceLeft: piece.left, pieceRight: piece.right, middle: (piece.left + piece.right) / 2, want: (x0 + pane.left) / 2 }
      })
      if (Math.abs(m.right) > 1) throw new Error(`the pane is not at the window's right edge: ${JSON.stringify(m)}`)
      if (m.pieceRight > m.paneLeft) throw new Error(`what was opened is under the pane: ${JSON.stringify(m)}`)
      if (Math.abs(m.middle - m.want) > 24) throw new Error(`what was opened is not in the middle of what is left: ${JSON.stringify(m)}`)
      await f.page.keyboard.press('Escape')
      await f.until('closed', () => f.read(() => !document.querySelector('[data-media-side]')))
      await f.tick(1500)
      const back = await f.read(() => { const r = document.querySelector('[data-kind="media"]').getBoundingClientRect(); return Math.abs((r.left + r.right) / 2 - (parseFloat(getComputedStyle(document.querySelector('[data-sheet]')).getPropertyValue('--sheet-x0')) + innerWidth) / 2) })
      if (back > 24) throw new Error(`the canvas did not come back: what was opened is ${back} px off the middle`)
    },
  },
  {
    name: 'media 24 an Office file is a file card: its kind, name and size, `download`; its pages never shown (D-529, media.md §10 O2)',
    seed: { ...SEED, pieces: [{ ...SEED.pieces[0], w: 325, h: 200 }] },
    async run(f) {
      await seeded(f)
      const file = (await import('node:path')).join((await import('node:os')).tmpdir(), 'Pricing plan.docx')
      // Any bytes: a file card never reads them.
      ;(await import('node:fs')).writeFileSync(file, Buffer.from('PK\u0003\u0004 a word document'))
      await f.click('[aria-label="Add to the canvas"]')
      await f.until('the menu', () => f.read(() => !!document.querySelector('[data-key="computer"]')))
      await f.tick(600)
      const [chooser] = await Promise.all([f.page.waitForFileChooser(), f.click('[data-key="computer"]')])
      await chooser.accept([file])
      await f.tick(800)
      await f.until('asked to place it', () => f.read(() => [...document.querySelectorAll('button')].some((b) => /share and place/i.test(b.innerText))), 20000)
      await f.read(() => [...document.querySelectorAll('button')].find((b) => /share and place/i.test(b.innerText)).click())
      await f.until('its piece', () => f.read(() => !!document.querySelector('[data-kind="media"]')), 20000)
      await f.page.keyboard.press('Escape')
      await f.page.keyboard.press('0')
      await f.tick(2500)
      const card = await f.read(() => {
        const p = document.querySelector('[data-kind="media"]')
        return { text: p.innerText.replace(/\s+/g, ' '), card: !!p.querySelector('[data-file-card]'), download: !!p.querySelector('[data-file-card] button[aria-label="download"], [data-file-card] a[download]') || [...p.querySelectorAll('[data-file-card] button')].some((b) => /download/i.test(b.innerText + (b.getAttribute('aria-label') ?? ''))) }
      })
      if (!card.card || !/Pricing plan/.test(card.text) || !/Word document/i.test(card.text) || !/\d+ B/.test(card.text) || !card.download) throw new Error(`no file card: ${JSON.stringify(card)}`)
    },
  },
  {
    name: 'media 25 a link card’s `use it here` takes a real click on the canvas: nothing over it, the site used',
    seed: { ...SEED, pieces: [{ ...SEED.pieces[0], w: 325, h: 200 }] },
    async run(f) {
      await seeded(f)
      await paste(f, { text: 'https://example.com/' })
      await f.until('its card', async () => (await media(f)).some((t) => t.includes('A page on example.com')))
      await f.page.keyboard.press('Escape')
      await f.page.keyboard.press('0')
      await f.tick(1500)
      const hit = (word) =>
        f.read((w) => {
          const b = [...document.querySelectorAll('[data-kind="media"] button, [data-kind="media"] a')].find((x) => new RegExp(w, 'i').test(x.innerText))
          if (!b) return null
          const r = b.getBoundingClientRect()
          const x = r.x + r.width / 2
          const y = r.y + r.height / 2
          const top = document.elementFromPoint(x, y)
          return { x, y, on: b.contains(top), top: `${top?.tagName}.${String(top?.className).slice(0, 40)}` }
        }, word)
      const use = await hit('use it here')
      if (!use?.on) throw new Error(`something is over \`use it here\`: ${JSON.stringify(use)}`)
      await f.page.mouse.click(use.x, use.y)
      // Used where it stands, or beside the canvas while it's too small on the screen to be used there (D-534).
      await f.until('used', () => f.read(() => !!document.querySelector('[data-kind="media"] iframe, [data-media-side] iframe')), 10000)
    },
  },
  {
    name: 'media 26 with one piece beside the canvas, another opened takes its place at once; the cursor over it is no hand',
    seed: { ...SEED, pieces: [{ ...SEED.pieces[0], w: 325, h: 200 }] },
    async run(f) {
      await seeded(f)
      await paste(f, { text: 'https://example.com/' })
      await f.until('its card', async () => (await media(f)).some((t) => t.includes('A page on example.com')))
      await f.page.keyboard.press('Escape')
      await f.tick(1200)
      await paste(f, { text: 'https://example.org/' })
      await f.until('the second card', async () => (await media(f)).length === 2)
      await f.page.keyboard.press('Escape')
      await f.page.keyboard.press('0')
      await f.tick(1500)
      const open = async (n) => {
        const at = await f.read((i) => { const r = document.querySelectorAll('[data-kind="media"]')[i].getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 3 } }, n)
        await f.page.mouse.click(at.x, at.y, { button: 'right' })
        await f.until('its menu', () => f.read(() => !!document.querySelector('[data-key="focus"]')))
        await f.tick(400)
        await f.click('[data-key="focus"]')
      }
      const shown = () => f.read(() => [...document.querySelectorAll('[data-media-side]')].map((e) => e.getAttribute('aria-label')))
      await open(0)
      await f.until('the first beside', async () => (await shown()).length === 1)
      const first = (await shown())[0]
      const cursor = await f.read(() => getComputedStyle(document.querySelector('[data-media-side]')).cursor)
      if (cursor === 'grab' || cursor === 'grabbing') throw new Error(`the pointer over the pane is a hand (${cursor}): nothing there is dragged`)
      // The canvas casts no shadow on it (found in testing, light theme): the sheet's shadow is cut at its right edge.
      await f.tick(800)
      const rim = await f.read(() => getComputedStyle(document.querySelector('body > [data-sheet][aria-hidden]:last-of-type')).clipPath)
      if (/-/.test(rim)) throw new Error(`the canvas's shadow falls on the pane (the rim's clip ${rim})`)
      await f.tick(1500)
      const other = await f.read((t) => [...document.querySelectorAll('[data-kind="media"]')].findIndex((e) => !e.innerText.includes(t)), first)
      await open(other)
      await f.tick(300)
      await f.until('the other in its place', async () => { const s = await shown(); return s.length === 1 && s[0] !== first })
    },
  },
  {
    name: 'media 27 in Docs every kind’s word fits before the name: a recording’s, a link’s, a file’s',
    seed: { ...SEED, pieces: [{ ...SEED.pieces[0], w: 325, h: 200 }] },
    async run(f) {
      await seeded(f)
      await paste(f, { sound: 20 })
      await f.until('the recording', async () => (await media(f)).some((t) => t.includes('interview')))
      await f.page.keyboard.press('Escape')
      await f.click('button[aria-label="Docs"]')
      // The kinds' words in Docs' list: leaves saying a kind, outside the canvas's pieces.
      const words = () =>
        f.read(() =>
          [...document.querySelectorAll('body *')]
            .filter((e) => e.children.length === 0 && !e.closest('[data-kind="media"]') && /^(recording|audio|link|file|md|image|pdf|report)$/i.test(e.textContent.trim()))
            .map((e) => ({ t: e.textContent.trim(), over: e.scrollWidth > e.clientWidth + 1, w: `${e.scrollWidth}>${e.clientWidth}` })),
        )
      await f.until('its row in Docs', async () => (await words()).length > 0)
      const over = (await words()).filter((w) => w.over).map((w) => `${w.t} ${w.w}`)
      if (over.length) throw new Error(`a kind’s word runs into the name: ${over.join(', ')}`)
    },
  },
  {
    name: 'media 28 a recording made in the app holds the sound the microphone gave: its wave moves while it records, and the file is not silent',
    seed: { ...SEED, pieces: [{ ...SEED.pieces[0], w: 325, h: 200 }] },
    async run(f) {
      await seeded(f)
      await f.click('[aria-label="Add to the canvas"]')
      await f.until('the menu', () => f.read(() => !!document.querySelector('[data-key="record"]')))
      await f.tick(400)
      await f.click('[data-key="record"]')
      const bar = () => f.read(() => document.querySelector('[data-foot-bar]')?.innerText.replace(/\s+/g, ' ') ?? null)
      const secs = async () => Number(/0:(\d\d)/.exec((await bar()) ?? '')?.[1] ?? -1)
      await f.until('three seconds of it', async () => (await secs()) >= 3, 15000)
      // The wave's path (Wave.tsx): a flat one has one height all along.
      const wave = await f.read(() => (document.querySelector('[data-foot-bar] [data-live] path')?.getAttribute('d') ?? '').match(/-?\d+(\.\d+)?/g) ?? [])
      if (new Set(wave.filter((_, i) => i % 2 === 1)).size < 3) throw new Error(`the wave is flat while it records: ${wave.slice(0, 16).join(' ')}`)
      await f.read(() => [...document.querySelectorAll('[data-foot-bar] button')].find((b) => b.textContent === 'stop').setAttribute('data-stop', ''))
      await f.click('[data-foot-bar] [data-stop]')
      await f.until('its name to be typed', () => f.read(() => document.activeElement?.getAttribute('aria-label') === 'The recording’s name'))
      await f.page.keyboard.press('Enter')
      await f.until('on the canvas', async () => (await media(f)).length === 1)
      await f.page.keyboard.press('0')
      await f.tick(1500)
      // The one player is out of the page (soundPlayer.ts): what it is given to play is heard as it plays.
      await f.read(() => {
        const play = HTMLMediaElement.prototype.play
        HTMLMediaElement.prototype.play = function () {
          window.__played = this.src
          return play.call(this)
        }
      })
      await f.click('[data-kind="media"] button[aria-label="play"]')
      await f.until('it plays', async () => /0:0[1-9] \/ 0:0/.test((await bar()) ?? ''))
      const loud = await f.read(async () => {
        if (!window.__played) return 'nothing given to the player'
        const sound = await (await fetch(window.__played)).arrayBuffer()
        const data = (await new OfflineAudioContext(1, 1, 44100).decodeAudioData(sound)).getChannelData(0)
        let most = 0
        for (const v of data) most = Math.max(most, Math.abs(v))
        return most
      })
      if (typeof loud !== 'number' || loud < 0.01) throw new Error(`the recording is silent: ${loud}`)
    },
  },
  {
    name: 'media 29 a workspace exported and imported keeps its link, picture and recording, the recording still playing',
    seed: { ...SEED, pieces: [{ ...SEED.pieces[0], w: 325, h: 200 }] },
    async run(f) {
      await seeded(f)
      await paste(f, { text: 'https://example.com/' })
      await f.until('the link', async () => (await media(f)).length === 1)
      await f.key('Escape')
      await f.tick(600)
      await paste(f, { picture: true })
      await f.until('the picture', async () => (await media(f)).length === 2)
      await f.key('Escape')
      await f.tick(600)
      await paste(f, { sound: 3 })
      await f.until('the recording', async () => (await media(f)).length === 3)
      await f.key('Escape')
      await f.tick(1500)
      const before = (await media(f)).map((t) => t.split(' ')[0]).sort()
      // The .zip the export would download, kept in the page instead.
      await f.read(() => {
        const click = HTMLAnchorElement.prototype.click
        HTMLAnchorElement.prototype.click = function () {
          if (!this.download) return click.call(this)
          window.__zip = fetch(this.href).then((r) => r.blob())
        }
      })
      await (await f.page.$$('[aria-label="Settings"]')).at(-1).click()
      await f.until('Settings is open', async () => (await f.count('[role=dialog]')) > 0, 10000)
      await f.tick(400)
      await f.read(() => [...document.querySelectorAll('button')].filter((b) => b.textContent.trim().toLowerCase() === 'export').at(-1)?.click())
      await f.until('the export page', () => f.read(() => [...document.querySelectorAll('button')].some((b) => b.textContent.trim() === 'download .zip')), 8000)
      await f.read(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'download .zip').click())
      await f.until('packed', () => f.read(() => /Packed /.test(document.body.innerText)), 20000)
      const packed = await f.read(() => document.body.innerText.match(/Packed [^\n]*/)[0])
      if (/stayed behind/.test(packed)) throw new Error(`files stayed behind: ${packed}`)
      await f.key('Escape')
      await f.tick(400)
      // Back to the workspaces page in the app (a reload would empty Firebase in memory), the .zip picked to import.
      await f.click('[aria-label="Back to your workspaces"]')
      await f.until('the workspaces page', () => f.read(() => location.pathname === '/workspaces' && !!document.querySelector('#ws-import')), 15000)
      const from = await f.read(() => location.href)
      await f.read(async () => {
        const blob = await window.__zip
        const dt = new DataTransfer()
        dt.items.add(new File([blob], 'media.zip', { type: 'application/zip' }))
        const input = document.querySelector('#ws-import')
        input.files = dt.files
        input.dispatchEvent(new Event('change', { bubbles: true }))
      })
      await f.until('the imported workspace opens', () => f.read((was) => /^\/workspaces\/[^/]+/.test(location.pathname) && location.href !== was, from), 30000)
      await f.until('its media drawn', async () => (await media(f)).length === 3, 20000)
      await f.tick(1500)
      const after = (await media(f)).map((t) => t.split(' ')[0]).sort()
      if (JSON.stringify(after) !== JSON.stringify(before)) throw new Error(`before ${JSON.stringify(before)}, after ${JSON.stringify(after)}`)
      const pic = await f.read(() => [...document.querySelectorAll('[data-kind="media"] img')].some((i) => i.complete && i.naturalWidth > 0))
      if (!pic) throw new Error('no picture drawn in the imported workspace')
      await f.read(() => {
        const play = HTMLMediaElement.prototype.play
        HTMLMediaElement.prototype.play = function () {
          window.__played = this.src
          return play.call(this)
        }
      })
      await f.click('[data-kind="media"] button[aria-label="play"]')
      await f.until('it plays', () => f.read(() => !!window.__played), 10000)
      const bytes = await f.read(async () => (await (await fetch(window.__played)).arrayBuffer()).byteLength)
      if (!(bytes > 1000)) throw new Error(`the imported recording has ${bytes} bytes`)
    },
  },
]
