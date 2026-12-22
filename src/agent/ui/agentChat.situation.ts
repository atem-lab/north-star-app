// The agent's conversation as a person reads it (D-520): a big job's plan said once, no short ids of the model's, and the
// canvas's preview marks never over the whole window. On the dev stub's scripts.
import type { Situation, Steps } from '../../situations/situation'

const INPUT = '[data-agent-input]'
const log = (s: Steps) => s.read((i) => document.querySelector(i)?.closest('[data-agent]')?.textContent ?? '', INPUT)
async function ask(s: Steps, words: string) {
  await s.until('the prompt should be there', () => s.read((i) => !!document.querySelector(i), INPUT))
  await s.read((i) => document.querySelector<HTMLElement>(i)?.focus(), INPUT)
  await s.type(words)
  await s.key('Enter')
}
const button = (s: Steps, words: string) => s.read((w) => [...document.querySelectorAll('button')].some((b) => b.textContent?.trim() === w), words)

// The card of the job's step `n` whole clear of the panel, the panel not the whole window, its arrows and `apply` in sight.
function clear(n: number) {
  const box = document.querySelector('[data-learn=agent-box]')!.getBoundingClientRect()
  const inSight = (e?: Element | null) => {
    const r = e?.getBoundingClientRect()
    const on = r && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
    return !!on && e!.contains(on)
  }
  const apply = [...document.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'apply')
  const cards = [...document.querySelectorAll('[data-target^="card:"]')].filter((c) => c.textContent?.includes(`Idea ${n} from the job`))
  const card = cards[cards.length - 1]?.getBoundingClientRect()
  return box.top > 0 && inSight(document.querySelector('[aria-label="The next change"]')) && inSight(apply) && !!card && card.width > 1 && card.top >= 0 && (card.bottom <= box.top || card.right <= box.left || card.left >= box.right)
}

// The same on a desk and a phone.
const looked = (name: string, given?: Situation['given']): Situation => ({
  name,
  system: 'agent',
  page: 'workspace',
  path: '/workspaces/pazar?agentStub=1&agent=full',
  ...(given ? { given } : {}),
  sees: 'The arrows bring the box back and the card each change makes, clear of the box; the arrows and `apply` stay in sight.',
  steps: async (s) => {
    await ask(s, 'job demo')
    await s.until('the job should wait for a go', () => button(s, 'go · one preview'), 15_000)
    await s.press('go · one preview')
    await s.until('three changes should wait', async () => (await log(s)).includes('3 changes') && (await button(s, 'apply')), 30_000)
    for (const n of [1, 2, 3]) {
      await s.press('The next change')
      await s.until(`card ${n} should stand clear of the box, the arrows and apply in sight`, () => s.read(clear, n))
    }
  },
  from: 'D-520',
})

const situations: Situation[] = [
  {
    name: 'the agent’s plan for a big job, said once',
    system: 'agent',
    page: 'workspace',
    path: '/workspaces/pazar?agentStub=1&agent=open',
    sees: 'The answer in a line or two, the steps once, as the checklist under it, waiting for a go.',
    steps: async (s) => {
      await ask(s, 'job demo')
      await s.until('the checklist should wait for a go', async () => (await log(s)).includes('Waits for your go'), 15_000)
      s.check('a step should be written once', (await log(s)).split('Add the second idea').length === 2)
    },
    from: 'D-520',
  },
  {
    name: 'the agent’s changes over the whole window',
    system: 'agent',
    page: 'workspace',
    path: '/workspaces/pazar?agentStub=1&agent=full',
    sees: 'One change to accept, named in plain words; nothing of the canvas’s marks drawn over the conversation.',
    steps: async (s) => {
      await ask(s, 'add an idea "Lunch club"')
      await s.until('the change should wait', () => button(s, 'apply'), 15_000)
      s.check('a change should name its card without the model’s id', !/\b[cp]\d+\b/.test(await log(s)))
      s.check('the canvas’s marks should not be over the chat', await s.read(() => !document.body.innerText.includes('change inside')))
    },
    from: 'D-520',
  },
  looked('the agent’s changes looked through from the whole window'),
  looked('the agent’s changes looked through from the whole window, on a phone', { device: 'phone' }),
]

export default situations
