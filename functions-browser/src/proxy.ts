// The only way out of the browser (D-523, docs/specs/media.md §8f): a proxy on this machine that every request of a page
// goes through, not only its address. A name is resolved here, at each connection, and refused when it points inside
// (functions/src/link.ts's guard: private, loopback, the cloud's metadata); only ports 80 and 443. The browser itself
// resolves nothing and has no other road (the flags in draw.ts).
import { createServer, request as httpRequest, type Server } from 'node:http'
import { connect, isIP, type AddressInfo, type Socket } from 'node:net'
import { guardedLookup, isInside, readAddress } from '../../functions/src/link'

// All a page may bring in, its pictures and scripts together.
const BYTES_MAX = 80 * 1024 * 1024

export type Proxy = { url: string; close: () => void }

// `allow`: the tests' own server on 127.0.0.1, any port of it.
export async function guardedProxy(allow: (ip: string) => boolean = () => false): Promise<Proxy> {
  const lookup = guardedLookup(allow)
  const open = new Set<Socket>()
  let bytes = 0
  const kept = (s: Socket) => {
    open.add(s)
    s.on('close', () => open.delete(s))
    s.on('error', () => s.destroy())
    return s
  }
  const count = (from: Socket | NodeJS.ReadableStream) =>
    from.on('data', (c: Buffer) => {
      bytes += c.length
      if (bytes > BYTES_MAX) for (const s of open) s.destroy()
    })
  // The address checked as a link's is; a bare number is checked here, as no name is looked up for it.
  const may = (raw: string) => {
    const host = /^\w+:\/\/(\[[^\]]+\]|[^:/]+)/.exec(raw)?.[1].replace(/^\[|\]$/g, '') ?? ''
    if (isIP(host) && allow(host)) return new URL(raw)
    const url = readAddress(raw)
    if (isIP(host) && isInside(host)) throw new Error('inside')
    return url
  }
  const server: Server = createServer((req, res) => {
    let url: URL
    try {
      url = may(req.url ?? '')
      if (url.protocol !== 'http:') throw new Error('not http')
    } catch {
      res.writeHead(403).end()
      return
    }
    const { 'proxy-connection': _p, ...headers } = req.headers
    const out = httpRequest(url, { method: req.method, headers, lookup, agent: false }, (got) => {
      res.writeHead(got.statusCode ?? 502, got.headers)
      count(got)
      got.pipe(res)
    })
    out.on('error', () => (res.headersSent ? res.destroy() : res.writeHead(502).end()))
    out.on('socket', kept)
    req.pipe(out)
  })
  server.on('connection', kept)
  server.on('connect', (req, client: Socket, head) => {
    kept(client)
    let url: URL
    try {
      url = may(`${/:80$/.test(req.url ?? '') ? 'http' : 'https'}://${req.url}/`)
    } catch {
      client.end('HTTP/1.1 403 Forbidden\r\n\r\n')
      return
    }
    const host = url.hostname.replace(/^\[|\]$/g, '')
    const far = kept(connect({ host, port: Number(url.port || (url.protocol === 'http:' ? 80 : 443)), lookup }))
    far.on('connect', () => {
      client.write('HTTP/1.1 200 Connection Established\r\n\r\n')
      if (head.length) far.write(head)
      count(far)
      far.pipe(client)
      client.pipe(far)
    })
    far.on('close', () => client.destroy())
    client.on('close', () => far.destroy())
  })
  await new Promise<void>((ok) => server.listen(0, '127.0.0.1', ok))
  return {
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    close: () => {
      for (const s of open) s.destroy()
      server.close()
    },
  }
}
