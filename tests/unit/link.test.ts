// Reading a link (D-515, functions/src/link.ts): only the open web, small and quick, what a page says of itself.
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { PICTURE_MAX, frameableOf, guardedLookup, isInside, lookAt, LookError, mayLookNow, PAGE_MAX, pictureType, readAddress, readHead, readOembed, unescapeHtml } from '../../functions/src/link'

describe('only the open web', () => {
  it('refuses addresses inside', () => {
    for (const ip of ['127.0.0.1', '10.1.2.3', '172.16.0.1', '172.31.255.255', '192.168.1.1', '169.254.169.254', '100.64.0.1', '0.0.0.0', '224.0.0.1', '::1', '::', 'fd00::1', 'fe80::1', '::ffff:127.0.0.1', '::ffff:7f00:1', '64:ff9b::10.0.0.1'])
      expect(isInside(ip), ip).toBe(true)
  })
  it('lets the open web through', () => {
    for (const ip of ['8.8.8.8', '1.1.1.1', '172.32.0.1', '192.169.0.1', '2606:4700::1111', '::ffff:8.8.8.8']) expect(isInside(ip), ip).toBe(false)
  })
  it('takes only http and https on their ports, with no name and password', () => {
    expect(readAddress('https://stripe.com/payments').hostname).toBe('stripe.com')
    for (const bad of ['ftp://x.com/', 'javascript:alert(1)', 'file:///etc/passwd', 'https://a:b@x.com/', 'http://x.com:8080/', 'http://127.0.0.1/', 'http://[::1]/', 'http://169.254.169.254/latest', 'http://localhost/', 'http://db.internal/', 'nonsense', '', 42])
      expect(() => readAddress(bad), String(bad)).toThrow(LookError)
  })
})

describe('what a page says of itself', () => {
  const base = new URL('https://stripe.com/en/')
  it('reads Open Graph first, then the plain title and description', () => {
    const said = readHead(
      `<html><head><title>Plain</title><meta name="description" content="Plain words">
       <meta property="og:title" content="Stripe &amp; payments"><meta property="og:site_name" content='Stripe'>
       <meta property="og:image" content="/img/og.png"></head><body><meta property="og:title" content="late"></body>`,
      base,
    )
    expect(said).toEqual({ title: 'Stripe & payments', excerpt: 'Plain words', siteName: 'Stripe', picture: new URL('https://stripe.com/img/og.png') })
  })
  it('falls back to the title tag, cuts long text, drops a picture that is not on the web', () => {
    const said = readHead(`<title>  Two\n words </title><meta name="description" content="${'x'.repeat(900)}"><meta property="og:image" content="data:image/png;base64,AAA">`, base)
    expect(said.title).toBe('Two words')
    expect(said.excerpt!.length).toBe(400)
    expect(said.picture).toBeUndefined()
  })
  it('takes what a streamed page says after its head, but not a drawing\'s title', () => {
    expect(readHead(`<head><meta charset="utf-8"></head><body><svg><title>Logo</title></svg><meta property="og:title" content="Linear"></body>`, base).title).toBe('Linear')
    expect(readHead(`<head></head><body><svg><title>Logo</title></svg></body>`, base).title).toBeUndefined()
  })
  it('unescapes entities', () => expect(unescapeHtml('&#39;a&#x27; &lt;b&gt; &quot;c&quot; &bogus;')).toBe(`'a' <b> "c" &bogus;`))
  it('says whether a site lets itself be framed', () => {
    expect(frameableOf({})).toBe(true)
    expect(frameableOf({ 'x-frame-options': 'SAMEORIGIN' })).toBe(false)
    expect(frameableOf({ 'content-security-policy': "default-src 'self'; frame-ancestors 'self'" })).toBe(false)
    expect(frameableOf({ 'content-security-policy': 'frame-ancestors *' })).toBe(true)
    expect(frameableOf({ 'content-security-policy': "script-src 'self'" })).toBe(true)
  })
  it('reads what a video’s maker says of it', () => {
    expect(readOembed(JSON.stringify({ title: 'A &amp; B', author_name: 'Ada', provider_name: 'YouTube', width: 200, height: 113, thumbnail_url: 'https://i.ytimg.com/vi/x/hqdefault.jpg', html: '<iframe>' }))).toEqual({
      title: 'A & B', excerpt: 'Ada', siteName: 'YouTube', duration: undefined, width: 200, height: 113,
      pictures: ['https://i.ytimg.com/vi/x/maxresdefault.jpg', 'https://i.ytimg.com/vi/x/hqdefault.jpg'],
    })
    expect(readOembed('{"duration":20.6,"width":"100%","height":5}')).toMatchObject({ duration: 21, pictures: [] })
    for (const bad of ['nonsense', 'null', '3']) expect(() => readOembed(bad)).toThrow(LookError)
  })
  it('knows a picture by its first bytes when its type isn’t said', () => {
    const of = (...b: number[]) => pictureType(Buffer.from([...b, ...Array(12).fill(0)]))
    expect(of(0xff, 0xd8, 0xff)).toBe('image/jpeg')
    expect(of(0x89, 0x50, 0x4e, 0x47)).toBe('image/png')
    expect(pictureType(Buffer.from('RIFF1234WEBPVP8 '))).toBe('image/webp')
    expect(pictureType(Buffer.from('<svg onload="x">'))).toBeUndefined()
  })
  it('ten a minute a person', () => {
    const now = 1_000_000
    expect(mayLookNow(Array.from({ length: 9 }, (_, i) => now - i * 1000), now).ok).toBe(true)
    expect(mayLookNow(Array.from({ length: 10 }, (_, i) => now - i * 1000), now).ok).toBe(false)
    expect(mayLookNow(Array.from({ length: 10 }, () => now - 61_000), now)).toEqual({ ok: true, kept: [] })
  })
})

describe('reading a site', () => {
  let server: Server
  let port = 0
  const PNG = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex')
  beforeAll(async () => {
    server = createServer((req, res) => {
      const at = req.url ?? '/'
      if (at === '/page') {
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'x-frame-options': 'DENY' })
        return res.end(`<head><title>Café</title><meta property="og:image" content="/pic.png"><meta property="og:description" content="Pre-orders"></head>`)
      }
      if (at === '/pic.png') {
        res.writeHead(200, { 'content-type': 'image/png' })
        return res.end(PNG)
      }
      if (at === '/bigpage') {
        res.writeHead(200, { 'content-type': 'text/html' })
        return res.end('<title>Big picture</title><meta property="og:image" content="/big.png">')
      }
      if (at === '/big.png') {
        res.writeHead(200, { 'content-type': 'image/png' })
        return res.end(Buffer.alloc(PICTURE_MAX + 1))
      }
      if (at === '/hop') {
        res.writeHead(302, { location: '/page' })
        return res.end()
      }
      if (at === '/loop') {
        res.writeHead(302, { location: '/loop' })
        return res.end()
      }
      if (at === '/inside') {
        res.writeHead(302, { location: 'http://169.254.169.254/latest/meta-data' })
        return res.end()
      }
      if (at === '/pdf') {
        res.writeHead(200, { 'content-type': 'application/pdf' })
        return res.end('%PDF')
      }
      if (at === '/huge') {
        res.writeHead(200, { 'content-type': 'text/html' })
        return res.end(`<title>Long</title>${'x'.repeat(PAGE_MAX + 10)}`)
      }
      res.writeHead(404)
      res.end()
    })
    await new Promise<void>((r) => server.listen(0, '127.0.0.1', r))
    port = (server.address() as AddressInfo).port
  })
  afterAll(() => new Promise<void>((r) => server.close(() => r())))

  it('refuses a name that resolves inside', async () => {
    const err = await new Promise<Error | null>((r) => guardedLookup()('localhost', {}, (e: Error | null) => r(e)))
    expect(err).toBeInstanceOf(LookError)
  })

  // The tests' server is on 127.0.0.1 under a made-up name: a resolver that answers it with that address and lets only
  // it through, and the address rule with any port (the server's own).
  const lookup = guardedLookup((ip) => ip === '127.0.0.1')
  const toServer = ((host: string, opts: unknown, cb: unknown) => (lookup as unknown as (h: string, o: unknown, c: unknown) => void)(host === 'example.test' ? '127.0.0.1' : host, opts, cb)) as never
  const address = (raw: string) => readAddress(raw, true)
  const site = (path: string) => new URL(`http://example.test:${port}${path}`)
  const look = (path: string) => lookAt(site(path), { lookup: toServer, address })

  it('reads a page and its picture, following a redirect', async () => {
    const looked = await look('/hop')
    expect(looked.title).toBe('Café')
    expect(looked.excerpt).toBe('Pre-orders')
    expect(looked.frameable).toBe(false)
    expect(looked.picture).toMatchObject({ type: 'image/png', ext: 'png' })
    expect(looked.picture!.bytes.equals(PNG)).toBe(true)
  })
  it('leaves out a picture too big to keep', async () => expect(await look('/bigpage')).toMatchObject({ title: 'Big picture', picture: undefined }))
  it('reads a long page up to its first megabyte', async () => expect((await look('/huge')).title).toBe('Long'))
  it('refuses what is not a page, round in circles or sent inside', async () => {
    await expect(look('/pdf')).rejects.toMatchObject({ code: 'not-a-page' })
    await expect(look('/loop')).rejects.toMatchObject({ code: 'redirects' })
    await expect(look('/inside')).rejects.toMatchObject({ code: 'inside' })
    await expect(look('/nothing')).rejects.toMatchObject({ code: 'unreachable', message: 'There is no page at that address.' })
  })
})
