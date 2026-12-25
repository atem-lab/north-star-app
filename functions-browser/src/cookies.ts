// A cookie box's plain `reject` (D-526): pressed when there is one, in the page itself. Never `accept`, never a paid
// choice: only a button whose whole word is on this list, inside something that speaks of cookies or consent.
export const REJECT = [
  // English
  'reject', 'reject all', 'reject all cookies', 'reject cookies', 'decline', 'decline all', 'decline all cookies', 'decline cookies', 'deny', 'deny all', 'refuse', 'refuse all',
  'only necessary', 'necessary only', 'only necessary cookies', 'necessary cookies only', 'use necessary cookies only', 'accept only necessary', 'accept necessary only', 'only essential', 'essential only',
  'only essential cookies', 'essential cookies only', 'reject non-essential', 'reject non-essential cookies', 'reject optional cookies', 'reject additional cookies', 'continue without accepting',
  // BBC's (found in testing, 2026-12-25), and the like
  'i do not agree', 'i don\'t agree', 'i don’t agree', 'do not agree', 'disagree', 'i disagree',
  // German
  'ablehnen', 'alle ablehnen', 'alles ablehnen', 'cookies ablehnen', 'alle cookies ablehnen', 'nur notwendige', 'nur notwendige cookies', 'nur erforderliche', 'nur erforderliche cookies', 'nur essenzielle cookies',
  'nur essenzielle cookies akzeptieren', 'nur notwendige cookies verwenden', 'optionale cookies ablehnen', 'weiter ohne einwilligung',
  // French, Spanish, Italian, Dutch, Portuguese, Polish, Turkish
  'refuser', 'tout refuser', 'refuser tout', 'continuer sans accepter', 'rechazar', 'rechazar todo', 'rechazar todas', 'rechazarlas todas', 'solo necesarias', 'rifiuta', 'rifiuta tutto', 'rifiuta tutti', 'solo necessari',
  'weigeren', 'alles weigeren', 'alles afwijzen', 'afwijzen', 'alleen noodzakelijk', 'rejeitar', 'rejeitar tudo', 'recusar', 'recusar tudo', 'odrzuć', 'odrzuć wszystkie', 'reddet', 'tümünü reddet', 'hepsini reddet', 'yalnızca gerekli çerezler',
]

// Runs in the page (sent there as text, so it uses nothing from outside): presses the button and says whether it did.
export function pressReject(words: string[]): boolean {
  const list = new Set(words)
  const about = /cookie|consent|einwilligung|datenschutz|privacy|privacidad|confidentialité|tracking|çerez|gdpr|dsgvo/i
  const all: HTMLElement[] = []
  const walk = (root: Document | ShadowRoot) => {
    for (const el of root.querySelectorAll<HTMLElement>('*')) {
      if (el.matches('button, [role="button"], input[type="button"], input[type="submit"]')) all.push(el)
      if (el.shadowRoot) walk(el.shadowRoot)
    }
  }
  walk(document)
  for (const el of all) {
    const said = (el instanceof HTMLInputElement ? el.value : el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase()
    if (!list.has(said)) continue
    const box = el.getBoundingClientRect()
    if (!box.width || !box.height) continue
    // Up to eight steps out, through a shadow's host: the box it's in speaks of cookies.
    let at: Element | null = el
    let found = false
    for (let i = 0; i < 8 && at && !found; i++) {
      const text: string = (at as HTMLElement).innerText ?? ''
      found = text.length < 6000 && about.test(text)
      at = at.parentElement ?? ((at.getRootNode() as ShadowRoot).host ?? null)
    }
    if (!found) continue
    el.click()
    return true
  }
  return false
}
