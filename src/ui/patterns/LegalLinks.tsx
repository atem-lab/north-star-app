// The legal pages (D-432), on atem-lab.com beside the product page: on the landing, before anyone signs in, and in
// Settings → account: the kit's buttons as links (D-479). Opened in a tab of their own, so a workspace stays as it was.
import { Button } from '../primitives/Button'
import styles from './LegalLinks.module.css'

const SITE = 'https://atem-lab.com'
// North Star's product page on the lab's site (D-433): what it is, at length.
export const PRODUCT_PAGE = `${SITE}/north-star/`
const LINKS = [
  { label: 'Impressum', href: `${SITE}/impressum.html` },
  { label: 'Privacy', href: `${SITE}/privacy.html` },
  { label: 'Terms', href: `${SITE}/terms.html` },
  { label: 'Contact', href: `${SITE}/#talk` },
  { label: 'Report content', href: `${SITE}/?topic=report#talk` },
]

export function LegalLinks({ className }: { className?: string }) {
  return (
    <nav className={[styles.links, className].filter(Boolean).join(' ')} aria-label="Legal">
      {LINKS.map((l) => (
        <Button key={l.label} href={l.href} away>
          {l.label}
        </Button>
      ))}
    </nav>
  )
}
