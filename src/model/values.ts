// Dates and money as a type's fields hold them (D-536, docs/specs/card-abilities.md step 2): a date kept as `YYYY-MM-DD`
// and said near (`in 3d`, `2w ago`), money a number in the workspace's one currency (Settings → general, `EUR` until
// set), said with its sign (`€1,200`, `€18K`). Pure: no Firebase; the workspace shown tells its currency here, as it
// tells its types (data/workspaceData.ts).

// The currencies a workspace may count in.
export const CURRENCIES = ['EUR', 'USD', 'GBP', 'CHF', 'TRY', 'SEK', 'JPY', 'CAD', 'AUD', 'INR'] as const
export type Currency = (typeof CURRENCIES)[number]
export const DEFAULT_CURRENCY: Currency = 'EUR'
export const isCurrency = (v: unknown): v is Currency => (CURRENCIES as readonly unknown[]).includes(v)

// The workspace shown counts in this one; told by its data each time it draws (none: the default).
let shown: Currency = DEFAULT_CURRENCY
export const showCurrency = (c: unknown) => void (shown = isCurrency(c) ? c : DEFAULT_CURRENCY)
export const currencyNow = () => shown

// An amount said with its sign; from ten thousand on, short (`€18K`, `$1.2M`).
const SHORT_FROM = 10_000
export function moneyText(n: number, currency: Currency = shown): string {
  const short = Math.abs(n) >= SHORT_FROM
  return new Intl.NumberFormat('en', { style: 'currency', currency, ...(short ? { notation: 'compact', maximumFractionDigits: 1 } : { maximumFractionDigits: Number.isInteger(n) ? 0 : 2 }) }).format(n)
}

// A date as typed, kept as `YYYY-MM-DD`: that form, or day, month and year apart by dots, slashes or dashes (`15.3.2027`,
// `15/03/2027`); null for anything else or a day that isn't (`31.2.2027`).
export function readDate(v: unknown): string | null {
  if (typeof v !== 'string') return null
  const s = v.trim()
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s)
  const dmy = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/.exec(s)
  const [y, m, d] = iso ? [iso[1], iso[2], iso[3]] : dmy ? [dmy[3], dmy[2], dmy[1]] : []
  if (!y) return null
  const at = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)))
  if (at.getUTCFullYear() !== Number(y) || at.getUTCMonth() !== Number(m) - 1 || at.getUTCDate() !== Number(d)) return null
  return at.toISOString().split('T')[0]
}

// A day in ms, for whatever counts days (stage.ts too).
export const DAY = 86_400_000
// A kept date said near today: `today`, `tomorrow`, `yesterday`, `in 3d`, `2d ago`, weeks the same past two weeks, and
// past two months its day (`15 mar`, the year when it isn't this one).
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const WEEKS_FROM = 14
const MONTHS_FROM = 60
export function dateWord(iso: string, now: number = Date.now()): string {
  const at = Date.parse(`${iso}T00:00:00Z`)
  if (Number.isNaN(at)) return iso
  const today = new Date(now)
  const days = Math.round((at - Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())) / DAY)
  if (days === 0) return 'today'
  if (days === 1) return 'tomorrow'
  if (days === -1) return 'yesterday'
  const n = Math.abs(days)
  if (n < MONTHS_FROM) {
    const word = n < WEEKS_FROM ? `${n}d` : `${Math.round(n / 7)}w`
    return days > 0 ? `in ${word}` : `${word} ago`
  }
  const d = new Date(at)
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}${d.getUTCFullYear() === today.getFullYear() ? '' : ` ${d.getUTCFullYear()}`}`
}

// A web address as typed into a field (D-538): with its scheme, or given one (`acme.com` reads `https://acme.com`), only
// http or https and a host with a dot; null for anything else (`javascript:`, a word).
export function webAddress(v: unknown): string | null {
  if (typeof v !== 'string') return null
  const s = v.trim()
  if (!s || /\s/.test(s)) return null
  const typed = /^[a-z][a-z0-9+.-]*:/i.test(s) ? s : `https://${s}`
  try {
    const u = new URL(typed)
    return (u.protocol === 'https:' || u.protocol === 'http:') && u.hostname.includes('.') ? u.href : null
  } catch {
    return null
  }
}
// An address as a card says it: its site's name (`acme.com`), without `www.`.
export function siteWord(href: string): string {
  try {
    return new URL(href).hostname.replace(/^www\./, '')
  } catch {
    return href
  }
}

// A field's value as a card's face, a table's cell or the agent says it, by its kind; several values one after another.
export function valueText(kind: string, v: string | number | readonly string[] | undefined, now?: number): string {
  if (v === undefined || v === '') return ''
  if (Array.isArray(v)) return v.join(', ')
  if (kind === 'money' && typeof v === 'number') return moneyText(v)
  if (kind === 'date' && typeof v === 'string') return dateWord(v, now)
  if (kind === 'link' && typeof v === 'string') return siteWord(v)
  return String(v)
}
