// Escape down the chain in a plane's focus (docs/specs/flows.md §1): each Escape closes or lets go of what opened last,
// and the one after goes on down to the focus and leaves it. Escape is heard by many layers (the Escape stack, the
// canvas's own chain, the selection's keys, the finder, the threads, a panel's fields); one that keeps a key it has no
// use for, or lets one through that it should have kept, leaves a person stuck in focus or thrown out of it.
const OFFICE = '[data-target="card:c-office"]'
const GREASY = '[data-target="card:r-greasy"]'
const IDEA = '[data-target="card:i-preorder"]'
// The idea solves the problem: a link whose chip shows without anything selected.
const LINK = 'span[data-target="link:e-1"]'
const PANEL = 'aside[role=dialog]'
// A panel's or the focus's leaving, with room (as focus-escape.flow.mjs).
const LEAVE = 1500
const OPEN = 800
// A press on the last button whose words are `text`.
const pressWord = async (f, text) => {
  const hits = []
  for (const b of await f.page.$$("button")) if ((await b.evaluate((el) => el.getAttribute('aria-label') || el.textContent.trim())) === text) hits.push(b)
  if (!hits.length) throw new Error(`no button says ${text}`)
  await hits[hits.length - 1].click()
  await f.tick(0)
}

const inFocus = (s) => s.focused && s.columns.length === 0
const quiet = (s) => s.focused && !s.cardSelected && !s.cardMulti.length && !s.linkSelected && !s.thread && s.columns.length === 0 && s.sheetRight === 0
const left = (s) => !s.focused && s.columns.length === 0 && s.sheetRight === 0
const opened = (id) => (s) => s.cardSelected === id && s.columns.length === 1 && !s.columns[0].endsWith('(leaving)')
// Escape, the leaving after it, and what should be there then.
const escape = async (f, what, ok, ms = LEAVE) => {
  await f.key('Escape')
  await f.tick(ms)
  await f.expect(what, ok)
}
const leaves = (f) => escape(f, 'left focus', left)

export default [
  {
    name: 'two cards in a row: one panel, then none, then out of focus',
    stage: 'plane-focus',
    async run(f) {
      await f.expect('starts in focus', inFocus)
      await f.click(GREASY)
      await f.tick(OPEN)
      await f.expect("the problem's panel", opened('r-greasy'))
      await f.click(IDEA)
      await f.tick(100)
      await f.expect('no second column, none leaving, right after', opened('i-preorder'))
      await f.tick(OPEN)
      // The panel stays and shows the next card: no second column, none leaving.
      await f.expect("the idea's panel in the same column", opened('i-preorder'))
      await escape(f, 'the panel left, still in focus', quiet)
      await leaves(f)
    },
  },
  {
    name: 'several selected: Escape lets go of them all, the next leaves focus',
    stage: 'plane-focus',
    async run(f) {
      await f.expect('starts in focus', inFocus)
      await f.click(OFFICE)
      await f.page.keyboard.down('Shift')
      await f.click(IDEA)
      await f.page.keyboard.up('Shift')
      await f.tick(OPEN)
      await f.expect('two selected, one panel for both', (s) => s.cardMulti.length === 2 && s.columns.length === 1)
      await escape(f, 'let go of both, still in focus', quiet)
      await leaves(f)
    },
  },
  {
    name: 'a selected link: Escape lets go of it, the next leaves focus',
    stage: 'plane-focus',
    async run(f) {
      await f.expect('starts in focus', inFocus)
      await f.click(LINK)
      await f.tick(OPEN)
      await f.expect('the link selected', (s) => s.linkSelected === 'e-1' && s.focused)
      await escape(f, 'let go of the link, still in focus', quiet)
      await leaves(f)
    },
  },
  {
    name: 'the finder over focus: Escape closes it, the next leaves focus',
    stage: 'plane-focus',
    async run(f) {
      await f.expect('starts in focus', inFocus)
      await f.page.keyboard.down('Meta')
      await f.key('f')
      await f.page.keyboard.up('Meta')
      await f.tick(OPEN)
      // The finder's window is a part (D-495): its code comes in real time the first time.
      for (let i = 0; i < 50 && (await f.count('[role=dialog][aria-label=Find]')) === 0; i++) await new Promise((r) => setTimeout(r, 100))
      if ((await f.count('[role=dialog][aria-label=Find]')) === 0) throw new Error('⌘F opened no finder')
      await f.tick(OPEN)
      await escape(f, 'still in focus', quiet)
      if (await f.count('[role=dialog][aria-label=Find]')) throw new Error('the finder is still open after Escape')
      await leaves(f)
    },
  },
  {
    name: "a picker in a card's panel: Escape closes the picker, then the panel, then the focus",
    stage: 'plane-focus',
    async run(f) {
      await f.expect('starts in focus', inFocus)
      await f.click(GREASY)
      await f.tick(OPEN)
      await f.expect("the problem's panel", opened('r-greasy'))
      // The links section's `+ link`: the card picker in place, holding the keyboard.
      await f.click(`${PANEL} button::-p-text(+ link)`)
      await f.tick(OPEN)
      const picker = `${PANEL} [role=menu], ${PANEL} [role=listbox]`
      if ((await f.count(picker)) === 0) throw new Error('`+ link` opened no picker')
      await escape(f, 'the panel stays under the picker', opened('r-greasy'), 300)
      if (await f.count(picker)) throw new Error('the picker is still open after Escape')
      await escape(f, 'the panel left, still in focus', quiet)
      await leaves(f)
    },
  },
  {
    name: "Escape in a card's notes: the field keeps it, the panel stays; the next closes the panel",
    stage: 'plane-focus',
    async run(f) {
      await f.expect('starts in focus', inFocus)
      await f.click(GREASY)
      await f.tick(OPEN)
      await f.expect("the problem's panel", opened('r-greasy'))
      // No notes yet (D-516): `+ note` in the Add row opens the field with the keyboard in it.
      await pressWord(f, "+ note")
      await f.tick(300)
      await f.page.keyboard.type('ask the canteen')
      await f.tick(0)
      await f.key('Escape')
      await f.tick(300)
      // Escape only left the field (notes keep what's typed, D-330): the panel is still the problem's.
      const after = await f.read(() => ({ inField: document.activeElement?.tagName === 'TEXTAREA', text: [...document.querySelectorAll('aside[role=dialog] textarea[aria-label=Notes]')].pop()?.value }))
      if (after.inField) throw new Error('Escape left the keyboard in the notes')
      if (!after.text?.includes('ask the canteen')) throw new Error(`the notes lost what was typed: ${JSON.stringify(after.text)}`)
      await f.expect('the panel stays, still in focus', opened('r-greasy'))
      await escape(f, 'the panel left, still in focus', quiet)
      await leaves(f)
    },
  },
  {
    name: 'a comment started from the right-click: Escape drops it, the next leaves focus',
    stage: 'plane-focus',
    async run(f) {
      await f.expect('starts in focus', inFocus)
      const card = (await f.page.$$(GREASY)).pop()
      const b = await card.boundingBox()
      await f.page.mouse.click(b.x + b.width / 2, b.y + b.height / 2, { button: 'right' })
      await f.tick(300)
      // A short menu holds the keys itself (D-482): `c` lights the first row from there that starts with it,
      // `comment`; Enter picks it.
      await f.page.keyboard.type('c')
      await f.key('Enter')
      await f.tick(OPEN)
      await f.expect('a comment started on the card', (s) => s.focused && !!s.thread)
      await escape(f, 'the comment dropped, still in focus', quiet)
      await leaves(f)
    },
  },
]
