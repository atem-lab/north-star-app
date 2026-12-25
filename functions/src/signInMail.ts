// The sign-in link's mail (D-504, docs/specs/sign-in.md §2): Firebase makes the link (the admin SDK's
// generateSignInWithEmailLink), we write the mail and Resend sends it from atem-lab.com, so it says North Star and
// ATEM in our own words and look instead of Firebase's default sender. The look is "Paper" (picked from
// `.demo/signin-mail/`): white, black ink, a black square button, the name with North Star's colour cursor. Built here
// without Firebase so it's tested (tests/unit/signInMail.test.ts); index.ts checks, counts and sends.
import type { Lang } from './waitlist.js'

export type SignInMail = { from: string; to: string[]; subject: string; html: string; text: string }

export const SIGN_IN_FROM = 'North Star <north-star@atem-lab.com>'
// The same cap as src/model/limits.ts' EMAIL_MAX.
export const SIGN_IN_EMAIL_MAX = 320
// A plain address and nothing else: no name, brackets, commas or look-alike letters a mail would be sent or read by.
const EMAIL = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z0-9-]{2,}$/

// How often one address may get a link: not twice within a minute, at most five an hour; all addresses together at most
// a thousand a day. A flood stops here instead of becoming mail to strangers.
export const SIGN_IN_GAP_MS = 60 * 1000
export const SIGN_IN_AN_HOUR = 5
export const SIGN_IN_A_DAY = 1000

// Where a link may come back to: the app, and a dev server only when this runs on the emulators.
const APP = /^https:\/\/north-star\.atem-lab\.com$/
const DEV = /^http:\/\/(localhost|127\.0\.0\.1):\d+$/
// The address is printed in the mail, so a stranger asking could write in it: only the app's own pages (src/app/paths.ts)
// and what they say after `?`, by name and with ids for values, are kept. The rest is let go, the link still works.
const PAGES = /^\/(workspaces(\/[A-Za-z0-9]{1,40})?|backoffice)?\/?$/
const SAID = ['canvas', 'focus', 'beside', 'side', 'place', 'page', 'thread', 'deck', 'doc', 'folder', 'agent']
const ID = /^[A-Za-z0-9_-]{1,40}$/

export function backTo(url: string, dev: boolean): string | null {
  let to: URL
  try {
    to = new URL(url)
  } catch {
    return null
  }
  if (to.username || to.password || !(APP.test(to.origin) || (dev && DEV.test(to.origin)))) return null
  const own = new URL(PAGES.test(to.pathname) ? to.pathname : '/workspaces', to.origin)
  for (const k of SAID) {
    const v = to.searchParams.get(k)
    if (v && ID.test(v)) own.searchParams.set(k, v)
  }
  return own.href
}

export class SignInError extends Error {}

// `own`: the page asking can use our own code (D-537).
export type SignInAsk = { email: string; url: string; lang: Lang; own: boolean }

export const isAddress = (email: string) => email.trim().length <= SIGN_IN_EMAIL_MAX && EMAIL.test(email.trim())

export function readSignInAsk(body: unknown, dev = false): SignInAsk {
  const { email, url, lang, own } = (body ?? {}) as Record<string, unknown>
  if (typeof email !== 'string') throw new SignInError('Type your email address.')
  const clean = email.trim()
  if (!isAddress(clean)) throw new SignInError('That address doesn’t look right.')
  const back = typeof url === 'string' && url.length <= 2000 ? backTo(url, dev) : null
  if (!back) throw new SignInError('The link can’t lead there.')
  return { email: clean, url: back, lang: lang === 'de' ? 'de' : 'en', own: own === true }
}

// The way back with our own code on it (signInLink.ts).
export function codeLink(code: string, backTo: string): string {
  const own = new URL(backTo)
  own.searchParams.set('signin', code)
  return own.href
}

// Which hour-old sends still count, and whether one more may go now.
export function mayResend(sentAt: number[], now: number): { ok: boolean; kept: number[] } {
  const kept = sentAt.filter((t) => now - t < 60 * 60 * 1000)
  const last = kept.at(-1)
  const ok = kept.length < SIGN_IN_AN_HOUR && (last === undefined || now - last >= SIGN_IN_GAP_MS)
  return { ok, kept }
}

// The link on our own address (D-504, after Microsoft 365 quarantined Firebase's as phishing: a mail from atem-lab.com
// leading to firebaseapp.com looks spoofed). Firebase's link only passes through its page to the way back with
// `apiKey`, `oobCode`, `mode` and `lang` added; we write that address ourselves, so the mail leads straight to the app,
// which reads those (finishLink, signInWays.ts). A link that isn't Firebase's sign-in link stays as it was.
export function ownLink(firebaseLink: string, backTo: string): string {
  try {
    const outer = new URL(firebaseLink)
    const inner = new URL(outer.searchParams.get('link') ?? firebaseLink)
    const q = inner.searchParams
    const [apiKey, oobCode, mode] = [q.get('apiKey'), q.get('oobCode'), q.get('mode')]
    if (!apiKey || !oobCode || mode !== 'signIn' || q.get('tenantId')) return firebaseLink
    // Only the code: the app puts back what Firebase's own link carries (its public key, the mode), so the mail holds
    // one short link with nothing in it that reads as a key (Outlook.com junked the long one, D-504).
    const own = new URL(backTo)
    own.searchParams.set('signin', oobCode)
    return own.href
  } catch {
    return firebaseLink
  }
}

const WORDS = {
  en: {
    subject: 'Sign in to North Star',
    preview: 'Your link is ready. It works for an hour.',
    hello: 'Here’s your link to sign in.',
    button: 'Sign in to North Star',
    once: 'It works once, for the next hour. Open it in the browser where you asked for it, and you’re in.',
    signsIn: 'This link signs in',
    copy: 'Button not working? Copy this into your browser:',
    ignore: 'Didn’t ask for this? You can ignore it. Nobody can sign in without opening this link.',
    by: 'North Star, by',
    privacy: 'Privacy',
    impressum: 'https://atem-lab.com/impressum.html',
    privacyUrl: 'https://atem-lab.com/privacy.html',
  },
  de: {
    subject: 'Bei North Star anmelden',
    preview: 'Dein Link ist da. Er gilt eine Stunde.',
    hello: 'Hier ist dein Link zum Anmelden.',
    button: 'Bei North Star anmelden',
    once: 'Er funktioniert einmal, in der nächsten Stunde. Öffne ihn im selben Browser, in dem du ihn angefordert hast, dann bist du drin.',
    signsIn: 'Dieser Link meldet an:',
    copy: 'Der Button geht nicht? Kopiere diesen Link in deinen Browser:',
    ignore: 'Du hast das nicht angefordert? Dann ignoriere diese E-Mail. Ohne diesen Link kann sich niemand anmelden.',
    by: 'North Star, von',
    privacy: 'Datenschutz',
    impressum: 'https://atem-lab.com/de/impressum.html',
    privacyUrl: 'https://atem-lab.com/de/privacy.html',
  },
} as const

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const MONO = "'JetBrains Mono',ui-monospace,Menlo,Consolas,monospace"
const SANS = "'Inter',-apple-system,'Segoe UI',Helvetica,Arial,sans-serif"
const INK = '#111111'
const DIM = '#555555'
const FAINT = '#888888'

// The name as the kit draws it (North Star in mono, the colour cursor on its baseline), in text and a coloured box,
// never a picture: mail apps that hold back pictures still show it.
const name =
  `<span style="font-family:${MONO};font-weight:500;font-size:22px;line-height:1;color:${INK};">North Star</span>` +
  '<span style="display:inline-block;width:10px;height:19px;margin-left:3px;vertical-align:-2px;background-color:#1f5fff;' +
  'background-image:linear-gradient(160deg,#b4fdff 0%,#2de2e6 30%,#1f5fff 70%,#0b2a73 100%);"></span>'

export function signInMail(email: string, link: string, lang: Lang): SignInMail {
  const w = WORDS[lang]
  const e = esc(email)
  const l = esc(link)
  const p = (style: string, body: string) => `<p style="margin:${style};font-family:${SANS};${body}</p>`
  const html =
    `<!DOCTYPE html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">` +
    `<meta name="color-scheme" content="light"><title>${w.subject}</title></head>` +
    `<body style="margin:0;padding:0;background:#f3f3f3;">` +
    `<div style="display:none;max-height:0;overflow:hidden;">${w.preview}</div>` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f3f3f3"><tr><td align="center" style="padding:40px 16px;">` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;" bgcolor="#ffffff">` +
    `<tr><td style="padding:36px 40px 0;">${name}</td></tr>` +
    `<tr><td style="padding:44px 40px 40px;">` +
    p('0 0 28px', `font-size:20px;line-height:1.4;color:${INK};font-weight:600;">${w.hello}`) +
    `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="${INK}" style="background:${INK};border:1px solid ${INK};">` +
    `<a href="${l}" style="display:inline-block;padding:14px 26px;font-family:${SANS};font-size:14px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:#ffffff;text-decoration:none;">${w.button}</a>` +
    `</td></tr></table>` +
    p('28px 0 0', `font-size:15px;line-height:1.6;color:${INK};">${w.once}`) +
    p('12px 0 0', `font-size:13px;line-height:1.6;color:${DIM};">${w.signsIn} <strong style="color:${INK};font-weight:600;">${e}</strong>.`) +
    p('28px 0 0', `font-size:12px;line-height:1.6;color:${DIM};">${w.copy}<br><a href="${l}" style="color:${DIM};word-break:break-all;text-decoration:underline;">${l}</a>`) +
    p('20px 0 0', `font-size:13px;line-height:1.6;color:${DIM};">${w.ignore}`) +
    `</td></tr>` +
    `<tr><td style="padding:20px 40px 28px;border-top:1px solid #e6e6e6;">` +
    p('0', `font-size:12px;line-height:1.7;color:${FAINT};">${w.by} <span style="font-family:${MONO};letter-spacing:.04em;">ATEM</span> · ` +
      `<a href="https://atem-lab.com" style="color:${FAINT};">atem-lab.com</a><br>` +
      `<a href="${w.impressum}" style="color:${FAINT};">Impressum</a> · <a href="${w.privacyUrl}" style="color:${FAINT};">${w.privacy}</a>`) +
    `</td></tr></table></td></tr></table></body></html>`
  const text =
    `${w.hello}\n\n${w.button}:\n${link}\n\n${w.once}\n${w.signsIn} ${email}.\n\n${w.ignore}\n\n` +
    `${w.by} ATEM · https://atem-lab.com\nImpressum: ${w.impressum} · ${w.privacy}: ${w.privacyUrl}\n`
  return { from: SIGN_IN_FROM, to: [email], subject: w.subject, html, text }
}
