import { describe, expect, it } from 'vitest'
import { canBeLive, isEmbed } from '../../src/model/embeds'
import { embedOf } from '../../src/model/embedAddress'

const KNOWN: [url: string, src: string, title: string][] = [
  ['https://www.figma.com/design/AbC123/Lunch-app?node-id=1-2&t=xyz', 'https://embed.figma.com/design/AbC123/Lunch-app?node-id=1-2&embed-host=north-star', 'Lunch app'],
  ['https://figma.com/file/AbC123', 'https://embed.figma.com/design/AbC123?embed-host=north-star', 'Figma file'],
  ['https://miro.com/app/board/uXjV=/?share=1', 'https://miro.com/app/live-embed/uXjV=/?embedMode=view_only_without_ui', 'Miro board'],
  ['https://docs.google.com/document/d/1Bx/edit#h', 'https://docs.google.com/document/d/1Bx/preview', 'Google Doc'],
  ['https://docs.google.com/spreadsheets/d/e/2PA/pubhtml', 'https://docs.google.com/spreadsheets/d/e/2PA/pubhtml?widget=true', 'Google Sheet'],
  ['https://docs.google.com/presentation/d/1EA/edit', 'https://docs.google.com/presentation/d/1EA/embed', 'Google Slides'],
  ['https://codepen.io/team/pen/PNa', 'https://codepen.io/team/embed/PNa?default-tab=result', 'CodePen pen'],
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
