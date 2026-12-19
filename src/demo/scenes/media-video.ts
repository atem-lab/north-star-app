// `media-video` "Video by its link" (lessons.ts, D-519): a video's piece with its length; the hand rests on `play`.
import { linkScene } from '../fixtures/links'

export default linkScene(
  'media-video',
  'The breakfast market in a minute',
  { title: 'The breakfast market in a minute', excerpt: 'Markthalle Neun', siteName: 'Vimeo', url: 'https://vimeo.com/76979871', duration: 62 },
  'play it here',
  { w: 425, h: 250 },
)
