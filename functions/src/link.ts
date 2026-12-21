// Reading a link (D-515, docs/specs/media.md §M1.2): what a site says of itself (its title, description, name and
// preview picture) and whether it lets itself be framed. Only the open web: every name is resolved and refused when it
// points inside (private, loopback, link-local, metadata), at each connection, so a name that changes its answer
// between the check and the call (DNS rebinding) is caught as well; redirects followed by hand, each checked the same.
// Kept apart from index.ts so it's tested without Firebase. Never logs or returns the address it was given.
import { lookup as dnsLookup, type LookupAddress } from 'node:dns'
import { request as httpRequest, type IncomingMessage } from 'node:http'
import { request as httpsRequest } from 'node:https'
import { isIP } from 'node:net'
import { videoOf } from '../../src/model/embedAddress'
import { DOC_LIMITS } from '../../src/model/shapes'
import { SITE_NAME_MAX, URL_MAX } from '../../src/model/limits'

// How much it reads and how long it waits, all of it together.
const LOOK_MS = 8000
export const PAGE_MAX = 1024 * 1024
export const PICTURE_MAX = 2 * 1024 * 1024
const REDIRECTS_MAX = 5
// A workspace's looks a day and a person's a minute (the spec's LINK_LOOKS_PER_DAY): enough to paste, too few to crawl.
export const LOOKS_PER_DAY = 300
const LOOKS_PER_MINUTE = 10
// A plain name for the product, never a person (D-515).
const USER_AGENT = 'NorthStarLinkPreview/1.0 (+https://atem-lab.com/north-star/)'
const PICTURE_TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' }

// Why a look ended without what it wanted: said to the person in plain words, logged by its code only.
export class LookError extends Error {
  constructor(
    readonly code: 'address' | 'inside' | 'unreachable' | 'slow' | 'too-big' | 'not-a-page' | 'refused' | 'redirects',
    message: string,
  ) {
    super(message)
  }
}

// ---- Addresses: only the open web ----

const v4 = (ip: string) => ip.split('.').map(Number)
// An IPv4 address that isn't the open internet's.
function insideV4(ip: string) {
  const [a, b, c] = v4(ip)
  return (
    a === 0 || a === 10 || a === 127 || a >= 224 ||
    (a === 100 && b >= 64 && b <= 127) || // shared address space (carrier NAT)
    (a === 169 && b === 254) || // link-local, the clouds' metadata
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 192 && b === 0 && (c === 0 || c === 2)) ||
    (a === 198 && (b === 18 || b === 19)) ||
    (a === 198 && b === 51 && c === 100) ||
    (a === 203 && b === 0 && c === 113)
  )
}

// Whether an address is inside (or not the open web's): every resolved address of a name must be outside.
export function isInside(ip: string): boolean {
  const kind = isIP(ip)
  if (kind === 4) return insideV4(ip)
  if (kind !== 6) return true
  const low = ip.toLowerCase()
  // An IPv4 address carried in IPv6 (mapped, or translated by NAT64) is judged as that address.
  const carried = /^(?:::ffff:|64:ff9b::)(\d+\.\d+\.\d+\.\d+)$/.exec(low)
  if (carried) return insideV4(carried[1])
  if (/^::ffff:[0-9a-f]{1,4}:[0-9a-f]{1,4}$/.test(low)) return true
  if (low === '::' || low === '::1') return true
  const first = parseInt(low.split(':')[0] || '0', 16)
  return (
    (first & 0xfe00) === 0xfc00 || // unique local
    (first & 0xffc0) === 0xfe80 || // link-local
    (first & 0xff00) === 0xff00 || // multicast
    first === 0x2001 && parseInt(low.split(':')[1] || '0', 16) === 0xdb8 // documentation
  )
}

// An address a person may give: http or https on their usual ports, no names and passwords in it, no bare numbers
// for a host inside. Returns the URL or throws. `anyPort` for the tests' own server only.
export function readAddress(raw: unknown, anyPort = false): URL {
  if (typeof raw !== 'string' || !raw.trim() || raw.length > URL_MAX) throw new LookError('address', 'That isn’t a web address.')
  let url: URL
  try {
    url = new URL(raw.trim())
  } catch {
    throw new LookError('address', 'That isn’t a web address.')
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new LookError('address', 'Only http and https addresses can be read.')
  if (url.username || url.password) throw new LookError('address', 'An address with a name and password in it can’t be read.')
  if (!anyPort && url.port && url.port !== '80' && url.port !== '443') throw new LookError('address', 'Only sites on the usual ports can be read.')
  const host = url.hostname.replace(/^\[|\]$/g, '')
  if (isIP(host) && isInside(host)) throw new LookError('inside', 'That address isn’t on the open web.')
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.internal') || host.endsWith('.local')) throw new LookError('inside', 'That address isn’t on the open web.')
  return url
}

type Lookup = typeof dnsLookup
// The resolver every connection uses: all of a name's addresses, refused if any is inside. `allow` lets the tests
// reach their own server on 127.0.0.1.
export function guardedLookup(allow: (ip: string) => boolean = () => false): Lookup {
  return ((host: string, options: unknown, cb: (err: Error | null, address?: string | LookupAddress[], family?: number) => void) => {
    const done = typeof options === 'function' ? (options as typeof cb) : cb
    const wantsAll = typeof options === 'object' && options !== null && (options as { all?: boolean }).all
    dnsLookup(host, { all: true }, (err, addresses) => {
      if (err) return done(err)
      const bad = addresses.find((a) => isInside(a.address) && !allow(a.address))
      if (bad || !addresses.length) return done(new LookError('inside', 'That address isn’t on the open web.'))
      if (wantsAll) return done(null, addresses)
      done(null, addresses[0].address, addresses[0].family)
    })
  }) as Lookup
}

// ---- Fetching: by hand, small, within the time left ----

type Got = { status: number; headers: IncomingMessage['headers']; body: Buffer; url: URL }

function fetchOnce(url: URL, accept: string, max: number, deadline: number, lookup: Lookup, accepts: (type: string) => boolean, cut: boolean): Promise<Got> {
  return new Promise((resolve, reject) => {
    const left = deadline - Date.now()
    if (left <= 0) return reject(new LookError('slow', 'The site took too long.'))
    const req = (url.protocol === 'https:' ? httpsRequest : httpRequest)(
      url,
      { method: 'GET', lookup, agent: false, headers: { 'user-agent': USER_AGENT, accept, 'accept-language': 'en-US,en;q=0.9,*;q=0.5' }, timeout: left },
      (res) => {
        const status = res.statusCode ?? 0
        const type = String(res.headers['content-type'] ?? '').split(';')[0].trim().toLowerCase()
        // A redirect carries no body worth reading; anything else only of the kind asked for.
        if (status >= 300 && status < 400) {
          res.resume()
          return resolve({ status, headers: res.headers, body: Buffer.alloc(0), url })
        }
        if (status >= 200 && status < 300 && !accepts(type)) {
          res.destroy()
          return reject(new LookError('not-a-page', 'That address isn’t a web page.'))
        }
        const declared = Number(res.headers['content-length'] ?? 0)
        if (declared > max && !cut) {
          res.destroy()
          return reject(new LookError('too-big', 'The page is too big to read.'))
        }
        const parts: Buffer[] = []
        let size = 0
        res.on('data', (chunk: Buffer) => {
          size += chunk.length
          if (size > max) {
            res.destroy()
            // A long page: its first part holds what it says of itself.
            if (cut) resolve({ status, headers: res.headers, body: Buffer.concat([...parts, chunk]).subarray(0, max), url })
            else reject(new LookError('too-big', 'The picture is too big to keep.'))
          } else parts.push(chunk)
        })
        res.on('end', () => resolve({ status, headers: res.headers, body: Buffer.concat(parts), url }))
        res.on('error', () => reject(new LookError('unreachable', 'The site couldn’t be reached.')))
      },
    )
    const timer = setTimeout(() => req.destroy(new LookError('slow', 'The site took too long.')), left)
    req.on('timeout', () => req.destroy(new LookError('slow', 'The site took too long.')))
    req.on('error', (e) => reject(e instanceof LookError ? e : new LookError('unreachable', 'The site couldn’t be reached.')))
    req.on('close', () => clearTimeout(timer))
    req.end()
  })
}

// One address followed through its redirects (each checked again as a new address).
// `cut`: a page longer than `max` is read up to it; otherwise it's refused.
type Follow = { accept: string; max: number; deadline: number; lookup: Lookup; accepts: (type: string) => boolean; address: (raw: string) => URL; cut?: boolean }
async function fetchFollowing(start: URL, opts: Follow): Promise<Got> {
  let url = start
  for (let hop = 0; hop <= REDIRECTS_MAX; hop++) {
    const got = await fetchOnce(url, opts.accept, opts.max, opts.deadline, opts.lookup, opts.accepts, !!opts.cut)
    if (got.status >= 300 && got.status < 400) {
      const to = got.headers.location
      if (!to) throw new LookError('unreachable', 'The site couldn’t be reached.')
      url = opts.address(new URL(String(to), url).toString())
      continue
    }
    if (got.status === 404 || got.status === 410) throw new LookError('unreachable', 'There is no page at that address.')
    if (got.status < 200 || got.status >= 300) throw new LookError(got.status === 401 || got.status === 403 ? 'refused' : 'unreachable', got.status === 401 || got.status === 403 ? 'The site didn’t let us read it.' : 'The site couldn’t be reached.')
    return got
  }
  throw new LookError('redirects', 'The site sent us round too many times.')
}

// ---- What a page says of itself ----

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'" }
export function unescapeHtml(s: string) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+\d*);/gi, (all, e: string) => {
    const low = e.toLowerCase()
    if (low.startsWith('#x')) return safeChar(parseInt(low.slice(2), 16), all)
    if (low.startsWith('#')) return safeChar(parseInt(low.slice(1), 10), all)
    return ENTITIES[low] ?? all
  })
}
const safeChar = (n: number, all: string) => (Number.isFinite(n) && n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : all)

// One line of plain text, cut to `max`.
const tidy = (s: string | undefined, max: number) => {
  const t = s ? unescapeHtml(s).replace(/\s+/g, ' ').trim() : ''
  return t ? (t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t) : undefined
}

function attrs(tag: string): Record<string, string> {
  const out: Record<string, string> = {}
  for (const m of tag.matchAll(/([a-zA-Z:_-]+)\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/g)) out[m[1].toLowerCase()] = m[3] ?? m[4] ?? m[5] ?? ''
  return out
}

export type Said = { title?: string; excerpt?: string; siteName?: string; picture?: URL }

// The page's head: Open Graph first, then Twitter's and the plain title and description. A site that streams its page
// (React's, Next.js's) may put them after `</head>`: what the head lacks is taken from the rest, a title only from
// before any drawing (an SVG's own <title>).
export function readHead(html: string, base: URL): Said {
  const end = html.search(/<\/head>/i)
  const head = end >= 0 ? html.slice(0, end) : html
  const rest = end >= 0 ? html.slice(end) : ''
  const meta = new Map<string, string>()
  for (const part of [head, rest])
    for (const m of part.matchAll(/<meta\b[^>]*>/gi)) {
      const a = attrs(m[0])
      const key = (a.property ?? a.name ?? '').toLowerCase()
      if (key && a.content !== undefined && !meta.has(key)) meta.set(key, a.content)
    }
  const svg = rest.search(/<svg\b/i)
  const titleTag = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(head)?.[1] ?? /<title[^>]*>([\s\S]*?)<\/title>/i.exec(svg >= 0 ? rest.slice(0, svg) : rest)?.[1]
  const pic = meta.get('og:image:secure_url') ?? meta.get('og:image') ?? meta.get('og:image:url') ?? meta.get('twitter:image') ?? meta.get('twitter:image:src')
  let picture: URL | undefined
  if (pic) {
    try {
      const u = new URL(unescapeHtml(pic.trim()), base)
      if (u.protocol === 'https:' || u.protocol === 'http:') picture = u
    } catch {
      picture = undefined
    }
  }
  return {
    title: tidy(meta.get('og:title') ?? meta.get('twitter:title') ?? titleTag, DOC_LIMITS.title),
    excerpt: tidy(meta.get('og:description') ?? meta.get('description') ?? meta.get('twitter:description'), DOC_LIMITS.excerpt),
    siteName: tidy(meta.get('og:site_name') ?? meta.get('application-name'), SITE_NAME_MAX),
    picture,
  }
}

// Whether the site lets another page frame it (for M2's live view): no X-Frame-Options and no frame-ancestors that
// leaves us out. Unsure is no.
export function frameableOf(headers: IncomingMessage['headers']): boolean {
  if (headers['x-frame-options']) return false
  const csp = [headers['content-security-policy']].flat().filter(Boolean).join(',')
  const fa = /(?:^|[;,])\s*frame-ancestors\s+([^;,]*)/i.exec(csp)?.[1]?.trim().toLowerCase()
  if (fa === undefined) return true
  return fa.split(/\s+/).some((s) => s === '*' || s === 'https:' || s === 'https://north-star.atem-lab.com' || s === 'https://*.atem-lab.com')
}

// A page's text in the charset it says, else UTF-8.
function textOf(got: Got) {
  const cs = /charset=([^;]+)/i.exec(String(got.headers['content-type'] ?? ''))?.[1]?.trim().replace(/["']/g, '')
    ?? /<meta[^>]+charset=["']?([\w-]+)/i.exec(got.body.subarray(0, 2048).toString('latin1'))?.[1]
  try {
    return new TextDecoder(cs || 'utf-8').decode(got.body)
  } catch {
    return new TextDecoder('utf-8').decode(got.body)
  }
}

// `duration` in seconds and the shape, a video's (D-519).
export type Looked = { title: string; excerpt?: string; siteName?: string; frameable: boolean; duration?: number; width?: number; height?: number; picture?: { bytes: Buffer; type: string; ext: string } }

type Doors = { lookup: Lookup; address: (raw: string) => URL; deadline: number }

// What a file is by its first bytes: some keep their pictures with no type said (Loom's).
export function pictureType(b: Buffer): string | undefined {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg'
  const head = b.subarray(0, 12).toString('latin1')
  if (head.startsWith('\x89PNG')) return 'image/png'
  if (head.startsWith('GIF8')) return 'image/gif'
  if (head.startsWith('RIFF') && head.endsWith('WEBP')) return 'image/webp'
}

// A page's or a video's picture, kept only when it's one we keep and small enough; undefined leaves the rest as it is.
async function pictureAt(raw: string, doors: Doors): Promise<Looked['picture']> {
  try {
    const got = await fetchFollowing(doors.address(raw), { ...doors, accept: Object.keys(PICTURE_TYPES).join(','), max: PICTURE_MAX, accepts: (t) => t in PICTURE_TYPES || t === 'application/octet-stream' })
    const said = String(got.headers['content-type'] ?? '').split(';')[0].trim().toLowerCase()
    const type = said in PICTURE_TYPES ? said : pictureType(got.body)
    return got.body.length && type ? { bytes: got.body, type, ext: PICTURE_TYPES[type] } : undefined
  } catch {
    return undefined
  }
}

// What a video's maker says of it (oEmbed), in our words: plain text cut to size, whole numbers or nothing.
export function readOembed(raw: string): Omit<Looked, 'picture' | 'title' | 'frameable'> & { title?: string; pictures: string[] } {
  let o: Record<string, unknown>
  try {
    o = JSON.parse(raw) as Record<string, unknown>
  } catch {
    throw new LookError('not-a-page', 'The video didn’t say what it is.')
  }
  if (!o || typeof o !== 'object') throw new LookError('not-a-page', 'The video didn’t say what it is.')
  const text = (v: unknown, max: number) => (typeof v === 'string' ? tidy(v, max) : undefined)
  const count = (v: unknown) => (typeof v === 'number' && v >= 1 && v < 1_000_000 ? Math.round(v) : undefined)
  const thumb = typeof o.thumbnail_url === 'string' ? o.thumbnail_url : ''
  const [width, height] = [count(o.width), count(o.height)]
  return {
    title: text(o.title, DOC_LIMITS.title),
    excerpt: text(o.author_name, DOC_LIMITS.excerpt),
    siteName: text(o.provider_name, SITE_NAME_MAX),
    duration: count(o.duration),
    ...(width && height && { width, height }),
    // YouTube names its small picture; its sharp one isn't there for every video.
    pictures: [...(/^https:\/\/i\.ytimg\.com\/.*\/hqdefault\.jpg$/.test(thumb) ? [thumb.replace('hqdefault', 'maxresdefault')] : []), ...(thumb ? [thumb] : [])],
  }
}

async function lookAtVideo(video: { title: string; oembed: string }, doors: Doors): Promise<Looked> {
  const got = await fetchFollowing(new URL(video.oembed), { ...doors, accept: 'application/json', max: PAGE_MAX, accepts: (t) => t === 'application/json' || t === 'text/json' })
  const { pictures, title, ...said } = readOembed(got.body.toString('utf8'))
  let picture: Looked['picture']
  for (const p of pictures) if ((picture = await pictureAt(p, doors))) break
  return { title: title ?? video.title, ...said, frameable: true, picture }
}

// A link read: the page, then its picture if it has one (a picture that fails leaves the rest as it is).
export async function lookAt(url: URL, opts: { lookup?: Lookup; now?: () => number; address?: (raw: string) => URL } = {}): Promise<Looked> {
  const lookup = opts.lookup ?? guardedLookup()
  const address = opts.address ?? ((raw: string) => readAddress(raw))
  const deadline = (opts.now ?? Date.now)() + LOOK_MS
  const doors = { lookup, address, deadline }
  const video = videoOf(url.toString())
  if (video) return lookAtVideo(video, doors)
  const page = await fetchFollowing(url, { accept: 'text/html,application/xhtml+xml', max: PAGE_MAX, cut: true, deadline, lookup, address, accepts: (t) => t === 'text/html' || t === 'application/xhtml+xml' })
  const said = readHead(textOf(page), page.url)
  const picture = said.picture && (await pictureAt(said.picture.toString(), doors))
  return {
    title: said.title ?? (url.hostname + (url.pathname === '/' ? '' : url.pathname)).slice(0, DOC_LIMITS.title),
    excerpt: said.excerpt,
    siteName: said.siteName,
    frameable: frameableOf(page.headers),
    picture,
  }
}

// A person's looks in the last minute, kept as times: the new list and whether one more may go.
export function mayLookNow(times: number[], now: number, most = LOOKS_PER_MINUTE): { ok: boolean; kept: number[] } {
  const kept = times.filter((t) => now - t < 60_000)
  return { ok: kept.length < most, kept }
}
