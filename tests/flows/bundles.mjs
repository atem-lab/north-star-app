// Bundles' place as the flows reach it (D-538 phase 2 step 5: the card types window, Settings' card types page and use
// cases are in it now): opened from the spine's glyph, made the page, and its rows and buttons pressed by their words.

export const PAGE = '[data-learn="page-bundles"]'
export const COLUMN = '[data-learn="place-bundles"]'
// Bundles, as the page or its column.
export const PLACE = `${PAGE}, ${COLUMN}`

// The spine's Bundles, then `full`: the page. Its edge travels in for DUR.slow, and a select pressed before it lands
// shuts again (PlacePage), so it is given its time.
export async function openBundles(f, page = true) {
  if ((await f.count('[aria-label="Close Bundles"]')) === 0) {
    await f.until('the spine offers Bundles', async () => (await f.count('[data-learn="bundles"]')) > 0, 10000)
    await (await f.page.$$('[data-learn="bundles"]')).at(-1).click()
    await f.until('Bundles is open', async () => (await f.count('[aria-label="Close Bundles"]')) > 0, 10000)
  }
  if (page && (await f.count(PAGE)) === 0) {
    await f.until('it can be the page', async () => (await f.count(`${COLUMN} [aria-label="full"], [aria-label="full"]`)) > 0, 5000)
    await (await f.page.$$('[aria-label="full"]')).at(-1).click()
    await f.until('Bundles is the page', async () => (await f.count(PAGE)) > 0, 5000)
  }
  await f.tick(1500)
}

export async function closeBundles(f) {
  await (await f.page.$$('[aria-label="Close Bundles"]')).at(-1).click()
  await f.until('Bundles closed', async () => (await f.count('[aria-label="Close Bundles"]')) === 0, 5000)
}

// `what` inside Bundles, its page or its column (a selector list scoped to each).
export const inBundles = (what) => `${PAGE} ${what}, ${COLUMN} ${what}`

// What Bundles says, its page or column.
export const bundlesSays = (f) => f.read((sel) => [...document.querySelectorAll(sel)].map((e) => e.textContent).join(' '), PLACE)

// A row or button in Bundles whose words start so (a list row reads `Sell3 types`), the last one drawn.
export async function pressIn(f, words, exact = false) {
  const ok = await f.read(
    (sel, w, ex) => {
      const b = [...document.querySelectorAll(sel)].filter((e) => {
        const t = e.textContent.trim().toLowerCase()
        return ex ? t === w : t.startsWith(w)
      }).at(-1)
      b?.click()
      return !!b
    },
    inBundles('button'),
    words.toLowerCase(),
    exact,
  )
  if (!ok) throw new Error(`no "${words}" to press in Bundles`)
  await f.tick(0)
}

// A bundle's or Made here's page from the list.
// Bundles opened again keeps what was picked: already on it, nothing to press.
export async function openBundle(f, name) {
  const on = () => f.read((sel, n) => [...document.querySelectorAll(sel)].some((a) => a.getAttribute('aria-label') === n && !a.hasAttribute('data-type-pane')), inBundles('article'), name)
  if (await on()) return
  await pressIn(f, name)
  await f.until(`${name}'s page`, on, 5000)
}

// A type's pane, from its bundle's page (its row by its name).
export async function openTypeIn(f, bundle, name, id) {
  await openBundle(f, bundle)
  await f.read((sel, n) => [...document.querySelectorAll(sel)].find((b) => b.textContent.trim().startsWith(n))?.click(), inBundles('article button'), name)
  await f.until(`${name}'s pane`, async () => (await f.count(`[data-type-pane="${id}"]`)) > 0, 5000)
}

// `edit` on a type's pane: its form.
export async function editType(f, id) {
  await f.read((sel) => [...document.querySelectorAll(`${sel} button`)].find((b) => b.textContent.trim() === 'edit')?.click(), `[data-type-pane="${id}"]`)
  await f.until('the type in edit', async () => (await f.count(`[data-type-pane="${id}"][data-editing]`)) > 0, 5000)
}

// Made here's `+ new type`, named: its pane, in edit.
export async function newType(f, name, id) {
  await openBundle(f, 'Made here')
  await pressIn(f, '+ new type', true)
  await f.until('its name field has the keyboard', () => f.read(() => document.activeElement?.getAttribute('aria-label') === "The new type's name"), 5000)
  await f.page.keyboard.type(name)
  await f.key('Enter')
  if (id) await f.until(`${name} is made and in edit`, async () => (await f.count(`[data-type-pane="${id}"][data-editing]`)) > 0, 8000)
}
