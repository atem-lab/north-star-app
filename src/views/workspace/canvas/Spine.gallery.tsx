import { example } from '../../../gallery/example'
import { P } from '../../../gallery/canvas'
import { screen, twoCanvases } from '../../../gallery/screens'
import { usePlace } from '../places/placeStore'

export default example({
  name: 'Spine',
  place: 'hud/navigation',
  file: 'src/views/workspace/canvas/Spine.tsx',
  note: 'the workspace’s paper column on the left (D-496): where you are on top (North Star, the canvas as a cover with the workspace’s name), what you do in the middle, the pages, who’s here and you at the foot; folded by default, the glyphs alone; opened by its last row, each tool’s word and North Star across it; point at North Star and a back arrow takes its place (opened, `← WORKSPACES`, D-507); THEME switches light',
  states: {
    folded: { ...screen(), note: 'as it comes: the glyphs alone, North Star’s cursor on top; `fold`’s arrow opens it (kept in this browser), a window under 1100 px keeps it folded' },
    'canvases open': { ...screen({ change: twoCanvases, then: (c) => c.click('[data-learn="crumb"]') }), note: 'the canvases open beside the spine' },
    'plane in focus': { ...screen({ focus: P.lunch }), note: 'the piece in focus under the canvas, with its way out' },
    '+ open': screen({ then: (c) => c.click('button[data-learn="plus"]') }),
    'a tool pointed at': { ...screen({ then: (c) => void c.root.querySelector('[data-say="Fit"]')?.dispatchEvent(new PointerEvent('pointerover', { bubbles: true })) }), note: 'folded, the glyph’s word on a tag beside the spine, as a piece’s tools say theirs (D-524)' },
    'Talk beside': screen({ then: () => usePlace.setState({ open: 'talk', page: false }) }),
    'Docs beside': { ...screen({ then: () => usePlace.setState({ open: 'docs', page: false }) }), note: 'Docs’ own tools under the canvas’s (D-524); where the window is too low for both, they go up together by what is missing' },
    'Docs as the page': screen({ then: () => usePlace.setState({ open: 'docs', page: true }) }),
  },
})
