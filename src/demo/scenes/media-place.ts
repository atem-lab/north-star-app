// `media-place` "Pictures, links and documents" (lessons.ts, D-515): a link pasted on the canvas, its card in gold (the
// site's name, its title, what it says of itself, its address); its spine shows `open` first.
import { linkScene } from '../fixtures/links'

export default linkScene(
  'media-place',
  'Markthalle Neun',
  {
    title: 'Markthalle Neun: a market hall in Kreuzberg',
    excerpt: 'Street food on Thursdays, a weekly market on Fridays and Saturdays, and the breakfast market every Sunday.',
    siteName: 'Markthalle Neun',
    url: 'https://markthalleneun.de/',
  },
  'open markthalleneun.de',
)
