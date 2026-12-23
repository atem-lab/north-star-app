import { describe, expect, it } from 'vitest'
import { canBeLive, isEmbed, isVideo } from '../../src/model/embeds'
import { embedOf, videoOf } from '../../src/model/embedAddress'

const KNOWN: [url: string, src: string, title: string][] = [
  ['https://www.figma.com/design/AbC123/Lunch-app?node-id=1-2&t=xyz', 'https://embed.figma.com/design/AbC123/Lunch-app?node-id=1-2&embed-host=north-star', 'Lunch app'],
  ['https://figma.com/file/AbC123', 'https://embed.figma.com/design/AbC123?embed-host=north-star', 'Figma file'],
  ['https://miro.com/app/board/uXjV=/?share=1', 'https://miro.com/app/live-embed/uXjV=/?embedMode=view_only_without_ui', 'Miro board'],
  ['https://docs.google.com/document/d/1Bx/edit#h', 'https://docs.google.com/document/d/1Bx/preview', 'Google Doc'],
  ['https://docs.google.com/spreadsheets/d/e/2PA/pubhtml', 'https://docs.google.com/spreadsheets/d/e/2PA/pubhtml?widget=true', 'Google Sheet'],
  ['https://docs.google.com/presentation/d/1EA/edit', 'https://docs.google.com/presentation/d/1EA/embed', 'Google Slides'],
  ['https://codepen.io/team/pen/PNa', 'https://codepen.io/team/embed/PNa?default-tab=result', 'CodePen pen'],
  // A team's pen (found in testing, 2026-12-23): one part more in its address.
  ['https://codepen.io/team/codepen/pen/PNaGbb', 'https://codepen.io/team/codepen/embed/PNaGbb?default-tab=result', 'CodePen pen'],
  ['https://my.spline.design/blue-room-0123456789abcdef01234567/', 'https://my.spline.design/blue-room-0123456789abcdef01234567/', 'blue room'],
  ['https://form.typeform.com/to/abc?x=1', 'https://form.typeform.com/to/abc?x=1', 'Typeform'],
]
const NOT = ['https://www.figma.com/pricing', 'https://miro.com/', 'https://docs.google.com/forms/d/1', 'https://docs.google.com/document/u/0/', 'https://codepen.io/trending', 'https://typeform.com/to/abc', 'http://www.figma.com/design/AbC/x', 'https://evil.com/https://www.figma.com/design/a/b', 'https://figma.com.evil.com/design/a/b', 'nonsense']

describe('known embeds (D-518)', () => {
  it.each(KNOWN)('%s', (url, src, title) => {
    expect(isEmbed(url)).toBe(true)
    expect(embedOf(url)).toEqual({ src, title })
  })
  it.each(NOT)('%s is none', (url) => {
    expect(isEmbed(url)).toBe(false)
    expect(embedOf(url)).toBeNull()
  })
  it('keeps the frame on the address given', () => {
    for (const [, src] of KNOWN) expect(src).toMatch(/^https:\/\//)
  })
})

const ID = '0281766fa2d04bb788eaf19e65135184'
const VIDEOS: [url: string, src: string, page: string][] = [
  ['https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=1m30s', 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&rel=0&start=90', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'],
  ['https://m.youtube.com/watch?app=desktop&v=dQw4w9WgXcQ', 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&rel=0', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'],
  ['https://youtu.be/dQw4w9WgXcQ?si=abc&t=42', 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&rel=0&start=42', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'],
  ['https://www.youtube.com/shorts/aBcDeF12345', 'https://www.youtube-nocookie.com/embed/aBcDeF12345?autoplay=1&rel=0', 'https://www.youtube.com/shorts/aBcDeF12345'],
  ['https://vimeo.com/76979871#t=12s', 'https://player.vimeo.com/video/76979871?autoplay=1&dnt=1#t=12s', 'https://vimeo.com/76979871'],
  ['https://vimeo.com/76979871/abc123', 'https://player.vimeo.com/video/76979871?autoplay=1&dnt=1&h=abc123', 'https://vimeo.com/76979871/abc123'],
  ['https://player.vimeo.com/video/76979871?h=abc123', 'https://player.vimeo.com/video/76979871?autoplay=1&dnt=1&h=abc123', 'https://vimeo.com/76979871/abc123'],
  [`https://www.loom.com/share/${ID}?sid=x`, `https://www.loom.com/embed/${ID}?autoplay=1`, `https://www.loom.com/share/${ID}`],
  [`https://www.loom.com/share/Our-first-demo-${ID}`, `https://www.loom.com/embed/${ID}?autoplay=1`, `https://www.loom.com/share/${ID}`],
]
describe('videos by their link (D-519)', () => {
  it.each(VIDEOS)('%s', (url, src, page) => {
    expect(isVideo(url)).toBe(true)
    expect(isEmbed(url)).toBe(true)
    expect(videoOf(url)).toMatchObject({ src, page })
    expect(embedOf(url)?.src).toBe(src)
    expect(videoOf(url)!.oembed).toContain(encodeURIComponent(page))
  })
  it.each(['https://www.youtube.com/@team', 'https://www.youtube.com/watch?list=abcdefgh', 'https://vimeo.com/about', 'https://www.loom.com/pricing', 'http://youtu.be/dQw4w9WgXcQ', 'https://youtube.com.evil.com/watch?v=dQw4w9WgXcQ', 'nonsense'])('%s is none', (url) => {
    expect(isVideo(url)).toBe(false)
    expect(videoOf(url)).toBeNull()
  })
  it('asks only the three makers, whatever was pasted', () => {
    for (const [url] of VIDEOS) expect(new URL(videoOf(url)!.oembed).host).toMatch(/^(www\.youtube\.com|vimeo\.com|www\.loom\.com)$/)
  })
})

describe('canBeLive', () => {
  const link = (url: string, frameable?: boolean) => ({ kind: 'link' as const, url, frameable })
  it('a site only when it said yes, a known embed always', () => {
    expect(canBeLive(link('https://example.com/', true))).toBe(true)
    expect(canBeLive(link('https://example.com/', false))).toBe(false)
    expect(canBeLive(link('https://example.com/'))).toBe(false)
    expect(canBeLive(link(KNOWN[0][0], false))).toBe(true)
  })
  it('never over http, our own app, the page’s own origin, or anything but a link', () => {
    expect(canBeLive(link('http://example.com/', true))).toBe(false)
    expect(canBeLive(link('https://north-star.atem-lab.com/workspaces/x', true))).toBe(false)
    expect(canBeLive(link('https://NORTH-STAR.atem-lab.com', true))).toBe(false)
    expect(canBeLive(link('https://preview.test/x', true), 'https://preview.test')).toBe(false)
    expect(canBeLive({ kind: 'image', url: 'https://example.com/', frameable: true })).toBe(false)
  })
})
