// A file's local address (D-537, src/data/documents.ts): only what a browser draws gets one of this site's.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { fileAddress } from '../../src/data/documents'

afterEach(() => vi.restoreAllMocks())
const made = () => vi.spyOn(URL, 'createObjectURL').mockImplementation((b) => `blob:${(b as Blob).type}`)

describe('a file’s address', () => {
  it('is this site’s for a picture, a PDF and a recording', async () => {
    made()
    for (const type of ['image/png', 'application/pdf', 'audio/webm;codecs=opus']) expect(await fileAddress(new Blob(['x'], { type }))).toMatch(/^blob:/)
  })
  it('is nobody’s for an SVG, its bytes whole', async () => {
    const spy = made()
    const svg = '<svg xmlns="http://www.w3.org/2000/svg"><text>çok</text></svg>'
    for (const type of ['image/svg+xml', 'IMAGE/SVG+XML; charset=utf-8']) {
      const at = await fileAddress(new Blob([svg], { type }))
      expect(at).toMatch(/^data:image\/svg\+xml;base64,/)
      expect(Buffer.from(at.split(',')[1], 'base64').toString()).toBe(svg)
    }
    expect(spy).not.toHaveBeenCalled()
  })
  it('never opens as a page for anything else', async () => {
    made()
    expect(await fileAddress(new Blob(['<script>'], { type: 'text/html' }))).toBe('blob:application/octet-stream')
  })
})
