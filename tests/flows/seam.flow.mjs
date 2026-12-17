// A lens stuck to a plane (D-503, docs/specs/piece-spine.md): it sits against the plane, joined by a seam in the
// plane's colour; pointed at, the seam widens and `unlink` comes in its middle, and pressing it lets go. One stuck
// before D-503 (a grid step out) still reads as stuck, its seam in the gap. `link to…` in its right-click is a list of
// the planes, worked by the keys alone: typed into, Escape back to the squares, the plane it's on picked writes nothing.

const TABLE = { rows: { rules: [], items: [] }, cols: [] }
const SEED = {
  name: 'Seam',
  pieces: [
    { id: 'p-lunch', kind: 'plane', x: 0, y: 0, w: 600, h: 400, name: '01 Lunch' },
    { id: 'p-feat', kind: 'table', x: 600, y: 0, w: 400, h: 250, name: 'Features', stuckTo: 'p-lunch', table: TABLE },
    { id: 'p-old', kind: 'table', x: 0, y: 425, w: 400, h: 250, name: 'Old link', stuckTo: 'p-lunch', table: TABLE },
    ...Array.from({ length: 9 }, (_, i) => ({ id: `p-far${i}`, kind: 'plane', x: 1600 + i * 700, y: 0, w: 600, h: 400, name: `0${i + 2} Far ${i + 2}` })),
  ],
}

const piece = (f, name) => `[data-target="plane:${f.ids.pieces[name]}"]`
const box = (f, sel) =>
  f.read((s) => {
    const r = [...document.querySelectorAll(s)].pop()?.getBoundingClientRect()
    return r ? { x: r.x, y: r.y, w: r.width, h: r.height } : null
  }, sel)
const seams = (f) =>
  f.read(() =>
    [...document.querySelectorAll('[data-learn="bond"]')].map((e) => {
      const r = e.getBoundingClientRect()
      return { tag: e.tagName.toLowerCase(), lit: e.hasAttribute('data-lit'), w: r.width, h: r.height }
    }),
  )
const seeded = async (f) => {
  if (f.ids.skipped) throw new Error(`the import dropped ${f.ids.skipped} of the seed's docs`)
  await f.until('the pieces are drawn', async () => !!(await box(f, piece(f, 'Features'))) && !!(await box(f, piece(f, 'Old link'))))
}

export default [
  {
    name: 'seam 1 both stuck tables wear a seam; pointed at, it widens and `unlink` lets go',
    seed: SEED,
    async run(f) {
      await seeded(f)
      const rest = await seams(f)
      if (rest.length !== 2 || rest.some((s) => s.tag !== 'span' || s.lit)) throw new Error(`not two quiet seams: ${JSON.stringify(rest)}`)
      const b = await box(f, piece(f, 'Features'))
      await f.page.mouse.move(b.x + b.w / 2, b.y + b.h / 2)
      await f.tick(300)
      const lit = (await seams(f)).filter((s) => s.lit)
      if (lit.length !== 1) throw new Error(`pointed at, not one lit seam: ${JSON.stringify(await seams(f))}`)
      const thin = rest.find((s) => s.w < s.h)
      if (!(lit[0].w > thin.w)) throw new Error(`the lit seam is no wider: ${thin.w} → ${lit[0].w}`)
      await f.click('button[aria-label="unlink from 01 Lunch"]')
      await f.until('it let go', async () => (await seams(f)).length === 1)
    },
  },
  {
    name: 'seam 2 `link to…` in the right-click by the keys: typed into, Escape back, the plane it is on writes nothing',
    seed: SEED,
    async run(f) {
      await seeded(f)
      const menu = () => f.read(() => [...document.querySelectorAll('[role=menu], [role=listbox]')].pop()?.innerText.replace(/\s+/g, ' ') ?? null)
      const focused = () => f.read(() => document.activeElement?.tagName)
      const past = () => f.read(() => window.__flow.stores.useHistory.getState().past.length)
      const b = await box(f, piece(f, 'Features'))
      await f.page.mouse.click(b.x + b.w * 0.7, b.y + b.h / 2, { button: 'right' })
      await f.until('its menu', async () => (await menu())?.includes('link to…'))
      // Its squares come in cell by cell; a press lands once they're whole.
      await f.tick(400)
      await f.click('[data-key="link"]')
      await f.until('the planes, the field taking the keys', async () => (await menu())?.includes('Far 9') && (await focused()) === 'INPUT')
      await f.page.keyboard.press('Escape')
      await f.until('back to the squares', async () => (await menu())?.includes('unframe'))
      await f.tick(400)
      await f.click('[data-key="link"]')
      await f.until('the planes again', async () => (await focused()) === 'INPUT')
      const before = await past()
      await f.page.keyboard.press('Enter')
      await f.until('the menu closed', async () => (await menu()) === null)
      if ((await past()) !== before) throw new Error('picking the plane it is on wrote a step')
      await f.page.mouse.click(b.x + b.w * 0.7, b.y + b.h / 2, { button: 'right' })
      await f.until('its menu again', async () => (await menu())?.includes('link to…'))
      await f.tick(400)
      await f.click('[data-key="link"]')
      await f.until('the planes, typed into', async () => (await focused()) === 'INPUT')
      await f.page.keyboard.type('Far 7')
      await f.page.keyboard.press('Enter')
      await f.until('linked: one step written', async () => (await past()) === before + 1 && (await menu()) === null)
    },
  },
]
