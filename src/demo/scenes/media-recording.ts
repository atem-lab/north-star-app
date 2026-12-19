// `media-recording` "A recording" (lessons.ts, the kind guide's `recording` row, D-519): a recording's piece, its wave and
// how long it is; the hand rests on its play, never pressed (a scene makes no sound).
import { linkScene, SOUND } from '../fixtures/links'

export default linkScene('media-recording', 'Interview with Jana, the bakery stall', { title: 'Interview with Jana, the bakery stall', kind: 'audio', duration: 724, peaks: SOUND }, 'play', { w: 475, h: 200 })
