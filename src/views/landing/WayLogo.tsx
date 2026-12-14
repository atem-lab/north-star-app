// The ways in's own marks (D-477): Google's G and Microsoft's four squares, in their makers' colours, before their
// words on the landing's buttons; an envelope in the button's ink for the email way. Drawn, never fetched.
export type Way = 'google' | 'microsoft' | 'email'

// Their makers' colours, unchanged as their brand rules ask.
const GOOGLE = {
  yellow: '#FFC107', // tokens-ok: Google's logo colour
  red: '#FF3D00', // tokens-ok: Google's logo colour
  green: '#4CAF50', // tokens-ok: Google's logo colour
  blue: '#1976D2', // tokens-ok: Google's logo colour
}
const MICROSOFT = {
  red: '#f25022', // tokens-ok: Microsoft's logo colour
  green: '#7fba00', // tokens-ok: Microsoft's logo colour
  blue: '#00a4ef', // tokens-ok: Microsoft's logo colour
  yellow: '#ffb900', // tokens-ok: Microsoft's logo colour
}

export function WayLogo({ way, className }: { way: Way; className?: string }) {
  if (way === 'google')
    return (
      <svg className={className} viewBox="0 0 48 48" aria-hidden>
        <path fill={GOOGLE.yellow} d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z" />
        <path fill={GOOGLE.red} d="m6.306 14.691 6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z" />
        <path fill={GOOGLE.green} d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238A11.91 11.91 0 0 1 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z" />
        <path fill={GOOGLE.blue} d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z" />
      </svg>
    )
  if (way === 'microsoft')
    return (
      <svg className={className} viewBox="0 0 21 21" aria-hidden>
        <rect x="1" y="1" width="9" height="9" fill={MICROSOFT.red} />
        <rect x="11" y="1" width="9" height="9" fill={MICROSOFT.green} />
        <rect x="1" y="11" width="9" height="9" fill={MICROSOFT.blue} />
        <rect x="11" y="11" width="9" height="9" fill={MICROSOFT.yellow} />
      </svg>
    )
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <rect x="2.5" y="4.5" width="15" height="11" />
      <path d="m3 5 7 6 7-6" />
    </svg>
  )
}
