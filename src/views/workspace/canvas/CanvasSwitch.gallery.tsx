import { example, type GalleryCtx } from '../../../gallery/example'
import { screen, twoCanvases } from '../../../gallery/screens'

// Opened, as the spine comes folded: its fold button is the last of the foot.
const wide = async (c: GalleryCtx) => void (await c.click('nav[aria-label="Workspace"] button[aria-label="Open the side"]'))

export default example({
  name: 'Canvas cover',
  place: 'hud/navigation',
  file: 'src/views/workspace/canvas/CanvasSwitch.tsx',
  note: 'the canvases at the spine’s top (D-496 “Kapak”): the canvas shown as a cover of its pieces with the workspace’s name; folded, the names written up the spine; a press opens the canvases’ menu (D-302)',
  states: {
    'folded, one canvas': { ...screen(), note: 'the workspace’s name alone up the spine' },
    'folded, three canvases': { ...screen({ change: twoCanvases }), note: 'the workspace’s name and the canvas’s' },
    'folded: pressed': { ...screen({ change: twoCanvases, then: (c) => c.click('[data-learn="crumb"]') }), note: 'the canvases beside the spine, the cover on top; resting on the names shows them too, without the keys' },
    'one canvas': { ...screen({ then: wide }), note: 'the workspace’s line under its name; `+ canvas` in the corner while pointed at, for those who edit' },
    'three canvases': { ...screen({ change: twoCanvases, then: wide }), note: 'which of how many in the tab, the arrows to the one before and after, a bar a canvas' },
    'three canvases: open': screen({ change: twoCanvases, then: async (c) => (await wide(c), c.click('[data-learn="crumb"]')) }),
  },
})
