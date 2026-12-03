import { example } from '../../../gallery/example'
import { onCanvas, P, PAZAR } from '../../../gallery/canvas'
import { screen } from '../../../gallery/screens'
import { threadMessages, THREADS, withThreads } from '../../../gallery/panels'
import { openPlace, usePlace } from '../places/placeStore'
import { openThread, startComment, toggleInbox } from './Threads'
import { newChannel } from './ThreadInbox'
import { demoThreads } from '../../../data/threads'
import { DEMO_DAY } from '../../../demo/clock'
import { MIN } from '../../../demo/time'
import { thread } from '../../../demo/fixtures/o13'
import { DEMO_USER, PEOPLE } from '../../../demo/fixtures/pazar'

// The list open, then a word at its foot pressed as a person would (`resolved · 1`, D-405).
const list = (press?: string, seen?: Record<string, number>) => async () => {
  threadMessages()
  if (seen) demoThreads.seen = seen
  toggleInbox(true)
  if (!press) return
  await new Promise((r) => setTimeout(r, 400))
  ;[...document.querySelectorAll<HTMLButtonElement>('[data-learn="threads"] button')].find((b) => b.textContent?.includes(press))?.click()
}

// Talk as the page (the whole screen, so the page has its host), a conversation open in it; `more` after it's there.
const page = (id?: string, more?: () => void | Promise<void>) => async () => {
  threadMessages()
  openPlace('talk')
  usePlace.setState({ page: true })
  if (id) openThread(id)
  await more?.()
}
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
const everythingRead = () => void (demoThreads.seen = Object.fromEntries(THREADS.map((t) => [t.id, DEMO_DAY])))
// Find pressed on the page's row and a word typed, as a person would.
const find = (word: string) => async () => {
  await wait(1200)
  document.querySelector<HTMLButtonElement>('button[aria-label="find in Talk"]')?.click()
  await wait(200)
  const field = document.querySelector<HTMLInputElement>('input[aria-label="Find in Talk"]')
  if (!field) return
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(field, word)
  field.dispatchEvent(new Event('input', { bubbles: true }))
}

// A long conversation over three days, the last of it not read yet.
const WHO = [PEOPLE.ayla, PEOPLE.jonas, { uid: DEMO_USER.uid, name: 'You' }, PEOPLE.lena]
const SAID = [
  'Counted the orders from the pilot week: 61 by 9 pm, 14 after.',
  'So one in five would be lost with the cut-off where it is.',
  'Unless the cooks can take a late list. Can they?',
  'Four of six said yes if the list is final by 10.',
  'The other two shop at 8 and won’t go twice.',
  'Then it’s a setting per cook, not one cut-off for all.',
  'That is more to build. Is it worth it before the pilot ends?',
  'Not before. One time for everyone until we know more.',
  'Fine. 10 pm then, and we tell the two who shop early why.',
  'I’ll write to them today.',
  'Both answered: they would rather keep 9 pm and get fewer orders than shop twice. That is a real answer for the setting per cook, later.',
  'Noted on the card.',
]
const LONG = [...SAID, ...SAID].flatMap((text, i) => {
  const who = WHO[i % WHO.length]
  const at = DEMO_DAY - (2 * SAID.length - i) * 5 * 60 * MIN
  return [{ id: `l${i}`, uid: who.uid, name: who.name, text, createdAt: at }, ...(i % 3 === 0 ? [{ id: `l${i}b`, uid: who.uid, name: who.name, text: 'More on that in a moment.', createdAt: at + MIN }] : [])]
})
const long = () => {
  demoThreads.messages = { ...demoThreads.messages, 't-pickup': LONG }
  demoThreads.seen = { 't-pickup': DEMO_DAY - 12 * 60 * MIN }
}

// Many conversations, some with names longer than a row.
const NAMES = ['Tell cooks tonight how many portions tomorrow needs, and let them say no by 8', 'Wegbote', 'Night shifts', 'Allergen labels on every dish, checked by a second cook', 'Pickup points are a walk away', 'Students', 'Team lunch boxes', 'Weekly plan, paid on Mondays', 'Topfretter', 'Gym-goers', 'Cook profile with a kitchen check and the permit’s number', 'Lunchpost']
const withMany = (ws: typeof PAZAR): typeof PAZAR => ({
  ...ws,
  threads: [
    ...THREADS,
    ...NAMES.map((n, i) => {
      const card = ws.cards.find((c) => c.title.startsWith(n.slice(0, 12))) ?? ws.cards[i]
      return thread(`t-many-${i}`, { on: 'card', targetId: card.id, planeId: card.pieceId, count: 2 + i, lastAt: DEMO_DAY - (50 + i * 37) * MIN, lastUid: WHO[i % 4].uid, lastName: WHO[i % 4].name, lastText: SAID[i % SAID.length] })
    }),
    ...['launch-week-at-factory-and-the-two-lobbies-after', 'cooks', 'money', 'random'].map((n, i) =>
      thread(`ch-many-${i}`, { on: 'channel', targetId: n, planeId: 'talk', count: 3, lastAt: DEMO_DAY - (300 + i * 200) * MIN, lastUid: WHO[i].uid, lastName: WHO[i].name, lastText: SAID[i + 4] }),
    ),
  ],
})
const someRead = () => void (demoThreads.seen = Object.fromEntries(NAMES.map((_, i) => [`t-many-${i}`, DEMO_DAY]).concat([0, 1, 2, 3].map((i) => [`ch-many-${i}`, DEMO_DAY]))))
const resolvedOne = () =>
  void (demoThreads.messages = {
    ...demoThreads.messages,
    't-qr': [
      { id: 'q1', uid: PEOPLE.jonas.uid, name: PEOPLE.jonas.name, text: 'Does Factory let us put a locked shelf in the lobby?', createdAt: DEMO_DAY - 50 * 60 * MIN },
      { id: 'q2', uid: PEOPLE.ayla.uid, name: PEOPLE.ayla.name, text: 'Factory said yes to the shelf. Closing this.', createdAt: DEMO_DAY - 26 * 60 * MIN },
    ],
  })

const oneLine = () => void (demoThreads.messages = { ...demoThreads.messages, 't-pickup': demoThreads.messages['t-pickup'].slice(0, 1) })

const two = [P.lunch, P.product]

export default example({
  name: 'Talk',
  place: 'panels/comments',
  file: 'src/views/workspace/threads/ThreadInbox.tsx',
  note: 'Talk (D-435): every conversation in the workspace; beside the canvas a column, the list two lines a row (what’s new, the channels, what’s said on the canvas, the resolved ones behind a word), a conversation with the list as a rail on its left; as the page (D-457) the conversation one reading column in the middle, the list in its left margin and what it’s about in its right one, no line between them',
  states: {
    'the list': onCanvas({ only: two, change: withThreads, then: list(), note: 'everything new to you: all on top, under `NEW`' }),
    'some read': onCanvas({ only: two, change: withThreads, then: list(undefined, { 't-break': DEMO_DAY, 't-cooks': DEMO_DAY }), note: 'two read: under ON THE CANVAS' }),
    resolved: onCanvas({ only: two, change: withThreads, then: list('resolved') }),
    'inside a plane': onCanvas({ only: two, focus: P.lunch, change: withThreads, then: () => (threadMessages(), toggleInbox(true, P.lunch)) }),
    'a conversation and the rail': onCanvas({ only: two, change: withThreads, then: () => (threadMessages(), toggleInbox(true), openThread('t-pickup')) }),
    'as the page': screen({ only: two, change: withThreads, then: page('t-pickup'), note: 'the head, the lines and the prompt one column on one grid: a mark, then words; the prompt a tab on the page’s foot, the lines growing up from it' }),
    'as the page, one line': screen({ only: two, change: withThreads, then: page('t-pickup', oneLine), note: 'the prompt on the page’s foot, the one line standing on it' }),
    'as the page, nothing picked': screen({ only: two, change: withThreads, then: page(), note: 'what’s new and the way on, where a conversation’s head would be' }),
    'as the page, everything read': screen({ only: two, change: withThreads, then: page(undefined, everythingRead) }),
    'as the page, a channel': screen({ only: two, change: withThreads, then: page('ch-general'), note: 'on nothing: no picture, its people alone' }),
    'as the page, a long conversation': screen({ only: two, change: withThreads, then: page('t-pickup', long), note: 'thirty lines: they scroll and fade out under the head; a day’s rule, the `NEW` rule' }),
    'as the page, a resolved one': screen({ only: two, change: withThreads, then: page('t-qr', resolvedOne), note: 'no prompt: `reopen` where it would be' }),
    'as the page, finding': screen({ only: two, change: withMany, then: page('t-break', find('cook')), note: 'the field on top of the list it narrows' }),
    'as the page, naming a channel': screen({ only: two, change: withThreads, then: page('t-pickup', async () => (await wait(600), newChannel())), note: 'named where it will be talked in' }),
    'as the page, a new channel': screen({ only: two, change: withThreads, then: page(undefined, () => startComment({ on: 'channel', targetId: 'launch-week', planeId: 'talk', at: [0, 0] })) }),
    'as the page, a new comment': screen({ only: two, change: withThreads, then: page(undefined, () => startComment({ on: 'card', targetId: 'r-same', planeId: P.lunch, at: [650, 250] })) }),
    'as the page, many and long names': screen({ only: two, change: withMany, then: page('t-many-0', someRead) }),
    'as the page, nothing said yet': screen({ only: two, then: page() }),
    'as the page, a panel beside': screen({ only: two, change: withThreads, card: 'f-qr', then: page('t-pickup'), note: 'a card’s panel docked on the right: the page keeps inside the lifted sheet, no room for the third part' }),
    empty: onCanvas({ only: [P.lunch], then: list() }),
  },
})
