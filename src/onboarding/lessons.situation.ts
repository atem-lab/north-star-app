// The lessons' player and the guide's book as parts (D-495): their code coming slowly or not at all, as situations
// (D-472, docs/specs/situations.md).
import type { Situation, Steps } from '../situations/situation'

// The guide's book open, the welcome played from Start here: the player is asked for then.
const playWelcome = async (s: Steps) => {
  await s.sees('01 Lunch')
  await s.press('Guide: every note again')
  await s.sees('Start here')
  await s.read(() => {
    const card = [...document.querySelectorAll<HTMLElement>('[data-coach] button')].find((b) => /play$/i.test(b.innerText.trim()))
    card?.click()
  })
}
const playerShown = (s: Steps) => s.read(() => !!document.querySelector('[aria-label^="page 1 of"]'))

const situations: Situation[] = [
  {
    name: 'a lesson’s player comes slowly',
    system: 'onboarding',
    page: 'workspace',
    path: '/workspaces/pazar',
    given: { faults: ['code:the player:slow:3000'] },
    sees: 'The welcome played from the guide: it opens at the top right once its player is here.',
    steps: async (s) => {
      await playWelcome(s)
      await s.until('the player should open', () => playerShown(s), 8000)
    },
    covers: ['part:onboarding: the player:waits'],
    from: 'D-495',
  },
  {
    name: 'a lesson’s player can’t come',
    system: 'onboarding',
    page: 'workspace',
    path: '/workspaces/pazar',
    given: { faults: ['code:the player:fails'] },
    sees: 'The welcome played from the guide: no player, and the foot says “The lesson didn’t open”.',
    steps: async (s) => {
      await playWelcome(s)
      await s.sees('The lesson didn’t open')
      s.check('no player should be open', !(await playerShown(s)))
    },
    covers: ['part:onboarding: the player:fails'],
    from: 'D-495',
  },
  {
    name: 'a bundle’s words come slowly to a lesson',
    system: 'onboarding',
    page: 'workspace',
    path: '/workspaces/pazar',
    given: { faults: ['code:their words:slow:3000'] },
    sees: 'The welcome played from the guide: it opens at once, its words plain until the bundles’ words are here.',
    steps: async (s) => {
      await playWelcome(s)
      await s.until('the player should open while the words come', () => playerShown(s), 2500)
    },
    covers: ['part:bundles: their words:waits'],
    from: 'D-538',
  },
  {
    name: 'a bundle’s words can’t come to a lesson',
    system: 'onboarding',
    page: 'workspace',
    path: '/workspaces/pazar',
    given: { faults: ['code:their words:fails'] },
    sees: 'The welcome played from the guide: it opens and reads as ever, only the bundles’ words plain; nothing says so.',
    steps: async (s) => {
      await playWelcome(s)
      await s.until('the player should open', () => playerShown(s), 8000)
      s.check('nothing should say the lesson failed', !(await s.read(() => document.body.innerText.includes('didn’t open'))))
    },
    covers: ['part:bundles: their words:fails'],
    from: 'D-538',
  },
  {
    name: 'the guide’s book comes slowly',
    system: 'onboarding',
    page: 'workspace',
    path: '/workspaces/pazar',
    given: { faults: ['code:the guide:slow:3000'] },
    sees: 'The `?` pressed: the guide’s book opens on “Start here” once it is here.',
    steps: async (s) => {
      await s.sees('01 Lunch')
      await s.press('Guide: every note again')
      await s.sees('Start here', 8000)
    },
    covers: ['part:onboarding: the guide:waits'],
    from: 'D-495',
  },
  {
    name: 'the guide’s book can’t come',
    system: 'onboarding',
    page: 'workspace',
    path: '/workspaces/pazar',
    given: { faults: ['code:the guide:fails'] },
    sees: 'The `?` pressed: no book, and the foot says “The guide didn’t open”.',
    steps: async (s) => {
      await s.sees('01 Lunch')
      await s.press('Guide: every note again')
      await s.sees('The guide didn’t open')
    },
    covers: ['part:onboarding: the guide:fails'],
    from: 'D-495',
  },
]

export default situations
