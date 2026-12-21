// What you open comes to the middle (D-516, openedMiddle.ts) as a situation (D-472, docs/specs/situations.md): a card
// pressed while no panel is open travels one way to the middle of what is left beside its panel, never first the
// other way while the canvas draws back for the panel.
import { middleOf, restingAt, type Situation } from '../../../situations/situation'

type Mouse = { click: (x: number, y: number) => Promise<void> }
type Frame = { data: string; sessionId: number }
type Cdp = { send: (m: string, p?: object) => Promise<unknown>; on: (e: string, fn: (f: Frame) => void) => void }
type Page = { mouse: Mouse; createCDPSession: () => Promise<Cdp>; emulateCPUThrottling: (rate: number | null) => Promise<void> }
const pageOf = (page: unknown) => page as Page
// Left of the screen's middle in Lunch fitted: the panel's docking moves it left, the middle it goes to is right of it.
const CARD = '[data-target="card:r-waste"]'
// The card marked in a colour nothing else on the page has, to be found in what is painted.
const MARK = `${CARD}{outline:var(--space-2) solid rgb(255,0,0)!important}`

const situations: Situation[] = [
  {
    name: 'a card pressed with no panel open goes straight to the middle',
    system: 'canvas',
    page: 'workspace',
    path: '/workspaces/pazar?focus=p-lunch',
    sees: 'Lunch in focus, nothing docked, a card left of the middle pressed: its panel docks on the right and the card glides to the middle of what is left, one way, with no step back, as painted on a slow computer too.',
    steps: async (s) => {
      await s.until('the card should be there to press', () => s.read((sel) => !!document.querySelector(sel), CARD))
      const was = await restingAt(s, CARD)
      await s.read((css) => {
        const tag = document.createElement('style')
        tag.textContent = css
        document.head.append(tag)
      }, MARK)
      // What the screen shows, frame by frame (the compositor's, not the page's script: a CSS transition runs on while
      // the page is busy), on a computer four times slower, where a move in script falls behind one in CSS.
      const page = pageOf(s.page)
      const cdp = await page.createCDPSession()
      const frames: Frame[] = []
      cdp.on('Page.screencastFrame', (f) => {
        frames.push(f)
        void cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {})
      })
      await page.emulateCPUThrottling(4)
      await cdp.send('Page.startScreencast', { format: 'png', everyNthFrame: 1 })
      await new Promise((ok) => setTimeout(ok, 300))
      await page.mouse.click(was.x, was.y)
      await new Promise((ok) => setTimeout(ok, 1600))
      await cdp.send('Page.stopScreencast')
      await page.emulateCPUThrottling(null)
      await s.until('the card’s panel should be open', () => s.read(() => !!document.querySelector('aside[data-learn="card-panel"]')))
      // Where the mark's middle is in each picture, read in the page (it decodes them; nothing is installed for it).
      const xs = await s.read(
        (pngs) =>
          Promise.all(
            pngs.map(async (b64) => {
              const img = await createImageBitmap(new Blob([Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0))], { type: 'image/png' }))
              const c = new OffscreenCanvas(img.width, img.height)
              const g = c.getContext('2d')!
              g.drawImage(img, 0, 0)
              const px = g.getImageData(0, 0, img.width, img.height).data
              let lo = Infinity
              let hi = -Infinity
              for (let y = 0; y < img.height; y += 4)
                for (let x = 0; x < img.width; x += 2) {
                  const i = (y * img.width + x) * 4
                  if (px[i] > 230 && px[i + 1] < 30 && px[i + 2] < 30) (lo = Math.min(lo, x)), (hi = Math.max(hi, x))
                }
              // In page px (a picture may be scaled).
              return lo <= hi ? ((lo + hi) / 2) * (innerWidth / img.width) : NaN
            }),
          ),
        frames.map((f) => f.data),
      )
      const seen = xs.filter((x) => !Number.isNaN(x))
      s.check(`the card should be painted in the frames (${seen.length} of ${xs.length})`, seen.length > 10)
      const end = seen[seen.length - 1]
      // The way it has to go, and the most it ever went back against it.
      const way = Math.sign(end - seen[0])
      let back = 0
      let far = seen[0]
      for (const x of seen) {
        far = way > 0 ? Math.max(far, x) : Math.min(far, x)
        back = Math.max(back, Math.abs(x - far), way > 0 ? seen[0] - x : x - seen[0])
      }
      s.check(`the card should travel one way to the middle as painted (from ${Math.round(seen[0])} to ${Math.round(end)}, ${Math.round(back)} px against it)`, back <= 3)
      const middle = await s.read(() => {
        const spine = document.querySelector('nav[aria-label="Workspace"]')!.getBoundingClientRect().right
        const panel = document.querySelector('aside[data-learn="card-panel"]')!.getBoundingClientRect().left
        return (spine + panel) / 2
      })
      const now = (await middleOf(s, CARD)).x
      s.check(`it should end in the middle of what is seen (${Math.round(now)} for ${Math.round(middle)})`, Math.abs(now - middle) <= 2)
    },
    from: 'D-516',
  },
]

export default situations
