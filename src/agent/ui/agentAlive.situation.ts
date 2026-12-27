// What the agent does by itself (D-535, docs/specs/agent-live.md §6 e to h) as situations (D-472): the morning's note, its
// eyes on a card, asked in Talk, what it writes to someone who was away.
import type { Situation, Steps } from '../../situations/situation'

const AT = '/workspaces/pazar?agentStub=1'
const INPUT = '[data-agent-input]'
const DUE = /(is|tasks are) due\./

const askIt = async (s: Steps, words: string) => {
  await s.until('its field should have the keyboard', () => s.read((q) => (document.querySelector<HTMLElement>(q)?.focus(), !!document.activeElement?.closest(q)), INPUT))
  await s.type(words)
}
const look = (s: Steps, to: 'hidden' | 'visible') =>
  s.read((v) => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => v })
    document.dispatchEvent(new Event('visibilitychange'))
  }, to)
const pressOne = (s: Steps, sel: string) =>
  s.until(`${sel} should be there to press`, () => s.read((q) => { const all = document.querySelectorAll<HTMLElement>(q); all[all.length - 1]?.click(); return all.length > 0 }, sel))

const situations: Situation[] = [
  {
    name: 'the agent’s note on the first opening of a day',
    system: 'agent',
    page: 'workspace',
    path: '/workspaces/pazar',
    given: { kept: { 'north-star.agent.morning:pazar': JSON.stringify({ day: '2026-01-01', at: 1 }) } },
    sees: 'By the orb, what of yours is due since you were last here, with "Show me" and "Later".',
    steps: async (s) => {
      // One task or two, by the computer's time zone.
      await s.until('it should say what is due', async () => DUE.test(await s.text()))
      await s.press('Later')
      await s.until('the note should go', async () => !DUE.test(await s.text()))
      s.check('it should be kept as read today', await s.read(() => !localStorage.getItem('north-star.agent.morning:pazar')?.includes('2026-01-01'))) // kit-ok: what the browser kept, read by the check
    },
    from: 'D-535',
  },
  {
    name: 'the agent’s eyes on a card it has something to say about',
    system: 'agent',
    page: 'workspace',
    path: `${AT}&focus=p-lunch`,
    sees: 'Two open eyes on the idea whose evidence disagrees; pressed, the agent stands beside that card and says it.',
    steps: async (s) => {
      await pressOne(s, '[data-pin="i-preorder"] [data-look=open]')
      await s.sees('About this idea')
      await s.sees('1 against')
      await s.press('not now')
      await s.until('put off, it should not be said again', async () => !(await s.text()).includes('1 against'))
    },
    from: 'D-535',
  },
  {
    name: 'a conversation before, as half closed eyes on its card',
    system: 'agent',
    page: 'workspace',
    path: `${AT}&focus=p-lunch&agent=open`,
    sees: 'After a chat that named cards and a new one begun, two dark, half closed eyes on those cards; pressed, that chat opens there.',
    steps: async (s) => {
      await askIt(s, 'answer demo')
      await s.key('Enter')
      await s.sees('weaker than they look')
      await s.until('the chat should be kept, its eyes left once a new one starts', () => s.read(() => { document.querySelector<HTMLElement>('[aria-label^="a new chat"]')?.click(); return !!document.querySelector('[data-pin] [data-look=past]') }))
      // The new chat in place first: pressed while it is still being made, it would take the place of the one opened.
      // (the page's own words: the eyes' labels say it too)
      await s.until('the new chat should be empty', async () =>
        await s.read(async () => {
          const at = (path: string) => import(/* @vite-ignore */ path) // kit-ok: the check's own step, in the dev stage
          return (await at('/src/agent/ui/agentStore.ts')).useAgent.getState().chat.entries.length === 0
        }),
      )
      await pressOne(s, '[data-pin] [data-look=past]')
      await s.sees('weaker than they look')
    },
    from: 'D-535',
  },
  {
    name: 'a card called validated with nothing behind it',
    system: 'agent',
    page: 'workspace',
    path: `${AT}&focus=p-lunch`,
    sees: 'The orb asks, as it happens: "Validated? Nothing backs it yet.", with "Plan a test" and "Keep it".',
    steps: async (s) => {
      await s.until('the orb should be there', () => s.read(() => !!document.querySelector('[data-pin="i-preorder"] [data-look=open]')))
      await s.read(async () => {
        const at = (path: string) => import(/* @vite-ignore */ path) // kit-ok: the check's own step, in the dev stage
        const card = (await at('/src/data/wsStore.ts')).getWs().cards.find((c: { id: string }) => c.id === 'i-shelf')
        await (await at('/src/data/cards.ts')).updateCard('pazar', card, { validation: 'validated' })
      })
      await s.sees('Nothing backs it yet')
      await s.press('Keep it')
      await s.until('kept, it should be quiet', async () => !(await s.text()).includes('Nothing backs it yet'))
    },
    from: 'D-535',
  },
  {
    name: 'the agent asked in Talk',
    system: 'agent',
    page: 'workspace',
    path: `${AT}&place=talk`,
    sees: '@agent in a conversation is answered beside the orb to the one who asked, and goes into the conversation only when they send it.',
    steps: async (s) => {
      await s.press('start a channel')
      await s.type('pilot')
      await s.key('Enter')
      await s.until('the conversation should take the keys', () => s.read(() => document.activeElement?.getAttribute('aria-label') === 'First message'))
      await s.type('@agent answer demo')
      await s.key('Enter')
      await s.sees('Send it to #pilot')
      s.check('nothing should be sent by itself', !(await s.text()).includes('From my agent'))
      await s.press('Send it to #pilot')
      await s.sees('From my agent')
    },
    from: 'D-535',
  },
  {
    name: 'the agent finished while you were in another tab',
    system: 'agent',
    page: 'workspace',
    path: `${AT}&focus=p-lunch&agent=open`,
    sees: 'Under NEW in Talk, a message from your agent; pressed, the chat it is about opens and the message is gone.',
    steps: async (s) => {
      await askIt(s, 'answer demo')
      await look(s, 'hidden')
      await s.key('Enter')
      await s.sees('weaker than they look')
      await s.until('Talk should have something new', () => s.read(() => !!document.querySelector('button[aria-label^="Talk, 1 new"]')))
      await look(s, 'visible')
      await pressOne(s, 'button[aria-label^="Talk, 1 new"]')
      await s.sees('Your agent')
      await pressOne(s, 'button:has([data-agent-glyph])')
      await s.until('read, it should be gone from Talk', () => s.read(() => !document.querySelector('[data-agent-glyph]')))
    },
    from: 'D-535',
  },
]

export default situations
