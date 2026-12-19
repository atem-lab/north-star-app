// `media-part` "Only a part of it" (lessons.ts, D-521): a recording's piece that shows forty seconds of the whole.
import { JANA, linkScene } from '../fixtures/links'

export default linkScene('media-part', JANA.title, JANA, 'play', { w: 475, h: 200 }, { clip: { start: 84, end: 124 } })
