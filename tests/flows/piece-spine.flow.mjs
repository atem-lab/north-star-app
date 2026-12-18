// A piece's spine (D-500, docs/specs/piece-spine.md) in the real app, on the situations' stage: what doesn't fit on a
// short spine is in `⋯` and runs from there; in edit (E3) nothing is drawn outside the piece and its box stays the
// one it has when done; small on the screen the name is a flag, and a press on the flag drags the piece in edit; a
// tool pressed with the pointer, or edit left with `done`, never holds the spine open once the pointer has gone (D-513).

// One plane whose name runs longer than its height on the screen: its spine keeps only its first tool and `⋯`.
const LONG = 'A long name for the lunch plane that runs past its edge'
const SEED = { name: 'Spine', pieces: [{ id: 'p-long', kind: 'plane', x: 0, y: 0, w: 1200, h: 400, name: LONG }] }

const plane = (f) => `[data-target="plane:${f.ids.pieces[LONG]}"]`
const view = (f) => f.read(() => window.__flow.stores.useCanvasView.getState())
const box = (f, sel) =>
  f.read((s) => {
    const r = [...document.querySelectorAll(s)].pop()?.getBoundingClientRect()
    return r ? { x: r.x, y: r.y, w: r.width, h: r.height } : null
  }, sel)
const seeded = async (f) => {
  if (f.ids.skipped) throw new Error(`the import dropped ${f.ids.skipped} of the seed's docs`)
  await f.until('the plane is drawn', async () => !!(await box(f, plane(f))))
}
// The pointer rests on the piece: its spine opens.
const pointAt = async (f) => {
  const b = await box(f, plane(f))
  await f.page.mouse.move(b.x + b.w / 2, b.y + b.h / 2)
  await f.tick(300)
}
const editVia = async (f) => {
  await pointAt(f)
  await f.click(`${plane(f)} button[aria-label="more"]`)
  await f.tick(400)
  await f.click('[data-key="edit"]')
  await f.until('edit mode', () => view(f).then((v) => v.editing.includes(f.ids.pieces[LONG])))
}

export default [
  {
    name: "spine 1 a short spine keeps `focus` and `⋯`; `⋯`'s `edit` runs it",
    seed: SEED,
    async run(f) {
      await seeded(f)
      await pointAt(f)
      const shown = await f.read((p) => [...document.querySelectorAll(`${p} [data-open] button[aria-label]`)].map((b) => b.getAttribute('aria-label')), plane(f))
      if (shown.join() !== 'focus,more') throw new Error(`the spine shows ${shown.join()}, not focus and more`)
      await editVia(f)
    },
  },
  {
    name: 'spine 2 in edit nothing is drawn outside the piece, and its box is the same as before',
    seed: SEED,
    async run(f) {
      await seeded(f)
      const before = await box(f, plane(f))
      await editVia(f)
      await f.tick(400)
      const after = await box(f, plane(f))
      // Its size exactly; its place within a pixel (the canvas's transform may land on a whole pixel after a press).
      for (const k of ['x', 'y', 'w', 'h']) if (Math.abs(before[k] - after[k]) > (k === 'x' || k === 'y' ? 1 : 0.5)) throw new Error(`its box moved in edit: ${k} ${before[k]} → ${after[k]}`)
      const out = await f.read((p) => {
        const host = document.querySelector(p)
        const r = host.getBoundingClientRect()
        return [...host.querySelectorAll('*')]
          .filter((e) => {
            // What's drawn: not hidden, not see-through, and its box less a pointer's padding (a handle's hit area).
            for (let a = e; a && a !== host; a = a.parentElement) if (getComputedStyle(a).opacity === '0') return false
            const c = getComputedStyle(e)
            if (c.visibility === 'hidden') return false
            const b = e.getBoundingClientRect()
            const p = (k) => parseFloat(c[k]) || 0
            const box = { l: b.left + p('paddingLeft'), t: b.top + p('paddingTop'), r: b.right - p('paddingRight'), b: b.bottom - p('paddingBottom') }
            if (box.r - box.l <= 0 || box.b - box.t <= 0) return false
            return box.l < r.left - 1 || box.t < r.top - 1 || box.r > r.right + 1 || box.b > r.bottom + 1
          })
          .map((e) => `${e.tagName.toLowerCase()} ${e.className}`)
      }, plane(f))
      if (out.length) throw new Error(`drawn outside the piece in edit: ${out.slice(0, 5).join(', ')}`)
    },
  },
  {
    name: 'spine 3 zoomed out the name is a flag, and the flag drags the piece in edit',
    seed: SEED,
    async run(f) {
      await seeded(f)
      await editVia(f)
      // Out until the piece is small on the screen (under 240 × 110 px).
      const b = await box(f, plane(f))
      await f.page.mouse.move(b.x + b.w / 2, b.y + b.h + 40)
      for (let i = 0; i < 30 && !(await f.count(`${plane(f)} [data-flag]`)); i++) {
        await f.page.mouse.wheel({ deltaY: 200 })
        await f.tick(200)
      }
      await f.until('its name is a flag', async () => (await f.count(`${plane(f)} [data-flag]`)) > 0)
      const from = await box(f, `${plane(f)} [data-flag] > *`)
      const was = await box(f, plane(f))
      const x = from.x + from.w / 2
      const y = from.y + from.h / 2
      await f.page.mouse.move(x, y)
      await f.page.mouse.down()
      for (let i = 1; i <= 10; i++) (await f.page.mouse.move(x + 6 * i, y + 3 * i), await f.tick(30))
      await f.page.mouse.up()
      await f.until('the piece moved with the flag', async () => {
        const now = await box(f, plane(f))
        return now.x - was.x > 20 && now.y - was.y > 5
      })
    },
  },
  {
    name: 'spine 4 after a tool pressed or `done`, the pointer leaving folds the spine',
    seed: SEED,
    async run(f) {
      await seeded(f)
      const opened = () => f.count(`${plane(f)} [data-open]`)
      const away = async () => {
        const b = await box(f, plane(f))
        await f.page.mouse.move(b.x + b.w / 2, b.y + b.h + 200)
        await f.tick(300)
      }
      // `⋯` pressed and its menu shut: the tool keeps the focus, the spine doesn't stay.
      await pointAt(f)
      await f.click(`${plane(f)} button[aria-label="more"]`)
      await f.tick(400)
      await f.page.keyboard.press('Escape')
      await f.tick(200)
      await away()
      if (await opened()) throw new Error('the spine stayed open after `⋯` was pressed and the pointer left')
      // Edit, then `done` pressed: the name's field and `done` gone, the spine folds as the pointer leaves.
      await editVia(f)
      await f.click(`${plane(f)} button[aria-label="done"]`)
      await f.until('edit left', () => view(f).then((v) => !v.editing.includes(f.ids.pieces[LONG])))
      await away()
      if (await opened()) throw new Error('the spine stayed open after `done` and the pointer left')
    },
  },
]
