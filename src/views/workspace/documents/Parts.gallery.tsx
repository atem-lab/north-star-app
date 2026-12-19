import { example } from '../../../gallery/example'
import { onCanvas } from '../../../gallery/canvas'
import { startParting } from './parting'
import { mediaWorld, plantMedia } from './Pins.gallery'

const CROP = { x: 0.6, y: 0.2, w: 0.38, h: 0.65 }
const CLIP = { start: 70, end: 190 }

export default example({
  name: 'Crop and clip',
  place: 'canvas/pieces',
  file: 'src/views/workspace/documents/Parts.tsx',
  note: 'the part of a picture or a recording one piece shows (D-521), chosen in the piece; the item stays whole in Docs',
  states: {
    'choosing a picture’s part': onCanvas({ only: ['p-page'], change: mediaWorld({ crop: CROP }), then: () => (plantMedia(), startParting('p-page')), note: 'the rest dark; the arrows move the part, with Shift they size it' }),
    'a picture cropped': onCanvas({ only: ['p-page'], change: mediaWorld({ crop: CROP, size: { w: 475, h: 500 } }), then: plantMedia, note: 'the pins in the part only, where they were put' }),
    'choosing a recording’s part': onCanvas({ only: ['p-rec'], change: mediaWorld({ clip: CLIP }), then: () => (plantMedia(), startParting('p-rec')) }),
    'a part of a recording': onCanvas({ only: ['p-rec'], change: mediaWorld({ clip: CLIP }), then: plantMedia, note: 'its own length and wave, and where it is in the whole' }),
  },
})
