// What a person does in each place as the page (docs/specs/shell.md, D-459, D-460, D-516), on the situations' stage:
// a document written and read where it's listed, a channel made and talked in, a task made on a deck; Escape brings the
// place back beside the canvas before it closes it.
import { DECK } from './seeds/deck.mjs'

const PAGE = (name) => `section[role="dialog"][aria-label="${name}"]`
const COLUMN = (name) => `aside[role="dialog"][aria-label="${name}"]`
const at = (place) => (ids) => `/workspaces/${ids.wid}?page=${place}`
const says = (f, sel, words) => f.read((s, w) => [...document.querySelectorAll(s)].some((e) => e.innerText.includes(w)), sel, words)
// What a list's rows say.
const rows = (f, list) => f.read((s) => [...document.querySelectorAll(`${s} button`)].map((b) => b.innerText.trim()), list)
const steps = (f) => f.read(() => window.__flow.stores.useHistory.getState().past.length)
// The page in place (its edge has pushed the canvas off), so a press lands where a person's would.
const whole = (f, name) =>
  f.until(`${name} is the whole window`, () =>
    f.read((s) => {
      const el = document.querySelector(s)
      return !!el && el.getBoundingClientRect().right === innerWidth && getComputedStyle(el).clipPath === 'none'
    }, PAGE(name)),
  )
const typing = (f, label) => f.until(`"${label}" has the keyboard`, () => f.read((l) => document.activeElement?.getAttribute('aria-label') === l, label))
const type = async (f, text) => {
  await f.page.keyboard.type(text)
  await f.tick(0)
}
const undo = async (f) => {
  await f.page.keyboard.down('Meta')
  await f.page.keyboard.press('z')
  await f.page.keyboard.up('Meta')
}
// The middle of what `sel` finds with `words` in it.
const spot = (f, sel, words) =>
  f.read((s, w) => {
    const el = [...document.querySelectorAll(s)].find((e) => e.innerText.includes(w))
    if (!el) throw new Error(`no ${s} says ${w}`)
    const r = el.getBoundingClientRect()
    return [r.left + r.width / 2, r.top + r.height / 2]
  }, sel, words)
// Held at `from` and taken to `to`, not let go yet.
const hold = async (f, from, to) => {
  await f.page.mouse.move(...from)
  await f.page.mouse.down()
  for (let i = 1; i <= 8; i++) await f.page.mouse.move(from[0] + ((to[0] - from[0]) * i) / 8, from[1] + ((to[1] - from[1]) * i) / 8)
  await f.tick(0)
}
const letGo = async (f) => {
  await f.page.mouse.up()
  await f.tick(0)
}
// Escape twice: beside the canvas, then closed.
const leave = async (f, name) => {
  await f.read(() => document.activeElement?.blur())
  await f.key('Escape')
  await f.until(`Escape brings ${name} back beside the canvas`, async () => !(await f.count(PAGE(name))) && (await f.count(COLUMN(name))) === 1)
  await f.key('Escape')
  await f.until(`the next Escape closes ${name}`, async (s) => s.place === null && !(await f.count(COLUMN(name))))
}

export default [
  {
    name: 'places 1 Docs as the page: a document named, Enter to its text, is read there, then a row in the list; a folder made; Escape twice',
    seed: DECK,
    open: at('docs'),
    async run(f) {
      await whole(f, 'Docs')
      await f.click('button[aria-label="Write a document"]')
      await typing(f, 'Document title')
      await type(f, 'Stall rules')
      await f.key('Enter')
      // The shared text may still be opening: the keyboard stays in the title until it's there.
      await f.until('Enter goes on to the text', () => f.read(() => document.activeElement?.isContentEditable === true))
      await type(f, 'A cook sells what they cooked.')
      await f.until('what was typed is on the page', () => says(f, '[contenteditable="true"]', 'A cook sells what they cooked.'))
      await f.click('button[title^="back to reading it"]')
      await f.until('it is read in the same place', async () => !(await f.count('[contenteditable="true"]')) && (await says(f, PAGE('Docs'), 'A cook sells what they cooked.')))
      await f.click('button[title="back to the folder"]')
      await f.until('it is a row of the list', async () => (await rows(f, 'section[aria-label="All files"]')).some((r) => r.split('\n').includes('Stall rules')))
      await f.click('button[aria-label="New folder"]')
      await typing(f, 'Folder name')
      await type(f, 'Permits')
      await f.key('Enter')
      await f.until('the folder is in the tree', () => says(f, 'nav[aria-label="Folders"]', 'Permits'))
      await leave(f, 'Docs')
    },
  },
  {
    name: 'places 2 Talk as the page: a channel made there is the conversation, what is sent stands in it and in the list; Escape closes it, then the page, then Talk',
    seed: DECK,
    open: at('talk'),
    async run(f) {
      await whole(f, 'Talk')
      await f.click('button[aria-label="New channel"]')
      await typing(f, "A new channel's name")
      await type(f, 'launch')
      await f.key('Enter')
      await f.until('the channel is the conversation', () => f.read(() => !!document.querySelector('[aria-label="First message"], [aria-label="Reply"]')))
      await f.click('[aria-label="First message"], [aria-label="Reply"]')
      await type(f, 'The first stall opens on Monday')
      await f.key('Enter')
      await f.until('the message stands in it', () => says(f, PAGE('Talk'), 'The first stall opens on Monday'))
      await f.until('the channel is in the list, its last words under it', async () => (await rows(f, '[data-learn="threads"]')).some((r) => r.includes('launch') && r.includes('The first stall opens')))
      await f.read(() => document.activeElement?.blur())
      await f.key('Escape')
      await f.until('Escape closes the conversation first', async (s) => s.thread === null && (await f.count(PAGE('Talk'))) === 1)
      await leave(f, 'Talk')
    },
  },
  {
    name: 'places 3 Tasks as the page: a new task from the spine, named, is on the board in one undo step that ⌘Z takes away; Escape twice',
    seed: DECK,
    open: at('tasks'),
    async run(f) {
      await whole(f, 'Tasks')
      const n = await steps(f)
      await f.click('button[aria-label="New task"]')
      await f.until('its name is typed on the board', () => f.read((s) => !!document.activeElement?.closest(s) && document.activeElement.matches('input, textarea'), PAGE('Tasks')))
      await type(f, 'Rent the oven')
      await f.key('Enter')
      const there = () => says(f, `${PAGE('Tasks')} [data-task]`, 'Rent the oven')
      await f.until('the task is on the board', there)
      await f.until('one undo step', async () => (await steps(f)) === n + 1)
      await f.read(() => document.activeElement?.blur())
      await undo(f)
      await f.until('⌘Z takes it away', async () => !(await there()))
      await leave(f, 'Tasks')
    },
  },
  {
    name: 'places 4 Docs as the page: a document dragged into a folder in the tree, a folder into another, never into itself; Escape puts it back; ⌘Z undoes it; a folder renamed in the tree; moved from its row with the keyboard',
    seed: DECK,
    open: at('docs'),
    async run(f) {
      const TREE = 'nav[aria-label="Folders"]'
      const LIST = 'section[aria-label="All files"]'
      const listed = async (name) => (await rows(f, LIST)).some((r) => r.split('\n').includes(name))
      const depth = (name) => f.read((s, n) => [...document.querySelectorAll(`${s} li`)].filter((li) => li.innerText.includes(n)).length, TREE, name)
      await whole(f, 'Docs')
      for (const name of ['Permits', 'Berlin']) {
        await f.click('button[aria-label="New folder"]')
        await typing(f, 'Folder name')
        await type(f, name)
        await f.key('Enter')
        await f.until(`${name} is in the list and the tree`, async () => (await listed(name)) && says(f, TREE, name))
      }
      await f.click('button[aria-label="Write a document"]')
      await typing(f, 'Document title')
      await type(f, 'Stall rules')
      await f.read(() => document.activeElement?.blur())
      await f.click('button[title^="back to reading it"]')
      await f.click('button[title="back to the folder"]')
      await f.until('the document is in the list', () => listed('Stall rules'))
      const n = await steps(f)

      await hold(f, await spot(f, `${LIST} button`, 'Stall rules'), await spot(f, `${TREE} button`, 'Permits'))
      await f.until('the folder that would take it is lit', async () => (await f.count(`${TREE} [data-over]`)) === 1)
      await f.key('Escape')
      await f.until('Escape drops what is held and nothing else', async () => !(await f.count('[data-over]')) && (await f.count(PAGE('Docs'))) === 1)
      await letGo(f)
      await f.expect('put back, nothing is written', () => true)
      if ((await steps(f)) !== n || !(await listed('Stall rules'))) throw new Error('Escape while dragging moved it')

      await hold(f, await spot(f, `${LIST} button`, 'Stall rules'), await spot(f, `${TREE} button`, 'Permits'))
      await letGo(f)
      await f.until('it is in Permits, one undo step, nothing opened', async () => !(await listed('Stall rules')) && (await steps(f)) === n + 1 && (await f.count(LIST)) === 1)
      await undo(f)
      await f.until('⌘Z brings it back', () => listed('Stall rules'))

      await hold(f, await spot(f, `${TREE} button`, 'Permits'), await spot(f, `${LIST} button`, 'Permits'))
      if (await f.count('[data-over]')) throw new Error('a folder would go into itself')
      await letGo(f)
      await hold(f, await spot(f, `${TREE} button`, 'Permits'), await spot(f, `${TREE} button`, 'Berlin'))
      await letGo(f)
      await f.until('Permits is in Berlin', async () => !(await listed('Permits')))
      await f.click('button[aria-label="Unfold Berlin"]')
      await f.until('the tree has it under Berlin', async () => (await depth('Permits')) === 2)

      await f.page.mouse.move(...(await spot(f, `${TREE} button`, 'Permits')))
      await f.click(`${TREE} button[aria-label="Rename Permits"]`)
      await typing(f, 'Folder name')
      await type(f, 'Papers')
      await f.key('Enter')
      await f.until('renamed where it stands', () => says(f, TREE, 'Papers'))

      // The same without dragging: the row's own tool, with the keyboard alone.
      const before = await steps(f)
      await f.read(() => document.querySelector('button[aria-label="Move Stall rules into a folder"]').focus())
      await f.key('Enter')
      await f.until('the folders it may go into', async () => (await f.count('[role="menu"], [role="listbox"]')) > 0)
      for (let i = 0; i < 5 && !(await f.read(() => (document.activeElement?.innerText ?? '').includes('Berlin / Papers') || !!document.querySelector('[data-active]')?.innerText?.includes('Berlin / Papers'))); i++) await f.key('ArrowDown')
      await f.key('Enter')
      await f.until('Stall rules is in Papers, one undo step', async () => !(await listed('Stall rules')) && (await steps(f)) === before + 1)
      await undo(f)
      await f.until('⌘Z brings it back again', () => listed('Stall rules'))
      await leave(f, 'Docs')
    },
  },
  {
    name: 'places 5 beside the canvas: what Docs, Talk and Tasks do is on the left edge under the canvas’s tools, each glyph saying its word when pointed at; a folder, a channel, its find and a task made from there',
    seed: DECK,
    open: (ids) => `/workspaces/${ids.wid}?place=docs`,
    async run(f) {
      const SPINE = 'nav[aria-label="Workspace"]'
      const tool = (label) => `${SPINE} button[aria-label="${label}"]`
      await f.until('both the canvas’s tools and Docs’ are there', async () => (await f.count(tool('Find and go to'))) === 1 && (await f.count(tool('New folder'))) === 1)
      await f.page.hover(tool('New folder'))
      await f.tick(0)
      await f.until('the glyph says its word beside the spine', () => f.read(() => {
        const tag = document.querySelector('[data-said]')
        const r = tag?.getBoundingClientRect()
        if (!r || tag.textContent !== 'New folder') return false
        // Beside the spine and over the column docked there (the tag itself takes no pointer).
        tag.style.pointerEvents = 'auto'
        const top = tag.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))
        tag.style.pointerEvents = ''
        return top && r.left >= document.querySelector('nav[aria-label="Workspace"]').getBoundingClientRect().right
      }))
      await f.click(tool('New folder'))
      await typing(f, 'Folder name')
      await type(f, 'Permits')
      await f.key('Enter')
      await f.until('the folder is in the column', () => says(f, COLUMN('Docs'), 'Permits'))
      await f.click(`${SPINE} [data-learn="talk"], ${SPINE} button[aria-label^="Talk"]`)
      await f.until('Talk’s tools took the place of Docs’', async () => (await f.count(tool('New channel'))) === 1 && !(await f.count(tool('New folder'))))
      await f.click(tool('New channel'))
      await typing(f, "A new channel's name")
      await type(f, 'launch')
      await f.key('Enter')
      await f.until('the channel is the conversation', () => f.read(() => !!document.querySelector('[aria-label="First message"]')))
      await f.click('[aria-label="First message"]')
      await type(f, 'Monday')
      await f.key('Enter')
      await f.until('its find is there once something is said', async () => (await f.count(tool('Find in Talk'))) === 1)
      await f.click(tool('Find in Talk'))
      await typing(f, 'Find in Talk')
      await f.key('Escape')
      await f.until('Escape puts the find away', async () => !(await f.count('input[aria-label="Find in Talk"]')))
      await f.click(`${SPINE} button[aria-label^="Tasks"]`)
      await f.click(tool('New task'))
      await f.until('its name is typed on the deck', () => f.read((s) => !!document.activeElement?.closest(s) && document.activeElement.matches('input, textarea'), COLUMN('Tasks')))
      await type(f, 'Rent the oven')
      await f.key('Enter')
      await f.until('the task is on the deck', () => says(f, `${COLUMN('Tasks')} [data-task]`, 'Rent the oven'))
      await f.read(() => document.activeElement?.blur())
      await f.click(tool('Days'))
      await f.until('its days take the deck’s place', () => f.read((s) => document.querySelector(s)?.getAttribute('aria-pressed') === 'true', tool('Days')))
    },
  },
  {
    name: 'places 6 a page’s list: its line dragged makes it that wide on Docs and Talk alike, never under its least; a double-click puts it back',
    seed: DECK,
    open: at('docs'),
    async run(f) {
      const LINE = '[aria-label="The list\'s width"]'
      const wide = () => f.read((s) => Math.round(document.querySelector(s).parentElement.getBoundingClientRect().width), LINE)
      const edge = () => f.read((s) => { const r = document.querySelector(s).parentElement.getBoundingClientRect(); return [r.right - 1, r.top + r.height / 2] }, LINE)
      await whole(f, 'Docs')
      const first = await wide()
      let [x, y] = await edge()
      await hold(f, [x, y], [x - 40, y])
      await letGo(f)
      await f.until('it is narrower by what it was dragged', async () => Math.abs((await wide()) - (first - 40)) <= 6)
      const now = await wide()
      await f.click('nav[aria-label="Workspace"] button[aria-label^="Talk"]')
      await whole(f, 'Talk')
      await f.until('Talk’s list is as wide', async () => (await wide()) === now)
      ;[x, y] = await edge()
      await hold(f, [x, y], [60, y])
      await letGo(f)
      await f.until('never under its least', async () => (await wide()) === 240)
      ;[x, y] = await edge()
      await f.page.mouse.click(x, y, { count: 2 })
      await f.until('a double-click puts it back', async () => (await wide()) === first)
    },
  },
]
