// Who is calling, for the limits of what anyone may ask without signing in (D-537): the caller's address, hashed with a
// secret, never kept as it is.
import { createHmac } from 'node:crypto'

type Asked = { headers: Record<string, string | string[] | undefined>; ip?: string }

// The last address in the header is the one Google's front end saw; those before it are what the caller wrote.
export function addressOf(req: Asked): string {
  const said = req.headers['x-forwarded-for']
  const all = (Array.isArray(said) ? said.join(',') : (said ?? '')).split(',').map((s) => s.trim()).filter(Boolean)
  return all.at(-1) ?? req.ip ?? 'unknown'
}

// One IPv6 line has as many addresses as it likes: its /64 stands for it.
export function lineOf(address: string): string {
  const a = address.replace(/^::ffff:(?=\d+\.)/i, '').toLowerCase()
  if (!a.includes(':')) return a
  const [head, tail] = a.split('::')
  const left = head ? head.split(':') : []
  const right = tail ? tail.split(':') : []
  const full = a.includes('::') ? [...left, ...Array<string>(Math.max(0, 8 - left.length - right.length)).fill('0'), ...right] : left
  return full.slice(0, 4).map((x) => x.replace(/^0+(?=.)/, '')).join(':')
}

export const callerKey = (req: Asked, secret: string) => createHmac('sha256', secret).update(lineOf(addressOf(req))).digest('hex').slice(0, 32)

const HOUR = 60 * 60 * 1000
// Whether one more may go now, given when the last ones went, and those still worth keeping.
export function mayAsk(times: number[], now: number, most: { hour: number; day: number }): { ok: boolean; kept: number[] } {
  const kept = times.filter((t) => now - t < 24 * HOUR)
  return { ok: kept.length < most.day && kept.filter((t) => now - t < HOUR).length < most.hour, kept }
}

// `sam+anything@` is Sam's one inbox: counted as one address.
export const inboxOf = (email: string) => email.trim().toLowerCase().replace(/\+[^@]*(?=@)/, '')
