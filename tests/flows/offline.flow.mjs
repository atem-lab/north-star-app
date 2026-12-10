// Offline is not a new version (B2 of the refactor; state/reload.ts, app/Crash.tsx): signed in, offline, a page whose
// code hasn't come yet (the backoffice) can't be fetched. The tab doesn't reload (it would only fail too) and says it's
// offline; back online, `try again` fetches it in place, and the page goes on as it would have.
import { LUNCH } from './seeds/lunch.mjs'

const text = (f) => f.read(() => document.body.innerText)

export default [
  {
    name: 'B2 offline: a page whose code can’t come says so, with no reload; online again, try again opens it in place',
    seed: LUNCH,
    async run(f) {
      await f.until('the workspace is open', async (s) => s.route.startsWith('/workspaces/') && (await text(f)).length > 0)
      // A mark the page keeps only until it reloads.
      await f.read(() => (window.__notReloaded = true))
      await f.page.setOfflineMode(true)
      await f.read(() => {
        history.pushState({}, '', '/backoffice')
        dispatchEvent(new PopStateEvent('popstate'))
      })
      await f.until('it says it’s offline', async () => (await text(f)).includes('You’re offline'))
      if (!(await f.read(() => window.__notReloaded === true))) throw new Error('the tab reloaded while offline')
      await f.page.setOfflineMode(false)
      await f.read(() => [...document.querySelectorAll('button')].find((b) => b.textContent === 'try again')?.click())
      // Alice is no lab admin: the backoffice sends her to her workspaces once its code is here.
      await f.until('the backoffice’s code came and sent her on', (s) => s.route === '/workspaces')
      if (!(await f.read(() => window.__notReloaded === true))) throw new Error('the tab reloaded to try again')
      // What failed while offline was the point of the flow, not a fault.
      f.said.splice(0, f.said.length)
    },
  },
]
