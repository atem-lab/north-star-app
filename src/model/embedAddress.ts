// The address a known embed is framed by (D-518, docs/specs/media.md §8c), the one its maker gives for it, and what to
// call it when its page couldn't be read. Null for anything else: a site is framed by its own address.
export type Embed = { title: string; src: string }

// `My-page_name` in an address, as words.
const named = (slug: string | undefined, or: string) => {
  let t = slug ?? ''
  try {
    t = decodeURIComponent(t)
  } catch {
    // Not an encoded name: as it is.
  }
  return t.replace(/[-_+]+/g, ' ').trim() || or
}

const GOOGLE: Record<string, [title: string, page: string, published: string]> = {
  document: ['Google Doc', 'preview', 'pub?embedded=true'],
  spreadsheets: ['Google Sheet', 'preview', 'pubhtml?widget=true'],
  presentation: ['Google Slides', 'embed', 'embed'],
}

// A video's own page, and what its maker tells about it without a key (oEmbed): read by the server in place of the page.
export type Video = { title: string; src: string; page: string; oembed: string }

// `1m30s`, `90s` or `90`, in seconds.
const secondsOf = (t: string | null) => {
  const m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/.exec(t ?? '')
  return m ? Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0) : 0
}

// A video by its link (D-519): its player's address, playing as it comes (someone pressed `play`) and from where the
// link said, keeping as little as it may about who watches.
export function videoOf(url: string): Video | null {
  let u: URL
  try {
    u = new URL(url)
  } catch {
    return null
  }
  if (u.protocol !== 'https:') return null
  const host = u.hostname.replace(/^(www|m)\./, '')
  const parts = u.pathname.split('/').filter(Boolean)
  const of = (title: string, src: string, page: string, oembed: string): Video => ({ title, src, page, oembed: `${oembed}${encodeURIComponent(page)}` })
  if (host === 'youtube.com' || host === 'youtu.be') {
    const id = host === 'youtu.be' ? parts[0] : parts[0] === 'watch' ? u.searchParams.get('v') : /^(shorts|live|embed)$/.test(parts[0] ?? '') ? parts[1] : null
    if (!id || !/^[\w-]{6,20}$/.test(id)) return null
    const from = secondsOf(u.searchParams.get('t') ?? u.searchParams.get('start'))
    const page = parts[0] === 'shorts' ? `https://www.youtube.com/shorts/${id}` : `https://www.youtube.com/watch?v=${id}`
    return of('YouTube video', `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0${from ? `&start=${from}` : ''}`, page, 'https://www.youtube.com/oembed?format=json&url=')
  }
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const [id, hash] = host === 'vimeo.com' ? parts : parts[0] === 'video' ? [parts[1], u.searchParams.get('h')] : []
    if (!id || !/^\d+$/.test(id)) return null
    // A video seen only with its link carries a second key in it.
    const key = hash && /^[0-9a-f]+$/i.test(hash) ? hash : ''
    const from = secondsOf(new URLSearchParams(u.hash.slice(1)).get('t'))
    return of('Vimeo video', `https://player.vimeo.com/video/${id}?autoplay=1&dnt=1${key ? `&h=${key}` : ''}${from ? `#t=${from}s` : ''}`, `https://vimeo.com/${id}${key ? `/${key}` : ''}`, 'https://vimeo.com/api/oembed.json?dnt=1&width=1280&url=')
  }
  if (host === 'loom.com' && (parts[0] === 'share' || parts[0] === 'embed')) {
    const id = /([0-9a-f]{32})$/i.exec(parts[1] ?? '')?.[1]
    const from = secondsOf(u.searchParams.get('t'))
    return id ? of('Loom video', `https://www.loom.com/embed/${id}?autoplay=1${from ? `&t=${from}` : ''}`, `https://www.loom.com/share/${id}`, 'https://www.loom.com/v1/oembed?url=') : null
  }
  return null
}

export function embedOf(url: string): Embed | null {
  let u: URL
  try {
    u = new URL(url)
  } catch {
    return null
  }
  if (u.protocol !== 'https:') return null
  const video = videoOf(url)
  if (video) return { title: video.title, src: video.src }
  const host = u.hostname.replace(/^www\./, '')
  const [a, b, c, d] = u.pathname.split('/').filter(Boolean)
  if (host === 'figma.com' && /^(file|design|board|proto|slides|deck)$/.test(a ?? '') && b) {
    const q = new URLSearchParams(u.search)
    // Who shared it is theirs, not the frame's.
    q.delete('t')
    q.set('embed-host', 'north-star')
    return { title: named(c, 'Figma file'), src: `https://embed.figma.com/${a === 'file' ? 'design' : a}/${b}${c ? `/${c}` : ''}?${q}` }
  }
  if (host === 'miro.com' && a === 'app' && b === 'board' && c) return { title: 'Miro board', src: `https://miro.com/app/live-embed/${c}/?embedMode=view_only_without_ui` }
  if (host === 'docs.google.com' && a && Object.hasOwn(GOOGLE, a) && b === 'd' && c) {
    const [title, page, published] = GOOGLE[a]
    // Published to the web it is `/d/e/{id}`, with an address of its own.
    if (c === 'e') return d ? { title, src: `https://docs.google.com/${a}/d/e/${d}/${published}` } : null
    return { title, src: `https://docs.google.com/${a}/d/${c}/${page}` }
  }
  // A team's pen has one part more: `/team/{name}/pen/{id}`.
  if (host === 'codepen.io' && a === 'team' && b && c === 'pen' && d) return { title: 'CodePen pen', src: `https://codepen.io/team/${b}/embed/${d}?default-tab=result` }
  if (host === 'codepen.io' && a && b === 'pen' && c) return { title: 'CodePen pen', src: `https://codepen.io/${a}/embed/${c}?default-tab=result` }
  if (host === 'my.spline.design' && a) return { title: named(a.replace(/-[0-9a-f]{16,}$/i, ''), 'Spline scene'), src: `https://my.spline.design/${a}/` }
  if (host.endsWith('.typeform.com') && a === 'to' && b) return { title: 'Typeform', src: `https://${host}/to/${b}${u.search}` }
  return null
}
